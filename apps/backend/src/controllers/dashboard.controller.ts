import { Response } from 'express';
import prisma from '../utils/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getProductionDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  // Yarn stock
  const yarnStock = await prisma.yarnStock.aggregate({
    _sum: {
      remainingKg: true,
    },
  });

  // Fabric stock
  const fabricStock = await prisma.fabricStock.aggregate({
    _sum: {
      remainingKg: true,
    },
  });

  // Wastage
  const knittingWastage = await prisma.knittingIssuance.aggregate({
    _avg: {
      wastagePercent: true,
    },
  });

  const dyeingWastage = await prisma.dyeingProcess.aggregate({
    _avg: {
      wastagePercent: true,
    },
  });

  // Production status
  const cuttingOrders = await prisma.cuttingOrder.count({
    where: { status: 'IN_PROGRESS' },
  });

  const printingBatches = await prisma.printingBatch.groupBy({
    by: ['status'],
    _count: true,
  });

  const bundlingBatches = await prisma.bundlingBatch.count({
    where: { status: 'IN_PROGRESS' },
  });

  res.json({
    success: true,
    data: {
      yarnStock: yarnStock._sum.remainingKg || 0,
      fabricStock: fabricStock._sum.remainingKg || 0,
      avgWastagePercent: {
        knitting: knittingWastage._avg.wastagePercent || 0,
        dyeing: dyeingWastage._avg.wastagePercent || 0,
      },
      productionStatus: {
        cuttingInProgress: cuttingOrders,
        printingStatus: printingBatches,
        bundlingInProgress: bundlingBatches,
      },
    },
  });
});

export const getInventoryDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  // Fabric by color
  const fabricByColor = await prisma.fabricStock.groupBy({
    by: ['colorName'],
    _sum: {
      remainingKg: true,
    },
    _count: true,
  });

  // Fabric by GSM
  const fabricByGSM = await prisma.fabricStock.groupBy({
    by: ['gsm'],
    _sum: {
      remainingKg: true,
    },
    _count: true,
  });

  // Ready garment stock
  const garmentStock = await prisma.articleVariant.aggregate({
    _sum: {
      stockQty: true,
    },
  });

  // Stock by article
  const stockByArticle = await prisma.article.findMany({
    select: {
      id: true,
      articleNumber: true,
      articleName: true,
      articleVariants: {
        select: {
          stockQty: true,
          soldQty: true,
        },
      },
    },
  });

  res.json({
    success: true,
    data: {
      fabricByColor,
      fabricByGSM,
      totalGarmentStock: garmentStock._sum.stockQty || 0,
      stockByArticle,
    },
  });
});

export const getFinanceDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  // Cash/Bank balance
  const bankAccounts = await prisma.bankAccount.findMany({
    where: { isActive: true },
    select: {
      accountName: true,
      currentBalance: true,
    },
  });

  const totalBankBalance = bankAccounts.reduce((sum, account) => 
    sum + parseFloat(account.currentBalance.toString()), 0);

  // Outstanding vendors (positive balance means we owe them)
  const outstandingVendors = await prisma.entity.findMany({
    where: {
      type: { in: ['VENDOR', 'BOTH'] },
      currentBalance: { gt: 0 },
    },
    select: {
      id: true,
      name: true,
      currentBalance: true,
    },
    orderBy: { currentBalance: 'desc' },
    take: 10,
  });

  // Outstanding customers (negative balance means they owe us)
  const outstandingCustomers = await prisma.entity.findMany({
    where: {
      type: { in: ['CUSTOMER', 'BOTH'] },
      currentBalance: { lt: 0 },
    },
    select: {
      id: true,
      name: true,
      currentBalance: true,
    },
    orderBy: { currentBalance: 'asc' },
    take: 10,
  });

  // Pending cheques
  const pendingCheques = await prisma.cheque.count({
    where: { status: 'PENDING' },
  });

  // Recent transactions
  const recentPayments = await prisma.payment.findMany({
    take: 10,
    orderBy: { paymentDate: 'desc' },
    include: {
      entity: {
        select: {
          name: true,
          type: true,
        },
      },
    },
  });

  res.json({
    success: true,
    data: {
      bankAccounts,
      totalBankBalance,
      outstandingVendors,
      outstandingCustomers,
      pendingCheques,
      recentPayments,
    },
  });
});

export const getOverallStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [
    totalArticles,
    totalVariants,
    totalSalesOrders,
    totalDispatches,
    totalEntities,
  ] = await Promise.all([
    prisma.article.count(),
    prisma.articleVariant.count(),
    prisma.salesOrder.count(),
    prisma.dispatch.count(),
    prisma.entity.count(),
  ]);

  res.json({
    success: true,
    data: {
      totalArticles,
      totalVariants,
      totalSalesOrders,
      totalDispatches,
      totalEntities,
    },
  });
});

