# 🏗️ OMNEX APPAREL ERP - TECHNICAL ARCHITECTURE

Comprehensive technical architecture documentation for the Omnex Apparel ERP system.

## 📐 System Architecture Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Web App    │  │  Mobile PWA  │  │  Barcode     │      │
│  │  (Next.js)   │  │  (Future)    │  │  Scanner     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTPS/REST API
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                     Application Layer                        │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Express.js Backend API                  │   │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐       │   │
│  │  │  Auth  │ │Material│ │Finance │ │Reports │       │   │
│  │  └────────┘ └────────┘ └────────┘ └────────┘       │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Data Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  PostgreSQL  │  │    Redis     │  │  File        │      │
│  │  (Primary    │  │  (Cache)     │  │  Storage     │      │
│  │   Database)  │  │              │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Technology Stack

### Backend Technologies

| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| Runtime | Node.js | 18+ | JavaScript runtime |
| Framework | Express.js | 4.18 | Web framework |
| Language | TypeScript | 5.3 | Type-safe development |
| Database | PostgreSQL | 15+ | Primary data store |
| ORM | Prisma | 5.7 | Database access layer |
| Cache | Redis | 7+ | Caching & sessions |
| Auth | JWT | 9.0 | Authentication |
| Validation | Zod | 3.22 | Schema validation |
| Logging | Winston | 3.11 | Application logging |
| Real-time | Socket.io | 4.6 | WebSocket communication |
| Security | Helmet | 7.1 | Security headers |

### Frontend Technologies

| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| Framework | Next.js | 14.0 | React framework |
| UI Library | Material-UI | 5.15 | Component library |
| State | Zustand | 4.4 | State management |
| Data Fetching | TanStack Query | 5.17 | Server state management |
| Forms | React Hook Form | 7.49 | Form handling |
| Validation | Zod | 3.22 | Form validation |
| Charts | Recharts | 2.10 | Data visualization |
| Barcode | React Barcode | 1.4 | Barcode generation |
| PDF | jsPDF | 2.5 | PDF generation |
| Excel | XLSX | 0.18 | Excel export |

## 📦 Project Structure

### Monorepo Organization

```
omnex-apparel-erp/
├── apps/
│   ├── backend/              # Express.js API
│   │   ├── prisma/
│   │   │   ├── schema.prisma # Database schema
│   │   │   └── seed.ts       # Database seeding
│   │   ├── src/
│   │   │   ├── controllers/  # Route controllers
│   │   │   ├── middleware/   # Express middleware
│   │   │   ├── routes/       # API routes
│   │   │   ├── utils/        # Utilities
│   │   │   └── server.ts     # Entry point
│   │   ├── .env.example
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── frontend/             # Next.js application
│       ├── src/
│       │   ├── app/          # Next.js app router
│       │   ├── components/   # React components
│       │   ├── lib/          # Utilities
│       │   ├── store/        # Zustand stores
│       │   └── theme/        # MUI theme
│       ├── package.json
│       ├── next.config.js
│       └── tsconfig.json
│
├── packages/                 # Shared packages (future)
│   ├── types/               # Shared TypeScript types
│   └── utils/               # Shared utilities
│
├── docs/                    # Documentation
├── scripts/                 # Build & deployment scripts
├── package.json             # Root package.json
├── README.md
├── SETUP_GUIDE.md
├── DEPLOYMENT_GUIDE.md
└── ARCHITECTURE.md (this file)
```

## 🗄️ Database Architecture

### Entity-Relationship Overview

**Core Entities:**
1. **Users** - System users with role-based access
2. **Entities** - Customers and vendors
3. **YarnPurchase** → **YarnStock** - Raw material tracking
4. **KnittingIssuance** → **KnittingOutput** - Fabric production
5. **DyeingProcess** → **FabricStock** - Colored fabric inventory
6. **Article** → **ArticleVariant** - Product catalog
7. **CuttingOrder** → **CuttingOutput** - Cut pieces production
8. **PrintingBatch** - External processing
9. **BundlingBatch** → **BundlingItem** - Final assembly
10. **SalesOrder** → **SalesOrderItem** - Customer orders
11. **Dispatch** - Delivery tracking
12. **LedgerEntry** - Financial transactions
13. **Payment**, **Cheque** - Payment tracking
14. **Shipment** - Shipping & invoicing

### Data Flow

```
Yarn Purchase
    ↓
Yarn Stock
    ↓
Knitting Issuance → Knitting Output
    ↓
Dyeing Process → Fabric Stock
    ↓
Cutting Order → Cutting Output
    ↓
Printing Batch (optional)
    ↓
Bundling Batch → Bundling Item
    ↓
Ready Stock (Article Variant)
    ↓
Sales Order → Sales Order Item
    ↓
Dispatch → Delivery
```

