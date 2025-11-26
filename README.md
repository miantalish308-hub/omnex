# 🏭 OMNEX APPAREL ERP SYSTEM

**Complete Enterprise Resource Planning System for Garment Manufacturing**

## 📋 Overview

Omnex Apparel ERP is a comprehensive, industrial-grade system designed to manage the complete garment manufacturing workflow from raw material (yarn) to final product sales and financial management.

## 🎯 Key Features

### Production Management
- **Yarn Management** - Purchase tracking, lot management, inventory
- **Knitting Process** - Yarn issuance, fabric output tracking
- **Dyeing Process** - Input/output tracking, color management
- **Fabric Store** - Multi-dimensional inventory (color, GSM, type, lot)
- **Cutting Department** - Fabric consumption, piece production
- **Printing & Embroidery** - External process tracking
- **Bundling & Finishing** - Final production stage

### Inventory & Traceability
- Complete traceability: Yarn → Fabric → Garment → Sale
- Automatic wastage calculation at each stage
- Real-time inventory updates
- Article/SKU-wise tracking
- Barcode generation and scanning

### Financial Management
- Customer & Vendor ledger system
- Daily financial reports (one-page summary)
- Bill payment management
- Bank & cheque handling
- Shipment invoicing
- Multi-mode payments (Cash, Bank, Cheque)

### Reports & Analytics
- Production dashboards
- Inventory dashboards
- Financial dashboards
- 15+ comprehensive reports
- Real-time analytics

### User Management
- Role-based access control (RBAC)
- 7 predefined user roles
- Activity logging

## 🛠️ Technology Stack

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js with TypeScript
- **Database:** PostgreSQL 15+
- **ORM:** Prisma
- **Cache:** Redis
- **Authentication:** JWT + bcrypt
- **Validation:** Zod
- **Logging:** Winston

### Frontend
- **Framework:** Next.js 14 (React 18)
- **Language:** TypeScript
- **UI Library:** Material-UI (MUI)
- **State Management:** Zustand
- **Data Fetching:** TanStack Query (React Query)
- **Forms:** React Hook Form + Zod
- **Charts:** Recharts
- **Barcode:** JsBarcode / React-Barcode
- **PDF:** jsPDF, React-PDF

### DevOps & Tools
- **API Documentation:** Swagger/OpenAPI
- **Testing:** Jest, React Testing Library
- **Linting:** ESLint, Prettier
- **Version Control:** Git

## 📁 Project Structure

```
omnex-apparel-erp/
├── apps/
│   ├── backend/          # Express API server
│   └── frontend/         # Next.js application
├── packages/
│   ├── database/         # Prisma schema & migrations
│   ├── types/            # Shared TypeScript types
│   └── utils/            # Shared utilities
├── docs/                 # Documentation
└── scripts/              # Build & deployment scripts
```

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18.0.0
- PostgreSQL >= 15.0
- Redis >= 7.0
- npm >= 9.0.0

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd omnex-apparel-erp
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
# Backend (.env in apps/backend)
cp apps/backend/.env.example apps/backend/.env

# Frontend (.env in apps/frontend)
cp apps/frontend/.env.example apps/frontend/.env
```

4. **Configure database**
Edit `apps/backend/.env` with your PostgreSQL credentials:
```
DATABASE_URL="postgresql://user:password@localhost:5432/omnex_erp"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key-here"
```

5. **Run database migrations**
```bash
npm run db:migrate
npm run db:seed
```

6. **Start development servers**
```bash
npm run dev
```

This will start:
- Backend API: http://localhost:5000
- Frontend: http://localhost:3000

### Default Admin Credentials
```
Email: admin@omnexapparel.com
Password: Admin@123
```

## 📚 Module Documentation

### A) Material & Production Module
1. Yarn Management
2. Knitting → Dyeing → In-house Receiving
3. Fabric Store / Inventory
4. Cutting Department
5. Printing & Embroidery Tracking
6. Bundling & Final Production
7. Article / SKU Summary

### B) Barcode & Sales Module
8. Barcode Module
9. Sales & Dispatch

### C) Billing, Finance & Ledger Module
10. Customer & Vendor Ledger System
11. Daily One-Page Financial Report
12. Bill Payment Management
13. Bank & Cheque Module
14. Shipment & Auto Invoice Module

### D) Reports & Dashboards
15. Comprehensive Reports (15+ types)
16. Real-time Dashboards (3 main dashboards)

### E) User Management
17. Role-based Access Control

## 🔐 User Roles

1. **Admin** - Full system access
2. **Production Manager** - Production workflow management
3. **Store Manager** - Inventory & fabric store management
4. **Cutting Supervisor** - Cutting department operations
5. **Printing & Embroidery Supervisor** - External process tracking
6. **Sales & Dispatch Manager** - Sales, dispatch, barcode scanning
7. **Accounts/Finance** - Financial operations & reporting

## 📊 API Documentation

Once the backend is running, access API documentation at:
- **Swagger UI:** http://localhost:5000/api-docs
- **Postman Collection:** Available in `docs/postman/`

## 🧪 Testing

```bash
# Run all tests
npm run test

# Run backend tests
npm run test --workspace=backend

# Run frontend tests
npm run test --workspace=frontend
```

## 🏗️ Building for Production

```bash
# Build all packages
npm run build

# Build backend only
npm run build:backend

# Build frontend only
npm run build:frontend
```

## 📦 Deployment

### Backend Deployment
```bash
cd apps/backend
npm run build
npm start
```

### Frontend Deployment
```bash
cd apps/frontend
npm run build
npm start
```

## 🔧 Configuration

### Database Configuration
- See `apps/backend/prisma/schema.prisma`
- Migration files in `apps/backend/prisma/migrations/`

### Environment Variables
- Backend: `apps/backend/.env`
- Frontend: `apps/frontend/.env`

## 📈 Performance Optimization

- Redis caching for frequently accessed data
- Database indexing on critical fields
- Pagination for large datasets
- Image optimization for barcode/document uploads
- Code splitting in frontend
- API response compression

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control (RBAC)
- SQL injection prevention (Prisma ORM)
- XSS protection
- CORS configuration
- Rate limiting
- Input validation with Zod

## 🐛 Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL service
pg_isready

# Test connection
psql -U <username> -d omnex_erp
```

### Redis Connection Issues
```bash
# Check Redis service
redis-cli ping
```

## 📞 Support

For issues and questions:
- Create an issue in the repository
- Contact: support@omnexapparel.com

## 📄 License

Proprietary - Omnex Apparel © 2025

## 🙏 Acknowledgments

Built with modern, industry-standard technologies to ensure scalability, maintainability, and performance.

---

**Version:** 1.0.0  
**Last Updated:** November 2025  
**Status:** Production Ready

