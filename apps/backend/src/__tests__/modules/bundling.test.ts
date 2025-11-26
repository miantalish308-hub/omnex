import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getAllBundlingBatches, createBundlingBatch, addBundlingItem } from '../../controllers/bundling.controller';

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

describe('Module 10: Bundling & Finishing', () => {
  let adminUser: any;
  let article: any;
  let variant: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.PRODUCTION_MANAGER],
    });

    article = await prisma.article.create({
      data: {
        articleNumber: 'ART-001',
        articleName: 'Test T-Shirt',
        category: 'GARMENT',
      },
    });

    variant = await prisma.articleVariant.create({
      data: {
        articleId: article.id,
        colorName: 'BLUE',
        sizeName: 'M',
        barcode: `BC-${Date.now()}`,
      },
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Bundling Batch', () => {
    it('should create bundling batch successfully', async () => {
      const req = mockRequest({
        body: {
          articleId: article.id,
          batchNumber: `BD-${Date.now()}`,
          bundlingDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createBundlingBatch(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Bundling batch created successfully',
        })
      );

      const batch = await prisma.bundlingBatch.findFirst({
        where: { articleId: article.id },
      });

      expect(batch).toBeTruthy();
    });
  });

  describe('Add Bundling Item', () => {
    let batch: any;

    beforeEach(async () => {
      batch = await prisma.bundlingBatch.create({
        data: {
          articleId: article.id,
          batchNumber: `BD-${Date.now()}`,
          bundlingDate: new Date(),
        },
      });
    });

    it('should add bundling item successfully', async () => {
      const req = mockRequest({
        params: { id: batch.id },
        body: {
          articleVariantId: variant.id,
          piecesSent: 100,
          piecesReceived: 95,
          finalRejects: 2,
          completedDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await addBundlingItem(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      
      const item = await prisma.bundlingItem.findFirst({
        where: { bundlingBatchId: batch.id },
      });

      expect(item).toBeTruthy();
      expect(item?.readyPieces).toBe(93); // 95 - 2
      expect(item?.piecesReceived).toBe(95);
    });
  });

  describe('Get All Bundling Batches', () => {
    beforeEach(async () => {
      await prisma.bundlingBatch.create({
        data: {
          articleId: article.id,
          batchNumber: `BD-${Date.now()}`,
          bundlingDate: new Date(),
        },
      });
    });

    it('should return all bundling batches', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllBundlingBatches(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            bundlingBatches: expect.any(Array),
          }),
        })
      );
    });
  });
});