### Key Database Features

**1. ACID Transactions**
- All critical operations wrapped in database transactions
- Ensures data consistency across related tables

**2. Automatic Calculations**
- Wastage calculation (Yarn → Knitting → Dyeing)
- Stock balances automatically updated
- Ledger balances computed on-the-fly

**3. Audit Trail**
- All changes tracked in ActivityLog
- User actions recorded with timestamps
- IP address logging for security

**4. Indexes**
- Optimized indexes on foreign keys
- Date-based indexes for reporting
- Unique constraints on critical fields (email, barcode, etc.)

## 🔐 Security Architecture

### Authentication & Authorization

**JWT-Based Authentication**
```typescript
Flow:
1. User logs in with email/password
2. Server validates credentials
3. Server generates JWT token (7-day expiry)
4. Token sent to client
5. Client includes token in Authorization header
6. Server validates token on each request
```

**Role-Based Access Control (RBAC)**
```typescript
Roles:
- ADMIN: Full system access
- PRODUCTION_MANAGER: Production workflow
- STORE_MANAGER: Inventory management
- CUTTING_SUPERVISOR: Cutting operations
- PRINTING_EMBROIDERY_SUPERVISOR: External processing
- SALES_DISPATCH_MANAGER: Sales & dispatch
- ACCOUNTS_FINANCE: Financial operations

Middleware: authorize(...roles)
```

### Data Security

**1. Password Security**
- bcrypt hashing (10 salt rounds)
- Minimum 6 characters required
- Never stored in plain text

**2. SQL Injection Prevention**
- Prisma ORM with parameterized queries
- No raw SQL execution

**3. XSS Protection**
- Helmet middleware for security headers
- Content Security Policy (CSP)
- Input sanitization with Zod

**4. CSRF Protection**
- SameSite cookie attributes
- Token-based requests

**5. Rate Limiting**
- 100 requests per 15 minutes (general)
- 5 requests per 15 minutes (authentication)

## 📡 API Architecture

### RESTful API Design

**Base URL:** `/api/v1`

**Versioning:** URL-based versioning for backward compatibility

**Response Format:**
```typescript
// Success Response
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}

// Error Response
{
  "success": false,
  "message": "Error description",
  "errors": [ ... ]  // Optional validation errors
}
```

### API Modules

**1. Authentication Module** (`/api/v1/auth`)
- POST `/login` - User login
- POST `/register` - User registration (admin only)
- GET `/me` - Get current user
- POST `/change-password` - Change password

**2. Material & Production Module**
- `/yarn` - Yarn management (CRUD + stock)
- `/knitting` - Knitting operations
- `/dyeing` - Dyeing process tracking
- `/fabric` - Fabric inventory
- `/articles` - Product catalog
- `/cutting` - Cutting operations
- `/printing` - Printing & embroidery
- `/bundling` - Final assembly

**3. Sales Module**
- `/sales` - Sales orders
- `/dispatch` - Dispatch management
- `/shipments` - Shipment & invoicing

**4. Barcode Module**
- `/barcode/generate` - Generate barcodes
- `/barcode/scan` - Scan & process
- `/barcode/print` - Print barcodes

**5. Finance Module**
- `/entities` - Customers & vendors
- `/ledger` - Ledger entries
- `/payments` - Payment tracking
- `/cheques` - Cheque management

**6. Reporting Module**
- `/reports/*` - Various reports
- `/dashboard/*` - Dashboard data

### API Error Handling

**Centralized Error Handler**
```typescript
Types of Errors:
1. Validation Errors (400) - Zod validation
2. Authentication Errors (401) - Invalid/expired token
3. Authorization Errors (403) - Insufficient permissions
4. Not Found Errors (404) - Resource not found
5. Conflict Errors (409) - Duplicate records
6. Server Errors (500) - Internal errors
```

## 🎨 Frontend Architecture

### Component Structure

**Atomic Design Pattern**
```
src/components/
├── atoms/          # Basic UI elements
├── molecules/      # Simple component combinations
├── organisms/      # Complex UI sections
├── templates/      # Page layouts
└── layout/         # Layout components
```

### State Management

**1. Server State (TanStack Query)**
- API data fetching
- Caching & synchronization
- Automatic refetching
- Optimistic updates

**2. Client State (Zustand)**
- Authentication state
- UI state (modals, drawers)
- User preferences

**3. Form State (React Hook Form)**
- Form inputs
- Validation
- Submission handling

### Routing

