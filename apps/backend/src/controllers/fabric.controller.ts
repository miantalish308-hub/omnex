import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getAllFabricStock = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { colorName, gsm, status } = req.query;

  const where: any = {};
  if (colorName) where.colorName = { contains: colorName as string, mode: 'insensitive' };
  if (gsm) where.gsm = parseInt(gsm as string);
  if (status) where.status = status;

  const fabricStock = await prisma.fabricStock.findMany({
    where,
    include: {
      dyeingProcess: {
        include: {
          knittingOutput: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    success: true,
    data: { fabricStock, total: fabricStock.length },
  });
});

export const getFabricLedger = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const fabricLedger = await prisma.fabricLedger.findMany({
    where: { fabricStockId: id },
    orderBy: { transactionDate: 'asc' },
  });

  const fabricStock = await prisma.fabricStock.findUnique({
    where: { id },
  });

  res.json({
    success: true,
    data: { fabricStock, ledger: fabricLedger },
  });
});

const fabricIssuanceSchema = z.object({
  fabricStockId: z.string().uuid(),
  issuedTo: z.string(),
  issuedKg: z.number().positive(),
  issuedDate: z.string().transform(str => new Date(str)),
  reference: z.string().optional(),
  notes: z.string().optional(),
});

export const issueFabric = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = fabricIssuanceSchema.parse(req.body);

  const result = await prisma.$transaction(async (tx) => {
    const fabricStock = await tx.fabricStock.findUnique({
      where: { id: data.fabricStockId },
    });

    if (!fabricStock) throw new AppError('Fabric stock not found', 404);

    const remainingKg = parseFloat(fabricStock.remainingKg.toString());
    if (remainingKg < data.issuedKg) {
      throw new AppError('Insufficient fabric stock', 400);
    }

    const newRemainingKg = remainingKg - data.issuedKg;
    const newIssuedKg = parseFloat(fabricStock.issuedKg.toString()) + data.issuedKg;

    const updatedStock = await tx.fabricStock.update({
      where: { id: data.fabricStockId },
      data: {
        issuedKg: new Decimal(newIssuedKg),
        remainingKg: new Decimal(newRemainingKg),
        status: newRemainingKg === 0 ? 'OUT_OF_STOCK' : newRemainingKg < 10 ? 'LOW_STOCK' : 'IN_STOCK',
      },
    });

    const fabricIssuance = await tx.fabricIssuance.create({
      data: {
        ...data,
        issuedKg: new Decimal(data.issuedKg),
      },
    });

    await tx.fabricLedger.create({
      data: {
        fabricStockId: data.fabricStockId,
        transactionType: 'OUT',
        quantity: new Decimal(data.issuedKg),
        balanceAfter: new Decimal(newRemainingKg),
        reference: data.reference,
        notes: data.notes,
        transactionDate: data.issuedDate,
      },
    });

    return { fabricStock: updatedStock, fabricIssuance };
  });

  res.status(201).json({
    success: true,
    message: 'Fabric issued successfully',
    data: result,
  });
});

