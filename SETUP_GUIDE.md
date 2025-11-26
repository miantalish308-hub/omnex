# 🚀 OMNEX APPAREL ERP - SETUP GUIDE

Complete step-by-step guide to set up and run the Omnex Apparel ERP system.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 18.0.0 ([Download](https://nodejs.org/))
- **PostgreSQL** >= 15.0 ([Download](https://www.postgresql.org/download/))
- **Redis** >= 7.0 ([Download]())
- **npm** >= 9.0.0 (comes with Node.js)
- **Git** (optional, for version control)

### Verify Installation

```bash
node --version  # Should be >= 18.0.0
npm --version   # Should be >= 9.0.0
psql --version  # Should be >= 15.0
redis-cli --version  # Should be >= 7.0
```

## 🔧 Installation Steps

### 1. Clone or Extract the Project

```bash
# If using Git
git clone <repository-url>
cd omnex-apparel-erp

# Or extract the ZIP file and navigate to the directory
cd omnex-apparel-erp
```

### 2. Install Dependencies

```bash
# Install all workspace dependencies
npm install
```

This will install dependencies for both backend and frontend applications.

### 3. Database Setup

#### Step 3.1: Create PostgreSQL Database

```bash
# Open PostgreSQL terminal
psql -U postgres

# In PostgreSQL terminal, run:
CREATE DATABASE omnex_erp;
CREATE USER omnex_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE omnex_erp TO omnex_user;
\q
```

#### Step 3.2: Configure Backend Environment

```bash
# Navigate to backend directory
cd apps/backend

# Copy the example environment file
copy .env.example .env

# Edit .env file with your configuration
```

Update the following in `apps/backend/.env`:

```env
# Database Configuration
DATABASE_URL="postgresql://omnex_user:your_secure_password@localhost:5432/omnex_erp?schema=public"

# Redis Configuration
REDIS_URL="redis://localhost:6379"
REDIS_PASSWORD=

# JWT Secret (IMPORTANT: Change this to a secure random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Server Configuration
NODE_ENV=development
PORT=5000
API_VERSION=v1

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

#### Step 3.3: Run Database Migrations

```bash
# Generate Prisma Client
npm run db:generate

# Run migrations to create database tables
npm run db:migrate

# Seed the database with initial data
npm run db:seed
```

### 4. Frontend Setup

```bash
# Navigate to frontend directory
cd ../frontend

# Copy the example environment file (if exists)
# Note: .env.example might be blocked, so create .env manually

# Create .env file
echo NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1 > .env
echo NEXT_PUBLIC_APP_NAME=Omnex Apparel ERP >> .env
```

### 5. Start Redis Server

```bash
# In a new terminal window
redis-server

# Verify Redis is running
redis-cli ping
# Should return: PONG
```

## 🏃 Running the Application

### Development Mode

Open **three terminal windows**:

#### Terminal 1: Backend API Server

```bash
cd apps/backend
npm run dev
```

The backend API will start at: http://localhost:5000

#### Terminal 2: Frontend Application

```bash
cd apps/frontend
npm run dev
```

The frontend will start at: http://localhost:3000

#### Terminal 3: Redis (if not already running)

```bash
redis-server
```

### Alternative: Run All at Once

From the project root directory:

```bash
npm run dev
```

This will start both backend and frontend concurrently.

## 🔐 Default Login Credentials

After seeding the database, you can log in with these default accounts:

### Admin Account
- **Email:** admin@omnexapparel.com
- **Password:** Admin@123
- **Role:** Full system access

### Production Manager
- **Email:** production@omnexapparel.com
- **Password:** Production@123
- **Role:** Production workflow management

### Store Manager
- **Email:** store@omnexapparel.com
- **Password:** Store@123
- **Role:** Inventory & fabric store management

### Cutting Supervisor
- **Email:** cutting@omnexapparel.com
- **Password:** Cutting@123
- **Role:** Cutting department operations

### Printing & Embroidery Supervisor
- **Email:** printing@omnexapparel.com
- **Password:** Printing@123
- **Role:** External process tracking

### Sales & Dispatch Manager
- **Email:** sales@omnexapparel.com
- **Password:** Sales@123
- **Role:** Sales, dispatch, barcode scanning

### Accounts/Finance
- **Email:** accounts@omnexapparel.com
- **Password:** Accounts@123
- **Role:** Financial operations & reporting

## 📊 Accessing the Application

1. Open your browser and navigate to: http://localhost:3000
2. You'll be redirected to the login page
3. Use any of the default credentials above to log in
4. You'll be redirected to the dashboard

## 🔍 Verify Installation

### Check Backend API

Visit: http://localhost:5000/health

You should see:
```json
{
  "status": "OK",
  "timestamp": "2025-01-01T00:00:00.000Z",
  "uptime": 123.456
}
```

### Check Prisma Studio (Database UI)

```bash
cd apps/backend
npm run db:studio
```

This opens a web interface at: http://localhost:5555

## 🛠️ Troubleshooting

### Issue 1: Database Connection Error

**Error:** `Can't reach database server`

**Solution:**
1. Ensure PostgreSQL is running:
   ```bash
   # Windows
   pg_ctl status -D "C:\Program Files\PostgreSQL\15\data"
   
   # Linux/Mac
   pg_isready
   ```
2. Verify your DATABASE_URL in `.env` is correct
3. Check if the database exists:
   ```bash
   psql -U postgres -l
   ```

### Issue 2: Redis Connection Error

**Error:** `Error connecting to Redis`

**Solution:**
1. Start Redis server:
   ```bash
   redis-server
   ```
2. Verify Redis is running:
   ```bash
   redis-cli ping
   ```

### Issue 3: Port Already in Use

**Error:** `Port 5000 already in use` or `Port 3000 already in use`

**Solution:**
1. Find and kill the process using the port:
   ```bash
   # Windows
   netstat -ano | findstr :5000
   taskkill /PID <PID> /F
   
   # Linux/Mac
   lsof -ti:5000 | xargs kill -9
   ```
2. Or change the port in configuration files

### Issue 4: Module Not Found

**Error:** `Cannot find module '@prisma/client'`

**Solution:**
1. Regenerate Prisma Client:
   ```bash
   cd apps/backend
   npm run db:generate
   ```
2. Reinstall dependencies:
   ```bash
   npm install
   ```

### Issue 5: Permission Denied (PostgreSQL)

**Solution:**
```bash
# Grant proper permissions
psql -U postgres
GRANT ALL PRIVILEGES ON DATABASE omnex_erp TO omnex_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO omnex_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO omnex_user;
```

## 📦 Building for Production

### Backend

```bash
cd apps/backend
npm run build
npm start
```

### Frontend

```bash
cd apps/frontend
npm run build
npm start
```

## 🐳 Docker Deployment (Optional)

Coming soon - Docker Compose configuration for easy deployment.

## 🔒 Security Considerations

### Before Going to Production:

1. **Change JWT Secret:**
   - Generate a strong random string for JWT_SECRET
   - Use at least 32 characters

2. **Change Default Passwords:**
   - Log in and change all default user passwords
   - Or delete seed users and create new ones

3. **Enable HTTPS:**
   - Use SSL/TLS certificates
   - Update CORS_ORIGIN to your production domain

4. **Database Security:**
   - Use strong database passwords
   - Restrict database access to specific IPs
   - Enable SSL for database connections

5. **Environment Variables:**
   - Never commit .env files to Git
   - Use environment-specific configurations
   - Use secrets management (e.g., AWS Secrets Manager, Azure Key Vault)

## 📚 Additional Resources

- **API Documentation:** http://localhost:5000/api-docs (coming soon)
- **Database Schema:** See `apps/backend/prisma/schema.prisma`
- **Component Documentation:** See `apps/frontend/src/components/`

## 💡 Tips & Best Practices

1. **Development Workflow:**
   - Always run migrations before starting development
   - Use Prisma Studio to inspect database changes
   - Check logs for errors

2. **Database Changes:**
   ```bash
   # After modifying schema.prisma
   npm run db:migrate
   npm run db:generate
   ```

3. **Clear Cache:**
   ```bash
   # Redis
   redis-cli FLUSHALL
   
   # Next.js
   cd apps/frontend
   rm -rf .next
   ```

4. **Reset Database:**
   ```bash
   cd apps/backend
   npx prisma migrate reset
   npm run db:seed
   ```

## 🆘 Getting Help

If you encounter issues not covered in this guide:

1. Check the error logs in the terminal
2. Review the troubleshooting section above
3. Check PostgreSQL logs: `pg_ctl -D /path/to/data status`
4. Check Redis logs: `redis-cli INFO`
5. Contact support: support@omnexapparel.com

## ✅ Verification Checklist

- [ ] Node.js >= 18.0.0 installed
- [ ] PostgreSQL >= 15.0 installed and running
- [ ] Redis >= 7.0 installed and running
- [ ] Database created and configured
- [ ] Environment variables set correctly
- [ ] Dependencies installed (`npm install`)
- [ ] Database migrations run (`npm run db:migrate`)
- [ ] Database seeded (`npm run db:seed`)
- [ ] Backend running at http://localhost:5000
- [ ] Frontend running at http://localhost:3000
- [ ] Successfully logged in with default credentials
- [ ] Dashboard accessible

---

**Congratulations!** 🎉 Your Omnex Apparel ERP system is now set up and running!

For detailed module documentation, see the main `README.md` file.

