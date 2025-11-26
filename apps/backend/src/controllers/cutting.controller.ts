import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const cuttingOrderSchema = z.object({
  articleId: z.string().uuid(),
  orderNumber: z.string(),
  fabricIssuedKg: z.number().positive(),
  cuttingDate: z.string().transform(str => new Date(str)),
  notes: z.string().optional(),
});

const cuttingOutputSchema = z.object({
  articleVariantId: z.string().uuid(),
  totalPieces: z.number().int().positive(),
  rejectedPieces: z.number().int().min(0),
  fabricConsumedKg: z.number().positive(),
  completedDate: z.string().transform(str => new Date(str)),
  notes: z.string().optional(),
});

export const getAllCuttingOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const cuttingOrders = await prisma.cuttingOrder.findMany({
    include: {
      article: true,
      cuttingOutputs: {
        include: {
          articleVariant: true,
        },
      },
    },
    orderBy: { cuttingDate: 'desc' },
  });

  res.json({
    success: true,
    data: { cuttingOrders, total: cuttingOrders.length },
  });
});

export const createCuttingOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = cuttingOrderSchema.parse(req.body);

  const cuttingOrder = await prisma.cuttingOrder.create({
    data: {
      ...data,
      fabricIssuedKg: new Decimal(data.fabricIssuedKg),
    },
    include: {
      article: true,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Cutting order created successfully',
    data: { cuttingOrder },
  });
});

export const addCuttingOutput = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = cuttingOutputSchema.parse(req.body);

  const acceptedPieces = data.totalPieces - data.rejectedPieces;

  const result = await prisma.$transaction(async (tx) => {
    const cuttingOutput = await tx.cuttingOutput.create({
      data: {
        cuttingOrderId: id,
        ...data,
        acceptedPieces,
        fabricConsumedKg: new Decimal(data.fabricConsumedKg),
      },
    });

    // Update article variant
    await tx.articleVariant.update({
      where: { id: data.articleVariantId },
      data: {
        producedQty: { increment: data.totalPieces },
        rejectedQty: { increment: data.rejectedPieces },
        stockQty: { increment: acceptedPieces },
        fabricUsedKg: { increment: data.fabricConsumedKg },
      },
    });

    return cuttingOutput;
  });

  res.status(201).json({
    success: true,
    message: 'Cutting output added successfully',
    data: { cuttingOutput: result },
  });
});

