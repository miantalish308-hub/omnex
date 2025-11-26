import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllCheques, createCheque, updateChequeStatus } from '../controllers/cheque.controller';

const router = Router();
router.use(authenticate);

router.get('/', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), getAllCheques);
router.post('/', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), createCheque);
router.patch('/:id/status', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), updateChequeStatus);

export default router;

