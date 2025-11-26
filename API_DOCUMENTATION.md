# 📚 OMNEX APPAREL ERP - API DOCUMENTATION

Complete API reference for the Omnex Apparel ERP system.

## 🌐 Base URL

```
Development: http://localhost:5000/api/v1
Production: https://api.yourdomain.com/api/v1
```

## 🔐 Authentication

All API requests (except login/register) require authentication via JWT token.

### Headers

```http
Authorization: Bearer <your-jwt-token>
Content-Type: application/json
```

### Response Format

**Success Response:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error description"
}
```

---

## 📁 API Endpoints

### 1. Authentication Module (`/auth`)

#### 1.1 Login

**POST** `/auth/login`

Login with email and password.

**Request Body:**
```json
{
  "email": "admin@omnexapparel.com",
  "password": "Admin@123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "uuid",
      "email": "admin@omnexapparel.com",
      "firstName": "Admin",
      "lastName": "User",
      "role": "ADMIN"
    }
  }
}
```

#### 1.2 Get Current User

**GET** `/auth/me`

Get currently logged-in user details.

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "admin@omnexapparel.com",
      "firstName": "Admin",
      "lastName": "User",
      "role": "ADMIN",
      "isActive": true
    }
  }
}
```

---

### 2. Yarn Management (`/yarn`)

#### 2.1 Get All Yarn Purchases

**GET** `/yarn`

**Query Parameters:**
- `status` (optional): `ORDERED` | `RECEIVED` | `PARTIAL`
- `vendorId` (optional): Filter by vendor UUID

**Response:**
```json
{
  "success": true,
  "data": {
    "yarnPurchases": [
      {
        "id": "uuid",
        "billNumber": "BILL-001",
        "lotNumber": "LOT-001",
        "yarnType": "Cotton 30s",
        "weightKg": "500.00",
        "ratePerKg": "250.00",
        "totalAmount": "125000.00",
        "purchaseDate": "2025-01-01T00:00:00.000Z",
        "status": "RECEIVED",
        "vendor": {
          "id": "uuid",
          "name": "ABC Yarn Suppliers"
        }
      }
    ],
    "total": 1
  }
}
```

#### 2.2 Create Yarn Purchase

**POST** `/yarn`

**Request Body:**
```json
{
  "vendorId": "uuid",
  "billNumber": "BILL-002",
  "lotNumber": "LOT-002",
  "yarnType": "Polyester 40s",
  "weightKg": 300,
  "ratePerKg": 280,
  "purchaseDate": "2025-01-15",
  "receivedDate": "2025-01-15",
  "status": "RECEIVED",
  "notes": "Premium quality yarn"
}
```

---

### 3. Fabric Management (`/fabric`)

#### 3.1 Get All Fabric Stock

**GET** `/fabric`

**Query Parameters:**
- `colorName` (optional): Filter by color
- `gsm` (optional): Filter by GSM
- `status` (optional): `IN_STOCK` | `LOW_STOCK` | `OUT_OF_STOCK`

**Response:**
```json
{
  "success": true,
  "data": {
    "fabricStock": [
      {
        "id": "uuid",
        "lotNumber": "LOT-FAB-001",
        "fabricType": "Jersey",
        "colorName": "Red",
        "colorCode": "#FF0000",
        "gsm": 180,
        "totalKg": "250.00",
        "issuedKg": "50.00",
        "remainingKg": "200.00",
        "status": "IN_STOCK"
      }
    ],
    "total": 1
  }
}
```

#### 3.2 Issue Fabric

**POST** `/fabric/issue`

**Request Body:**
```json
{
  "fabricStockId": "uuid",
  "issuedTo": "CUTTING",
  "issuedKg": 50,
  "issuedDate": "2025-01-20",
  "reference": "CUTTING-ORDER-001",
  "notes": "For Article #8 production"
}
```

---

### 4. Articles & SKU (`/articles`)

#### 4.1 Get All Articles

**GET** `/articles`

**Response:**
```json
{
  "success": true,
  "data": {
    "articles": [
      {
        "id": "uuid",
        "articleNumber": "ART-001",
        "articleName": "Men's T-Shirt",
        "description": "Round neck cotton t-shirt",
        "category": "MENSWEAR",
        "targetQuantity": 1000,
        "articleVariants": [
          {
            "id": "uuid",
            "colorName": "Black",
            "sizeName": "M",
            "sku": "ART-001-BLA-M",
            "barcode": "1234567890123",
            "producedQty": 100,
            "rejectedQty": 5,
            "stockQty": 95,
            "soldQty": 0
          }
        ]
      }
    ],
    "total": 1
  }
}
```

#### 4.2 Create Article

**POST** `/articles`

**Request Body:**
```json
{
  "articleNumber": "ART-002",
  "articleName": "Women's Dress",
  "description": "Floral print summer dress",
  "category": "WOMENSWEAR",
  "targetQuantity": 500
}
```

#### 4.3 Create Article Variant

**POST** `/articles/:id/variants`

**Request Body:**
```json
{
  "colorName": "Blue",
  "colorCode": "#0000FF",
  "sizeName": "L"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Article variant created successfully",
  "data": {
    "variant": {
      "id": "uuid",
      "sku": "ART-002-BLU-L",
      "barcode": "1234567890456",
      "colorName": "Blue",
      "sizeName": "L"
    }
  }
}
```

---

### 5. Sales Orders (`/sales`)

#### 5.1 Create Sales Order

**POST** `/sales`

