import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllPrintingBatches, createPrintingBatch, updatePrintingBatch } from '../controllers/printing.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllPrintingBatches);
router.post('/', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.PRINTING_EMBROIDERY_SUPERVISOR), createPrintingBatch);
router.put('/:id', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.PRINTING_EMBROIDERY_SUPERVISOR), updatePrintingBatch);

export default router;

