import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

// Validation schemas
const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  roles: z.array(z.enum([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'STORE_MANAGER',
    'CUTTING_SUPERVISOR',
    'PRINTING_EMBROIDERY_SUPERVISOR',
    'SALES_DISPATCH_MANAGER',
    'ACCOUNTS_FINANCE',
  ])).min(1, 'At least one role is required'),
  role: z.enum([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'STORE_MANAGER',
    'CUTTING_SUPERVISOR',
    'PRINTING_EMBROIDERY_SUPERVISOR',
    'SALES_DISPATCH_MANAGER',
    'ACCOUNTS_FINANCE',
  ]).optional(), // Keep for backward compatibility
});

const changePasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

// Generate JWT token
const generateToken = (userId: string, email: string, roles: string[]): string => {
  const secret = process.env.JWT_SECRET || 'omnex-secret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  // @ts-ignore - jsonwebtoken types are overly strict
  return jwt.sign(
    { userId, email, roles },
    secret,
    { expiresIn }
  );
};

// Login
export const login = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);

  // Find user
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  // Check if user is active
  if (!user.isActive) {
    throw new AppError('Your account has been deactivated', 401);
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() },
  });

  // Get user roles
  const roleAssignments = await prisma.userRoleAssignment.findMany({
    where: { userId: user.id },
    select: { role: true },
  });

  // If no roles assigned, use legacy role field or default to empty array
  let roles: string[] = [];
  if (roleAssignments.length > 0) {
    roles = roleAssignments.map((r) => r.role);
  } else if (user.role) {
    // Migrate legacy role to new system
    await prisma.userRoleAssignment.create({
      data: { userId: user.id, role: user.role },
    });
    roles = [user.role];
  }

  // Generate token
  const token = generateToken(user.id, user.email, roles);

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId: user.id,
      action: 'LOGIN',
      module: 'AUTH',
      details: { email: user.email },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: roles,
        role: roles[0] || user.role || null, // Keep for backward compatibility
      },
    },
  });
});

// Register (Admin only)
export const register = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = registerSchema.parse(req.body);

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingUser) {
    throw new AppError('User with this email already exists', 409);
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(data.password, 10);

  // Get roles (use roles array if provided, otherwise use single role)
  const roles = data.roles || (data.role ? [data.role] : []);

  // Create user
  const user = await prisma.user.create({
    data: {
      email: data.email,
      password: hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName,
      role: roles[0] || null, // Keep for backward compatibility
      isActive: true,
      userRoles: {
        create: roles.map((role) => ({ role })),
      },
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      createdAt: true,
      userRoles: {
        select: { role: true },
      },
    },
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'USER_CREATED',
      module: 'USER_MANAGEMENT',
      details: { newUserId: user.id, email: user.email, roles },
      ipAddress: req.ip,
    },
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: {
      user: {
        ...user,
        roles: user.userRoles.map((r) => r.role),
      },
    },
  });
});

// Get current user
export const getCurrentUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      lastLogin: true,
      createdAt: true,
      userRoles: {
        select: { role: true },
      },
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const roles = user.userRoles.map((r) => r.role);

  res.json({
    success: true,
    data: {
      user: {
        ...user,
        roles: roles,
        role: roles[0] || user.role || null, // Keep for backward compatibility
      },
    },
  });
});

// Change password
export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

  // Get user
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Verify current password
  const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
  if (!isPasswordValid) {
    throw new AppError('Current password is incorrect', 401);
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // Update password
  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashedPassword },
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId: user.id,
      action: 'PASSWORD_CHANGED',
      module: 'AUTH',
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});

