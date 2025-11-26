import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';
import { getAllShipments, createShipment } from '../../controllers/shipment.controller';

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

describe('Module 13: Shipments', () => {
  let adminUser: any;
  let customer: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.SALES_DISPATCH_MANAGER],
    });

    customer = await createTestEntity({
      name: 'Test Customer',
      type: 'CUSTOMER',
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Create Shipment', () => {
    it('should create shipment successfully', async () => {
      const req = mockRequest({
        body: {
          customerId: customer.id,
          shipmentNumber: `SH-${Date.now()}`,
          shipmentDate: new Date().toISOString(),
          items: [
            {
              description: 'T-Shirt Blue M',
              quantity: 10,
              rate: 500,
            },
            {
              description: 'T-Shirt Red L',
              quantity: 5,
              rate: 600,
            },
          ],
          rate: 50,
          invoiceNumber: `INV-${Date.now()}`,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createShipment(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Shipment created successfully',
        })
      );

      const shipment = await prisma.shipment.findFirst({
        where: { customerId: customer.id },
      });

      expect(shipment).toBeTruthy();
      expect(shipment?.totalAmount.toNumber()).toBe(8000); // (10*500) + (5*600)
    });

    it('should update customer balance', async () => {
      const initialBalance = customer.currentBalance.toNumber();
      
      const req = mockRequest({
        body: {
          customerId: customer.id,
          shipmentNumber: `SH-${Date.now()}`,
          shipmentDate: new Date().toISOString(),
          items: [
            {
              description: 'Test Item',
              quantity: 10,
              rate: 1000,
            },
          ],
          rate: 50,
          invoiceNumber: `INV-${Date.now()}`,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createShipment(req as any, res);

      const updatedCustomer = await prisma.entity.findUnique({
        where: { id: customer.id },
      });

      expect(updatedCustomer?.currentBalance.toNumber()).toBe(initialBalance - 10000);
    });

    it('should create ledger entry', async () => {
      const req = mockRequest({
        body: {
          customerId: customer.id,
          shipmentNumber: `SH-${Date.now()}`,
          shipmentDate: new Date().toISOString(),
          items: [
            {
              description: 'Test Item',
              quantity: 5,
              rate: 500,
            },
          ],
          rate: 50,
          invoiceNumber: `INV-${Date.now()}`,
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await createShipment(req as any, res);

      const ledgerEntry = await prisma.ledgerEntry.findFirst({
        where: { entityId: customer.id },
      });

      expect(ledgerEntry).toBeTruthy();
      expect(ledgerEntry?.entryType).toBe('SHIPMENT_INVOICE');
    });
  });

  describe('Get All Shipments', () => {
    beforeEach(async () => {
      await prisma.shipment.create({
        data: {
          customerId: customer.id,
          shipmentNumber: `SH-${Date.now()}`,
          shipmentDate: new Date(),
          items: [{ description: 'Test', quantity: 1, rate: 100 }],
          rate: 50,
          totalAmount: 100,
          invoiceNumber: `INV-${Date.now()}`,
          status: 'PENDING',
        },
      });
    });

    it('should return all shipments', async () => {
      const req = mockRequest({
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllShipments(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            shipments: expect.any(Array),
          }),
        })
      );
    });

    it('should filter by customer', async () => {
      const req = mockRequest({
        query: { customerId: customer.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getAllShipments(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const shipments = responseData.data.shipments;
      
      shipments.forEach((shipment: any) => {
        expect(shipment.customerId).toBe(customer.id);
      });
    });
  });
});

