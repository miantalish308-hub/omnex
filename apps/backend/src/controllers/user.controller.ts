import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

// Get all users
export const getAllUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      lastLogin: true,
      createdAt: true,
      updatedAt: true,
      userRoles: {
        select: { role: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const usersWithRoles = users.map((user) => ({
    ...user,
    roles: user.userRoles.map((r) => r.role),
  }));

  res.json({
    success: true,
    data: { users: usersWithRoles, total: usersWithRoles.length },
  });
});

// Get user by ID
export const getUserById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      lastLogin: true,
      createdAt: true,
      updatedAt: true,
      userRoles: {
        select: { role: true },
      },
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    data: {
      user: {
        ...user,
        roles: user.userRoles.map((r) => r.role),
      },
    },
  });
});

// Update user
const updateUserSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  roles: z.array(z.enum([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'STORE_MANAGER',
    'CUTTING_SUPERVISOR',
    'PRINTING_EMBROIDERY_SUPERVISOR',
    'SALES_DISPATCH_MANAGER',
    'ACCOUNTS_FINANCE',
  ])).optional(),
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

export const updateUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = updateUserSchema.parse(req.body);

  // Get roles (use roles array if provided, otherwise use single role)
  const roles = data.roles || (data.role ? [data.role] : undefined);

  // Prepare update data
  const updateData: any = {
    firstName: data.firstName,
    lastName: data.lastName,
  };

  // Update roles if provided
  if (roles) {
    // Delete existing roles
    await prisma.userRoleAssignment.deleteMany({
      where: { userId: id },
    });

    // Create new roles
    await prisma.userRoleAssignment.createMany({
      data: roles.map((role) => ({ userId: id, role })),
    });

    // Update legacy role field for backward compatibility
    updateData.role = roles[0] || null;
  } else if (data.role) {
    // Handle legacy single role update
    await prisma.userRoleAssignment.deleteMany({
      where: { userId: id },
    });
    await prisma.userRoleAssignment.create({
      data: { userId: id, role: data.role },
    });
    updateData.role = data.role;
  }

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      updatedAt: true,
      userRoles: {
        select: { role: true },
      },
    },
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'USER_UPDATED',
      module: 'USER_MANAGEMENT',
      details: { updatedUserId: id, changes: data },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'User updated successfully',
    data: {
      user: {
        ...user,
        roles: user.userRoles.map((r) => r.role),
      },
    },
  });
});

// Delete user
export const deleteUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Prevent self-deletion
  if (id === req.user!.id) {
    throw new AppError('You cannot delete your own account', 400);
  }

  await prisma.user.delete({
    where: { id },
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: 'USER_DELETED',
      module: 'USER_MANAGEMENT',
      details: { deletedUserId: id },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: 'User deleted successfully',
  });
});

// Toggle user status
export const toggleUserStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Prevent self-deactivation
  if (id === req.user!.id) {
    throw new AppError('You cannot deactivate your own account', 400);
  }

  const user = await prisma.user.findUnique({
    where: { id },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      userRoles: {
        select: { role: true },
      },
    },
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId: req.user!.id,
      action: updatedUser.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      module: 'USER_MANAGEMENT',
      details: { targetUserId: id },
      ipAddress: req.ip,
    },
  });

  res.json({
    success: true,
    message: `User ${updatedUser.isActive ? 'activated' : 'deactivated'} successfully`,
    data: {
      user: {
        ...updatedUser,
        roles: updatedUser.userRoles.map((r) => r.role),
      },
    },
  });
});

