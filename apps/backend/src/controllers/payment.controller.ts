import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const paymentSchema = z.object({
  entityId: z.string().uuid(),
  paymentType: z.enum(['RECEIVED', 'MADE']),
  paymentMode: z.enum(['CASH', 'BANK', 'CHEQUE', 'UPI', 'CARD']),
  amount: z.number().positive(),
  paymentDate: z.string().transform(str => new Date(str)),
  billNumber: z.string().optional(),
  billDocument: z.string().optional(),
  reference: z.string().optional(),
  description: z.string().optional(),
  bankName: z.string().optional(),
  transactionId: z.string().optional(),
});

export const getAllPayments = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { entityId, paymentType, paymentMode } = req.query;

  const where: any = {};
  if (entityId) where.entityId = entityId;
  if (paymentType) where.paymentType = paymentType;
  if (paymentMode) where.paymentMode = paymentMode;

  const payments = await prisma.payment.findMany({
    where,
    include: {
      entity: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      cheque: true,
    },
    orderBy: { paymentDate: 'desc' },
  });

  res.json({
    success: true,
    data: { payments, total: payments.length },
  });
});

export const createPayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = paymentSchema.parse(req.body);

  const payment = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        ...data,
        amount: new Decimal(data.amount),
      },
    });

    // Update entity ledger
    const entity = await tx.entity.findUnique({
      where: { id: data.entityId },
    });

    if (entity) {
      const currentBalance = parseFloat(entity.currentBalance.toString());
      const debitAmount = data.paymentType === 'MADE' ? 0 : data.amount;
      const creditAmount = data.paymentType === 'MADE' ? data.amount : 0;
      const newBalance = currentBalance + debitAmount - creditAmount;

      await tx.entity.update({
        where: { id: data.entityId },
        data: { currentBalance: new Decimal(newBalance) },
      });

      await tx.ledgerEntry.create({
        data: {
          entityId: data.entityId,
          entryType: data.paymentType === 'RECEIVED' ? 'PAYMENT_RECEIVED' : 'PAYMENT_MADE',
          debitAmount: new Decimal(debitAmount),
          creditAmount: new Decimal(creditAmount),
          balanceAfter: new Decimal(newBalance),
          reference: data.reference || payment.id,
          description: data.description || `Payment ${data.paymentType.toLowerCase()}`,
          entryDate: data.paymentDate,
          createdBy: req.user!.id,
        },
      });
    }

    return payment;
  });

  res.status(201).json({
    success: true,
    message: 'Payment created successfully',
    data: { payment },
  });
});

