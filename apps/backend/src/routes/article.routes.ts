import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllArticles, getArticleById, createArticle, createArticleVariant, getArticleSummary } from '../controllers/article.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllArticles);
router.get('/:id', getArticleById);
router.get('/:id/summary', getArticleSummary);
router.post('/', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER), createArticle);
router.post('/:id/variants', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER), createArticleVariant);

export default router;

