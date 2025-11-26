import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllYarnPurchases, getYarnPurchaseById, createYarnPurchase } from '../../controllers/yarn.controller';

const mockRequest = (overrides?: any) => ({
  params: {},
  query: {},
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

describe('Module 3: Yarn Management', () => {
  let adminUser: any;
  let vendor: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.ADMIN],
    });
    vendor = await createTestEntity({
      name: 'Test Yarn Vendor',
      type: 'VENDOR',
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Yarn Purchase', () => {
    it('should create yarn purchase successfully', async () => {
      const req = mockRequest({
        body: {
          vendorId: vendor.id,
          billNumber: 'BILL-001',
          lotNumber: 'LOT-001',
          yarnType: 'COTTON',
          weightKg: 1000,
          ratePerKg: 250,
          purchaseDate: new Date().toISOString(),
          status: 'RECEIVED',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createYarnPurchase(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Yarn purchase created successfully',
        })
      );

      const purchase = await prisma.yarnPurchase.findFirst({
        where: { billNumber: 'BILL-001' },
      });

      expect(purchase).toBeTruthy();
      expect(purchase?.totalAmount.toNumber()).toBe(250000);
    });

    it('should create yarn stock when status is RECEIVED', async () => {
      const req = mockRequest({
        body: {
          vendorId: vendor.id,
          billNumber: 'BILL-002',
          lotNumber: 'LOT-002',
          yarnType: 'COTTON',
          weightKg: 500,
          ratePerKg: 250,
          purchaseDate: new Date().toISOString(),
          status: 'RECEIVED',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createYarnPurchase(req as any, res);

      const stock = await prisma.yarnStock.findFirst({
        where: { lotNumber: 'LOT-002' },
      });

      expect(stock).toBeTruthy();
      expect(stock?.totalWeightKg.toNumber()).toBe(500);
      expect(stock?.remainingKg.toNumber()).toBe(500);
    });

    it('should reject purchase with invalid vendor', async () => {
      const req = mockRequest({
        body: {
          vendorId: 'invalid-uuid',
          billNumber: 'BILL-003',
          lotNumber: 'LOT-003',
          yarnType: 'COTTON',
          weightKg: 1000,
          ratePerKg: 250,
          purchaseDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(createYarnPurchase(req as any, res)).rejects.toThrow();
    });

    it('should calculate total amount correctly', async () => {
      const req = mockRequest({
        body: {
          vendorId: vendor.id,
          billNumber: 'BILL-004',
          lotNumber: 'LOT-004',
          yarnType: 'COTTON',
          weightKg: 2000,
          ratePerKg: 300,
          purchaseDate: new Date().toISOString(),
          status: 'RECEIVED',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createYarnPurchase(req as any, res);

      const purchase = await prisma.yarnPurchase.findFirst({
        where: { billNumber: 'BILL-004' },
      });

      expect(purchase?.totalAmount.toNumber()).toBe(600000);
    });
  });

  describe('Get All Yarn Purchases', () => {
    beforeEach(async () => {
      // Create test purchases
      await createYarnPurchase(mockRequest({
        body: {
          vendorId: vendor.id,
          billNumber: 'BILL-005',
          lotNumber: 'LOT-005',
          yarnType: 'COTTON',
          weightKg: 1000,
          ratePerKg: 250,
          purchaseDate: new Date().toISOString(),
          status: 'RECEIVED',
        },
        user: { id: adminUser.id },
      }) as any, mockResponse());
    });

    it('should return all yarn purchases', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllYarnPurchases(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            yarnPurchases: expect.any(Array),
          }),
        })
      );
    });

    it('should filter by status', async () => {
      const req = mockRequest({
        query: { status: 'RECEIVED' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllYarnPurchases(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const purchases = responseData.data.yarnPurchases;
      
      purchases.forEach((purchase: any) => {
        expect(purchase.status).toBe('RECEIVED');
      });
    });

    it('should filter by vendor', async () => {
      const req = mockRequest({
        query: { vendorId: vendor.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllYarnPurchases(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const purchases = responseData.data.yarnPurchases;
      
      purchases.forEach((purchase: any) => {
        expect(purchase.vendorId).toBe(vendor.id);
      });
    });
  });

  describe('Get Yarn Purchase By ID', () => {
    let purchase: any;

    beforeEach(async () => {
      const req = mockRequest({
        body: {
          vendorId: vendor.id,
          billNumber: 'BILL-006',
          lotNumber: 'LOT-006',
          yarnType: 'COTTON',
          weightKg: 1000,
          ratePerKg: 250,
          purchaseDate: new Date().toISOString(),
          status: 'RECEIVED',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createYarnPurchase(req as any, res);
      
      purchase = await prisma.yarnPurchase.findFirst({
        where: { billNumber: 'BILL-006' },
      });
    });

    it('should return yarn purchase by ID', async () => {
      const req = mockRequest({
        params: { id: purchase!.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getYarnPurchaseById(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            yarnPurchase: expect.objectContaining({
              id: purchase!.id,
            }),
          }),
        })
      );
    });

    it('should return 404 for non-existent purchase', async () => {
      const req = mockRequest({
        params: { id: 'non-existent-id' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(getYarnPurchaseById(req as any, res)).rejects.toThrow('not found');
    });

    it('should include vendor and stock information', async () => {
      const req = mockRequest({
        params: { id: purchase!.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getYarnPurchaseById(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      expect(responseData.data.yarnPurchase.vendor).toBeTruthy();
      expect(responseData.data.yarnPurchase.yarnStock).toBeTruthy();
    });
  });
});

