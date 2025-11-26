import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getAllCuttingOrders, createCuttingOrder, addCuttingOutput } from '../../controllers/cutting.controller';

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

describe('Module 8: Cutting Department', () => {
  let adminUser: any;
  let article: any;
  let variant: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.CUTTING_SUPERVISOR],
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
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Cutting Order', () => {
    it('should create cutting order successfully', async () => {
      const req = mockRequest({
        body: {
          articleId: article.id,
          orderNumber: `CO-${Date.now()}`,
          fabricIssuedKg: 500,
          cuttingDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createCuttingOrder(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Cutting order created successfully',
        })
      );

      const order = await prisma.cuttingOrder.findFirst({
        where: { articleId: article.id },
      });

      expect(order).toBeTruthy();
      expect(order?.fabricIssuedKg.toNumber()).toBe(500);
    });
  });

  describe('Add Cutting Output', () => {
    let order: any;

    beforeEach(async () => {
      order = await prisma.cuttingOrder.create({
        data: {
          articleId: article.id,
          orderNumber: `CO-${Date.now()}`,
          fabricIssuedKg: 500,
          cuttingDate: new Date(),
        },
      });
    });

    it('should add cutting output successfully', async () => {
      const req = mockRequest({
        params: { id: order.id },
        body: {
          articleVariantId: variant.id,
          totalPieces: 100,
          rejectedPieces: 5,
          fabricConsumedKg: 480,
          completedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await addCuttingOutput(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      
      const output = await prisma.cuttingOutput.findFirst({
        where: { cuttingOrderId: order.id },
      });

      expect(output).toBeTruthy();
      expect(output?.acceptedPieces).toBe(95);
      expect(output?.totalPieces).toBe(100);
    });

    it('should update article variant stock', async () => {
      const req = mockRequest({
        params: { id: order.id },
        body: {
          articleVariantId: variant.id,
          totalPieces: 100,
          rejectedPieces: 5,
          fabricConsumedKg: 480,
          completedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await addCuttingOutput(req as any, res);

      const updatedVariant = await prisma.articleVariant.findUnique({
        where: { id: variant.id },
      });

      expect(updatedVariant?.stockQty).toBe(95);
      expect(updatedVariant?.producedQty).toBe(100);
      expect(updatedVariant?.rejectedQty).toBe(5);
    });
  });

  describe('Get All Cutting Orders', () => {
    beforeEach(async () => {
      await prisma.cuttingOrder.create({
        data: {
          articleId: article.id,
          orderNumber: `CO-${Date.now()}`,
          fabricIssuedKg: 500,
          cuttingDate: new Date(),
        },
      });
    });

    it('should return all cutting orders', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllCuttingOrders(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            cuttingOrders: expect.any(Array),
          }),
        })
      );
    });
  });
});

