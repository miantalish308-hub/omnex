-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'PRODUCTION_MANAGER', 'STORE_MANAGER', 'CUTTING_SUPERVISOR', 'PRINTING_EMBROIDERY_SUPERVISOR', 'SALES_DISPATCH_MANAGER', 'ACCOUNTS_FINANCE');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('CUSTOMER', 'VENDOR', 'BOTH');

-- CreateEnum
CREATE TYPE "LedgerEntryType" AS ENUM ('YARN_PURCHASE', 'SALE', 'PAYMENT_RECEIVED', 'PAYMENT_MADE', 'FABRIC_ISSUE', 'CASH_RECEIPT', 'CASH_PAYMENT', 'BANK_RECEIPT', 'BANK_PAYMENT', 'CHEQUE_PAYMENT', 'SHIPMENT_INVOICE', 'ADJUSTMENT', 'OPENING_BALANCE');

-- CreateEnum
CREATE TYPE "PaymentMode" AS ENUM ('CASH', 'BANK', 'CHEQUE', 'UPI', 'CARD');

-- CreateEnum
CREATE TYPE "ChequeStatus" AS ENUM ('PENDING', 'CLEARED', 'RETURNED', 'CANCELLED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLogin" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "details" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entities" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "EntityType" NOT NULL,
    "contactPerson" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "gstNumber" TEXT,
    "panNumber" TEXT,
    "openingBalance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "currentBalance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "entities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "yarn_purchases" (
    "id" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "billNumber" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "yarnType" TEXT NOT NULL,
    "weightKg" DECIMAL(10,2) NOT NULL,
    "ratePerKg" DECIMAL(10,2) NOT NULL,
    "totalAmount" DECIMAL(15,2) NOT NULL,
    "purchaseDate" TIMESTAMP(3) NOT NULL,
    "receivedDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ORDERED',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "yarn_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "yarn_stock" (
    "id" TEXT NOT NULL,
    "yarnPurchaseId" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "yarnType" TEXT NOT NULL,
    "totalWeightKg" DECIMAL(10,2) NOT NULL,
    "issuedWeightKg" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "remainingKg" DECIMAL(10,2) NOT NULL,
    "location" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "yarn_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knitting_issuances" (
    "id" TEXT NOT NULL,
    "yarnPurchaseId" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "issuedKg" DECIMAL(10,2) NOT NULL,
    "issuedDate" TIMESTAMP(3) NOT NULL,
    "expectedOutputKg" DECIMAL(10,2),
    "actualOutputKg" DECIMAL(10,2),
    "wastageKg" DECIMAL(10,2),
    "wastagePercent" DECIMAL(5,2),
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knitting_issuances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knitting_outputs" (
    "id" TEXT NOT NULL,
    "knittingIssuanceId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "fabricType" TEXT NOT NULL,
    "receivedKg" DECIMAL(10,2) NOT NULL,
    "receivedDate" TIMESTAMP(3) NOT NULL,
    "qualityGrade" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knitting_outputs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dyeing_processes" (
    "id" TEXT NOT NULL,
    "knittingOutputId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "colorName" TEXT NOT NULL,
    "colorCode" TEXT,
    "sentKg" DECIMAL(10,2) NOT NULL,
    "sentDate" TIMESTAMP(3) NOT NULL,
    "receivedKg" DECIMAL(10,2),
    "receivedDate" TIMESTAMP(3),
    "wastageKg" DECIMAL(10,2),
    "wastagePercent" DECIMAL(5,2),
    "dyeingVendor" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dyeing_processes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fabric_stock" (
    "id" TEXT NOT NULL,
    "dyeingProcessId" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "fabricType" TEXT NOT NULL,
    "colorName" TEXT NOT NULL,
    "colorCode" TEXT,
    "gsm" INTEGER NOT NULL,
    "totalKg" DECIMAL(10,2) NOT NULL,
    "issuedKg" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "remainingKg" DECIMAL(10,2) NOT NULL,
    "rackLocation" TEXT,
    "status" TEXT NOT NULL DEFAULT 'IN_STOCK',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fabric_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fabric_ledger" (
    "id" TEXT NOT NULL,
    "fabricStockId" TEXT NOT NULL,
    "transactionType" TEXT NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL,
    "balanceAfter" DECIMAL(10,2) NOT NULL,
    "reference" TEXT,
    "notes" TEXT,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fabric_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" TEXT NOT NULL,
    "articleNumber" TEXT NOT NULL,
    "articleName" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "targetQuantity" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_variants" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "colorName" TEXT NOT NULL,
    "colorCode" TEXT,
    "sizeName" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "producedQty" INTEGER NOT NULL DEFAULT 0,
    "rejectedQty" INTEGER NOT NULL DEFAULT 0,
    "stockQty" INTEGER NOT NULL DEFAULT 0,
    "soldQty" INTEGER NOT NULL DEFAULT 0,
    "fabricUsedKg" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "article_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fabric_issuances" (
    "id" TEXT NOT NULL,
    "fabricStockId" TEXT NOT NULL,
    "issuedTo" TEXT NOT NULL,
    "issuedKg" DECIMAL(10,2) NOT NULL,
    "issuedDate" TIMESTAMP(3) NOT NULL,
    "issuedBy" TEXT,
    "reference" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fabric_issuances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cutting_orders" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "fabricIssuedKg" DECIMAL(10,2) NOT NULL,
    "cuttingDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cutting_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cutting_outputs" (
    "id" TEXT NOT NULL,
    "cuttingOrderId" TEXT NOT NULL,
    "articleVariantId" TEXT NOT NULL,
    "totalPieces" INTEGER NOT NULL,
    "rejectedPieces" INTEGER NOT NULL,
    "acceptedPieces" INTEGER NOT NULL,
    "fabricConsumedKg" DECIMAL(10,2) NOT NULL,
    "completedDate" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cutting_outputs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_batches" (
    "id" TEXT NOT NULL,
    "articleVariantId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "processType" TEXT NOT NULL,
    "piecesSent" INTEGER NOT NULL,
    "piecesReceived" INTEGER NOT NULL DEFAULT 0,
    "piecesRejected" INTEGER NOT NULL DEFAULT 0,
    "piecesPending" INTEGER NOT NULL,
    "vendorName" TEXT,
    "sentDate" TIMESTAMP(3) NOT NULL,
    "expectedDate" TIMESTAMP(3),
    "receivedDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "printing_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bundling_batches" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "bundlingDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bundling_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bundling_items" (
    "id" TEXT NOT NULL,
    "bundlingBatchId" TEXT NOT NULL,
    "articleVariantId" TEXT NOT NULL,
    "piecesSent" INTEGER NOT NULL,
    "piecesReceived" INTEGER NOT NULL,
    "finalRejects" INTEGER NOT NULL,
    "readyPieces" INTEGER NOT NULL,
    "completedDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bundling_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" TEXT NOT NULL,
    "articleVariantId" TEXT NOT NULL,
    "movementType" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "reference" TEXT,
    "scannedBarcode" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_orders" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "orderDate" TIMESTAMP(3) NOT NULL,
    "totalAmount" DECIMAL(15,2) NOT NULL,
    "discountAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "netAmount" DECIMAL(15,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paymentStatus" TEXT NOT NULL DEFAULT 'UNPAID',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_order_items" (
    "id" TEXT NOT NULL,
    "salesOrderId" TEXT NOT NULL,
    "articleVariantId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(10,2) NOT NULL,
    "totalPrice" DECIMAL(15,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispatches" (
    "id" TEXT NOT NULL,
    "salesOrderId" TEXT NOT NULL,
    "dispatchNumber" TEXT NOT NULL,
    "dispatchDate" TIMESTAMP(3) NOT NULL,
    "vehicleNumber" TEXT,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DISPATCHED',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dispatches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "entryType" "LedgerEntryType" NOT NULL,
    "debitAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "creditAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "balanceAfter" DECIMAL(15,2) NOT NULL,
    "reference" TEXT,
    "description" TEXT,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "paymentType" TEXT NOT NULL,
    "paymentMode" "PaymentMode" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "billNumber" TEXT,
    "billDocument" TEXT,
    "reference" TEXT,
    "description" TEXT,
    "bankName" TEXT,
    "transactionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cheques" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "chequeNumber" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "chequeDate" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "status" "ChequeStatus" NOT NULL DEFAULT 'PENDING',
    "clearedDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cheques_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_financial_reports" (
    "id" TEXT NOT NULL,
    "reportDate" TIMESTAMP(3) NOT NULL,
    "openingBalance" DECIMAL(15,2) NOT NULL,
    "cashReceipts" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "cashPayments" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "bankReceipts" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "bankPayments" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "chequePayments" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "closingBalance" DECIMAL(15,2) NOT NULL,
    "netPlusMinus" DECIMAL(15,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_financial_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipments" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "shipmentNumber" TEXT NOT NULL,
    "shipmentDate" TIMESTAMP(3) NOT NULL,
    "items" JSONB NOT NULL,
    "rate" DECIMAL(10,2) NOT NULL,
    "totalAmount" DECIMAL(15,2) NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDocument" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "ifscCode" TEXT,
    "branchName" TEXT,
    "accountType" TEXT NOT NULL,
    "openingBalance" DECIMAL(15,2) NOT NULL,
    "currentBalance" DECIMAL(15,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_config" (
    "id" TEXT NOT NULL,
    "configKey" TEXT NOT NULL,
    "configValue" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "activity_logs_userId_idx" ON "activity_logs"("userId");

-- CreateIndex
CREATE INDEX "activity_logs_createdAt_idx" ON "activity_logs"("createdAt");

-- CreateIndex
CREATE INDEX "entities_type_idx" ON "entities"("type");

-- CreateIndex
CREATE INDEX "yarn_purchases_vendorId_idx" ON "yarn_purchases"("vendorId");

-- CreateIndex
CREATE INDEX "yarn_purchases_purchaseDate_idx" ON "yarn_purchases"("purchaseDate");

-- CreateIndex
CREATE INDEX "yarn_purchases_lotNumber_idx" ON "yarn_purchases"("lotNumber");

-- CreateIndex
CREATE UNIQUE INDEX "yarn_stock_yarnPurchaseId_key" ON "yarn_stock"("yarnPurchaseId");

-- CreateIndex
CREATE INDEX "yarn_stock_lotNumber_idx" ON "yarn_stock"("lotNumber");

-- CreateIndex
CREATE INDEX "knitting_issuances_lotNumber_idx" ON "knitting_issuances"("lotNumber");

-- CreateIndex
CREATE INDEX "knitting_issuances_issuedDate_idx" ON "knitting_issuances"("issuedDate");

-- CreateIndex
CREATE UNIQUE INDEX "knitting_outputs_knittingIssuanceId_key" ON "knitting_outputs"("knittingIssuanceId");

-- CreateIndex
CREATE UNIQUE INDEX "knitting_outputs_batchNumber_key" ON "knitting_outputs"("batchNumber");

-- CreateIndex
CREATE INDEX "knitting_outputs_batchNumber_idx" ON "knitting_outputs"("batchNumber");

-- CreateIndex
CREATE UNIQUE INDEX "dyeing_processes_knittingOutputId_key" ON "dyeing_processes"("knittingOutputId");

-- CreateIndex
CREATE INDEX "dyeing_processes_batchNumber_idx" ON "dyeing_processes"("batchNumber");

-- CreateIndex
CREATE INDEX "dyeing_processes_colorName_idx" ON "dyeing_processes"("colorName");

-- CreateIndex
CREATE UNIQUE INDEX "fabric_stock_dyeingProcessId_key" ON "fabric_stock"("dyeingProcessId");

-- CreateIndex
CREATE UNIQUE INDEX "fabric_stock_lotNumber_key" ON "fabric_stock"("lotNumber");

-- CreateIndex
CREATE INDEX "fabric_stock_lotNumber_idx" ON "fabric_stock"("lotNumber");

-- CreateIndex
CREATE INDEX "fabric_stock_colorName_idx" ON "fabric_stock"("colorName");

-- CreateIndex
CREATE INDEX "fabric_stock_gsm_idx" ON "fabric_stock"("gsm");

-- CreateIndex
CREATE INDEX "fabric_ledger_fabricStockId_idx" ON "fabric_ledger"("fabricStockId");

-- CreateIndex
CREATE INDEX "fabric_ledger_transactionDate_idx" ON "fabric_ledger"("transactionDate");

-- CreateIndex
CREATE UNIQUE INDEX "articles_articleNumber_key" ON "articles"("articleNumber");

-- CreateIndex
CREATE INDEX "articles_articleNumber_idx" ON "articles"("articleNumber");

-- CreateIndex
CREATE UNIQUE INDEX "article_variants_sku_key" ON "article_variants"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "article_variants_barcode_key" ON "article_variants"("barcode");

-- CreateIndex
CREATE INDEX "article_variants_articleId_idx" ON "article_variants"("articleId");

-- CreateIndex
CREATE INDEX "article_variants_sku_idx" ON "article_variants"("sku");

-- CreateIndex
CREATE INDEX "article_variants_barcode_idx" ON "article_variants"("barcode");

-- CreateIndex
CREATE INDEX "fabric_issuances_fabricStockId_idx" ON "fabric_issuances"("fabricStockId");

-- CreateIndex
CREATE INDEX "fabric_issuances_issuedDate_idx" ON "fabric_issuances"("issuedDate");

-- CreateIndex
CREATE UNIQUE INDEX "cutting_orders_orderNumber_key" ON "cutting_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "cutting_orders_articleId_idx" ON "cutting_orders"("articleId");

-- CreateIndex
CREATE INDEX "cutting_orders_orderNumber_idx" ON "cutting_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "cutting_outputs_cuttingOrderId_idx" ON "cutting_outputs"("cuttingOrderId");

-- CreateIndex
CREATE INDEX "cutting_outputs_articleVariantId_idx" ON "cutting_outputs"("articleVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "printing_batches_batchNumber_key" ON "printing_batches"("batchNumber");

-- CreateIndex
CREATE INDEX "printing_batches_articleVariantId_idx" ON "printing_batches"("articleVariantId");

-- CreateIndex
CREATE INDEX "printing_batches_batchNumber_idx" ON "printing_batches"("batchNumber");

-- CreateIndex
CREATE INDEX "printing_batches_status_idx" ON "printing_batches"("status");

-- CreateIndex
CREATE UNIQUE INDEX "bundling_batches_batchNumber_key" ON "bundling_batches"("batchNumber");

-- CreateIndex
CREATE INDEX "bundling_batches_articleId_idx" ON "bundling_batches"("articleId");

-- CreateIndex
CREATE INDEX "bundling_batches_batchNumber_idx" ON "bundling_batches"("batchNumber");

-- CreateIndex
CREATE INDEX "bundling_items_bundlingBatchId_idx" ON "bundling_items"("bundlingBatchId");

-- CreateIndex
CREATE INDEX "bundling_items_articleVariantId_idx" ON "bundling_items"("articleVariantId");

-- CreateIndex
CREATE INDEX "stock_movements_articleVariantId_idx" ON "stock_movements"("articleVariantId");

-- CreateIndex
CREATE INDEX "stock_movements_movementType_idx" ON "stock_movements"("movementType");

-- CreateIndex
CREATE INDEX "stock_movements_createdAt_idx" ON "stock_movements"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "sales_orders_orderNumber_key" ON "sales_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "sales_orders_customerId_idx" ON "sales_orders"("customerId");

-- CreateIndex
CREATE INDEX "sales_orders_orderNumber_idx" ON "sales_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "sales_orders_orderDate_idx" ON "sales_orders"("orderDate");

-- CreateIndex
CREATE INDEX "sales_order_items_salesOrderId_idx" ON "sales_order_items"("salesOrderId");

-- CreateIndex
CREATE INDEX "sales_order_items_articleVariantId_idx" ON "sales_order_items"("articleVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "dispatches_salesOrderId_key" ON "dispatches"("salesOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "dispatches_dispatchNumber_key" ON "dispatches"("dispatchNumber");

-- CreateIndex
CREATE INDEX "dispatches_salesOrderId_idx" ON "dispatches"("salesOrderId");

-- CreateIndex
CREATE INDEX "dispatches_dispatchNumber_idx" ON "dispatches"("dispatchNumber");

-- CreateIndex
CREATE INDEX "ledger_entries_entityId_idx" ON "ledger_entries"("entityId");

-- CreateIndex
CREATE INDEX "ledger_entries_entryType_idx" ON "ledger_entries"("entryType");

-- CreateIndex
CREATE INDEX "ledger_entries_entryDate_idx" ON "ledger_entries"("entryDate");

-- CreateIndex
CREATE INDEX "payments_entityId_idx" ON "payments"("entityId");

-- CreateIndex
CREATE INDEX "payments_paymentDate_idx" ON "payments"("paymentDate");

-- CreateIndex
CREATE UNIQUE INDEX "cheques_paymentId_key" ON "cheques"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "cheques_chequeNumber_key" ON "cheques"("chequeNumber");

-- CreateIndex
CREATE INDEX "cheques_entityId_idx" ON "cheques"("entityId");

-- CreateIndex
CREATE INDEX "cheques_chequeNumber_idx" ON "cheques"("chequeNumber");

-- CreateIndex
CREATE INDEX "cheques_status_idx" ON "cheques"("status");

-- CreateIndex
CREATE UNIQUE INDEX "daily_financial_reports_reportDate_key" ON "daily_financial_reports"("reportDate");

-- CreateIndex
CREATE INDEX "daily_financial_reports_reportDate_idx" ON "daily_financial_reports"("reportDate");

-- CreateIndex
CREATE UNIQUE INDEX "shipments_shipmentNumber_key" ON "shipments"("shipmentNumber");

-- CreateIndex
CREATE UNIQUE INDEX "shipments_invoiceNumber_key" ON "shipments"("invoiceNumber");

-- CreateIndex
CREATE INDEX "shipments_customerId_idx" ON "shipments"("customerId");

-- CreateIndex
CREATE INDEX "shipments_shipmentNumber_idx" ON "shipments"("shipmentNumber");

-- CreateIndex
CREATE INDEX "shipments_invoiceNumber_idx" ON "shipments"("invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_accountNumber_key" ON "bank_accounts"("accountNumber");

-- CreateIndex
CREATE UNIQUE INDEX "system_config_configKey_key" ON "system_config"("configKey");

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "yarn_purchases" ADD CONSTRAINT "yarn_purchases_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "yarn_stock" ADD CONSTRAINT "yarn_stock_yarnPurchaseId_fkey" FOREIGN KEY ("yarnPurchaseId") REFERENCES "yarn_purchases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knitting_issuances" ADD CONSTRAINT "knitting_issuances_yarnPurchaseId_fkey" FOREIGN KEY ("yarnPurchaseId") REFERENCES "yarn_purchases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knitting_outputs" ADD CONSTRAINT "knitting_outputs_knittingIssuanceId_fkey" FOREIGN KEY ("knittingIssuanceId") REFERENCES "knitting_issuances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dyeing_processes" ADD CONSTRAINT "dyeing_processes_knittingOutputId_fkey" FOREIGN KEY ("knittingOutputId") REFERENCES "knitting_outputs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fabric_stock" ADD CONSTRAINT "fabric_stock_dyeingProcessId_fkey" FOREIGN KEY ("dyeingProcessId") REFERENCES "dyeing_processes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fabric_ledger" ADD CONSTRAINT "fabric_ledger_fabricStockId_fkey" FOREIGN KEY ("fabricStockId") REFERENCES "fabric_stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_variants" ADD CONSTRAINT "article_variants_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fabric_issuances" ADD CONSTRAINT "fabric_issuances_fabricStockId_fkey" FOREIGN KEY ("fabricStockId") REFERENCES "fabric_stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cutting_orders" ADD CONSTRAINT "cutting_orders_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cutting_outputs" ADD CONSTRAINT "cutting_outputs_cuttingOrderId_fkey" FOREIGN KEY ("cuttingOrderId") REFERENCES "cutting_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cutting_outputs" ADD CONSTRAINT "cutting_outputs_articleVariantId_fkey" FOREIGN KEY ("articleVariantId") REFERENCES "article_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "printing_batches" ADD CONSTRAINT "printing_batches_articleVariantId_fkey" FOREIGN KEY ("articleVariantId") REFERENCES "article_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bundling_batches" ADD CONSTRAINT "bundling_batches_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bundling_items" ADD CONSTRAINT "bundling_items_bundlingBatchId_fkey" FOREIGN KEY ("bundlingBatchId") REFERENCES "bundling_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bundling_items" ADD CONSTRAINT "bundling_items_articleVariantId_fkey" FOREIGN KEY ("articleVariantId") REFERENCES "article_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_articleVariantId_fkey" FOREIGN KEY ("articleVariantId") REFERENCES "article_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_order_items" ADD CONSTRAINT "sales_order_items_salesOrderId_fkey" FOREIGN KEY ("salesOrderId") REFERENCES "sales_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_order_items" ADD CONSTRAINT "sales_order_items_articleVariantId_fkey" FOREIGN KEY ("articleVariantId") REFERENCES "article_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatches" ADD CONSTRAINT "dispatches_salesOrderId_fkey" FOREIGN KEY ("salesOrderId") REFERENCES "sales_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "entities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
