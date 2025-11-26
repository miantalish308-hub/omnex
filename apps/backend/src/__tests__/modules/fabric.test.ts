import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getAllFabricStock, getFabricLedger, issueFabric } from '../../controllers/fabric.controller';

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

describe('Module 6: Fabric Store', () => {
  let adminUser: any;
  let fabricStock: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.STORE_MANAGER],
    });

    // Create test fabric stock
    fabricStock = await prisma.fabricStock.create({
      data: {
        colorName: 'BLUE',
        gsm: 180,
        width: 60,
        weightKg: 1000,
        remainingKg: 1000,
        issuedKg: 0,
        source: 'DYEING',
        status: 'AVAILABLE',
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Get All Fabric Stock', () => {
    it('should return all fabric stock', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllFabricStock(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            fabricStock: expect.any(Array),
          }),
        })
      );
    });

    it('should filter by color', async () => {
      const req = mockRequest({
        query: { colorName: 'BLUE' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllFabricStock(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const stock = responseData.data.fabricStock;
      
      stock.forEach((item: any) => {
        expect(item.colorName).toContain('BLUE');
      });
    });

    it('should filter by GSM', async () => {
      const req = mockRequest({
        query: { gsm: '180' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllFabricStock(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const stock = responseData.data.fabricStock;
      
      stock.forEach((item: any) => {
        expect(item.gsm).toBe(180);
      });
    });
  });

  describe('Issue Fabric', () => {
    it('should issue fabric successfully', async () => {
      const req = mockRequest({
        body: {
          fabricStockId: fabricStock.id,
          issuedTo: 'CUTTING',
          issuedKg: 500,
          issuedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await issueFabric(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Fabric issued successfully',
        })
      );

      const updatedStock = await prisma.fabricStock.findUnique({
        where: { id: fabricStock.id },
      });

      expect(updatedStock?.remainingKg.toNumber()).toBe(500);
      expect(updatedStock?.issuedKg.toNumber()).toBe(500);
    });

    it('should reject issuance with insufficient stock', async () => {
      const req = mockRequest({
        body: {
          fabricStockId: fabricStock.id,
          issuedTo: 'CUTTING',
          issuedKg: 2000, // More than available
          issuedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(issueFabric(req as any, res)).rejects.toThrow('Insufficient');
    });

    it('should create ledger entry when issuing', async () => {
      const req = mockRequest({
        body: {
          fabricStockId: fabricStock.id,
          issuedTo: 'CUTTING',
          issuedKg: 300,
          issuedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await issueFabric(req as any, res);

      const ledger = await prisma.fabricLedger.findFirst({
        where: { fabricStockId: fabricStock.id },
      });

      expect(ledger).toBeTruthy();
      expect(ledger?.transactionType).toBe('ISSUE');
      expect(ledger?.quantityKg.toNumber()).toBe(300);
    });
  });

  describe('Get Fabric Ledger', () => {
    beforeEach(async () => {
      // Create some ledger entries
      await prisma.fabricLedger.create({
        data: {
          fabricStockId: fabricStock.id,
          transactionType: 'ISSUE',
          quantityKg: 200,
          transactionDate: new Date(),
          reference: 'CUTTING-001',
        },
      });
    });

    it('should return fabric ledger', async () => {
      const req = mockRequest({
        params: { id: fabricStock.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getFabricLedger(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            fabricStock: expect.any(Object),
            ledger: expect.any(Array),
          }),
        })
      );
    });
  });
});

