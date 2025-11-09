import express from 'express';
import cors from 'cors';
import { createRouter } from './routes';
import { RouteService, ComplianceService, BankingService, PoolingService } from '../../../../core/application/services';
import { 
  PostgresRouteRepository, 
  PostgresComplianceRepository, 
  PostgresBankingRepository 
} from '../../../outbound/postgres/repositories';

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Initialize repositories
  const routeRepository = new PostgresRouteRepository();
  const complianceRepository = new PostgresComplianceRepository();
  const bankingRepository = new PostgresBankingRepository();

  // Initialize services
  const routeService = new RouteService(routeRepository);
  const complianceService = new ComplianceService(complianceRepository, routeRepository);
  const bankingService = new BankingService(bankingRepository, complianceRepository);
  const poolingService = new PoolingService({} as any); // Simplified for demo

  // Setup routes
  const apiRouter = createRouter(routeService, complianceService, bankingService, poolingService);
  app.use('/', apiRouter);

  // Health check
  app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
  });

  return app;
}