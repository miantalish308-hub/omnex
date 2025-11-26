import { Response } from 'express';
import prisma from '../utils/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getYarnReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  const where: any = {};
  if (startDate || endDate) {
    where.purchaseDate = {};
    if (startDate) where.purchaseDate.gte = new Date(startDate as string);
    if (endDate) where.purchaseDate.lte = new Date(endDate as string);
  }

  const yarnPurchases = await prisma.yarnPurchase.findMany({
    where,
    include: {
      vendor: true,
      yarnStock: true,
    },
    orderBy: { purchaseDate: 'desc' },
  });

  const totalAmount = yarnPurchases.reduce((sum, purchase) => 
    sum + parseFloat(purchase.totalAmount.toString()), 0);
  const totalKg = yarnPurchases.reduce((sum, purchase) => 
    sum + parseFloat(purchase.weightKg.toString()), 0);

  res.json({
    success: true,
    data: {
      purchases: yarnPurchases,
      summary: {
        totalPurchases: yarnPurchases.length,
        totalAmount,
        totalKg,
      },
    },
  });
});

export const getWastageReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const knittingWastage = await prisma.knittingIssuance.findMany({
    where: {
      wastageKg: { not: null },
    },
    select: {
      id: true,
      lotNumber: true,
      issuedKg: true,
      actualOutputKg: true,
      wastageKg: true,
      wastagePercent: true,
      issuedDate: true,
    },
  });

  const dyeingWastage = await prisma.dyeingProcess.findMany({
    where: {
      wastageKg: { not: null },
    },
    select: {
      id: true,
      batchNumber: true,
      sentKg: true,
      receivedKg: true,
      wastageKg: true,
      wastagePercent: true,
      sentDate: true,
    },
  });

  const totalKnittingWastage = knittingWastage.reduce((sum, item) => 
    sum + (item.wastageKg ? parseFloat(item.wastageKg.toString()) : 0), 0);
  const totalDyeingWastage = dyeingWastage.reduce((sum, item) => 
    sum + (item.wastageKg ? parseFloat(item.wastageKg.toString()) : 0), 0);

  res.json({
    success: true,
    data: {
      knittingWastage,
      dyeingWastage,
      summary: {
        totalKnittingWastage,
        totalDyeingWastage,
        totalWastage: totalKnittingWastage + totalDyeingWastage,
      },
    },
  });
});

export const getFabricReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const fabricStock = await prisma.fabricStock.findMany({
    include: {
      fabricLedger: true,
      dyeingProcess: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const totalStock = fabricStock.reduce((sum, item) => 
    sum + parseFloat(item.remainingKg.toString()), 0);

  res.json({
    success: true,
    data: {
      fabricStock,
      summary: {
        totalItems: fabricStock.length,
        totalStock,
      },
    },
  });
});

export const getCuttingReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  const where: any = {};
  if (startDate || endDate) {
    where.cuttingDate = {};
    if (startDate) where.cuttingDate.gte = new Date(startDate as string);
    if (endDate) where.cuttingDate.lte = new Date(endDate as string);
  }

  const cuttingOrders = await prisma.cuttingOrder.findMany({
    where,
    include: {
      article: true,
      cuttingOutputs: {
        include: {
          articleVariant: true,
        },
      },
    },
    orderBy: { cuttingDate: 'desc' },
  });

  res.json({
    success: true,
    data: { cuttingOrders, total: cuttingOrders.length },
  });
});

export const getPrintingReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status } = req.query;

  const where = status ? { status: status as string } : {};

  const printingBatches = await prisma.printingBatch.findMany({
    where,
    include: {
      articleVariant: {
        include: {
          article: true,
        },
      },
    },
    orderBy: { sentDate: 'desc' },
  });

  res.json({
    success: true,
    data: { printingBatches, total: printingBatches.length },
  });
});

export const getBundlingReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const bundlingBatches = await prisma.bundlingBatch.findMany({
    include: {
      article: true,
      bundlingItems: {
        include: {
          articleVariant: true,
        },
      },
    },
    orderBy: { bundlingDate: 'desc' },
  });

  res.json({
    success: true,
    data: { bundlingBatches, total: bundlingBatches.length },
  });
});

export const getSalesReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { startDate, endDate, customerId } = req.query;

  const where: any = {};
  if (customerId) where.customerId = customerId;
  if (startDate || endDate) {
    where.orderDate = {};
    if (startDate) where.orderDate.gte = new Date(startDate as string);
    if (endDate) where.orderDate.lte = new Date(endDate as string);
  }

  const salesOrders = await prisma.salesOrder.findMany({
    where,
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
    },
    orderBy: { orderDate: 'desc' },
  });

  const totalAmount = salesOrders.reduce((sum, order) => 
    sum + parseFloat(order.netAmount.toString()), 0);

  res.json({
    success: true,
    data: {
      salesOrders,
      summary: {
        totalOrders: salesOrders.length,
        totalAmount,
      },
    },
  });
});

export const getDispatchReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  const where: any = {};
  if (startDate || endDate) {
    where.dispatchDate = {};
    if (startDate) where.dispatchDate.gte = new Date(startDate as string);
    if (endDate) where.dispatchDate.lte = new Date(endDate as string);
  }

  const dispatches = await prisma.dispatch.findMany({
    where,
    include: {
      salesOrder: {
        include: {
          customer: true,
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

export const getLedgerReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { entityId, startDate, endDate } = req.query;

  const where: any = {};
  if (entityId) where.entityId = entityId;
  if (startDate || endDate) {
    where.entryDate = {};
    if (startDate) where.entryDate.gte = new Date(startDate as string);
    if (endDate) where.entryDate.lte = new Date(endDate as string);
  }

  const ledgerEntries = await prisma.ledgerEntry.findMany({
    where,
    include: {
      entity: true,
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

export const getDailyFinancialReport = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { date } = req.query;

  const reportDate = date ? new Date(date as string) : new Date();
  reportDate.setHours(0, 0, 0, 0);

  const nextDate = new Date(reportDate);
  nextDate.setDate(nextDate.getDate() + 1);

  // Get all payments for the day
  const payments = await prisma.payment.findMany({
    where: {
      paymentDate: {
        gte: reportDate,
        lt: nextDate,
      },
    },
    include: {
      entity: true,
      cheque: true,
    },
  });

  const cashReceipts = payments
    .filter(p => p.paymentType === 'RECEIVED' && p.paymentMode === 'CASH')
    .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

  const cashPayments = payments
    .filter(p => p.paymentType === 'MADE' && p.paymentMode === 'CASH')
    .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

  const bankReceipts = payments
    .filter(p => p.paymentType === 'RECEIVED' && p.paymentMode === 'BANK')
    .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

  const bankPayments = payments
    .filter(p => p.paymentType === 'MADE' && p.paymentMode === 'BANK')
    .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

  const chequePayments = payments
    .filter(p => p.paymentMode === 'CHEQUE')
    .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

  const netPlusMinus = (cashReceipts + bankReceipts) - (cashPayments + bankPayments + chequePayments);

  res.json({
    success: true,
    data: {
      reportDate,
      payments,
      summary: {
        cashReceipts,
        cashPayments,
        bankReceipts,
        bankPayments,
        chequePayments,
        netPlusMinus,
      },
    },
  });
});

