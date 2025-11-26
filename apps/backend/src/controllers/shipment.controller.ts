import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const shipmentSchema = z.object({
  customerId: z.string().uuid(),
  shipmentNumber: z.string(),
  shipmentDate: z.string().transform(str => new Date(str)),
  items: z.array(z.object({
    description: z.string(),
    quantity: z.number(),
    rate: z.number(),
  })),
  rate: z.number().positive(),
  invoiceNumber: z.string(),
  notes: z.string().optional(),
});

export const getAllShipments = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { customerId, status } = req.query;

  const where: any = {};
  if (customerId) where.customerId = customerId;
  if (status) where.status = status;

  const shipments = await prisma.shipment.findMany({
    where,
    include: {
      customer: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: { shipmentDate: 'desc' },
  });

  res.json({
    success: true,
    data: { shipments, total: shipments.length },
  });
});

export const createShipment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = shipmentSchema.parse(req.body);

  const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);

  const shipment = await prisma.$transaction(async (tx) => {
    const shipment = await tx.shipment.create({
      data: {
        customerId: data.customerId,
        shipmentNumber: data.shipmentNumber,
        shipmentDate: data.shipmentDate,
        items: data.items,
        rate: new Decimal(data.rate),
        totalAmount: new Decimal(totalAmount),
        invoiceNumber: data.invoiceNumber,
        notes: data.notes,
      },
    });

    // Update customer ledger
    const customer = await tx.entity.findUnique({
      where: { id: data.customerId },
    });

    if (customer) {
      const newBalance = parseFloat(customer.currentBalance.toString()) - totalAmount;

      await tx.entity.update({
        where: { id: data.customerId },
        data: { currentBalance: new Decimal(newBalance) },
      });

      await tx.ledgerEntry.create({
        data: {
          entityId: data.customerId,
          entryType: 'SHIPMENT_INVOICE',
          debitAmount: 0,
          creditAmount: new Decimal(totalAmount),
          balanceAfter: new Decimal(newBalance),
          reference: data.invoiceNumber,
          description: `Shipment ${data.shipmentNumber}`,
          entryDate: data.shipmentDate,
          createdBy: req.user!.id,
        },
      });
    }

    return shipment;
  });

  res.status(201).json({
    success: true,
    message: 'Shipment created successfully',
    data: { shipment },
  });
});

