import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getProductionDashboard, getInventoryDashboard, getFinanceDashboard, getSalesDashboard } from '../../controllers/dashboard.controller';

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

describe('Module 20: Dashboard', () => {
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

  describe('Production Dashboard', () => {
    it('should return production dashboard data', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getProductionDashboard(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            yarnStock: expect.any(Number),
            fabricStock: expect.any(Number),
            avgWastagePercent: expect.objectContaining({
              knitting: expect.any(Number),
              dyeing: expect.any(Number),
            }),
            productionStatus: expect.any(Object),
          }),
        })
      );
    });
  });

  describe('Inventory Dashboard', () => {
    it('should return inventory dashboard data', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getInventoryDashboard(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            fabricByColor: expect.any(Array),
            fabricByGSM: expect.any(Array),
            garmentStock: expect.any(Array),
          }),
        })
      );
    });
  });

  describe('Finance Dashboard', () => {
    it('should return finance dashboard data', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getFinanceDashboard(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            cashBalance: expect.any(Number),
            bankBalance: expect.any(Number),
            receivables: expect.any(Number),
            payables: expect.any(Number),
          }),
        })
      );
    });
  });

  describe('Sales Dashboard', () => {
    it('should return sales dashboard data', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getSalesDashboard(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            totalSales: expect.any(Number),
            totalOrders: expect.any(Number),
            pendingOrders: expect.any(Number),
            salesTrend: expect.any(Array),
          }),
        })
      );
    });
  });
});

