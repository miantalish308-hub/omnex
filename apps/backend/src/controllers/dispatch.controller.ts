import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const dispatchSchema = z.object({
  salesOrderId: z.string().uuid(),
  dispatchNumber: z.string(),
  dispatchDate: z.string().transform(str => new Date(str)),
  vehicleNumber: z.string().optional(),
  driverName: z.string().optional(),
  driverPhone: z.string().optional(),
  notes: z.string().optional(),
});

export const getAllDispatches = asyncHandler(async (req: AuthRequest, res: Response) => {
  const dispatches = await prisma.dispatch.findMany({
    include: {
      salesOrder: {
        include: {
          customer: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: { dispatchDate: 'desc' },
  });

  res.json({
    success: true,
    data: { dispatches, total: dispatches.length },
  });
});

export const createDispatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = dispatchSchema.parse(req.body);

  const dispatch = await prisma.$transaction(async (tx) => {
    const dispatch = await tx.dispatch.create({
      data,
      include: {
        salesOrder: true,
      },
    });

    await tx.salesOrder.update({
      where: { id: data.salesOrderId },
      data: { status: 'DISPATCHED' },
    });

    return dispatch;
  });

  res.status(201).json({
    success: true,
    message: 'Dispatch created successfully',
    data: { dispatch },
  });
});

export const updateDispatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  const dispatch = await prisma.dispatch.update({
    where: { id },
    data: { status },
    include: {
      salesOrder: true,
    },
  });

  // Update sales order status if delivered
  if (status === 'DELIVERED') {
    await prisma.salesOrder.update({
      where: { id: dispatch.salesOrderId },
      data: { status: 'DELIVERED' },
    });
  }

  res.json({
    success: true,
    message: 'Dispatch updated successfully',
    data: { dispatch },
  });
});

