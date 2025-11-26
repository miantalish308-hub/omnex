import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const knittingIssuanceSchema = z.object({
  yarnPurchaseId: z.string().uuid(),
  lotNumber: z.string().min(1),
  issuedKg: z.number().positive(),
  issuedDate: z.string().transform(str => new Date(str)),
  expectedOutputKg: z.number().positive().optional(),
  notes: z.string().optional(),
});

const knittingOutputSchema = z.object({
  batchNumber: z.string().min(1),
  fabricType: z.string().min(1),
  receivedKg: z.number().positive(),
  receivedDate: z.string().transform(str => new Date(str)),
  qualityGrade: z.string().optional(),
  notes: z.string().optional(),
});

export const getAllKnittingIssuances = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status } = req.query;

  const where = status ? { status: status as string } : {};

  const knittingIssuances = await prisma.knittingIssuance.findMany({
    where,
    include: {
      yarnPurchase: {
        include: {
          vendor: {
            select: { name: true },
          },
        },
      },
      knittingOutput: true,
    },
    orderBy: { issuedDate: 'desc' },
  });

  res.json({
    success: true,
    data: { knittingIssuances, total: knittingIssuances.length },
  });
});

export const getKnittingIssuanceById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const knittingIssuance = await prisma.knittingIssuance.findUnique({
    where: { id },
    include: {
      yarnPurchase: {
        include: {
          vendor: true,
        },
      },
      knittingOutput: {
        include: {
          dyeingProcess: true,
        },
      },
    },
  });

  if (!knittingIssuance) {
    throw new AppError('Knitting issuance not found', 404);
  }

  res.json({
    success: true,
    data: { knittingIssuance },
  });
});

export const createKnittingIssuance = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = knittingIssuanceSchema.parse(req.body);

  const knittingIssuance = await prisma.$transaction(async (tx) => {
    // Check yarn stock availability
    const yarnStock = await tx.yarnStock.findFirst({
      where: {
        yarnPurchaseId: data.yarnPurchaseId,
        remainingKg: {
          gte: data.issuedKg,
        },
      },
    });

    if (!yarnStock) {
      throw new AppError('Insufficient yarn stock', 400);
    }

    // Create knitting issuance
    const issuance = await tx.knittingIssuance.create({
      data: {
        ...data,
        issuedKg: new Decimal(data.issuedKg),
        expectedOutputKg: data.expectedOutputKg ? new Decimal(data.expectedOutputKg) : null,
      },
      include: {
        yarnPurchase: true,
      },
    });

    // Update yarn stock
    const newRemainingKg = parseFloat(yarnStock.remainingKg.toString()) - data.issuedKg;
    const newIssuedKg = parseFloat(yarnStock.issuedWeightKg.toString()) + data.issuedKg;

    await tx.yarnStock.update({
      where: { id: yarnStock.id },
      data: {
        issuedWeightKg: new Decimal(newIssuedKg),
        remainingKg: new Decimal(newRemainingKg),
      },
    });

    return issuance;
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'KNITTING_ISSUANCE_CREATED',
      module: 'MATERIAL_PRODUCTION',
      details: { issuanceId: knittingIssuance.id, lotNumber: knittingIssuance.lotNumber },
      ipAddress: req.ip,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Knitting issuance created successfully',
    data: { knittingIssuance },
  });
});

export const updateKnittingOutput = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = knittingOutputSchema.parse(req.body);

  const result = await prisma.$transaction(async (tx) => {
    // Get knitting issuance
    const issuance = await tx.knittingIssuance.findUnique({
      where: { id },
    });

    if (!issuance) {
      throw new AppError('Knitting issuance not found', 404);
    }

    // Calculate wastage
    const issuedKg = parseFloat(issuance.issuedKg.toString());
    const wastageKg = issuedKg - data.receivedKg;
    const wastagePercent = (wastageKg / issuedKg) * 100;

    // Update knitting issuance
    const updatedIssuance = await tx.knittingIssuance.update({
      where: { id },
      data: {
        actualOutputKg: new Decimal(data.receivedKg),
        wastageKg: new Decimal(wastageKg),
        wastagePercent: new Decimal(wastagePercent),
        status: 'COMPLETED',
      },
    });

    // Create or update knitting output
    const output = await tx.knittingOutput.upsert({
      where: { knittingIssuanceId: id },
      update: {
        ...data,
        receivedKg: new Decimal(data.receivedKg),
      },
      create: {
        knittingIssuanceId: id,
        ...data,
        receivedKg: new Decimal(data.receivedKg),
      },
    });

    return { issuance: updatedIssuance, output };
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'KNITTING_OUTPUT_UPDATED',
      module: 'MATERIAL_PRODUCTION',
      details: { issuanceId: id, batchNumber: data.batchNumber },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'Knitting output updated successfully',
    data: result,
  });
});

export const getKnittingOutputs = asyncHandler(async (req: AuthRequest, res: Response) => {
  const knittingOutputs = await prisma.knittingOutput.findMany({
    include: {
      knittingIssuance: {
        include: {
          yarnPurchase: true,
        },
      },
      dyeingProcess: true,
    },
    orderBy: { receivedDate: 'desc' },
  });

  res.json({
    success: true,
    data: { knittingOutputs, total: knittingOutputs.length },
  });
});

