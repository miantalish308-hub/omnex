import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, cleanupTestData } from '../helpers/testHelpers';
import { getAllEntities, getEntityById, createEntity, updateEntity } from '../../controllers/entity.controller';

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

describe('Module 17: Customers & Vendors (Entities)', () => {
  let adminUser: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.ACCOUNTS_FINANCE],
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Entity - Customer', () => {
    it('should create customer successfully', async () => {
      const req = mockRequest({
        body: {
          name: 'Test Customer',
          type: 'CUSTOMER',
          contactPerson: 'John Doe',
          phone: '+91-9876543210',
          email: 'customer@test.com',
          address: 'Test Address',
          gstNumber: 'GST123456789',
          openingBalance: 0,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createEntity(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Entity created successfully',
        })
      );

      const entity = await prisma.entity.findFirst({
        where: { name: 'Test Customer' },
      });

      expect(entity).toBeTruthy();
      expect(entity?.type).toBe('CUSTOMER');
    });
  });

  describe('Create Entity - Vendor', () => {
    it('should create vendor successfully', async () => {
      const req = mockRequest({
        body: {
          name: 'Test Vendor',
          type: 'VENDOR',
          contactPerson: 'Jane Smith',
          phone: '+91-9876543211',
          email: 'vendor@test.com',
          address: 'Vendor Address',
          gstNumber: 'GST987654321',
          openingBalance: 0,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createEntity(req as any, res);

      const entity = await prisma.entity.findFirst({
        where: { name: 'Test Vendor' },
      });

      expect(entity).toBeTruthy();
      expect(entity?.type).toBe('VENDOR');
    });
  });

  describe('Get All Entities', () => {
    beforeEach(async () => {
      await prisma.entity.create({
        data: {
          name: 'Customer 1',
          type: 'CUSTOMER',
          contactPerson: 'Test',
          phone: '+91-1234567890',
          email: 'c1@test.com',
          address: 'Test',
          gstNumber: 'GST1',
          openingBalance: 0,
          currentBalance: 0,
        },
      });
    });

    it('should return all entities', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllEntities(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            entities: expect.any(Array),
          }),
        })
      );
    });

    it('should filter by type', async () => {
      const req = mockRequest({
        query: { type: 'CUSTOMER' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllEntities(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const entities = responseData.data.entities;
      
      entities.forEach((entity: any) => {
        expect(entity.type).toBe('CUSTOMER');
      });
    });
  });

  describe('Update Entity', () => {
    let entity: any;

    beforeEach(async () => {
      entity = await prisma.entity.create({
        data: {
          name: 'Update Test',
          type: 'CUSTOMER',
          contactPerson: 'Test',
          phone: '+91-1234567890',
          email: 'update@test.com',
          address: 'Test',
          gstNumber: 'GST999',
          openingBalance: 0,
          currentBalance: 0,
        },
      });
    });

    it('should update entity successfully', async () => {
      const req = mockRequest({
        params: { id: entity.id },
        body: {
          name: 'Updated Name',
          phone: '+91-9999999999',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateEntity(req as any, res);

      const updated = await prisma.entity.findUnique({
        where: { id: entity.id },
      });

      expect(updated?.name).toBe('Updated Name');
      expect(updated?.phone).toBe('+91-9999999999');
    });
  });
});

