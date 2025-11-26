import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllLedgerEntries, createLedgerEntry } from '../../controllers/ledger.controller';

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

describe('Module 14: Finance & Ledger', () => {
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

  describe('Create Ledger Entry - Payment', () => {
    it('should create payment entry successfully', async () => {
      const req = mockRequest({
        body: {
          entryType: 'CASH_PAYMENT',
          entityId: vendor.id,
          amount: 50000,
          paymentMode: 'CASH',
          reference: 'PAY-001',
          description: 'Payment to vendor',
          transactionDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createLedgerEntry(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Ledger entry created successfully',
        })
      );

      const entry = await prisma.ledgerEntry.findFirst({
        where: { reference: 'PAY-001' },
      });

      expect(entry).toBeTruthy();
      expect(entry?.entryType).toBe('CASH_PAYMENT');
      expect(entry?.amount.toNumber()).toBe(50000);
    });
  });

  describe('Create Ledger Entry - Receipt', () => {
    it('should create receipt entry successfully', async () => {
      const req = mockRequest({
        body: {
          entryType: 'CASH_RECEIPT',
          entityId: customer.id,
          amount: 75000,
          paymentMode: 'CASH',
          reference: 'REC-001',
          description: 'Payment from customer',
          transactionDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createLedgerEntry(req as any, res);

      const entry = await prisma.ledgerEntry.findFirst({
        where: { reference: 'REC-001' },
      });

      expect(entry).toBeTruthy();
      expect(entry?.entryType).toBe('CASH_RECEIPT');
    });
  });

  describe('Get All Ledger Entries', () => {
    beforeEach(async () => {
      await prisma.ledgerEntry.create({
        data: {
          entryType: 'CASH_PAYMENT',
          entityId: vendor.id,
          amount: 50000,
          paymentMode: 'CASH',
          reference: 'PAY-002',
          description: 'Test Payment',
          transactionDate: new Date(),
          createdBy: adminUser.id,
        },
      });
    });

    it('should return all ledger entries', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllLedgerEntries(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            ledgerEntries: expect.any(Array),
          }),
        })
      );
    });
  });
});

