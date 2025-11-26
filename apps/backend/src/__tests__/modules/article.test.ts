import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getAllArticles, getArticleById, createArticle, createArticleVariant } from '../../controllers/article.controller';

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

describe('Module 7: Articles & SKU Management', () => {
  let adminUser: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.STORE_MANAGER],
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Article', () => {
    it('should create article successfully', async () => {
      const req = mockRequest({
        body: {
          articleNumber: 'ART-001',
          articleName: 'Test T-Shirt',
          description: 'Test Description',
          category: 'GARMENT',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createArticle(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Article created successfully',
        })
      );

      const article = await prisma.article.findFirst({
        where: { articleNumber: 'ART-001' },
      });

      expect(article).toBeTruthy();
      expect(article?.articleName).toBe('Test T-Shirt');
    });
  });

  describe('Create Article Variant', () => {
    let article: any;

    beforeEach(async () => {
      article = await prisma.article.create({
        data: {
          articleNumber: 'ART-002',
          articleName: 'Test Article',
          category: 'GARMENT',
        },
      });
    });

    it('should create article variant with barcode', async () => {
      const req = mockRequest({
        params: { id: article.id },
        body: {
          colorName: 'BLUE',
          colorCode: '#0000FF',
          sizeName: 'M',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createArticleVariant(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Article variant created successfully',
        })
      );

      const variant = await prisma.articleVariant.findFirst({
        where: { articleId: article.id },
      });

      expect(variant).toBeTruthy();
      expect(variant?.colorName).toBe('BLUE');
      expect(variant?.sizeName).toBe('M');
      expect(variant?.barcode).toBeTruthy();
    });

    it('should generate unique barcode for each variant', async () => {
      const req1 = mockRequest({
        params: { id: article.id },
        body: {
          colorName: 'BLUE',
          sizeName: 'M',
        },
        user: { id: adminUser.id },
      });
      const req2 = mockRequest({
        params: { id: article.id },
        body: {
          colorName: 'RED',
          sizeName: 'L',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createArticleVariant(req1 as any, res);
      await createArticleVariant(req2 as any, res);

      const variants = await prisma.articleVariant.findMany({
        where: { articleId: article.id },
      });

      expect(variants).toHaveLength(2);
      expect(variants[0].barcode).not.toBe(variants[1].barcode);
    });
  });

  describe('Get All Articles', () => {
    beforeEach(async () => {
      await prisma.article.create({
        data: {
          articleNumber: 'ART-003',
          articleName: 'Test Article 1',
          category: 'GARMENT',
        },
      });
    });

    it('should return all articles', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllArticles(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            articles: expect.any(Array),
          }),
        })
      );
    });
  });

  describe('Get Article By ID', () => {
    let article: any;

    beforeEach(async () => {
      article = await prisma.article.create({
        data: {
          articleNumber: 'ART-004',
          articleName: 'Test Article',
          category: 'GARMENT',
        },
      });
    });

    it('should return article with variants', async () => {
      const req = mockRequest({
        params: { id: article.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getArticleById(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            article: expect.objectContaining({
              id: article.id,
              articleVariants: expect.any(Array),
            }),
          }),
        })
      );
    });

    it('should return 404 for non-existent article', async () => {
      const req = mockRequest({
        params: { id: 'non-existent-id' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(getArticleById(req as any, res)).rejects.toThrow('not found');
    });
  });
});

