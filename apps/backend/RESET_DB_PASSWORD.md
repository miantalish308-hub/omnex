# Reset PostgreSQL Password - Quick Guide

## Option 1: Reset Password via pgAdmin (Easiest)

1. Open **pgAdmin** (usually in Start Menu)
2. Connect to your PostgreSQL server (you might need to enter the master password)
3. Right-click on **Login/Group Roles** → **postgres** → **Properties**
4. Go to **Definition** tab
5. Enter a new password (e.g., `postgres123`)
6. Click **Save**

Then update your `.env` file:
```
DATABASE_URL=postgresql://postgres:postgres123@localhost:5432/omnex_erp
```

## Option 2: Reset Password via Command Line

1. Open **Command Prompt as Administrator**
2. Navigate to PostgreSQL bin directory:
   ```
   cd "C:\Program Files\PostgreSQL\17\bin"
   ```
3. Connect to PostgreSQL (you'll be prompted for password - try your Windows password or leave empty):
   ```
   psql.exe -U postgres -d postgres
   ```
4. Once connected, run:
   ```sql
   ALTER USER postgres PASSWORD 'postgres123';
   ```
5. Exit: `\q`

Then update your `.env` file with the new password.

## Option 3: Use Windows Authentication (Advanced)

If you want to use Windows authentication, you can modify `pg_hba.conf`:
- Location: `C:\Program Files\PostgreSQL\17\data\pg_hba.conf`
- Change `md5` to `trust` for local connections (NOT RECOMMENDED for production)

## After Resetting Password

1. Update `apps/backend/.env`:
   ```
   DATABASE_URL=postgresql://postgres:YOUR_NEW_PASSWORD@localhost:5432/omnex_erp
   ```

2. Create the database:
   ```bash
   cd apps/backend
   npm run db:migrate
   ```

3. Seed the database (optional):
   ```bash
   npm run db:seed
   ```

4. Start the backend:
   ```bash
   npm run dev
   ```

## Quick Test

After updating the password, test the connection:
```bash
cd apps/backend
node check-db.js
```

