import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { generateBarcode, scanBarcode } from '../../controllers/barcode.controller';

const mockRequest = (overrides?: any) => ({
  params: {},
  body: {},
  user: null,
  ...overrides,
});

const mockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Module 19: Barcode & Scanning', () => {
  let adminUser: any;
  let article: any;
  let variant: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.STORE_MANAGER],
    });

    article = await prisma.article.create({
      data: {
        articleNumber: 'ART-001',
        articleName: 'Test T-Shirt',
        category: 'GARMENT',
      },
    });

    variant = await prisma.articleVariant.create({
      data: {
        articleId: article.id,
        colorName: 'BLUE',
        sizeName: 'M',
        barcode: `BC-${Date.now()}`,
        stockQty: 100,
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Generate Barcode', () => {
    it('should return barcode information', async () => {
      const req = mockRequest({
        body: {
          articleVariantId: variant.id,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await generateBarcode(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            variant: expect.objectContaining({
              barcode: variant.barcode,
              article: article.articleName,
              color: variant.colorName,
              size: variant.sizeName,
            }),
          }),
        })
      );
    });

    it('should return 404 for non-existent variant', async () => {
      const req = mockRequest({
        body: {
          articleVariantId: 'non-existent-id',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(generateBarcode(req as any, res)).rejects.toThrow('not found');
    });
  });

  describe('Scan Barcode - Verify', () => {
    it('should verify barcode successfully', async () => {
      const req = mockRequest({
        body: {
          barcode: variant.barcode,
          action: 'VERIFY',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await scanBarcode(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Barcode verified successfully',
          data: expect.objectContaining({
            variant: expect.objectContaining({
              barcode: variant.barcode,
              currentStock: 100,
            }),
          }),
        })
      );
    });
  });

  describe('Scan Barcode - Stock In', () => {
    it('should increase stock on STOCK_IN', async () => {
      const initialStock = variant.stockQty;
      
      const req = mockRequest({
        body: {
          barcode: variant.barcode,
          action: 'STOCK_IN',
          quantity: 10,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await scanBarcode(req as any, res);

      const updatedVariant = await prisma.articleVariant.findUnique({
        where: { id: variant.id },
      });

      expect(updatedVariant?.stockQty).toBe(initialStock + 10);
    });
  });

  describe('Scan Barcode - Stock Out', () => {
    it('should decrease stock on STOCK_OUT', async () => {
      const initialStock = variant.stockQty;
      
      const req = mockRequest({
        body: {
          barcode: variant.barcode,
          action: 'STOCK_OUT',
          quantity: 5,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await scanBarcode(req as any, res);

      const updatedVariant = await prisma.articleVariant.findUnique({
        where: { id: variant.id },
      });

      expect(updatedVariant?.stockQty).toBe(initialStock - 5);
    });

    it('should reject STOCK_OUT with insufficient stock', async () => {
      const req = mockRequest({
        body: {
          barcode: variant.barcode,
          action: 'STOCK_OUT',
          quantity: 1000, // More than available
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(scanBarcode(req as any, res)).rejects.toThrow('Insufficient');
    });
  });

  describe('Scan Barcode - Sale', () => {
    it('should decrease stock on SALE', async () => {
      const initialStock = variant.stockQty;
      
      const req = mockRequest({
        body: {
          barcode: variant.barcode,
          action: 'SALE',
          quantity: 3,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await scanBarcode(req as any, res);

      const updatedVariant = await prisma.articleVariant.findUnique({
        where: { id: variant.id },
      });

      expect(updatedVariant?.stockQty).toBe(initialStock - 3);
    });
  });
});

