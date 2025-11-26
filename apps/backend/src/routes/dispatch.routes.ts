import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllDispatches, createDispatch, updateDispatch } from '../controllers/dispatch.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllDispatches);
router.post('/', authorize(UserRole.ADMIN, UserRole.SALES_DISPATCH_MANAGER), createDispatch);
router.put('/:id', authorize(UserRole.ADMIN, UserRole.SALES_DISPATCH_MANAGER), updateDispatch);

export default router;

