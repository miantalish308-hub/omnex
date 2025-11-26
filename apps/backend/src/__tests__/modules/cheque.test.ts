import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllCheques, createCheque, updateChequeStatus } from '../../controllers/cheque.controller';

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

describe('Module 16: Cheque Management', () => {
  let adminUser: any;
  let customer: any;
  let payment: any;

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

    payment = await prisma.payment.create({
      data: {
        entityId: customer.id,
        paymentType: 'RECEIVED',
        paymentMode: 'CHEQUE',
        amount: 50000,
        paymentDate: new Date(),
        reference: 'PAY-CHEQUE-001',
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Cheque', () => {
    it('should create cheque successfully', async () => {
      const req = mockRequest({
        body: {
          paymentId: payment.id,
          entityId: customer.id,
          chequeNumber: 'CHQ-001',
          bankName: 'HDFC Bank',
          chequeDate: new Date().toISOString(),
          amount: 50000,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createCheque(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Cheque created successfully',
        })
      );

      const cheque = await prisma.cheque.findFirst({
        where: { chequeNumber: 'CHQ-001' },
      });

      expect(cheque).toBeTruthy();
      expect(cheque?.status).toBe('PENDING');
      expect(cheque?.amount.toNumber()).toBe(50000);
    });
  });

  describe('Update Cheque Status', () => {
    let cheque: any;

    beforeEach(async () => {
      cheque = await prisma.cheque.create({
        data: {
          paymentId: payment.id,
          entityId: customer.id,
          chequeNumber: 'CHQ-002',
          bankName: 'HDFC Bank',
          chequeDate: new Date(),
          amount: 50000,
          status: 'PENDING',
        },
      });
    });

    it('should update cheque status to CLEARED', async () => {
      const req = mockRequest({
        params: { id: cheque.id },
        body: {
          status: 'CLEARED',
          clearedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateChequeStatus(req as any, res);

      const updated = await prisma.cheque.findUnique({
        where: { id: cheque.id },
      });

      expect(updated?.status).toBe('CLEARED');
      expect(updated?.clearedDate).toBeTruthy();
    });

    it('should update cheque status to RETURNED', async () => {
      const req = mockRequest({
        params: { id: cheque.id },
        body: {
          status: 'RETURNED',
          notes: 'Insufficient funds',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateChequeStatus(req as any, res);

      const updated = await prisma.cheque.findUnique({
        where: { id: cheque.id },
      });

      expect(updated?.status).toBe('RETURNED');
    });
  });

  describe('Get All Cheques', () => {
    beforeEach(async () => {
      await prisma.cheque.create({
        data: {
          paymentId: payment.id,
          entityId: customer.id,
          chequeNumber: 'CHQ-003',
          bankName: 'HDFC Bank',
          chequeDate: new Date(),
          amount: 50000,
          status: 'PENDING',
        },
      });
    });

    it('should return all cheques', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllCheques(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            cheques: expect.any(Array),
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

      await getAllCheques(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const cheques = responseData.data.cheques;
      
      cheques.forEach((cheque: any) => {
        expect(cheque.status).toBe('PENDING');
      });
    });
  });
});

