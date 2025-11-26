import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getAllDyeingProcesses, createDyeingProcess, updateDyeingReceived } from '../../controllers/dyeing.controller';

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

describe('Module 5: Dyeing Department', () => {
  let adminUser: any;
  let knittingOutput: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.PRODUCTION_MANAGER],
    });

    // Create test knitting output
    const vendor = await prisma.entity.create({
      data: {
        name: 'Test Vendor',
        type: 'VENDOR',
        contactPerson: 'Test',
        phone: '+91-1234567890',
        email: 'vendor@test.com',
        address: 'Test',
        gstNumber: 'GST123',
        openingBalance: 0,
        currentBalance: 0,
      },
    });

    const yarnPurchase = await prisma.yarnPurchase.create({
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

    const yarnStock = await prisma.yarnStock.create({
      data: {
        yarnPurchaseId: yarnPurchase.id,
        lotNumber: yarnPurchase.lotNumber,
        yarnType: yarnPurchase.yarnType,
        totalWeightKg: 1000,
        remainingKg: 0,
      },
    });

    const issuance = await prisma.knittingIssuance.create({
      data: {
        yarnPurchaseId: yarnPurchase.id,
        lotNumber: yarnStock.lotNumber,
        issuedKg: 500,
        issuedDate: new Date(),
        status: 'COMPLETED',
      },
    });

    knittingOutput = await prisma.knittingOutput.create({
      data: {
        issuanceId: issuance.id,
        batchNumber: `BATCH-${Date.now()}`,
        fabricType: 'SINGLE_JERSEY',
        receivedKg: 475,
        receivedDate: new Date(),
        wastageKg: 25,
        wastagePercentage: 5,
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Dyeing Process', () => {
    it('should create dyeing process successfully', async () => {
      const req = mockRequest({
        body: {
          knittingOutputId: knittingOutput.id,
          batchNumber: `DY-${Date.now()}`,
          colorName: 'BLUE',
          sentKg: 475,
          sentDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createDyeingProcess(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Dyeing process created successfully',
        })
      );
    });
  });

  describe('Update Dyeing Received', () => {
    let dyeingProcess: any;

    beforeEach(async () => {
      dyeingProcess = await prisma.dyeingProcess.create({
        data: {
          knittingOutputId: knittingOutput.id,
          batchNumber: `DY-${Date.now()}`,
          colorName: 'BLUE',
          sentKg: 475,
          sentDate: new Date(),
        },
      });
    });

    it('should update dyeing received and calculate wastage', async () => {
      const req = mockRequest({
        params: { id: dyeingProcess.id },
        body: {
          receivedKg: 450, // 25kg wastage
          receivedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateDyeingReceived(req as any, res);

      const updated = await prisma.dyeingProcess.findUnique({
        where: { id: dyeingProcess.id },
      });

      expect(updated?.receivedKg.toNumber()).toBe(450);
      expect(updated?.wastageKg.toNumber()).toBe(25);
      expect(updated?.wastagePercentage.toNumber()).toBeCloseTo(5.26, 1);
    });

    it('should create fabric stock when received', async () => {
      const req = mockRequest({
        params: { id: dyeingProcess.id },
        body: {
          receivedKg: 450,
          receivedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateDyeingReceived(req as any, res);

      const fabricStock = await prisma.fabricStock.findFirst({
        where: { dyeingProcessId: dyeingProcess.id },
      });

      expect(fabricStock).toBeTruthy();
      expect(fabricStock?.colorName).toBe('BLUE');
      expect(fabricStock?.weightKg.toNumber()).toBe(450);
    });
  });

  describe('Get All Dyeing Processes', () => {
    beforeEach(async () => {
      await prisma.dyeingProcess.create({
        data: {
          knittingOutputId: knittingOutput.id,
          batchNumber: `DY-${Date.now()}`,
          colorName: 'BLUE',
          sentKg: 475,
          sentDate: new Date(),
        },
      });
    });

    it('should return all dyeing processes', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllDyeingProcesses(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            dyeingProcesses: expect.any(Array),
          }),
        })
      );
    });
  });
});

