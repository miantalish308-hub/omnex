# 🧪 Quick Test Guide - Omnex Apparel ERP

## ✅ Pre-Flight Checklist

### 1. Servers Running
- ✅ Backend: http://localhost:5000/health
- ✅ Frontend: http://localhost:3000

### 2. Database Ready
- ✅ PostgreSQL running
- ✅ Database: `omnex_erp`
- ✅ Migrations applied
- ✅ Seed data loaded

## 🧪 Test Scenarios

### Test 1: Login ✅
1. Open http://localhost:3000
2. Should redirect to /login
3. Login with:
   - Email: `admin@omnexapparel.com`
   - Password: `Admin@123`
4. Should redirect to /dashboard
5. **Expected:** Dashboard loads, sidebar shows all modules

### Test 2: Add Yarn Purchase ✅
1. Click "Yarn" in sidebar
2. Click "Add Yarn Purchase"
3. Fill form:
   - Vendor: ABC Yarn Suppliers
   - Bill Number: YP-001
   - Lot Number: LOT-2024-001
   - Yarn Type: Cotton 30s
   - Weight: 100 kg
   - Rate: ₹250/kg
   - Date: Today
4. Click "Add Purchase"
5. **Expected:** Success message, yarn appears in table

### Test 3: Create Article with Variants ✅
1. Click "Articles" in sidebar
2. Click "Create Article"
3. Fill form:
   - Article Number: TSH-001
   - Article Name: Basic T-Shirt
   - Category: Casual Wear
4. Click "Create"
5. Click on article to expand
6. Click "Add Variant"
7. Add variant:
   - Color: Red
   - Size: M
8. Click "Add Variant"
9. **Expected:** Variant created with auto-generated SKU and Barcode

### Test 4: Add Customer ✅
1. Click "Customers & Vendors"
2. Ensure "Customers" tab is selected
3. Click "Add Customer"
4. Fill form:
   - Name: Test Fashion Store
   - Contact: John Doe
   - Phone: 9876543210
   - Email: test@fashion.com
   - Address: 123 Market St
   - GST: GST123TEST
5. Click "Add"
6. **Expected:** Customer created, appears in table

### Test 5: Create Sales Order ✅
1. Click "Sales" in sidebar
2. Click "Create Sales Order"
3. Fill form:
   - Customer: Test Fashion Store (or any existing)
   - Order Number: SO-001
   - Date: Today
4. Add Item:
   - Select article variant (the one you created)
   - Quantity: 10
   - Unit Price: 500
5. Click "Add Item" if you want more items
6. Discount: 100 (optional)
7. Click "Create Order"
8. **Expected:** Sales order created, appears in table with calculated totals

### Test 6: Add Fabric Receipt ✅
1. Click "Fabric" in sidebar
2. Click "Add Fabric Receipt"
3. Fill form:
   - Challan: FCH-001
   - Source Yarn: Select the yarn lot you created
   - Fabric Type: Jersey
   - Color: White
   - Fabric Weight: 90 kg
   - Yarn Consumed: 95 kg
   - Date: Today
4. Click "Add Receipt"
5. **Expected:** Fabric receipt created, linked to yarn lot

### Test 7: Record Payment ✅
1. Click "Ledger" in sidebar
2. Select "Payments" tab
3. Click "Record Transaction"
4. Fill form:
   - Date: Today
   - Reference: PAY-001
   - Party: ABC Yarn Suppliers
   - Bank Account: Select existing
   - Amount: 25000
   - Mode: Bank Transfer
   - Description: Payment for yarn purchase
5. Click "Record Transaction"
6. **Expected:** Transaction recorded, appears in table

### Test 8: Navigation & Persistence ✅
1. Click through all sidebar items
2. Each should load without errors
3. Refresh the page (F5)
4. **Expected:** Should stay logged in, not redirect to login

### Test 9: Logout ✅
1. Click "Logout" button in top-right
2. **Expected:** Redirect to login page, can't access dashboard without login

## 🔍 What to Look For

### ✅ Success Indicators
- Forms submit successfully
- Data appears in tables immediately
- No console errors (F12 → Console)
- Toast/alert messages show success
- Tables populate with data
- Numbers calculate correctly

### ❌ Red Flags
- "Not Found" errors
- Blank pages
- API errors in console
- Forms not submitting
- Data not appearing
- Authentication loops

## 📊 Sample Data Available

### Pre-loaded from Seed:
- **Users:** Admin, Production Manager, Store Manager, etc.
- **Vendors:** ABC Yarn Suppliers, XYZ Dyeing Works
- **Customers:** Fashion Retail Store, Garment Wholesalers
- **Bank Account:** Omnex Apparel Business Account

### You Need to Create:
- Yarn purchases
- Fabric receipts
- Articles and variants
- Sales orders
- Ledger transactions

## 🐛 Debugging

### Check Backend Logs
Look at terminal where `npx ts-node src/server-simple.ts` is running
- API requests should log
- Errors will show here

### Check Frontend Logs
1. Press F12 in browser
2. Go to Console tab
3. Look for:
   - API errors (red)
   - Network failures
   - JavaScript errors

### Check Database
```sql
-- In pgAdmin or psql
SELECT * FROM "User" LIMIT 5;
SELECT * FROM "Entity" LIMIT 5;
SELECT * FROM "YarnPurchase" LIMIT 5;
SELECT * FROM "Article" LIMIT 5;
```

## ⚡ Quick Commands

### Restart Backend
```bash
# Stop: Ctrl+C in backend terminal
cd D:\ominox\apps\backend
npx ts-node src/server-simple.ts
```

### Restart Frontend
```bash
# Stop: Ctrl+C in frontend terminal
cd D:\ominox\apps\frontend
npm run dev
```

### Reset Database (if needed)
```bash
cd D:\ominox\apps\backend
npx prisma migrate reset
# This will drop all data and re-seed
```

## 🎯 Success Criteria

Your system is working if:
- ✅ All 9 test scenarios pass
- ✅ No console errors
- ✅ Data persists after refresh
- ✅ Authentication works properly
- ✅ Forms validate and submit
- ✅ Tables display data correctly
- ✅ Navigation doesn't cause blank pages

---

**Happy Testing! 🚀**

