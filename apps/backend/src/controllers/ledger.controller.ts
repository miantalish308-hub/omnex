import { Response } from 'express';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../utils/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const ledgerEntrySchema = z.object({
  entityId: z.string().uuid(),
  entryType: z.enum([
    'YARN_PURCHASE',
    'SALE',
    'PAYMENT_RECEIVED',
    'PAYMENT_MADE',
    'FABRIC_ISSUE',
    'CASH_RECEIPT',
    'CASH_PAYMENT',
    'BANK_RECEIPT',
    'BANK_PAYMENT',
    'CHEQUE_PAYMENT',
    'SHIPMENT_INVOICE',
    'ADJUSTMENT',
    'OPENING_BALANCE',
  ]),
  debitAmount: z.number().min(0).default(0),
  creditAmount: z.number().min(0).default(0),
  reference: z.string().optional(),
  description: z.string(),
  entryDate: z.string().transform(str => new Date(str)),
});

export const getAllLedgerEntries = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { entityId, entryType, startDate, endDate } = req.query;

  const where: any = {};
  if (entityId) where.entityId = entityId;
  if (entryType) where.entryType = entryType;
  if (startDate || endDate) {
    where.entryDate = {};
    if (startDate) where.entryDate.gte = new Date(startDate as string);
    if (endDate) where.entryDate.lte = new Date(endDate as string);
  }

  const ledgerEntries = await prisma.ledgerEntry.findMany({
    where,
    include: {
      entity: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      creator: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
    orderBy: { entryDate: 'desc' },
  });

  res.json({
    success: true,
    data: { ledgerEntries, total: ledgerEntries.length },
  });
});

export const createLedgerEntry = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = ledgerEntrySchema.parse(req.body);

  const ledgerEntry = await prisma.$transaction(async (tx) => {
    const entity = await tx.entity.findUnique({
      where: { id: data.entityId },
    });

    if (!entity) throw new Error('Entity not found');

    const currentBalance = parseFloat(entity.currentBalance.toString());
    const debitAmount = data.debitAmount || 0;
    const creditAmount = data.creditAmount || 0;
    const balanceAfter = currentBalance + debitAmount - creditAmount;

    const entry = await tx.ledgerEntry.create({
      data: {
        ...data,
        debitAmount: new Decimal(debitAmount),
        creditAmount: new Decimal(creditAmount),
        balanceAfter: new Decimal(balanceAfter),
        createdBy: req.user!.id,
      },
    });

    await tx.entity.update({
      where: { id: data.entityId },
      data: { currentBalance: new Decimal(balanceAfter) },
    });

    return entry;
  });

  res.status(201).json({
    success: true,
    message: 'Ledger entry created successfully',
    data: { ledgerEntry },
  });
});

// Get ledger entries for a specific entity (Customer/Vendor Ledger)
export const getEntityLedger = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { entityId } = req.params;
  const { startDate, endDate } = req.query;

  // Verify entity exists
  const entity = await prisma.entity.findUnique({
    where: { id: entityId },
  });

  if (!entity) {
    return res.status(404).json({
      success: false,
      message: 'Entity not found',
    });
  }

  const where: any = { entityId };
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
    orderBy: { entryDate: 'asc' }, // Ascending for bank statement view
  });

  // Calculate opening balance (balance before first entry)
  let openingBalance = parseFloat(entity.currentBalance.toString());
  ledgerEntries.forEach((entry) => {
    const debit = parseFloat(entry.debitAmount.toString());
    const credit = parseFloat(entry.creditAmount.toString());
    openingBalance = openingBalance - debit + credit;
  });

  res.json({
    success: true,
    data: {
      entity: {
        id: entity.id,
        name: entity.name,
        type: entity.type,
        currentBalance: entity.currentBalance,
      },
      openingBalance,
      closingBalance: parseFloat(entity.currentBalance.toString()),
      ledgerEntries,
      total: ledgerEntries.length,
    },
  });
});

// Get article transaction history
export const getArticleLedger = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { articleId } = req.params;
  const { startDate, endDate } = req.query;

  // Verify article exists
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    include: {
      articleVariants: true,
    },
  });

  if (!article) {
    return res.status(404).json({
      success: false,
      message: 'Article not found',
    });
  }

  const variantIds = article.articleVariants.map((v) => v.id);
  const where: any = {};

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate as string);
    if (endDate) where.createdAt.lte = new Date(endDate as string);
  }

  // Get all transactions involving this article
  const [
    cuttingOrders,
    printingBatches,
    bundlingBatches,
    salesOrders,
  ] = await Promise.all([
    // Cutting orders
    prisma.cuttingOrder.findMany({
      where: {
        articleId,
        ...where,
      },
      include: {
        article: {
          select: { articleNumber: true, articleName: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    // Printing batches
    prisma.printingBatch.findMany({
      where: {
        articleId,
        ...where,
      },
      include: {
        article: {
          select: { articleNumber: true, articleName: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    // Bundling batches
    prisma.bundlingBatch.findMany({
      where: {
        articleId,
        ...where,
      },
      include: {
        article: {
          select: { articleNumber: true, articleName: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    // Sales orders with this article
    prisma.salesOrder.findMany({
      where: {
        items: {
          some: {
            articleVariantId: {
              in: variantIds,
            },
          },
        },
        ...where,
      },
      include: {
        customer: {
          select: { name: true },
        },
        items: {
          where: {
            articleVariantId: {
              in: variantIds,
            },
          },
          include: {
            articleVariant: {
              include: {
                article: {
                  select: { articleNumber: true, articleName: true },
                },
              },
            },
          },
        },
      },
      orderBy: { orderDate: 'asc' },
    }),
  ]);

  // Combine and format transactions
  const transactions: any[] = [];

  cuttingOrders.forEach((order) => {
    transactions.push({
      id: order.id,
      type: 'CUTTING_ORDER',
      date: order.createdAt,
      reference: order.orderNumber,
      description: `Cutting Order - ${order.article?.articleName}`,
      quantity: order.outputPieces,
      status: order.status,
    });
  });

  printingBatches.forEach((batch) => {
    transactions.push({
      id: batch.id,
      type: 'PRINTING_BATCH',
      date: batch.createdAt,
      reference: batch.batchNumber,
      description: `Printing Batch - ${batch.article?.articleName}`,
      quantity: batch.quantityProcessed,
      status: batch.status,
    });
  });

  bundlingBatches.forEach((batch) => {
    transactions.push({
      id: batch.id,
      type: 'BUNDLING_BATCH',
      date: batch.createdAt,
      reference: batch.batchNumber,
      description: `Bundling Batch - ${batch.article?.articleName}`,
      quantity: batch.readyPieces,
      status: batch.status,
    });
  });

  salesOrders.forEach((order) => {
    order.items.forEach((item) => {
      transactions.push({
        id: `${order.id}-${item.id}`,
        type: 'SALE',
        date: order.orderDate,
        reference: order.orderNumber,
        description: `Sale to ${order.customer?.name} - ${item.articleVariant?.article?.articleName}`,
        quantity: item.quantity,
        amount: parseFloat(item.totalAmount.toString()),
        customer: order.customer?.name,
      });
    });
  });

  // Sort by date
  transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  res.json({
    success: true,
    data: {
      article: {
        id: article.id,
        articleNumber: article.articleNumber,
        articleName: article.articleName,
      },
      transactions,
      total: transactions.length,
    },
  });
});

