import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getAllPrintingBatches, createPrintingBatch, updatePrintingBatch } from '../../controllers/printing.controller';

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

describe('Module 9: Printing & Embroidery', () => {
  let adminUser: any;
  let article: any;
  let variant: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.PRINTING_EMBROIDERY_SUPERVISOR],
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

  describe('Create Printing Batch', () => {
    it('should create printing batch successfully', async () => {
      const req = mockRequest({
        body: {
          articleVariantId: variant.id,
          batchNumber: `PR-${Date.now()}`,
          processType: 'PRINTING',
          piecesSent: 100,
          vendorName: 'Test Vendor',
          sentDate: new Date().toISOString(),
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createPrintingBatch(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Printing batch created successfully',
        })
      );

      const batch = await prisma.printingBatch.findFirst({
        where: { articleVariantId: variant.id },
      });

      expect(batch).toBeTruthy();
      expect(batch?.piecesSent).toBe(100);
      expect(batch?.piecesPending).toBe(100);
    });
  });

  describe('Update Printing Batch', () => {
    let batch: any;

    beforeEach(async () => {
      batch = await prisma.printingBatch.create({
        data: {
          articleVariantId: variant.id,
          batchNumber: `PR-${Date.now()}`,
          processType: 'PRINTING',
          piecesSent: 100,
          piecesPending: 100,
          sentDate: new Date(),
          status: 'PENDING',
        },
      });
    });

    it('should update printing batch with received pieces', async () => {
      const req = mockRequest({
        params: { id: batch.id },
        body: {
          piecesReceived: 95,
          piecesRejected: 3,
          receivedDate: new Date().toISOString(),
          status: 'COMPLETED',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updatePrintingBatch(req as any, res);

      const updated = await prisma.printingBatch.findUnique({
        where: { id: batch.id },
      });

      expect(updated?.piecesReceived).toBe(95);
      expect(updated?.piecesRejected).toBe(3);
      expect(updated?.piecesPending).toBe(2); // 100 - 95 - 3
      expect(updated?.status).toBe('COMPLETED');
    });
  });

  describe('Get All Printing Batches', () => {
    beforeEach(async () => {
      await prisma.printingBatch.create({
        data: {
          articleVariantId: variant.id,
          batchNumber: `PR-${Date.now()}`,
          processType: 'PRINTING',
          piecesSent: 100,
          piecesPending: 100,
          sentDate: new Date(),
          status: 'PENDING',
        },
      });
    });

    it('should return all printing batches', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllPrintingBatches(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            printingBatches: expect.any(Array),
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

      await getAllPrintingBatches(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const batches = responseData.data.printingBatches;
      
      batches.forEach((batch: any) => {
        expect(batch.status).toBe('PENDING');
      });
    });
  });
});

