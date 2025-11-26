import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const bundlingBatchSchema = z.object({
  articleId: z.string().uuid(),
  batchNumber: z.string(),
  bundlingDate: z.string().transform(str => new Date(str)),
  notes: z.string().optional(),
});

const bundlingItemSchema = z.object({
  articleVariantId: z.string().uuid(),
  piecesSent: z.number().int().positive(),
  piecesReceived: z.number().int().min(0),
  finalRejects: z.number().int().min(0),
  completedDate: z.string().transform(str => new Date(str)).optional(),
  notes: z.string().optional(),
});

export const getAllBundlingBatches = asyncHandler(async (req: AuthRequest, res: Response) => {
  const bundlingBatches = await prisma.bundlingBatch.findMany({
    include: {
      article: true,
      bundlingItems: {
        include: {
          articleVariant: true,
        },
      },
    },
    orderBy: { bundlingDate: 'desc' },
  });

  res.json({
    success: true,
    data: { bundlingBatches, total: bundlingBatches.length },
  });
});

export const createBundlingBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = bundlingBatchSchema.parse(req.body);

  const bundlingBatch = await prisma.bundlingBatch.create({
    data,
    include: {
      article: true,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Bundling batch created successfully',
    data: { bundlingBatch },
  });
});

export const addBundlingItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = bundlingItemSchema.parse(req.body);

  const readyPieces = data.piecesReceived - data.finalRejects;

  const bundlingItem = await prisma.bundlingItem.create({
    data: {
      bundlingBatchId: id,
      ...data,
      readyPieces,
    },
    include: {
      articleVariant: true,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Bundling item added successfully',
    data: { bundlingItem },
  });
});

