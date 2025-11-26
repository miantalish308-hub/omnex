import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllShipments, createShipment } from '../controllers/shipment.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllShipments);
router.post('/', authorize(UserRole.ADMIN, UserRole.SALES_DISPATCH_MANAGER, UserRole.ACCOUNTS_FINANCE), createShipment);

export default router;

