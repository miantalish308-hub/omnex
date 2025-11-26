import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import {
  getAllYarnPurchases,
  getYarnPurchaseById,
  createYarnPurchase,
  updateYarnPurchase,
  deleteYarnPurchase,
  getYarnStock,
} from '../controllers/yarn.controller';

const router = Router();

router.use(authenticate);

router.get('/', getAllYarnPurchases);
router.get('/stock', getYarnStock);
router.get('/:id', getYarnPurchaseById);
router.post('/', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.STORE_MANAGER), createYarnPurchase);
router.put('/:id', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.STORE_MANAGER), updateYarnPurchase);
router.delete('/:id', authorize(UserRole.ADMIN), deleteYarnPurchase);

export default router;

