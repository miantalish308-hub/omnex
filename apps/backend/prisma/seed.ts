import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create Admin User
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@omnexapparel.com' },
    update: {},
    create: {
      email: 'admin@omnexapparel.com',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN, // Keep for backward compatibility
      isActive: true,
      userRoles: {
        create: { role: UserRole.ADMIN },
      },
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create other role users
  const users = [
    {
      email: 'production@omnexapparel.com',
      password: await bcrypt.hash('Production@123', 10),
      firstName: 'Production',
      lastName: 'Manager',
      role: UserRole.PRODUCTION_MANAGER,
    },
    {
      email: 'store@omnexapparel.com',
      password: await bcrypt.hash('Store@123', 10),
      firstName: 'Store',
      lastName: 'Manager',
      role: UserRole.STORE_MANAGER,
    },
    {
      email: 'cutting@omnexapparel.com',
      password: await bcrypt.hash('Cutting@123', 10),
      firstName: 'Cutting',
      lastName: 'Supervisor',
      role: UserRole.CUTTING_SUPERVISOR,
    },
    {
      email: 'printing@omnexapparel.com',
      password: await bcrypt.hash('Printing@123', 10),
      firstName: 'Printing',
      lastName: 'Supervisor',
      role: UserRole.PRINTING_EMBROIDERY_SUPERVISOR,
    },
    {
      email: 'sales@omnexapparel.com',
      password: await bcrypt.hash('Sales@123', 10),
      firstName: 'Sales',
      lastName: 'Manager',
      role: UserRole.SALES_DISPATCH_MANAGER,
    },
    {
      email: 'accounts@omnexapparel.com',
      password: await bcrypt.hash('Accounts@123', 10),
      firstName: 'Accounts',
      lastName: 'Manager',
      role: UserRole.ACCOUNTS_FINANCE,
    },
  ];

  for (const user of users) {
    const created = await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        ...user,
        userRoles: {
          create: { role: user.role },
        },
      },
    });
    console.log('✅ User created:', created.email);
  }

  // Create sample vendors
  const vendors = [
    {
      name: 'ABC Yarn Suppliers',
      type: 'VENDOR' as const,
      contactPerson: 'John Doe',
      phone: '+91-9876543210',
      email: 'abc@yarnsuppliers.com',
      address: '123 Industrial Area, Mumbai',
      gstNumber: 'GST123456789',
      openingBalance: 0,
      currentBalance: 0,
    },
    {
      name: 'XYZ Dyeing Works',
      type: 'VENDOR' as const,
      contactPerson: 'Jane Smith',
      phone: '+91-9876543211',
      email: 'xyz@dyeing.com',
      address: '456 Textile Zone, Surat',
      gstNumber: 'GST987654321',
      openingBalance: 0,
      currentBalance: 0,
    },
  ];

  for (const vendor of vendors) {
    const existing = await prisma.entity.findFirst({
      where: { name: vendor.name },
    });
    if (!existing) {
      const created = await prisma.entity.create({
        data: vendor,
      });
      console.log('✅ Vendor created:', created.name);
    }
  }

  // Create sample customers
  const customers = [
    {
      name: 'Fashion Retail Store',
      type: 'CUSTOMER' as const,
      contactPerson: 'Mike Johnson',
      phone: '+91-9876543212',
      email: 'mike@fashionretail.com',
      address: '789 Mall Road, Delhi',
      gstNumber: 'GST456789123',
      openingBalance: 0,
      currentBalance: 0,
    },
    {
      name: 'Garment Wholesalers Pvt Ltd',
      type: 'CUSTOMER' as const,
      contactPerson: 'Sarah Williams',
      phone: '+91-9876543213',
      email: 'sarah@garmentwholesalers.com',
      address: '321 Market Street, Bangalore',
      gstNumber: 'GST789123456',
      openingBalance: 0,
      currentBalance: 0,
    },
  ];

  for (const customer of customers) {
    const existing = await prisma.entity.findFirst({
      where: { name: customer.name },
    });
    if (!existing) {
      const created = await prisma.entity.create({
        data: customer,
      });
      console.log('✅ Customer created:', created.name);
    }
  }

  // Create sample bank account
  const bankAccount = await prisma.bankAccount.upsert({
    where: { accountNumber: '1234567890' },
    update: {},
    create: {
      accountName: 'Omnex Apparel Business Account',
      accountNumber: '1234567890',
      bankName: 'HDFC Bank',
      ifscCode: 'HDFC0001234',
      branchName: 'Main Branch',
      accountType: 'CURRENT',
      openingBalance: 100000,
      currentBalance: 100000,
      isActive: true,
    },
  });
  console.log('✅ Bank account created:', bankAccount.accountName);

  // Create system config
  const configs = [
    {
      configKey: 'COMPANY_NAME',
      configValue: 'Omnex Apparel',
      description: 'Company name',
    },
    {
      configKey: 'COMPANY_ADDRESS',
      configValue: 'Industrial Area, Garment District',
      description: 'Company address',
    },
    {
      configKey: 'COMPANY_GST',
      configValue: 'GST000000000',
      description: 'Company GST number',
    },
    {
      configKey: 'INVOICE_PREFIX',
      configValue: 'INV',
      description: 'Invoice number prefix',
    },
  ];

  for (const config of configs) {
    const created = await prisma.systemConfig.upsert({
      where: { configKey: config.configKey },
      update: {},
      create: config,
    });
    console.log('✅ Config created:', created.configKey);
  }

  console.log('🎉 Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

