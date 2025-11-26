import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllSalesOrders, getSalesOrderById, createSalesOrder } from '../../controllers/sales.controller';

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

describe('Module 11: Sales Orders', () => {
  let adminUser: any;
  let customer: any;
  let article: any;
  let variant1: any;
  let variant2: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.SALES_DISPATCH_MANAGER],
    });

    customer = await createTestEntity({
      name: 'Test Customer',
      type: 'CUSTOMER',
    });

    article = await prisma.article.create({
      data: {
        articleNumber: 'ART-001',
        articleName: 'Test T-Shirt',
        category: 'GARMENT',
      },
    });

    variant1 = await prisma.articleVariant.create({
      data: {
        articleId: article.id,
        colorName: 'BLUE',
        sizeName: 'M',
        barcode: `BC-${Date.now()}-1`,
      },
    });

    variant2 = await prisma.articleVariant.create({
      data: {
        articleId: article.id,
        colorName: 'RED',
        sizeName: 'L',
        barcode: `BC-${Date.now()}-2`,
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Sales Order', () => {
    it('should create sales order with multiple items', async () => {
      const req = mockRequest({
        body: {
          customerId: customer.id,
          orderNumber: `SO-${Date.now()}`,
          orderDate: new Date().toISOString(),
          discountAmount: 100,
          items: [
            {
              articleVariantId: variant1.id,
              quantity: 10,
              unitPrice: 500,
            },
            {
              articleVariantId: variant2.id,
              quantity: 5,
              unitPrice: 600,
            },
          ],
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createSalesOrder(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Sales order created successfully',
        })
      );

      const order = await prisma.salesOrder.findFirst({
        where: { customerId: customer.id },
        include: { salesOrderItems: true },
      });

      expect(order).toBeTruthy();
      expect(order?.salesOrderItems).toHaveLength(2);
      expect(order?.totalAmount.toNumber()).toBe(8000); // (10*500) + (5*600)
      expect(order?.netAmount.toNumber()).toBe(7900); // 8000 - 100
    });

    it('should calculate totals correctly', async () => {
      const req = mockRequest({
        body: {
          customerId: customer.id,
          orderNumber: `SO-${Date.now()}`,
          orderDate: new Date().toISOString(),
          discountAmount: 200,
          items: [
            {
              articleVariantId: variant1.id,
              quantity: 20,
              unitPrice: 500,
            },
          ],
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createSalesOrder(req as any, res);

      const order = await prisma.salesOrder.findFirst({
        where: { customerId: customer.id },
      });

      expect(order?.totalAmount.toNumber()).toBe(10000);
      expect(order?.netAmount.toNumber()).toBe(9800);
    });
  });

  describe('Get All Sales Orders', () => {
    beforeEach(async () => {
      await prisma.salesOrder.create({
        data: {
          customerId: customer.id,
          orderNumber: `SO-${Date.now()}`,
          orderDate: new Date(),
          totalAmount: 10000,
          netAmount: 10000,
          status: 'PENDING',
        },
      });
    });

    it('should return all sales orders', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllSalesOrders(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            salesOrders: expect.any(Array),
          }),
        })
      );
    });

    it('should filter by status', async () => {
      const req = mockRequest({
        query: { status: 'PENDING' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllSalesOrders(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const orders = responseData.data.salesOrders;
      
      orders.forEach((order: any) => {
        expect(order.status).toBe('PENDING');
      });
    });
  });

  describe('Get Sales Order By ID', () => {
    let order: any;

    beforeEach(async () => {
      order = await prisma.salesOrder.create({
        data: {
          customerId: customer.id,
          orderNumber: `SO-${Date.now()}`,
          orderDate: new Date(),
          totalAmount: 10000,
          netAmount: 10000,
          status: 'PENDING',
        },
      });
    });

    it('should return sales order with items', async () => {
      const req = mockRequest({
        params: { id: order.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getSalesOrderById(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            salesOrder: expect.objectContaining({
              id: order.id,
              salesOrderItems: expect.any(Array),
            }),
          }),
        })
      );
    });
  });
});

