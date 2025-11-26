import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { AppError } from './errorHandler';
import prisma from '../utils/prisma';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    roles: UserRole[];
    role?: UserRole; // Keep for backward compatibility
  };
}

export const authenticate = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      throw new AppError('Authentication required', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      userId: string;
      email: string;
      roles?: UserRole[]; // New format
      role?: UserRole; // Legacy format
    };

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        userRoles: {
          select: { role: true },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new AppError('User not found or inactive', 401);
    }

    // Get user roles from database
    const roles = user.userRoles.map((r) => r.role);
    // If no roles in database, use legacy role or empty array
    const userRoles = roles.length > 0 ? roles : (user.role ? [user.role] : []);

    req.user = {
      id: user.id,
      email: user.email,
      roles: userRoles,
      role: userRoles[0] || user.role || undefined, // Keep for backward compatibility
    };

    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    // Admin has access to everything
    if (req.user.roles.includes(UserRole.ADMIN)) {
      return next();
    }

    // Check if user has any of the required roles
    const hasRequiredRole = req.user.roles.some((role) => roles.includes(role));

    if (!hasRequiredRole) {
      return next(
        new AppError('You do not have permission to perform this action', 403)
      );
    }

    next();
  };
};

