import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const salesOrderItemSchema = z.object({
  articleVariantId: z.string().uuid(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().positive(),
});

const salesOrderSchema = z.object({
  customerId: z.string().uuid(),
  orderNumber: z.string(),
  orderDate: z.string().transform(str => new Date(str)),
  discountAmount: z.number().min(0).optional().default(0),
  items: z.array(salesOrderItemSchema).min(1),
  notes: z.string().optional(),
});

export const getAllSalesOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status, customerId } = req.query;

  const where: any = {};
  if (status) where.status = status;
  if (customerId) where.customerId = customerId;

  const salesOrders = await prisma.salesOrder.findMany({
    where,
    include: {
      customer: {
        select: {
          id: true,
          name: true,
        },
      },
      salesOrderItems: {
        include: {
          articleVariant: {
            include: {
              article: true,
            },
          },
        },
      },
      dispatch: true,
    },
    orderBy: { orderDate: 'desc' },
  });

  res.json({
    success: true,
    data: { salesOrders, total: salesOrders.length },
  });
});

export const getSalesOrderById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const salesOrder = await prisma.salesOrder.findUnique({
    where: { id },
    include: {
      customer: true,
      salesOrderItems: {
        include: {
          articleVariant: {
            include: {
              article: true,
            },
          },
        },
      },
      dispatch: true,
    },
  });

  if (!salesOrder) throw new AppError('Sales order not found', 404);

  res.json({
    success: true,
    data: { salesOrder },
  });
});

export const createSalesOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = salesOrderSchema.parse(req.body);

  const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const netAmount = totalAmount - (data.discountAmount || 0);

  const salesOrder = await prisma.$transaction(async (tx) => {
    // Create sales order
    const order = await tx.salesOrder.create({
      data: {
        customerId: data.customerId,
        orderNumber: data.orderNumber,
        orderDate: data.orderDate,
        totalAmount: new Decimal(totalAmount),
        discountAmount: new Decimal(data.discountAmount || 0),
        netAmount: new Decimal(netAmount),
        notes: data.notes,
      },
    });

    // Create sales order items
    for (const item of data.items) {
      const totalPrice = item.quantity * item.unitPrice;

      await tx.salesOrderItem.create({
        data: {
          salesOrderId: order.id,
          articleVariantId: item.articleVariantId,
          quantity: item.quantity,
          unitPrice: new Decimal(item.unitPrice),
          totalPrice: new Decimal(totalPrice),
        },
      });

      // Update article variant stock
      await tx.articleVariant.update({
        where: { id: item.articleVariantId },
        data: {
          stockQty: { decrement: item.quantity },
          soldQty: { increment: item.quantity },
        },
      });

      // Create stock movement
      const variant = await tx.articleVariant.findUnique({
        where: { id: item.articleVariantId },
      });

      await tx.stockMovement.create({
        data: {
          articleVariantId: item.articleVariantId,
          movementType: 'SALE',
          quantity: -item.quantity,
          balanceAfter: variant!.stockQty - item.quantity,
          reference: order.orderNumber,
          notes: `Sale - Order ${order.orderNumber}`,
        },
      });
    }

    // Update customer ledger
    const customer = await tx.entity.findUnique({
      where: { id: data.customerId },
    });

    if (customer) {
      const newBalance = parseFloat(customer.currentBalance.toString()) - netAmount;

      await tx.entity.update({
        where: { id: data.customerId },
        data: { currentBalance: new Decimal(newBalance) },
      });

      await tx.ledgerEntry.create({
        data: {
          entityId: data.customerId,
          entryType: 'SALE',
          debitAmount: 0,
          creditAmount: new Decimal(netAmount),
          balanceAfter: new Decimal(newBalance),
          reference: order.orderNumber,
          description: `Sales order ${order.orderNumber}`,
          entryDate: data.orderDate,
          createdBy: req.user!.id,
        },
      });
    }

    return order;
  });

  res.status(201).json({
    success: true,
    message: 'Sales order created successfully',
    data: { salesOrder },
  });
});

export const updateSalesOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { status, paymentStatus } = req.body;

  const salesOrder = await prisma.salesOrder.update({
    where: { id },
    data: {
      ...(status && { status }),
      ...(paymentStatus && { paymentStatus }),
    },
    include: {
      customer: true,
      salesOrderItems: true,
    },
  });

  res.json({
    success: true,
    message: 'Sales order updated successfully',
    data: { salesOrder },
  });
});

