const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkConnection() {
  try {
    await prisma.$connect();
    console.log('✅ Database connection successful!');
    
    // Try to query
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Database query successful!');
    
    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Database connection failed:');
    console.error(error.message);
    
    if (error.message.includes('P1000') || error.message.includes('Authentication')) {
      console.log('\n💡 The database password is incorrect.');
      console.log('Please update the DATABASE_URL in .env file with the correct password.');
      console.log('\nFormat: postgresql://postgres:YOUR_PASSWORD@localhost:5432/omnex_erp');
    } else if (error.message.includes('P1001') || error.message.includes('Can\'t reach')) {
      console.log('\n💡 Cannot connect to database server.');
      console.log('Make sure PostgreSQL is running on port 5432.');
    } else if (error.message.includes('P1003') || error.message.includes('database')) {
      console.log('\n💡 Database "omnex_erp" does not exist.');
      console.log('Creating database...');
      // Try to create database
    }
    
    await prisma.$disconnect();
    process.exit(1);
  }
}

checkConnection();

