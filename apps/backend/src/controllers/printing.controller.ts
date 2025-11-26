import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const printingBatchSchema = z.object({
  articleVariantId: z.string().uuid(),
  batchNumber: z.string(),
  processType: z.enum(['PRINTING', 'EMBROIDERY', 'BOTH']),
  piecesSent: z.number().int().positive(),
  vendorName: z.string().optional(),
  sentDate: z.string().transform(str => new Date(str)),
  expectedDate: z.string().transform(str => new Date(str)).optional(),
  notes: z.string().optional(),
});

const updatePrintingBatchSchema = z.object({
  piecesReceived: z.number().int().min(0),
  piecesRejected: z.number().int().min(0),
  receivedDate: z.string().transform(str => new Date(str)),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED']),
  notes: z.string().optional(),
});

export const getAllPrintingBatches = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status } = req.query;

  const where = status ? { status: status as string } : {};

  const printingBatches = await prisma.printingBatch.findMany({
    where,
    include: {
      articleVariant: {
        include: {
          article: true,
        },
      },
    },
    orderBy: { sentDate: 'desc' },
  });

  res.json({
    success: true,
    data: { printingBatches, total: printingBatches.length },
  });
});

export const createPrintingBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = printingBatchSchema.parse(req.body);

  const printingBatch = await prisma.printingBatch.create({
    data: {
      ...data,
      piecesPending: data.piecesSent,
    },
    include: {
      articleVariant: true,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Printing batch created successfully',
    data: { printingBatch },
  });
});

export const updatePrintingBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = updatePrintingBatchSchema.parse(req.body);

  const batch = await prisma.printingBatch.findUnique({ where: { id } });
  if (!batch) throw new AppError('Printing batch not found', 404);

  const piecesPending = batch.piecesSent - data.piecesReceived - data.piecesRejected;

  const printingBatch = await prisma.printingBatch.update({
    where: { id },
    data: {
      ...data,
      piecesPending,
    },
    include: {
      articleVariant: true,
    },
  });

  res.json({
    success: true,
    message: 'Printing batch updated successfully',
    data: { printingBatch },
  });
});

