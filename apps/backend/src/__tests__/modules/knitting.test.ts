import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllKnittingIssuances, createKnittingIssuance, createKnittingOutput } from '../../controllers/knitting.controller';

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

describe('Module 4: Knitting Department', () => {
  let adminUser: any;
  let vendor: any;
  let yarnPurchase: any;
  let yarnStock: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.PRODUCTION_MANAGER],
    });
    vendor = await createTestEntity({
      name: 'Test Vendor',
      type: 'VENDOR',
    });

    // Create yarn purchase and stock
    yarnPurchase = await prisma.yarnPurchase.create({
      data: {
        vendorId: vendor.id,
        billNumber: `BILL-${Date.now()}`,
        lotNumber: `LOT-${Date.now()}`,
        yarnType: 'COTTON',
        weightKg: 1000,
        ratePerKg: 250,
        purchaseDate: new Date(),
        totalAmount: 250000,
        status: 'RECEIVED',
      },
    });

    yarnStock = await prisma.yarnStock.create({
      data: {
        yarnPurchaseId: yarnPurchase.id,
        lotNumber: yarnPurchase.lotNumber,
        yarnType: yarnPurchase.yarnType,
        totalWeightKg: 1000,
        remainingKg: 1000,
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Knitting Issuance', () => {
    it('should create knitting issuance successfully', async () => {
      const req = mockRequest({
        body: {
          yarnPurchaseId: yarnPurchase.id,
          lotNumber: yarnStock.lotNumber,
          issuedKg: 500,
          issuedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createKnittingIssuance(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Knitting issuance created successfully',
        })
      );

      const issuance = await prisma.knittingIssuance.findFirst({
        where: { yarnPurchaseId: yarnPurchase.id },
      });

      expect(issuance).toBeTruthy();
      expect(issuance?.issuedKg.toNumber()).toBe(500);
    });

    it('should update yarn stock remaining quantity', async () => {
      const req = mockRequest({
        body: {
          yarnPurchaseId: yarnPurchase.id,
          lotNumber: yarnStock.lotNumber,
          issuedKg: 300,
          issuedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createKnittingIssuance(req as any, res);

      const updatedStock = await prisma.yarnStock.findUnique({
        where: { id: yarnStock.id },
      });

      expect(updatedStock?.remainingKg.toNumber()).toBe(700);
    });

    it('should reject issuance with insufficient stock', async () => {
      const req = mockRequest({
        body: {
          yarnPurchaseId: yarnPurchase.id,
          lotNumber: yarnStock.lotNumber,
          issuedKg: 2000, // More than available
          issuedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(createKnittingIssuance(req as any, res)).rejects.toThrow('Insufficient');
    });
  });

  describe('Create Knitting Output', () => {
    let issuance: any;

    beforeEach(async () => {
      issuance = await prisma.knittingIssuance.create({
        data: {
          yarnPurchaseId: yarnPurchase.id,
          lotNumber: yarnStock.lotNumber,
          issuedKg: 500,
          issuedDate: new Date(),
          status: 'ISSUED',
        },
      });
    });

    it('should create knitting output successfully', async () => {
      const req = mockRequest({
        body: {
          issuanceId: issuance.id,
          batchNumber: `BATCH-${Date.now()}`,
          fabricType: 'SINGLE_JERSEY',
          receivedKg: 475,
          receivedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createKnittingOutput(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Knitting output created successfully',
        })
      );

      const output = await prisma.knittingOutput.findFirst({
        where: { issuanceId: issuance.id },
      });

      expect(output).toBeTruthy();
      expect(output?.receivedKg.toNumber()).toBe(475);
    });

    it('should calculate wastage correctly', async () => {
      const req = mockRequest({
        body: {
          issuanceId: issuance.id,
          batchNumber: `BATCH-${Date.now()}`,
          fabricType: 'SINGLE_JERSEY',
          receivedKg: 450, // 50kg wastage from 500kg
          receivedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createKnittingOutput(req as any, res);

      const output = await prisma.knittingOutput.findFirst({
        where: { issuanceId: issuance.id },
      });

      const wastage = 500 - 450; // 50kg
      const wastagePercentage = (wastage / 500) * 100; // 10%

      expect(output?.wastageKg.toNumber()).toBe(wastage);
      expect(output?.wastagePercentage.toNumber()).toBe(wastagePercentage);
    });

    it('should update issuance status to COMPLETED', async () => {
      const req = mockRequest({
        body: {
          issuanceId: issuance.id,
          batchNumber: `BATCH-${Date.now()}`,
          fabricType: 'SINGLE_JERSEY',
          receivedKg: 475,
          receivedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createKnittingOutput(req as any, res);

      const updatedIssuance = await prisma.knittingIssuance.findUnique({
        where: { id: issuance.id },
      });

      expect(updatedIssuance?.status).toBe('COMPLETED');
    });
  });

  describe('Get All Knitting Issuances', () => {
    beforeEach(async () => {
      await prisma.knittingIssuance.create({
        data: {
          yarnPurchaseId: yarnPurchase.id,
          lotNumber: yarnStock.lotNumber,
          issuedKg: 500,
          issuedDate: new Date(),
          status: 'ISSUED',
        },
      });
    });

    it('should return all knitting issuances', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllKnittingIssuances(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            knittingIssuances: expect.any(Array),
          }),
        })
      );
    });

    it('should filter by status', async () => {
      const req = mockRequest({
        query: { status: 'ISSUED' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllKnittingIssuances(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const issuances = responseData.data.knittingIssuances;
      
      issuances.forEach((issuance: any) => {
        expect(issuance.status).toBe('ISSUED');
      });
    });
  });
});

