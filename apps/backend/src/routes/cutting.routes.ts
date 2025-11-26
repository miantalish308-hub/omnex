import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllCuttingOrders, createCuttingOrder, addCuttingOutput } from '../controllers/cutting.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllCuttingOrders);
router.post('/', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.CUTTING_SUPERVISOR), createCuttingOrder);
router.post('/:id/output', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.CUTTING_SUPERVISOR), addCuttingOutput);

export default router;

