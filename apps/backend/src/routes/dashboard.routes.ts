import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getProductionDashboard,
  getInventoryDashboard,
  getFinanceDashboard,
  getOverallStats,
} from '../controllers/dashboard.controller';

const router = Router();
router.use(authenticate);

router.get('/production', getProductionDashboard);
router.get('/inventory', getInventoryDashboard);
router.get('/finance', getFinanceDashboard);
router.get('/stats', getOverallStats);

export default router;

