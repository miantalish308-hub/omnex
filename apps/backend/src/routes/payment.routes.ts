import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllPayments, createPayment } from '../controllers/payment.controller';

const router = Router();
router.use(authenticate);

router.get('/', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), getAllPayments);
router.post('/', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), createPayment);

export default router;

