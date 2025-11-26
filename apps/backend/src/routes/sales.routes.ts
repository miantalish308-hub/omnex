import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllSalesOrders, getSalesOrderById, createSalesOrder, updateSalesOrder } from '../controllers/sales.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllSalesOrders);
router.get('/:id', getSalesOrderById);
router.post('/', authorize(UserRole.ADMIN, UserRole.SALES_DISPATCH_MANAGER), createSalesOrder);
router.put('/:id', authorize(UserRole.ADMIN, UserRole.SALES_DISPATCH_MANAGER), updateSalesOrder);

export default router;

