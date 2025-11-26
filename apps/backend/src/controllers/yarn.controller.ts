import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const yarnPurchaseSchema = z.object({
  vendorId: z.string().uuid(),
  billNumber: z.string().min(1),
  lotNumber: z.string().min(1),
  yarnType: z.string().min(1),
  weightKg: z.number().positive(),
  ratePerKg: z.number().positive(),
  purchaseDate: z.string().transform(str => new Date(str)),
  receivedDate: z.string().transform(str => new Date(str)).optional(),
  status: z.enum(['ORDERED', 'RECEIVED', 'PARTIAL']).optional(),
  notes: z.string().optional(),
});

export const getAllYarnPurchases = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status, vendorId } = req.query;

  const where: any = {};
  if (status) where.status = status;
  if (vendorId) where.vendorId = vendorId;

  const yarnPurchases = await prisma.yarnPurchase.findMany({
    where,
    include: {
      vendor: {
        select: {
          id: true,
          name: true,
        },
      },
      yarnStock: true,
    },
    orderBy: { purchaseDate: 'desc' },
  });

  res.json({
    success: true,
    data: { yarnPurchases, total: yarnPurchases.length },
  });
});

export const getYarnPurchaseById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const yarnPurchase = await prisma.yarnPurchase.findUnique({
    where: { id },
    include: {
      vendor: true,
      yarnStock: true,
      knittingIssuances: {
        include: {
          knittingOutput: true,
        },
      },
    },
  });

  if (!yarnPurchase) {
    throw new AppError('Yarn purchase not found', 404);
  }

  res.json({
    success: true,
    data: { yarnPurchase },
  });
});

export const createYarnPurchase = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = yarnPurchaseSchema.parse(req.body);

  // Calculate total amount
  const totalAmount = data.weightKg * data.ratePerKg;

  const yarnPurchase = await prisma.$transaction(async (tx) => {
    // Create yarn purchase
    const purchase = await tx.yarnPurchase.create({
      data: {
        ...data,
        totalAmount: new Decimal(totalAmount),
      },
      include: {
        vendor: true,
      },
    });

    // If received, create yarn stock
    if (data.status === 'RECEIVED' || data.receivedDate) {
      await tx.yarnStock.create({
        data: {
          yarnPurchaseId: purchase.id,
          lotNumber: data.lotNumber,
          yarnType: data.yarnType,
          totalWeightKg: new Decimal(data.weightKg),
          remainingKg: new Decimal(data.weightKg),
        },
      });
    }

    // Update vendor ledger
    const vendor = await tx.entity.findUnique({
      where: { id: data.vendorId },
    });

    if (vendor) {
      const newBalance = parseFloat(vendor.currentBalance.toString()) + totalAmount;

      await tx.entity.update({
        where: { id: data.vendorId },
        data: { currentBalance: new Decimal(newBalance) },
      });

      await tx.ledgerEntry.create({
        data: {
          entityId: data.vendorId,
          entryType: 'YARN_PURCHASE',
          debitAmount: new Decimal(totalAmount),
          creditAmount: 0,
          balanceAfter: new Decimal(newBalance),
          reference: purchase.billNumber,
          description: `Yarn purchase - ${data.yarnType} (${data.weightKg} kg)`,
          entryDate: data.purchaseDate,
          createdBy: req.user!.id,
        },
      });
    }

    return purchase;
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'YARN_PURCHASE_CREATED',
      module: 'MATERIAL_PRODUCTION',
      details: { yarnPurchaseId: yarnPurchase.id, lotNumber: yarnPurchase.lotNumber },
      ipAddress: req.ip,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Yarn purchase created successfully',
    data: { yarnPurchase },
  });
});

export const updateYarnPurchase = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = yarnPurchaseSchema.partial().parse(req.body);

  const yarnPurchase = await prisma.yarnPurchase.update({
    where: { id },
    data,
    include: {
      vendor: true,
      yarnStock: true,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'YARN_PURCHASE_UPDATED',
      module: 'MATERIAL_PRODUCTION',
      details: { yarnPurchaseId: id, changes: data },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'Yarn purchase updated successfully',
    data: { yarnPurchase },
  });
});

export const deleteYarnPurchase = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if yarn has been issued
  const issuanceCount = await prisma.knittingIssuance.count({
    where: { yarnPurchaseId: id },
  });

  if (issuanceCount > 0) {
    throw new AppError('Cannot delete yarn purchase with existing issuances', 400);
  }

  await prisma.yarnPurchase.delete({
    where: { id },
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'YARN_PURCHASE_DELETED',
      module: 'MATERIAL_PRODUCTION',
      details: { yarnPurchaseId: id },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'Yarn purchase deleted successfully',
  });
});

export const getYarnStock = asyncHandler(async (req: AuthRequest, res: Response) => {
  const yarnStock = await prisma.yarnStock.findMany({
    where: {
      remainingKg: {
        gt: 0,
      },
    },
    include: {
      yarnPurchase: {
        include: {
          vendor: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    success: true,
    data: { yarnStock, total: yarnStock.length },
  });
});

