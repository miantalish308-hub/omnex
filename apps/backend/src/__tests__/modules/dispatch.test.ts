import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllDispatches, createDispatch, updateDispatch } from '../../controllers/dispatch.controller';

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

describe('Module 12: Dispatch Management', () => {
  let adminUser: any;
  let customer: any;
  let salesOrder: any;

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

    salesOrder = await prisma.salesOrder.create({
      data: {
        customerId: customer.id,
        orderNumber: `SO-${Date.now()}`,
        orderDate: new Date(),
        totalAmount: 10000,
        netAmount: 10000,
        status: 'CONFIRMED',
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Dispatch', () => {
    it('should create dispatch successfully', async () => {
      const req = mockRequest({
        body: {
          salesOrderId: salesOrder.id,
          dispatchNumber: `DP-${Date.now()}`,
          dispatchDate: new Date().toISOString(),
          vehicleNumber: 'MH-12-AB-1234',
          driverName: 'John Doe',
          driverPhone: '+91-9876543210',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createDispatch(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Dispatch created successfully',
        })
      );

      const dispatch = await prisma.dispatch.findFirst({
        where: { salesOrderId: salesOrder.id },
      });

      expect(dispatch).toBeTruthy();
      expect(dispatch?.status).toBe('DISPATCHED');
    });

    it('should update sales order status to DISPATCHED', async () => {
      const req = mockRequest({
        body: {
          salesOrderId: salesOrder.id,
          dispatchNumber: `DP-${Date.now()}`,
          dispatchDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createDispatch(req as any, res);

      const updatedOrder = await prisma.salesOrder.findUnique({
        where: { id: salesOrder.id },
      });

      expect(updatedOrder?.status).toBe('DISPATCHED');
    });
  });

  describe('Update Dispatch', () => {
    let dispatch: any;

    beforeEach(async () => {
      dispatch = await prisma.dispatch.create({
        data: {
          salesOrderId: salesOrder.id,
          dispatchNumber: `DP-${Date.now()}`,
          dispatchDate: new Date(),
          status: 'DISPATCHED',
        },
      });
    });

    it('should update dispatch status', async () => {
      const req = mockRequest({
        params: { id: dispatch.id },
        body: {
          status: 'DELIVERED',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateDispatch(req as any, res);

      const updated = await prisma.dispatch.findUnique({
        where: { id: dispatch.id },
      });

      expect(updated?.status).toBe('DELIVERED');
    });

    it('should update sales order to DELIVERED when dispatch is delivered', async () => {
      const req = mockRequest({
        params: { id: dispatch.id },
        body: {
          status: 'DELIVERED',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateDispatch(req as any, res);

      const updatedOrder = await prisma.salesOrder.findUnique({
        where: { id: salesOrder.id },
      });

      expect(updatedOrder?.status).toBe('DELIVERED');
    });
  });

  describe('Get All Dispatches', () => {
    beforeEach(async () => {
      await prisma.dispatch.create({
        data: {
          salesOrderId: salesOrder.id,
          dispatchNumber: `DP-${Date.now()}`,
          dispatchDate: new Date(),
          status: 'DISPATCHED',
        },
      });
    });

    it('should return all dispatches', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllDispatches(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            dispatches: expect.any(Array),
          }),
        })
      );
    });
  });
});

