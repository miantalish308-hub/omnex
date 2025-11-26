# Omnex Apparel ERP System - User Guide

## 🎯 Overview
Complete ERP system for garment manufacturing with full traceability from Yarn to Final Garment to Sale.

## 🔐 Login Credentials

### Admin Access
- **Email:** admin@omnexapparel.com
- **Password:** Admin@123

### Other Users
- **Production Manager:** production@omnexapparel.com / Production@123
- **Store Manager:** store@omnexapparel.com / Store@123
- **Accounts:** accounts@omnexapparel.com / Accounts@123
- **Sales Manager:** sales@omnexapparel.com / Sales@123

## 📋 System Modules

### 1. **Yarn Management** 📦
Track yarn purchases from vendors with complete lot traceability.

**How to Add Yarn Purchase:**
1. Navigate to "Yarn" from sidebar
2. Click "Add Yarn Purchase"
3. Fill in details:
   - Select Vendor (e.g., ABC Yarn Suppliers)
   - Bill Number
   - Lot Number (for traceability)
   - Yarn Type
   - Weight in kg
   - Rate per kg
   - Purchase Date
4. Click "Add Purchase"

**Features:**
- View all yarn purchases
- Track lot numbers
- Monitor vendor-wise purchases
- Track yarn consumption

### 2. **Fabric Management** 🧵
Track fabric production from yarn with consumption tracking.

**How to Add Fabric Receipt:**
1. Navigate to "Fabric"
2. Click "Add Fabric Receipt"
3. Select source yarn lot
4. Enter fabric details (type, color, weight)
5. Specify yarn consumption
6. Submit

**Features:**
- Link fabric to source yarn (traceability)
- Track yarn-to-fabric conversion
- Monitor fabric stock

### 3. **Articles & SKU** 👕
Manage products with variants (color/size) and automatic barcode generation.

**How to Create Article:**
1. Navigate to "Articles"
2. Click "Create Article"
3. Enter Article Number and Name
4. Add description and category
5. Submit

**How to Add Variant:**
1. Click on any article to expand
2. Click "Add Variant"
3. Enter Color Name and Size
4. System auto-generates SKU and Barcode
5. Submit

**Features:**
- Multi-variant products (color × size)
- Automatic SKU generation
- Barcode generation
- Stock tracking per variant
- Production vs Sales tracking

### 4. **Customers & Vendors** 🤝
Manage business entities with account balances.

**How to Add Customer/Vendor:**
1. Navigate to "Customers & Vendors"
2. Select tab (Customers/Vendors)
3. Click "Add Customer" or "Add Vendor"
4. Fill in details:
   - Name, Contact Person
   - Phone, Email, Address
   - GST Number, PAN Number
   - Opening Balance
5. Submit

**Features:**
- Separate customer and vendor management
- GST/PAN tracking
- Current balance tracking
- Active/Inactive status

### 5. **Sales Orders** 💰
Create and manage customer orders with multiple items.

**How to Create Sales Order:**
1. Navigate to "Sales"
2. Click "Create Sales Order"
3. Select Customer
4. Enter Order Number and Date
5. Add Items:
   - Select Article Variant (Product + Color + Size)
   - Enter Quantity
   - Enter Unit Price
6. Add more items if needed
7. Enter discount (optional)
8. Submit

**Features:**
- Multi-item orders
- Automatic total calculation
- Order status tracking
- Payment status tracking
- Customer-wise sales history

### 6. **Ledger & Accounts** 📊
Track all financial transactions.

**How to Record Transaction:**
1. Navigate to "Ledger"
2. Select tab (Payments/Receipts/Journal)
3. Click "Record Transaction"
4. Fill in details:
   - Date and Reference Number
   - Select Party (Customer/Vendor)
   - Select Bank Account
   - Enter Amount
   - Choose Payment Mode (Cash/Bank/UPI/Cheque)
   - Add Description
5. Submit

**Features:**
- Payment vouchers
- Receipt vouchers
- Journal entries
- Bank account tracking
- Party-wise account statements
- Real-time balance updates

### 7. **Production Departments** 🏭

The following departments are ready for future development:
- **Cutting** - Fabric cutting and bundle creation
- **Knitting** - Knitting operations
- **Dyeing** - Fabric dyeing and color management
- **Printing** - Printing and design management
- **Bundling** - Garment bundling and packaging
- **Dispatch** - Shipment and delivery tracking

## 🔄 Complete Traceability Flow

### Example: From Yarn to Sale

1. **Purchase Yarn**
   - Vendor: ABC Yarn Suppliers
   - Lot: YRN-001
   - Weight: 100 kg

2. **Receive Fabric**
   - Source Yarn: YRN-001
   - Yarn Used: 95 kg
   - Fabric Produced: 90 kg

3. **Create Article**
   - Article: T-SHIRT-001
   - Variants: Red-M, Red-L, Blue-M, Blue-L
   - Each gets unique SKU and Barcode

4. **Production** (Future)
   - Cut fabric → Bundles
   - Stitch → Final garments
   - QC → Ready stock
   - Update stock per SKU

5. **Create Sales Order**
   - Customer: Fashion Retail Store
   - Items: T-SHIRT-001 (Red-M: 50 pcs, Blue-L: 30 pcs)
   - Generate invoice

6. **Record Payment**
   - Receipt from customer
   - Update ledger
   - Update customer balance

## 💡 Tips & Best Practices

### 1. **Always Use Lot Numbers**
- Yarn lot numbers ensure complete traceability
- Link fabric to specific yarn lots
- Track which yarn was used in which fabric

### 2. **Create Variants Before Sales**
- Create all color/size combinations first
- System needs SKUs before you can sell

### 3. **Record Transactions Daily**
- Keep ledger up to date
- Record payments/receipts immediately
- Maintain accurate party balances

### 4. **Use Reference Numbers**
- Bill numbers for purchases
- Order numbers for sales
- Challan numbers for fabric
- Voucher numbers for payments

### 5. **Regular Stock Check**
- Monitor stock levels in Articles
- Check produced vs sold quantities
- Track pending orders

## 🔧 Technical Details

### Database
- PostgreSQL with Prisma ORM
- All transactions are logged
- Audit trails maintained

### Security
- JWT authentication
- Role-based access control
- Encrypted passwords
- Protected API endpoints

### Features
- Real-time data updates
- Responsive design (works on mobile/tablet)
- Fast search and filtering
- Export capabilities (future)

## 🚀 Quick Start Workflow

### Day 1: Setup
1. Login as Admin
2. Verify vendors and customers are loaded
3. Create bank account if not present
4. Configure system settings

### Day 2: Master Data
1. Add your products (Articles)
2. Create variants for each product
3. Add all customers and vendors
4. Set opening balances

### Day 3: Operations
1. Start recording yarn purchases
2. Add fabric receipts
3. Create sales orders
4. Record payments/receipts

## 📱 Browser Support
- Chrome (Recommended)
- Firefox
- Edge
- Safari

## 🆘 Troubleshooting

### "Not Found" Error on Navigation
- Clear browser cache
- Refresh the page
- Ensure both backend and frontend are running

### Authentication Issues
- Clear browser cache and local storage
- Use incognito mode to test
- Verify credentials

### API Errors
- Check backend console for errors
- Verify database connection
- Ensure all services are running

## 📞 Support
For issues or questions, check the server console logs:
- Backend: Terminal where backend is running
- Frontend: Terminal where frontend is running
- Browser Console: F12 → Console tab

---

**Built with ❤️ for Omnex Apparel**

