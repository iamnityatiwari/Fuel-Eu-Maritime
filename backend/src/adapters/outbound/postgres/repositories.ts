import { PrismaClient } from '@prisma/client';
import { Route, ComplianceBalance, BankRecord, Pool, PoolMember } from '../../../core/domain/entities';

const prisma = new PrismaClient();

export interface RouteRepository {
  findAll(): Promise<Route[]>;
  findById(id: string): Promise<Route | null>;
  setBaseline(routeId: string): Promise<Route>;
  findBaseline(): Promise<Route | null>;
}

export interface ComplianceRepository {
  getComplianceBalance(shipId: string, year: number): Promise<ComplianceBalance | null>;
  saveComplianceBalance(cb: ComplianceBalance): Promise<ComplianceBalance>;
  getAdjustedComplianceBalance(shipId: string, year: number): Promise<ComplianceBalance>;
}

export interface BankingRepository {
  getBankRecords(shipId: string, year: number): Promise<BankRecord[]>;
  bankSurplus(shipId: string, year: number, amount: number): Promise<BankRecord>;
  applyBanked(shipId: string, year: number, amount: number): Promise<BankRecord>;
  getAvailableBank(shipId: string, year: number): Promise<number>;
}

export interface PoolingRepository {
  createPool(pool: Omit<Pool, 'id' | 'createdAt'>): Promise<Pool>;
  getPools(year: number): Promise<Pool[]>;
}

export class PostgresRouteRepository implements RouteRepository {
  async findAll(): Promise<Route[]> {
    const routes = await prisma.route.findMany();
    return routes.map(this.mapToEntity);
  }

  async findById(id: string): Promise<Route | null> {
    const route = await prisma.route.findUnique({ where: { id } });
    return route ? this.mapToEntity(route) : null;
  }

  async setBaseline(routeId: string): Promise<Route> {
    // Reset all baselines
    await prisma.route.updateMany({
      where: { isBaseline: true },
      data: { isBaseline: false }
    });

    // Set new baseline
    const updated = await prisma.route.update({
      where: { id: routeId },
      data: { isBaseline: true }
    });

    return this.mapToEntity(updated);
  }

  async findBaseline(): Promise<Route | null> {
    const baseline = await prisma.route.findFirst({ where: { isBaseline: true } });
    return baseline ? this.mapToEntity(baseline) : null;
  }

  private mapToEntity(route: any): Route {
    return {
      id: route.id,
      routeId: route.routeId,
      vesselType: route.vesselType as any,
      fuelType: route.fuelType as any,
      year: route.year,
      ghgIntensity: route.ghgIntensity,
      fuelConsumption: route.fuelConsumption,
      distance: route.distance,
      totalEmissions: route.totalEmissions,
      isBaseline: route.isBaseline
    };
  }
}

export class PostgresComplianceRepository implements ComplianceRepository {
  async getComplianceBalance(shipId: string, year: number): Promise<ComplianceBalance | null> {
    const cb = await prisma.complianceBalance.findFirst({
      where: { shipId, year }
    });

    return cb ? {
      shipId: cb.shipId,
      year: cb.year,
      cbBefore: cb.cbBefore,
      applied: cb.applied,
      cbAfter: cb.cbAfter
    } : null;
  }

  async saveComplianceBalance(cb: ComplianceBalance): Promise<ComplianceBalance> {
    const saved = await prisma.complianceBalance.upsert({
      where: { shipId_year: { shipId: cb.shipId, year: cb.year } },
      update: {
        cbBefore: cb.cbBefore,
        applied: cb.applied,
        cbAfter: cb.cbAfter
      },
      create: {
        shipId: cb.shipId,
        year: cb.year,
        cbBefore: cb.cbBefore,
        applied: cb.applied,
        cbAfter: cb.cbAfter
      }
    });

    return {
      shipId: saved.shipId,
      year: saved.year,
      cbBefore: saved.cbBefore,
      applied: saved.applied,
      cbAfter: saved.cbAfter
    };
  }

  async getAdjustedComplianceBalance(shipId: string, year: number): Promise<ComplianceBalance> {
    // This would include bank applications in real implementation
    const cb = await this.getComplianceBalance(shipId, year);
    if (!cb) throw new Error(`Compliance balance not found for ship ${shipId} in year ${year}`);
    return cb;
  }
}

export class PostgresBankingRepository implements BankingRepository {
  async getBankRecords(shipId: string, year: number): Promise<BankRecord[]> {
    const records = await prisma.bankRecord.findMany({
      where: { shipId, year }
    });

    return records.map(record => ({
      id: record.id,
      shipId: record.shipId,
      year: record.year,
      amount: record.amount,
      type: record.type as 'BANK' | 'APPLY',
      createdAt: record.createdAt
    }));
  }

  async bankSurplus(shipId: string, year: number, amount: number): Promise<BankRecord> {
    const record = await prisma.bankRecord.create({
      data: {
        shipId,
        year,
        amount,
        type: 'BANK'
      }
    });

    return {
      id: record.id,
      shipId: record.shipId,
      year: record.year,
      amount: record.amount,
      type: record.type as 'BANK' | 'APPLY',
      createdAt: record.createdAt
    };
  }

  async applyBanked(shipId: string, year: number, amount: number): Promise<BankRecord> {
    const record = await prisma.bankRecord.create({
      data: {
        shipId,
        year,
        amount: -amount, // Negative for application
        type: 'APPLY'
      }
    });

    return {
      id: record.id,
      shipId: record.shipId,
      year: record.year,
      amount: record.amount,
      type: record.type as 'BANK' | 'APPLY',
      createdAt: record.createdAt
    };
  }

  async getAvailableBank(shipId: string, year: number): Promise<number> {
    const result = await prisma.bankRecord.aggregate({
      where: { shipId, year },
      _sum: { amount: true }
    });

    return result._sum.amount || 0;
  }
}