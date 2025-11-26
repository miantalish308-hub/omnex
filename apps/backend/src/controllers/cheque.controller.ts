import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const chequeSchema = z.object({
  paymentId: z.string().uuid(),
  entityId: z.string().uuid(),
  chequeNumber: z.string(),
  bankName: z.string(),
  chequeDate: z.string().transform(str => new Date(str)),
  amount: z.number().positive(),
  notes: z.string().optional(),
});

const updateChequeStatusSchema = z.object({
  status: z.enum(['PENDING', 'CLEARED', 'RETURNED', 'CANCELLED']),
  clearedDate: z.string().transform(str => new Date(str)).optional(),
  notes: z.string().optional(),
});

export const getAllCheques = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status, entityId } = req.query;

  const where: any = {};
  if (status) where.status = status;
  if (entityId) where.entityId = entityId;

  const cheques = await prisma.cheque.findMany({
    where,
    include: {
      entity: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      payment: true,
    },
    orderBy: { chequeDate: 'desc' },
  });

  res.json({
    success: true,
    data: { cheques, total: cheques.length },
  });
});

export const createCheque = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = chequeSchema.parse(req.body);

  const cheque = await prisma.cheque.create({
    data: {
      ...data,
      amount: new Decimal(data.amount),
    },
    include: {
      entity: true,
      payment: true,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Cheque created successfully',
    data: { cheque },
  });
});

export const updateChequeStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = updateChequeStatusSchema.parse(req.body);

  const cheque = await prisma.cheque.update({
    where: { id },
    data,
    include: {
      entity: true,
      payment: true,
    },
  });

  res.json({
    success: true,
    message: 'Cheque status updated successfully',
    data: { cheque },
  });
});

