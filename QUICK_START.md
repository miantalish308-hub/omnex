# ⚡ OMNEX APPAREL ERP - QUICK START GUIDE

**Get your ERP system running in 5 minutes!**

---

## 🚀 Prerequisites Check

Before starting, make sure you have:
- [x] Node.js >= 18.0.0
- [x] PostgreSQL >= 15.0
- [x] Redis >= 7.0

**Not sure?** Run these commands:
```bash
node --version
psql --version
redis-cli --version
```

---

## 📥 Step 1: Install Dependencies (2 minutes)

Open terminal in project directory and run:

```bash
npm install
```

This installs all backend and frontend dependencies.

---

## 🗄️ Step 2: Setup Database (2 minutes)

### Create PostgreSQL Database

**Windows:**
```powershell
# Open PowerShell and run:
psql -U postgres

# In PostgreSQL prompt:
CREATE DATABASE omnex_erp;
\q
```

**Mac/Linux:**
```bash
# Open terminal and run:
psql -U postgres

# In PostgreSQL prompt:
CREATE DATABASE omnex_erp;
\q
```

### Configure Backend

```bash
cd apps\backend

# Windows - Create .env file
copy .env.example .env

# Mac/Linux - Create .env file
cp .env.example .env
```

**Edit `apps/backend/.env`** and update:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/omnex_erp"
JWT_SECRET=change-this-to-random-string-min-32-chars
```

Replace `YOUR_PASSWORD` with your PostgreSQL password.

### Run Migrations & Seed

```bash
# Still in apps/backend directory
npm run db:generate
npm run db:migrate
npm run db:seed
```

---

## 🎨 Step 3: Configure Frontend (30 seconds)

```bash
cd ..\frontend

# Windows
echo NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1 > .env
echo NEXT_PUBLIC_APP_NAME=Omnex Apparel ERP >> .env

# Mac/Linux
echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1" > .env
echo "NEXT_PUBLIC_APP_NAME=Omnex Apparel ERP" >> .env
```

---

## ▶️ Step 4: Start the Application (30 seconds)

### Option A: Start Both at Once (Easiest)

From project root directory:

```bash
npm run dev
```

This starts both backend and frontend!

### Option B: Start Separately

**Terminal 1 - Backend:**
```bash
cd apps\backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd apps\frontend
npm run dev
```

**Terminal 3 - Redis:**
```bash
redis-server
```

---

## 🌐 Step 5: Access the Application

Open your browser and go to:

**http://localhost:3000**

You'll be redirected to the login page.

---

## 🔐 Login Credentials

Use any of these default accounts:

### 👤 **Admin (Full Access)**
- **Email:** admin@omnexapparel.com
- **Password:** Admin@123

### 👤 **Production Manager**
- **Email:** production@omnexapparel.com
- **Password:** Production@123

### 👤 **Accounts Manager**
- **Email:** accounts@omnexapparel.com
- **Password:** Accounts@123

---

## ✅ Verify Installation

### Check Backend API
Visit: **http://localhost:5000/health**

You should see:
```json
{
  "status": "OK",
  "timestamp": "...",
  "uptime": 123.456
}
```

### Check Database
```bash
cd apps\backend
npm run db:studio
```

Opens Prisma Studio at: **http://localhost:5555**

---

## 🎯 Quick Test Workflow

Once logged in:

1. **Dashboard** - View overview
2. **Material & Production** → **Yarn Management** - Add a yarn purchase
3. **Material & Production** → **Articles & SKU** - Create an article
4. **Sales & Dispatch** → **Sales Orders** - Create a sales order
5. **Finance & Ledger** → **Customers & Vendors** - View entities
6. **Reports** - View various reports

---

## ❗ Troubleshooting

### Issue: "Port 5000 already in use"

**Windows:**
```powershell
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F
```

**Mac/Linux:**
```bash
lsof -ti:5000 | xargs kill -9
```

### Issue: "Cannot connect to database"

1. Make sure PostgreSQL is running
2. Check your DATABASE_URL in `apps/backend/.env`
3. Verify database exists: `psql -U postgres -l`

### Issue: "Redis connection error"

Start Redis:
```bash
redis-server
```

Verify it's running:
```bash
redis-cli ping
# Should return: PONG
```

### Issue: "Module not found @prisma/client"

```bash
cd apps\backend
npm run db:generate
```

---

## 📚 Next Steps

### Learn More
- 📖 **README.md** - Complete system overview
- 🔧 **SETUP_GUIDE.md** - Detailed setup instructions
- 🚀 **DEPLOYMENT_GUIDE.md** - Production deployment
- 🏗️ **ARCHITECTURE.md** - Technical architecture
- 📡 **API_DOCUMENTATION.md** - API reference

### Explore Features
- ✅ Complete production workflow
- ✅ Barcode generation & scanning
- ✅ Financial management
- ✅ Comprehensive reporting
- ✅ Real-time dashboards

### Customize
- Add your company logo
- Customize colors in `apps/frontend/src/theme/theme.ts`
- Add custom reports
- Extend with new features

---

## 🎉 Success!

**You're all set!** Your Omnex Apparel ERP system is now running.

Start exploring the system and managing your garment manufacturing workflow!

---

## 📞 Need Help?

- Check **SETUP_GUIDE.md** for detailed troubleshooting
- Review **PROJECT_SUMMARY.md** for complete feature list
- Contact: support@omnexapparel.com

---

**Built with ❤️ for Omnex Apparel**

---

## 🏁 Quick Command Reference

```bash
# Install dependencies
npm install

# Setup database
cd apps/backend
npm run db:generate
npm run db:migrate
npm run db:seed

# Start application (from root)
npm run dev

# Or start separately
cd apps/backend && npm run dev     # Backend
cd apps/frontend && npm run dev    # Frontend
redis-server                        # Redis

# View database
cd apps/backend && npm run db:studio

# Reset database
cd apps/backend && npx prisma migrate reset
```

---

**⏱️ Total Setup Time: ~5 minutes**

**🎯 You're ready to go!**

