import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllPayments, createPayment } from '../../controllers/payment.controller';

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

describe('Module 15: Payments', () => {
  let adminUser: any;
  let customer: any;
  let vendor: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.ACCOUNTS_FINANCE],
    });

    customer = await createTestEntity({
      name: 'Test Customer',
      type: 'CUSTOMER',
    });

    vendor = await createTestEntity({
      name: 'Test Vendor',
      type: 'VENDOR',
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Payment - Received', () => {
    it('should create payment received successfully', async () => {
      const req = mockRequest({
        body: {
          entityId: customer.id,
          paymentType: 'RECEIVED',
          paymentMode: 'CASH',
          amount: 50000,
          paymentDate: new Date().toISOString(),
          reference: 'PAY-REC-001',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createPayment(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Payment created successfully',
        })
      );

      const payment = await prisma.payment.findFirst({
        where: { reference: 'PAY-REC-001' },
      });

      expect(payment).toBeTruthy();
      expect(payment?.paymentType).toBe('RECEIVED');
      expect(payment?.amount.toNumber()).toBe(50000);
    });

    it('should update customer balance for payment received', async () => {
      const initialBalance = customer.currentBalance.toNumber();
      
      const req = mockRequest({
        body: {
          entityId: customer.id,
          paymentType: 'RECEIVED',
          paymentMode: 'CASH',
          amount: 30000,
          paymentDate: new Date().toISOString(),
          reference: 'PAY-REC-002',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createPayment(req as any, res);

      const updatedCustomer = await prisma.entity.findUnique({
        where: { id: customer.id },
      });

      expect(updatedCustomer?.currentBalance.toNumber()).toBe(initialBalance + 30000);
    });
  });

  describe('Create Payment - Made', () => {
    it('should create payment made successfully', async () => {
      const req = mockRequest({
        body: {
          entityId: vendor.id,
          paymentType: 'MADE',
          paymentMode: 'BANK',
          amount: 25000,
          paymentDate: new Date().toISOString(),
          reference: 'PAY-MADE-001',
          bankName: 'HDFC Bank',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createPayment(req as any, res);

      const payment = await prisma.payment.findFirst({
        where: { reference: 'PAY-MADE-001' },
      });

      expect(payment).toBeTruthy();
      expect(payment?.paymentType).toBe('MADE');
    });

    it('should update vendor balance for payment made', async () => {
      const initialBalance = vendor.currentBalance.toNumber();
      
      const req = mockRequest({
        body: {
          entityId: vendor.id,
          paymentType: 'MADE',
          paymentMode: 'BANK',
          amount: 20000,
          paymentDate: new Date().toISOString(),
          reference: 'PAY-MADE-002',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createPayment(req as any, res);

      const updatedVendor = await prisma.entity.findUnique({
        where: { id: vendor.id },
      });

      expect(updatedVendor?.currentBalance.toNumber()).toBe(initialBalance - 20000);
    });
  });

  describe('Get All Payments', () => {
    beforeEach(async () => {
      await prisma.payment.create({
        data: {
          entityId: customer.id,
          paymentType: 'RECEIVED',
          paymentMode: 'CASH',
          amount: 10000,
          paymentDate: new Date(),
          reference: 'PAY-001',
        },
      });
    });

    it('should return all payments', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllPayments(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            payments: expect.any(Array),
          }),
        })
      );
    });

    it('should filter by payment type', async () => {
      const req = mockRequest({
        query: { paymentType: 'RECEIVED' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllPayments(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const payments = responseData.data.payments;
      
      payments.forEach((payment: any) => {
        expect(payment.paymentType).toBe('RECEIVED');
      });
    });
  });
});

