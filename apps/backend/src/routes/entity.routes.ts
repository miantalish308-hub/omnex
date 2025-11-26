import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import {
  getAllEntities,
  getEntityById,
  createEntity,
  updateEntity,
  deleteEntity,
  getEntityLedger,
} from '../controllers/entity.controller';

const router = Router();

router.use(authenticate);

router.get('/', getAllEntities);
router.get('/:id', getEntityById);
router.get('/:id/ledger', getEntityLedger);
router.post('/', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), createEntity);
router.put('/:id', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), updateEntity);
router.delete('/:id', authorize(UserRole.ADMIN), deleteEntity);

export default router;

