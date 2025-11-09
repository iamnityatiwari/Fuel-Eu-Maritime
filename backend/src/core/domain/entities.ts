export interface Route {
  id: string;
  routeId: string;
  vesselType: VesselType;
  fuelType: FuelType;
  year: number;
  ghgIntensity: number; // gCO₂e/MJ
  fuelConsumption: number; // tons
  distance: number; // km
  totalEmissions: number; // tons
  isBaseline: boolean;
}

export interface ComplianceBalance {
  shipId: string;
  year: number;
  cbBefore: number; // gCO₂e
  applied: number;
  cbAfter: number;
}

export interface BankRecord {
  id: string;
  shipId: string;
  year: number;
  amount: number;
  type: 'BANK' | 'APPLY';
  createdAt: Date;
}

export interface Pool {
  id: string;
  year: number;
  createdAt: Date;
  members: PoolMember[];
}

export interface PoolMember {
  poolId: string;
  shipId: string;
  cbBefore: number;
  cbAfter: number;
}

export interface ComparisonResult {
  routeId: string;
  baselineIntensity: number;
  comparisonIntensity: number;
  percentDiff: number;
  compliant: boolean;
}

export type VesselType = 'Container' | 'BulkCarrier' | 'Tanker' | 'RoRo';
export type FuelType = 'HFO' | 'LNG' | 'MGO';

// Constants
export const TARGET_INTENSITY_2025 = 89.3368; // gCO₂e/MJ
export const ENERGY_CONTENT = 41000; // MJ per ton of fuel