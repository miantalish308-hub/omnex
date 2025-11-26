import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import JsBarcode from 'jsbarcode';
// import { createCanvas } from 'canvas'; // Optional dependency

const articleSchema = z.object({
  articleNumber: z.string().min(1),
  articleName: z.string().min(1),
  description: z.string().optional(),
  category: z.string().optional(),
  targetQuantity: z.number().optional(),
});

const articleVariantSchema = z.object({
  colorName: z.string(),
  colorCode: z.string().optional(),
  sizeName: z.string(),
});

export const getAllArticles = asyncHandler(async (req: AuthRequest, res: Response) => {
  const articles = await prisma.article.findMany({
    include: {
      articleVariants: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    success: true,
    data: { articles, total: articles.length },
  });
});

export const getArticleById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      articleVariants: true,
      cuttingOrders: {
        include: {
          cuttingOutputs: true,
        },
      },
    },
  });

  if (!article) throw new AppError('Article not found', 404);

  res.json({
    success: true,
    data: { article },
  });
});

export const createArticle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = articleSchema.parse(req.body);

  const article = await prisma.article.create({
    data,
  });

  res.status(201).json({
    success: true,
    message: 'Article created successfully',
    data: { article },
  });
});

export const createArticleVariant = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = articleVariantSchema.parse(req.body);

  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) throw new AppError('Article not found', 404);

  const sku = `${article.articleNumber}-${data.colorName.substring(0, 3).toUpperCase()}-${data.sizeName.toUpperCase()}`;
  const barcode = `${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  const variant = await prisma.articleVariant.create({
    data: {
      articleId: id,
      ...data,
      sku,
      barcode,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Article variant created successfully',
    data: { variant },
  });
});

export const getArticleSummary = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      articleVariants: {
        include: {
          cuttingOutputs: true,
          salesOrderItems: true,
        },
      },
    },
  });

  if (!article) throw new AppError('Article not found', 404);

  const summary = {
    article: {
      id: article.id,
      articleNumber: article.articleNumber,
      articleName: article.articleName,
    },
    variants: article.articleVariants.map(variant => {
      const totalProduced = variant.producedQty;
      const totalRejected = variant.rejectedQty;
      const totalAccepted = totalProduced - totalRejected;
      const totalSold = variant.soldQty;
      const remainingStock = variant.stockQty;

      return {
        id: variant.id,
        sku: variant.sku,
        color: variant.colorName,
        size: variant.sizeName,
        totalProduced,
        totalRejected,
        totalAccepted,
        totalSold,
        remainingStock,
        fabricUsedKg: parseFloat(variant.fabricUsedKg.toString()),
      };
    }),
  };

  res.json({
    success: true,
    data: summary,
  });
});

