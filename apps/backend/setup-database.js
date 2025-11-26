const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

console.log('🔧 Database Setup Helper\n');

// Common PostgreSQL passwords to try
const commonPasswords = ['postgres', 'admin', 'password', 'root', ''];

// Function to test database connection
function testConnection(password) {
  const testUrl = `postgresql://postgres:${password}@localhost:5432/postgres`;
  
  try {
    // Try to connect using Prisma
    const { PrismaClient } = require('@prisma/client');
    const testPrisma = new PrismaClient({
      datasources: {
        db: {
          url: testUrl,
        },
      },
    });
    
    // This will throw if connection fails
    execSync(`npx prisma db execute --stdin --schema prisma/schema.prisma --url "${testUrl}"`, {
      input: 'SELECT 1;',
      stdio: 'pipe',
      timeout: 5000,
    });
    
    return true;
  } catch (error) {
    return false;
  }
}

// Function to create database
function createDatabase(password) {
  const adminUrl = `postgresql://postgres:${password}@localhost:5432/postgres`;
  
  try {
    console.log('Creating database "omnex_erp"...');
    execSync(`npx prisma db execute --stdin --schema prisma/schema.prisma --url "${adminUrl}"`, {
      input: 'CREATE DATABASE omnex_erp;',
      stdio: 'pipe',
    });
    console.log('✅ Database created successfully!');
    return true;
  } catch (error) {
    console.error('❌ Failed to create database:', error.message);
    return false;
  }
}

// Main setup
async function setup() {
  console.log('Step 1: Testing database connection...\n');
  
  const currentPassword = process.env.DATABASE_URL?.match(/postgresql:\/\/postgres:([^@]+)@/)?.[1] || 'postgres';
  
  console.log(`Current password in .env: ${currentPassword ? '***' : '(empty)'}`);
  console.log('\nTrying common passwords...\n');
  
  let workingPassword = null;
  
  for (const pwd of commonPasswords) {
    process.stdout.write(`Trying password "${pwd || '(empty)'}"... `);
    if (testConnection(pwd)) {
      console.log('✅ SUCCESS!');
      workingPassword = pwd;
      break;
    } else {
      console.log('❌ Failed');
    }
  }
  
  if (!workingPassword) {
    console.log('\n❌ Could not connect with any common password.');
    console.log('\n📝 Please do one of the following:');
    console.log('\nOption 1: Find your PostgreSQL password');
    console.log('  - Check pg_hba.conf or PostgreSQL configuration');
    console.log('  - Check if you set it during installation');
    console.log('  - Try resetting it (see instructions below)');
    console.log('\nOption 2: Update .env file manually');
    console.log('  Edit apps/backend/.env and update DATABASE_URL:');
    console.log('  DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/omnex_erp');
    console.log('\nOption 3: Reset PostgreSQL password');
    console.log('  1. Open pgAdmin or psql');
    console.log('  2. Connect as superuser');
    console.log('  3. Run: ALTER USER postgres PASSWORD \'your_new_password\';');
    console.log('  4. Update .env with the new password');
    return;
  }
  
  console.log(`\n✅ Found working password!`);
  console.log(`\nStep 2: Creating database...\n`);
  
  // Update .env file
  const envPath = path.join(__dirname, '.env');
  let envContent = fs.readFileSync(envPath, 'utf8');
  
  const newDatabaseUrl = `postgresql://postgres:${workingPassword}@localhost:5432/omnex_erp`;
  
  if (envContent.includes('DATABASE_URL=')) {
    envContent = envContent.replace(/DATABASE_URL=.*/g, `DATABASE_URL=${newDatabaseUrl}`);
  } else {
    envContent += `\nDATABASE_URL=${newDatabaseUrl}\n`;
  }
  
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Updated .env file with correct password');
  
  // Create database
  if (createDatabase(workingPassword)) {
    console.log('\n✅ Database setup complete!');
    console.log('\nNext steps:');
    console.log('1. Run: npm run db:migrate');
    console.log('2. Run: npm run db:seed (optional)');
    console.log('3. Start backend: npm run dev');
  }
}

setup().catch(console.error);

