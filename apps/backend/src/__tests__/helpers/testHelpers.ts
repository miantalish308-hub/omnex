import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../utils/prisma';

export const createTestUser = async (overrides?: {
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  roles?: UserRole[];
  isActive?: boolean;
}) => {
  const password = overrides?.password || 'Test@123';
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const user = await prisma.user.create({
    data: {
      email: overrides?.email || `test${Date.now()}@test.com`,
      password: hashedPassword,
      firstName: overrides?.firstName || 'Test',
      lastName: overrides?.lastName || 'User',
      role: overrides?.roles?.[0] || UserRole.ADMIN,
      isActive: overrides?.isActive !== undefined ? overrides.isActive : true,
      userRoles: {
        create: (overrides?.roles || [UserRole.ADMIN]).map((role) => ({ role })),
      },
    },
    include: {
      userRoles: true,
    },
  });

  return user;
};

export const createTestToken = (userId: string, email: string, roles: UserRole[] = [UserRole.ADMIN]) => {
  return jwt.sign(
    { userId, email, roles },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

export const cleanupTestData = async () => {
  // Delete in reverse order of dependencies
  await prisma.userRoleAssignment.deleteMany({});
  await prisma.activityLog.deleteMany({});
  await prisma.user.deleteMany({});
  // Add more cleanup as needed
};

export const createTestEntity = async (overrides?: {
  name?: string;
  type?: 'CUSTOMER' | 'VENDOR' | 'BOTH';
}) => {
  return await prisma.entity.create({
    data: {
      name: overrides?.name || `Test Entity ${Date.now()}`,
      type: overrides?.type || 'CUSTOMER',
      contactPerson: 'Test Contact',
      phone: '+91-9876543210',
      email: `entity${Date.now()}@test.com`,
      address: 'Test Address',
      gstNumber: `GST${Date.now()}`,
      openingBalance: 0,
      currentBalance: 0,
    },
  });
};