**App Router (Next.js 14)**
```
src/app/
├── page.tsx              # Home (redirect)
├── login/page.tsx        # Login
├── dashboard/page.tsx    # Dashboard
├── yarn/page.tsx         # Yarn management
├── fabric/page.tsx       # Fabric store
├── sales/page.tsx        # Sales orders
├── ledger/page.tsx       # Financial ledger
└── settings/
    ├── profile/page.tsx
    └── users/page.tsx
```

## 🔄 Data Flow Architecture

### Request Flow

```
1. User Action (Frontend)
        ↓
2. API Request (axios)
        ↓
3. Authentication Middleware (JWT validation)
        ↓
4. Authorization Middleware (Role check)
        ↓
5. Route Handler
        ↓
6. Controller (Business logic)
        ↓
7. Prisma ORM
        ↓
8. PostgreSQL Database
        ↓
9. Response (JSON)
        ↓
10. Frontend Update (TanStack Query)
        ↓
11. UI Re-render
```

### Transaction Example

**Creating a Sales Order:**
```typescript
Transaction Steps:
1. Validate customer & items
2. Create sales order record
3. Create sales order items
4. Update article variant stock (decrement)
5. Create stock movement records
6. Update customer ledger
7. Create ledger entry
8. Commit transaction or rollback on error
```

## 📊 Performance Optimizations

### Backend Optimizations

**1. Database Query Optimization**
- Prisma query optimization
- Eager loading with `include`
- Selective field loading with `select`
- Database indexes on frequently queried fields

**2. Caching Strategy**
- Redis caching for frequently accessed data
- Cache invalidation on data updates
- TTL-based cache expiry

**3. Pagination**
- All list endpoints support pagination
- Configurable page size
- Cursor-based pagination for large datasets

**4. Connection Pooling**
- PostgreSQL connection pooling via Prisma
- Redis connection reuse

### Frontend Optimizations

**1. Code Splitting**
- Next.js automatic code splitting
- Dynamic imports for heavy components
- Route-based splitting

**2. Image Optimization**
- Next.js Image component
- Lazy loading
- Responsive images

**3. Data Fetching**
- TanStack Query caching
- Stale-while-revalidate strategy
- Prefetching for predictable navigation

**4. Bundle Optimization**
- Tree shaking
- Minification
- Compression

## 🔍 Monitoring & Logging

### Application Logging

**Winston Logger Configuration**
```typescript
Levels:
- error: Error messages
- warn: Warning messages
- info: Informational messages
- debug: Debug messages (dev only)

Transports:
- Console (development)
- File (production)
- External service (optional)
```

### Activity Logging

**All user actions logged:**
- User ID
- Action type
- Module
- Details (JSON)
- IP address
- Timestamp

### Performance Monitoring

**Metrics to Track:**
- API response times
- Database query times
- Error rates
- User activity
- System resource usage

## 🧪 Testing Strategy

### Backend Testing

**1. Unit Tests**
- Controller logic
- Utility functions
- Validation schemas

**2. Integration Tests**
- API endpoint testing
- Database operations
- Authentication flows

**3. E2E Tests**
- Complete workflow testing
- User journey testing

### Frontend Testing

**1. Component Tests**
- React component testing
- UI interaction testing

**2. Integration Tests**
- Form submission
- API integration

## 🚀 Scalability Considerations

### Horizontal Scaling

**Application Layer:**
- Stateless backend (can run multiple instances)
- Load balancer distribution
- PM2 cluster mode

**Database Layer:**
- PostgreSQL replication (master-slave)
- Read replicas for reporting
- Connection pooling

**Cache Layer:**
- Redis cluster mode
- Cache sharding

### Vertical Scaling

- Upgrade server resources (CPU, RAM)
- Database tuning
- Query optimization

## 📈 Future Enhancements

### Planned Features

1. **Mobile Application**
   - React Native mobile app
   - Barcode scanning via camera
   - Offline mode support

2. **Advanced Analytics**
   - Machine learning predictions
   - Demand forecasting
   - Wastage pattern analysis

3. **Integrations**
   - Accounting software (Tally, QuickBooks)
   - E-commerce platforms
   - Shipping APIs

4. **Microservices**
   - Split into domain-specific services
   - Message queue (RabbitMQ/Kafka)
   - Service mesh

5. **Multi-tenant**
   - Support multiple companies
   - Tenant isolation
   - White-label solution

## 📝 Development Best Practices

### Code Standards

- TypeScript strict mode
- ESLint for linting
- Prettier for formatting
- Conventional commits

### Git Workflow

- Feature branch workflow
- Pull request reviews
- Automated testing on PR
- Protected main branch

### Documentation

- JSDoc comments for functions
- API documentation (Swagger)
- Component documentation (Storybook)
- Architecture diagrams

---

**Document Version:** 1.0  
**Last Updated:** November 2025  
**Maintained By:** Omnex Apparel Development Team

