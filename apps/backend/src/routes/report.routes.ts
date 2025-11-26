import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import {
  getYarnReport,
  getWastageReport,
  getFabricReport,
  getCuttingReport,
  getPrintingReport,
  getBundlingReport,
  getSalesReport,
  getDispatchReport,
  getLedgerReport,
  getDailyFinancialReport,
} from '../controllers/report.controller';

const router = Router();
router.use(authenticate);

router.get('/yarn', getYarnReport);
router.get('/wastage', getWastageReport);
router.get('/fabric', getFabricReport);
router.get('/cutting', getCuttingReport);
router.get('/printing', getPrintingReport);
router.get('/bundling', getBundlingReport);
router.get('/sales', getSalesReport);
router.get('/dispatch', getDispatchReport);
router.get('/ledger', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), getLedgerReport);
router.get('/daily-financial', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), getDailyFinancialReport);

export default router;

