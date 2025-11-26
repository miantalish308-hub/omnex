import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllBundlingBatches, createBundlingBatch, addBundlingItem } from '../controllers/bundling.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllBundlingBatches);
router.post('/', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER), createBundlingBatch);
router.post('/:id/items', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER), addBundlingItem);

export default router;

