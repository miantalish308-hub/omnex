import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllLedgerEntries, createLedgerEntry, getEntityLedger, getArticleLedger } from '../controllers/ledger.controller';

const router = Router();
router.use(authenticate);

router.get('/', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), getAllLedgerEntries);
router.post('/', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), createLedgerEntry);
router.get('/entity/:entityId', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), getEntityLedger);
router.get('/article/:articleId', authorize(UserRole.ADMIN, UserRole.ACCOUNTS_FINANCE), getArticleLedger);

export default router;

