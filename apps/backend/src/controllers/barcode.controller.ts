import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const generateBarcodeSchema = z.object({
  articleVariantId: z.string().uuid(),
});

const scanBarcodeSchema = z.object({
  barcode: z.string(),
  action: z.enum(['STOCK_IN', 'STOCK_OUT', 'SALE', 'VERIFY']),
  quantity: z.number().int().positive().optional().default(1),
});

export const generateBarcode = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { articleVariantId } = generateBarcodeSchema.parse(req.body);

  const variant = await prisma.articleVariant.findUnique({
    where: { id: articleVariantId },
    include: {
      article: true,
    },
  });

  if (!variant) throw new AppError('Article variant not found', 404);

  res.json({
    success: true,
    data: {
      variant: {
        id: variant.id,
        sku: variant.sku,
        barcode: variant.barcode,
        article: variant.article.articleName,
        color: variant.colorName,
        size: variant.sizeName,
      },
    },
  });
});

export const scanBarcode = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { barcode, action, quantity } = scanBarcodeSchema.parse(req.body);

  const variant = await prisma.articleVariant.findUnique({
    where: { barcode },
    include: {
      article: true,
    },
  });

  if (!variant) throw new AppError('Barcode not found', 404);

  // Handle different actions
  if (action === 'VERIFY') {
    return res.json({
      success: true,
      message: 'Barcode verified successfully',
      data: {
        variant: {
          id: variant.id,
          sku: variant.sku,
          article: variant.article.articleName,
          color: variant.colorName,
          size: variant.sizeName,
          currentStock: variant.stockQty,
        },
      },
    });
  }

  // Update stock based on action
  let newStockQty = variant.stockQty;
  let movementType = action;

  if (action === 'STOCK_IN') {
    newStockQty += quantity;
  } else if (action === 'STOCK_OUT' || action === 'SALE') {
    if (variant.stockQty < quantity) {
      throw new AppError('Insufficient stock', 400);
    }
    newStockQty -= quantity;
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedVariant = await tx.articleVariant.update({
      where: { id: variant.id },
      data: {
        stockQty: newStockQty,
        ...(action === 'SALE' && { soldQty: { increment: quantity } }),
      },
    });

    await tx.stockMovement.create({
      data: {
        articleVariantId: variant.id,
        movementType,
        quantity: action === 'STOCK_IN' ? quantity : -quantity,
        balanceAfter: newStockQty,
        scannedBarcode: barcode,
        notes: `Barcode scan - ${action}`,
      },
    });

    return updatedVariant;
  });

  res.json({
    success: true,
    message: `${action} completed successfully`,
    data: {
      variant: {
        id: result.id,
        sku: result.sku,
        article: variant.article.articleName,
        color: result.colorName,
        size: result.sizeName,
        previousStock: variant.stockQty,
        currentStock: result.stockQty,
        quantityChanged: quantity,
      },
    },
  });
});

export const printBarcodes = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { variantIds } = z.object({
    variantIds: z.array(z.string().uuid()).min(1),
  }).parse(req.body);

  const variants = await prisma.articleVariant.findMany({
    where: {
      id: { in: variantIds },
    },
    include: {
      article: true,
    },
  });

  const barcodeData = variants.map(v => ({
    id: v.id,
    sku: v.sku,
    barcode: v.barcode,
    article: v.article.articleName,
    color: v.colorName,
    size: v.sizeName,
  }));

  res.json({
    success: true,
    message: 'Barcode data prepared for printing',
    data: { barcodes: barcodeData },
  });
});

