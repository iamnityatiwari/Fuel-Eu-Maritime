import { Route, ComplianceBalance, Pool } from '../domain/entities';

export interface RouteRepository {
  findAll(): Promise<Route[]>;
  findByShipAndYear(shipId: string, year: number): Promise<Route | null>;
  setBaseline(routeId: string): Promise<void>;
  getComparison(): Promise<{ baseline: Route; others: Route[] }>;
}

export interface ComplianceRepository {
  getCB(shipId: string, year: number): Promise<ComplianceBalance | null>;
  saveCB(cb: ComplianceBalance): Promise<void>;
}

export interface BankingRepository {
  bankSurplus(shipId: string, year: number, amount: number): Promise<void>;
  applyBanked(shipId: string, year: number, amount: number): Promise<void>;
  getBankedSurplus(shipId: string, year: number): Promise<number>;
}

export interface PoolRepository {
  createPool(year: number, members: { shipId: string; cbBefore: number; cbAfter: number }[]): Promise<Pool>;
  getPools(year: number): Promise<Pool[]>;
}