**Request Body:**
```json
{
  "customerId": "uuid",
  "orderNumber": "SO-001",
  "orderDate": "2025-01-25",
  "discountAmount": 0,
  "items": [
    {
      "articleVariantId": "uuid",
      "quantity": 50,
      "unitPrice": 500
    },
    {
      "articleVariantId": "uuid",
      "quantity": 30,
      "unitPrice": 450
    }
  ],
  "notes": "Urgent delivery required"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Sales order created successfully",
  "data": {
    "salesOrder": {
      "id": "uuid",
      "orderNumber": "SO-001",
      "totalAmount": "38500.00",
      "discountAmount": "0.00",
      "netAmount": "38500.00",
      "status": "PENDING"
    }
  }
}
```

---

### 6. Barcode Operations (`/barcode`)

#### 6.1 Generate Barcode

**POST** `/barcode/generate`

**Request Body:**
```json
{
  "articleVariantId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "variant": {
      "id": "uuid",
      "sku": "ART-001-BLA-M",
      "barcode": "1234567890123",
      "article": "Men's T-Shirt",
      "color": "Black",
      "size": "M"
    }
  }
}
```

#### 6.2 Scan Barcode

**POST** `/barcode/scan`

**Request Body:**
```json
{
  "barcode": "1234567890123",
  "action": "SALE",
  "quantity": 5
}
```

**Actions:**
- `VERIFY` - Just verify the barcode
- `STOCK_IN` - Add to stock
- `STOCK_OUT` - Remove from stock
- `SALE` - Record sale

**Response:**
```json
{
  "success": true,
  "message": "SALE completed successfully",
  "data": {
    "variant": {
      "sku": "ART-001-BLA-M",
      "article": "Men's T-Shirt",
      "previousStock": 95,
      "currentStock": 90,
      "quantityChanged": 5
    }
  }
}
```

---

### 7. Financial Management

#### 7.1 Get All Entities (Customers/Vendors)

**GET** `/entities`

**Query Parameters:**
- `type` (optional): `CUSTOMER` | `VENDOR` | `BOTH`

#### 7.2 Create Payment

**POST** `/payments`

**Request Body:**
```json
{
  "entityId": "uuid",
  "paymentType": "RECEIVED",
  "paymentMode": "CASH",
  "amount": 25000,
  "paymentDate": "2025-01-30",
  "billNumber": "INV-001",
  "reference": "Payment for SO-001",
  "description": "Sales payment received"
}
```

**Payment Types:**
- `RECEIVED` - Payment received from customer
- `MADE` - Payment made to vendor

**Payment Modes:**
- `CASH`
- `BANK`
- `CHEQUE`
- `UPI`
- `CARD`

#### 7.3 Get Ledger Entries

**GET** `/ledger`

**Query Parameters:**
- `entityId` (optional): Filter by entity
- `entryType` (optional): Filter by type
- `startDate` (optional): Start date filter
- `endDate` (optional): End date filter

---

### 8. Reports (`/reports`)

#### 8.1 Yarn Report

**GET** `/reports/yarn?startDate=2025-01-01&endDate=2025-01-31`

#### 8.2 Wastage Report

**GET** `/reports/wastage`

Returns wastage data from knitting and dyeing processes.

#### 8.3 Sales Report

**GET** `/reports/sales?startDate=2025-01-01&endDate=2025-01-31&customerId=uuid`

#### 8.4 Daily Financial Report

**GET** `/reports/daily-financial?date=2025-01-30`

Returns one-page daily financial summary with all cash/bank transactions.

---

### 9. Dashboard (`/dashboard`)

#### 9.1 Production Dashboard

**GET** `/dashboard/production`

**Response:**
```json
{
  "success": true,
  "data": {
    "yarnStock": "2450.50",
    "fabricStock": "1835.75",
    "avgWastagePercent": {
      "knitting": "3.5",
      "dyeing": "2.8"
    },
    "productionStatus": {
      "cuttingInProgress": 5,
      "printingStatus": [...],
      "bundlingInProgress": 3
    }
  }
}
```

#### 9.2 Inventory Dashboard

**GET** `/dashboard/inventory`

#### 9.3 Finance Dashboard

**GET** `/dashboard/finance`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalBankBalance": "1250000.00",
    "outstandingVendors": [...],
    "outstandingCustomers": [...],
    "pendingCheques": 5,
    "recentPayments": [...]
  }
}
```

---

## 🔒 Authorization

Different endpoints require different roles:

| Endpoint | Admin | Production | Store | Cutting | Printing | Sales | Accounts |
|----------|-------|------------|-------|---------|----------|-------|----------|
| /yarn | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| /fabric | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| /cutting | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| /sales | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| /payments | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| /ledger | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| /reports | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## ⚠️ Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (Validation Error) |
| 401 | Unauthorized (Invalid/Missing Token) |
| 403 | Forbidden (Insufficient Permissions) |
| 404 | Not Found |
| 409 | Conflict (Duplicate Record) |
| 429 | Too Many Requests (Rate Limit) |
| 500 | Internal Server Error |

---

## 📝 Rate Limiting

- **General API:** 100 requests per 15 minutes
- **Authentication:** 5 requests per 15 minutes

---

## 🧪 Testing with Postman/cURL

### Example cURL Requests

**Login:**
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@omnexapparel.com","password":"Admin@123"}'
```

**Get Yarn Purchases:**
```bash
curl -X GET http://localhost:5000/api/v1/yarn \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Create Sales Order:**
```bash
curl -X POST http://localhost:5000/api/v1/sales \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "customerId": "uuid",
    "orderNumber": "SO-001",
    "orderDate": "2025-01-25",
    "items": [{"articleVariantId": "uuid", "quantity": 50, "unitPrice": 500}]
  }'
```

---

**For complete interactive API documentation, visit the Swagger UI (coming soon):**
`http://localhost:5000/api-docs`

