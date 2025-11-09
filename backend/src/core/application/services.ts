import { Route, ComplianceBalance, Pool } from '../domain/entities';
import { RouteRepository, ComplianceRepository, BankingRepository, PoolRepository } from '../ports/repositories';

export class ComplianceService {
  private readonly TARGET_INTENSITY_2025 = 89.3368; // gCO₂e/MJ

  constructor(
    private routeRepo: RouteRepository,
    private complianceRepo: ComplianceRepository,
    private bankingRepo: BankingRepository,
    private poolRepo: PoolRepository
  ) {}

  async calculateCB(shipId: string, year: number): Promise<ComplianceBalance> {
    const route = await this.routeRepo.findByShipAndYear(shipId, year);
    if (!route) {
      throw new Error(`Route not found for ship ${shipId} in year ${year}`);
    }

    // Energy in scope (MJ) = fuel consumption (t) * 41,000 MJ/t
    const energyInScope = route.fuelConsumption * 41000;

    // Compliance Balance (gCO₂e) = (Target Intensity - Actual Intensity) * Energy in scope
    const cb = (this.TARGET_INTENSITY_2025 - route.ghgIntensity) * energyInScope;

    // Convert from gCO₂e to tCO₂e (divide by 1,000,000) if needed, but the spec says CB in gCO₂e?
    // However, the example data for totalEmissions is in tons. Let's keep CB in gCO₂e for precision.

    const existingCB = await this.complianceRepo.getCB(shipId, year);
    const applied = existingCB?.applied || 0;

    const complianceBalance: ComplianceBalance = {
      shipId,
      year,
      cbBefore: cb,
      applied,
      cbAfter: cb - applied
    };

    await this.complianceRepo.saveCB(complianceBalance);
    return complianceBalance;
  }

  async getAdjustedCB(shipId: string, year: number): Promise<ComplianceBalance> {
    const cb = await this.complianceRepo.getCB(shipId, year);
    if (!cb) {
      return this.calculateCB(shipId, year);
    }
    return cb;
  }
}

export class BankingService {
  constructor(private bankingRepo: BankingRepository, private complianceRepo: ComplianceRepository) {}

  async bankSurplus(shipId: string, year: number, amount: number): Promise<void> {
    if (amount <= 0) {
      throw new Error('Amount to bank must be positive');
    }

    const cb = await this.complianceRepo.getCB(shipId, year);
    if (!cb || cb.cbAfter < amount) {
      throw new Error('Insufficient compliance balance to bank');
    }

    await this.bankingRepo.bankSurplus(shipId, year, amount);
  }

  async applyBanked(shipId: string, year: number, amount: number): Promise<void> {
    if (amount <= 0) {
      throw new Error('Amount to apply must be positive');
    }

    const available = await this.bankingRepo.getBankedSurplus(shipId, year);
    if (available < amount) {
      throw new Error('Insufficient banked surplus');
    }

    await this.bankingRepo.applyBanked(shipId, year, amount);
  }
}

export class PoolingService {
  constructor(private poolRepo: PoolRepository, private complianceRepo: ComplianceRepository) {}

  async createPool(year: number, memberShipIds: string[]): Promise<Pool> {
    // Validate each member's CB
    const memberCBs = await Promise.all(
      memberShipIds.map(async (shipId) => {
        const cb = await this.complianceRepo.getCB(shipId, year);
        if (!cb) {
          throw new Error(`Compliance balance not found for ship ${shipId} in year ${year}`);
        }
        return { shipId, cb: cb.cbAfter };
      })
    );

    // Check total CB >= 0
    const totalCB = memberCBs.reduce((sum, m) => sum + m.cb, 0);
    if (totalCB < 0) {
      throw new Error('Total compliance balance of pool must be non-negative');
    }

    // Allocate surplus to deficits (greedy allocation)
    // Sort members by CB descending (surplus first, then deficits)
    const sortedMembers = memberCBs.sort((a, b) => b.cb - a.cb);

    let surplus = 0;
    const allocations: { shipId: string; cbBefore: number; cbAfter: number }[] = [];

    for (const member of sortedMembers) {
      if (member.cb >= 0) {
        surplus += member.cb;
        allocations.push({ shipId: member.shipId, cbBefore: member.cb, cbAfter: 0 });
      } else {
        if (surplus >= Math.abs(member.cb)) {
          surplus += member.cb; // member.cb is negative
          allocations.push({ shipId: member.shipId, cbBefore: member.cb, cbAfter: 0 });
        } else {
          const remainingDeficit = member.cb + surplus; // member.cb is negative, surplus is positive
          surplus = 0;
          allocations.push({ shipId: member.shipId, cbBefore: member.cb, cbAfter: remainingDeficit });
        }
      }
    }

    // Check rules: 
    // - Deficit ship cannot exit worse (cbAfter >= cbBefore) - already ensured by allocation?
    // - Surplus ship cannot exit negative (cbAfter >= 0) - we set surplus ships to 0, which is non-negative.

    // Create pool
    const pool = await this.poolRepo.createPool(year, allocations);

    return pool;
  }
}