import { Router, Request, Response } from 'express';
import { ComplianceService, BankingService, PoolingService } from '../../../core/application/services';
import { RouteRepository, ComplianceRepository, BankingRepository, PoolRepository } from '../../../core/ports/repositories';

const router = Router();

// These would be injected via DI in a real app
let complianceService: ComplianceService;
let bankingService: BankingService;
let poolingService: PoolingService;

export function initRoutes(
  routeRepo: RouteRepository,
  complianceRepo: ComplianceRepository,
  bankingRepo: BankingRepository,
  poolRepo: PoolRepository
) {
  complianceService = new ComplianceService(routeRepo, complianceRepo, bankingRepo, poolRepo);
  bankingService = new BankingService(bankingRepo, complianceRepo);
  poolingService = new PoolingService(poolRepo, complianceRepo);

  return router;
}

// Routes
router.get('/routes', async (req: Request, res: Response) => {
  // Implementation would use routeRepo to get all routes
});

router.post('/routes/:routeId/baseline', async (req: Request, res: Response) => {
  // Implementation would use routeRepo to set baseline
});

router.get('/routes/comparison', async (req: Request, res: Response) => {
  // Implementation would use routeRepo to get comparison
});

router.get('/compliance/cb', async (req: Request, res: Response) => {
  const { shipId, year } = req.query;
  if (!shipId || !year) {
    return res.status(400).json({ error: 'shipId and year are required' });
  }
  try {
    const cb = await complianceService.calculateCB(shipId as string, parseInt(year as string));
    res.json(cb);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/compliance/adjusted-cb', async (req: Request, res: Response) => {
  const { shipId, year } = req.query;
  if (!shipId || !year) {
    return res.status(400).json({ error: 'shipId and year are required' });
  }
  try {
    const cb = await complianceService.getAdjustedCB(shipId as string, parseInt(year as string));
    res.json(cb);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/banking/bank', async (req: Request, res: Response) => {
  const { shipId, year, amount } = req.body;
  try {
    await bankingService.bankSurplus(shipId, year, amount);
    res.json({ message: 'Surplus banked successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/banking/apply', async (req: Request, res: Response) => {
  const { shipId, year, amount } = req.body;
  try {
    await bankingService.applyBanked(shipId, year, amount);
    res.json({ message: 'Banked surplus applied successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/pools', async (req: Request, res: Response) => {
  const { year, memberShipIds } = req.body;
  try {
    const pool = await poolingService.createPool(year, memberShipIds);
    res.json(pool);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;