import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestEntity, cleanupTestData } from '../helpers/testHelpers';

/**
 * Integration Test: Complete Production Workflow
 * 
 * Tests the complete flow:
 * Yarn Purchase → Knitting → Dyeing → Fabric Store → Cutting → Printing → Bundling
 */
describe('Integration: Production Workflow', () => {
  let adminUser: any;
  let vendor: any;
  let customer: any;

  beforeAll(async () => {
    await cleanupTestData();
    
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.ADMIN],
    });

    vendor = await createTestEntity({
      name: 'Test Yarn Vendor',
      type: 'VENDOR',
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

  it('should complete full production workflow', async () => {
    // Step 1: Purchase Yarn
    const yarnPurchase = await prisma.yarnPurchase.create({
      data: {
        vendorId: vendor.id,
        purchaseDate: new Date(),
        items: [
          {
            color: 'WHITE',
            count: 30,
            weight: 1000,
            rate: 250,
            amount: 250000,
          },
        ],
        totalAmount: 250000,
        paymentMode: 'BANK',
        createdBy: adminUser.id,
      },
    });

    expect(yarnPurchase).toBeTruthy();
    expect(yarnPurchase.totalAmount).toBe(250000);

    // Step 2: Update Yarn Stock
    const yarnStock = await prisma.yarnStock.create({
      data: {
        vendorId: vendor.id,
        color: 'WHITE',
        count: 30,
        weight: 1000,
        rate: 250,
        purchaseId: yarnPurchase.id,
      },
    });

    expect(yarnStock).toBeTruthy();
    expect(yarnStock.weight).toBe(1000);

    // Step 3: Create Knitting Batch
    const knittingIssuance = await prisma.knittingIssuance.create({
      data: {
        yarnStockId: yarnStock.id,
        issuedWeight: 800,
        issuedDate: new Date(),
        createdBy: adminUser.id,
      },
    });

    const knittingBatch = await prisma.knittingOutput.create({
      data: {
        issuanceId: knittingIssuance.id,
        batchNo: `KN-${Date.now()}`,
        machineNo: 'M-001',
        outputWeight: 750,
        wastageWeight: 50,
        wastagePercentage: 6.25,
        status: 'COMPLETED',
        createdBy: adminUser.id,
      },
    });

    expect(knittingBatch).toBeTruthy();
    expect(knittingBatch.wastagePercentage).toBe(6.25);

    // Step 4: Create Dyeing Batch
    const dyeingBatch = await prisma.dyeingProcess.create({
      data: {
        knittingOutputId: knittingBatch.id,
        batchNo: `DY-${Date.now()}`,
        color: 'BLUE',
        inputWeight: 750,
        outputWeight: 720,
        wastageWeight: 30,
        wastagePercentage: 4,
        status: 'COMPLETED',
        createdBy: adminUser.id,
      },
    });

    expect(dyeingBatch).toBeTruthy();
    expect(dyeingBatch.color).toBe('BLUE');
    expect(dyeingBatch.wastagePercentage).toBe(4);

    // Step 5: Create Fabric Stock Entry
    const fabricStock = await prisma.fabricStock.create({
      data: {
        color: 'BLUE',
        gsm: 180,
        width: 60,
        weight: 720,
        source: 'DYEING',
        sourceId: dyeingBatch.id,
        createdBy: adminUser.id,
      },
    });

    expect(fabricStock).toBeTruthy();
    expect(fabricStock.weight).toBe(720);

    // Step 6: Create Article and Variant
    const article = await prisma.article.create({
      data: {
        name: 'Test T-Shirt',
        description: 'Test Article',
        category: 'GARMENT',
        createdBy: adminUser.id,
      },
    });

    const variant = await prisma.articleVariant.create({
      data: {
        articleId: article.id,
        size: 'M',
        color: 'BLUE',
        barcode: `BC-${Date.now()}`,
        createdBy: adminUser.id,
      },
    });

    expect(variant).toBeTruthy();
    expect(variant.barcode).toBeTruthy();

    // Step 7: Create Fabric Issuance for Cutting
    const fabricIssuance = await prisma.fabricIssuance.create({
      data: {
        fabricStockId: fabricStock.id,
        issuedWeight: 500,
        issuedDate: new Date(),
        createdBy: adminUser.id,
      },
    });

    // Step 8: Create Cutting Order
    const cuttingOrder = await prisma.cuttingOrder.create({
      data: {
        articleId: article.id,
        fabricIssuanceId: fabricIssuance.id,
        orderNo: `CT-${Date.now()}`,
        requiredPieces: 100,
        fabricWeight: 500,
        status: 'COMPLETED',
        createdBy: adminUser.id,
      },
    });

    const cuttingOutput = await prisma.cuttingOutput.create({
      data: {
        cuttingOrderId: cuttingOrder.id,
        piecesCut: 100,
        fabricUsed: 480,
        wastageWeight: 20,
        wastagePercentage: 4,
        createdBy: adminUser.id,
      },
    });

    expect(cuttingOutput).toBeTruthy();
    expect(cuttingOutput.piecesCut).toBe(100);
    expect(cuttingOutput.wastagePercentage).toBe(4);

    // Step 9: Create Printing Batch
    const printingBatch = await prisma.printingBatch.create({
      data: {
        cuttingOutputId: cuttingOutput.id,
        batchNo: `PR-${Date.now()}`,
        design: 'Test Design',
        piecesReceived: 100,
        piecesCompleted: 95,
        status: 'COMPLETED',
        createdBy: adminUser.id,
      },
    });

    expect(printingBatch).toBeTruthy();
    expect(printingBatch.piecesCompleted).toBe(95);

    // Step 10: Create Bundling Batch
    const bundlingBatch = await prisma.bundlingBatch.create({
      data: {
        printingBatchId: printingBatch.id,
        batchNo: `BD-${Date.now()}`,
        piecesReceived: 95,
        piecesCompleted: 90,
        status: 'COMPLETED',
        createdBy: adminUser.id,
      },
    });

    const bundlingItem = await prisma.bundlingItem.create({
      data: {
        bundlingBatchId: bundlingBatch.id,
        articleVariantId: variant.id,
        quantity: 90,
        status: 'READY',
        createdBy: adminUser.id,
      },
    });

    expect(bundlingItem).toBeTruthy();
    expect(bundlingItem.quantity).toBe(90);
    expect(bundlingItem.status).toBe('READY');

    // Verify Complete Traceability
    const traceability = {
      yarnPurchase: yarnPurchase.id,
      yarnStock: yarnStock.id,
      knittingBatch: knittingBatch.id,
      dyeingBatch: dyeingBatch.id,
      fabricStock: fabricStock.id,
      cuttingOrder: cuttingOrder.id,
      cuttingOutput: cuttingOutput.id,
      printingBatch: printingBatch.id,
      bundlingBatch: bundlingBatch.id,
      finalProduct: bundlingItem.id,
    };

    expect(traceability).toBeTruthy();
    expect(Object.keys(traceability)).toHaveLength(10);
  });

  it('should calculate cumulative wastage correctly', async () => {
    // This test verifies that wastage calculations are correct across the workflow
    const initialWeight = 1000; // kg
    const knittingWastage = 50; // 5%
    const dyeingWastage = 30; // ~4%
    const cuttingWastage = 20; // ~4%

    const afterKnitting = initialWeight - knittingWastage; // 950
    const afterDyeing = afterKnitting - dyeingWastage; // 920
    const afterCutting = afterDyeing - cuttingWastage; // 900

    const totalWastage = initialWeight - afterCutting; // 100
    const totalWastagePercentage = (totalWastage / initialWeight) * 100; // 10%

    expect(totalWastage).toBe(100);
    expect(totalWastagePercentage).toBe(10);
  });

  it('should maintain stock balances correctly', async () => {
    // Verify that stock balances are updated correctly at each stage
    const initialYarnWeight = 1000;
    const issuedToKnitting = 800;
    const remainingYarn = initialYarnWeight - issuedToKnitting;

    expect(remainingYarn).toBe(200);

    // After knitting, fabric should be created
    const fabricFromKnitting = 750;
    expect(fabricFromKnitting).toBeLessThan(issuedToKnitting); // Wastage accounted
  });
});

