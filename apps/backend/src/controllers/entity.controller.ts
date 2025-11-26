import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const entitySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['CUSTOMER', 'VENDOR', 'BOTH']),
  contactPerson: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  gstNumber: z.string().optional(),
  panNumber: z.string().optional(),
  openingBalance: z.number().optional().default(0),
});

export const getAllEntities = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { type } = req.query;

  const where = type ? { type: type as any } : {};

  const entities = await prisma.entity.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    success: true,
    data: { entities, total: entities.length },
  });
});

export const getEntityById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const entity = await prisma.entity.findUnique({
    where: { id },
  });

  if (!entity) {
    throw new AppError('Entity not found', 404);
  }

  res.json({
    success: true,
    data: { entity },
  });
});

export const createEntity = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = entitySchema.parse(req.body);

  const entity = await prisma.entity.create({
    data: {
      ...data,
      currentBalance: data.openingBalance || 0,
    },
  });

  // Create opening balance ledger entry if not zero
  if (data.openingBalance && data.openingBalance !== 0) {
    await prisma.ledgerEntry.create({
      data: {
        entityId: entity.id,
        entryType: 'OPENING_BALANCE',
        debitAmount: data.openingBalance > 0 ? data.openingBalance : 0,
        creditAmount: data.openingBalance < 0 ? Math.abs(data.openingBalance) : 0,
        balanceAfter: data.openingBalance,
        description: 'Opening balance',
        entryDate: new Date(),
        createdBy: req.user!.id,
      },
    });
  }

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'ENTITY_CREATED',
      module: 'ENTITY_MANAGEMENT',
      details: { entityId: entity.id, name: entity.name },
      ipAddress: req.ip,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Entity created successfully',
    data: { entity },
  });
});

export const updateEntity = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = entitySchema.partial().parse(req.body);

  const entity = await prisma.entity.update({
    where: { id },
    data,
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'ENTITY_UPDATED',
      module: 'ENTITY_MANAGEMENT',
      details: { entityId: id, changes: data },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'Entity updated successfully',
    data: { entity },
  });
});

export const deleteEntity = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Check if entity has transactions
  const ledgerCount = await prisma.ledgerEntry.count({
    where: { entityId: id },
  });

  if (ledgerCount > 0) {
    throw new AppError('Cannot delete entity with existing transactions', 400);
  }

  await prisma.entity.delete({
    where: { id },
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'ENTITY_DELETED',
      module: 'ENTITY_MANAGEMENT',
      details: { entityId: id },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'Entity deleted successfully',
  });
});

export const getEntityLedger = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { startDate, endDate } = req.query;

  const where: any = { entityId: id };

  if (startDate || endDate) {
    where.entryDate = {};
    if (startDate) where.entryDate.gte = new Date(startDate as string);
    if (endDate) where.entryDate.lte = new Date(endDate as string);
  }

  const ledgerEntries = await prisma.ledgerEntry.findMany({
    where,
    include: {
      creator: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
    orderBy: { entryDate: 'asc' },
  });

  const entity = await prisma.entity.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      type: true,
      currentBalance: true,
    },
  });

  res.json({
    success: true,
    data: {
      entity,
      ledger: ledgerEntries,
      total: ledgerEntries.length,
    },
  });
});

