import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import {
  getAllKnittingIssuances,
  getKnittingIssuanceById,
  createKnittingIssuance,
  updateKnittingOutput,
  getKnittingOutputs,
} from '../controllers/knitting.controller';

const router = Router();

router.use(authenticate);

router.get('/', getAllKnittingIssuances);
router.get('/outputs', getKnittingOutputs);
router.get('/:id', getKnittingIssuanceById);
router.post('/', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.STORE_MANAGER), createKnittingIssuance);
router.put('/:id/output', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER), updateKnittingOutput);

export default router;

