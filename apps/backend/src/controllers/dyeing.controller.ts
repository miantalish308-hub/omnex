import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const dyeingProcessSchema = z.object({
  knittingOutputId: z.string().uuid(),
  batchNumber: z.string(),
  colorName: z.string(),
  colorCode: z.string().optional(),
  sentKg: z.number().positive(),
  sentDate: z.string().transform(str => new Date(str)),
  dyeingVendor: z.string().optional(),
  notes: z.string().optional(),
});

const dyeingReceivedSchema = z.object({
  receivedKg: z.number().positive(),
  receivedDate: z.string().transform(str => new Date(str)),
  notes: z.string().optional(),
});

export const getAllDyeingProcesses = asyncHandler(async (req: AuthRequest, res: Response) => {
  const dyeingProcesses = await prisma.dyeingProcess.findMany({
    include: {
      knittingOutput: {
        include: {
          knittingIssuance: true,
        },
      },
      fabricStock: true,
    },
    orderBy: { sentDate: 'desc' },
  });

  res.json({
    success: true,
    data: { dyeingProcesses, total: dyeingProcesses.length },
  });
});

export const createDyeingProcess = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = dyeingProcessSchema.parse(req.body);

  const dyeingProcess = await prisma.dyeingProcess.create({
    data: {
      ...data,
      sentKg: new Decimal(data.sentKg),
    },
    include: {
      knittingOutput: true,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Dyeing process created successfully',
    data: { dyeingProcess },
  });
});

export const updateDyeingReceived = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = dyeingReceivedSchema.parse(req.body);

  const result = await prisma.$transaction(async (tx) => {
    const dyeingProcess = await tx.dyeingProcess.findUnique({ where: { id } });
    if (!dyeingProcess) throw new AppError('Dyeing process not found', 404);

    const sentKg = parseFloat(dyeingProcess.sentKg.toString());
    const wastageKg = sentKg - data.receivedKg;
    const wastagePercent = (wastageKg / sentKg) * 100;

    const updated = await tx.dyeingProcess.update({
      where: { id },
      data: {
        receivedKg: new Decimal(data.receivedKg),
        receivedDate: data.receivedDate,
        wastageKg: new Decimal(wastageKg),
        wastagePercent: new Decimal(wastagePercent),
        status: 'RECEIVED',
        notes: data.notes,
      },
    });

    // Create fabric stock
    const fabricStock = await tx.fabricStock.create({
      data: {
        dyeingProcessId: id,
        lotNumber: `LOT-${Date.now()}`,
        fabricType: dyeingProcess.batchNumber,
        colorName: dyeingProcess.colorName,
        colorCode: dyeingProcess.colorCode,
        gsm: 180, // Default GSM, should be configurable
        totalKg: new Decimal(data.receivedKg),
        remainingKg: new Decimal(data.receivedKg),
      },
    });

    return { dyeingProcess: updated, fabricStock };
  });

  res.json({
    success: true,
    message: 'Dyeing received successfully',
    data: result,
  });
});

