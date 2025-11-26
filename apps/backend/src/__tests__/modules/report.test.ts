import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getYarnReport, getWastageReport, getSalesReport, getFabricReport, getCuttingReport, getLedgerReport } from '../../controllers/report.controller';

const mockRequest = (overrides?: any) => ({
  params: {},
  query: {},
  user: null,
  ...overrides,
});

const mockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Module 18: Reports', () => {
  let adminUser: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.ADMIN],
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Yarn Report', () => {
    beforeEach(async () => {
      const vendor = await createTestEntity({
        name: 'Test Vendor',
        type: 'VENDOR',
      });

      await prisma.yarnPurchase.create({
        data: {
          vendorId: vendor.id,
          billNumber: 'BILL-001',
          lotNumber: 'LOT-001',
          yarnType: 'COTTON',
          weightKg: 1000,
          ratePerKg: 250,
          purchaseDate: new Date(),
          totalAmount: 250000,
          status: 'RECEIVED',
        },
      });
    });

    it('should generate yarn purchase report', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getYarnReport(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            purchases: expect.any(Array),
            summary: expect.objectContaining({
              totalPurchases: expect.any(Number),
              totalAmount: expect.any(Number),
              totalKg: expect.any(Number),
            }),
          }),
        })
      );
    });

    it('should filter by date range', async () => {
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
      const endDate = new Date();

      const req = mockRequest({
        query: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getYarnReport(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      expect(responseData.data.purchases).toBeTruthy();
    });
  });

  describe('Wastage Report', () => {
    it('should generate wastage report', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getWastageReport(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            knittingWastage: expect.any(Array),
            dyeingWastage: expect.any(Array),
            summary: expect.any(Object),
          }),
        })
      );
    });
  });

  describe('Sales Report', () => {
    beforeEach(async () => {
      const customer = await createTestEntity({
        name: 'Test Customer',
        type: 'CUSTOMER',
      });

      await prisma.salesOrder.create({
        data: {
          customerId: customer.id,
          orderNumber: 'SO-001',
          orderDate: new Date(),
          totalAmount: 10000,
          netAmount: 10000,
          status: 'CONFIRMED',
        },
      });
    });

    it('should generate sales report', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getSalesReport(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            orders: expect.any(Array),
            summary: expect.any(Object),
          }),
        })
      );
    });
  });

  describe('Fabric Report', () => {
    it('should generate fabric report', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getFabricReport(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            fabricStock: expect.any(Array),
            summary: expect.any(Object),
          }),
        })
      );
    });
  });

  describe('Cutting Report', () => {
    it('should generate cutting report', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getCuttingReport(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            cuttingOrders: expect.any(Array),
            summary: expect.any(Object),
          }),
        })
      );
    });
  });

  describe('Ledger Report', () => {
    it('should generate ledger report', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getLedgerReport(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            ledgerEntries: expect.any(Array),
            summary: expect.any(Object),
          }),
        })
      );
    });
  });
});

