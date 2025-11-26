import { UserRole } from '@prisma/client';
import { authenticate, authorize } from '../../middleware/auth';
import { createTestUser, createTestToken } from '../helpers/testHelpers';
import { AppError } from '../../middleware/errorHandler';
import jwt from 'jsonwebtoken';

const mockRequest = (overrides?: any) => ({
  headers: {},
  ...overrides,
});

const mockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const mockNext = jest.fn();

describe('Module 1: Auth Middleware', () => {
  describe('Authentication Middleware', () => {
    it('should authenticate user with valid token', async () => {
      const user = await createTestUser({
        email: 'auth@test.com',
        roles: [UserRole.STORE_MANAGER],
      });

      const token = createTestToken(user.id, user.email, [UserRole.STORE_MANAGER]);

      const req = mockRequest({
        headers: {
          authorization: `Bearer ${token}`,
        },
      });
      const res = mockResponse();

      await authenticate(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(req.user).toBeDefined();
      expect(req.user?.id).toBe(user.id);
      expect(req.user?.roles).toContain(UserRole.STORE_MANAGER);
    });

    it('should reject request without token', async () => {
      const req = mockRequest({
        headers: {},
      });
      const res = mockResponse();

      await authenticate(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.any(AppError)
      );
    });

    it('should reject request with invalid token', async () => {
      const req = mockRequest({
        headers: {
          authorization: 'Bearer invalid-token',
        },
      });
      const res = mockResponse();

      await authenticate(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should reject request for inactive user', async () => {
      const user = await createTestUser({
        email: 'inactive@test.com',
        isActive: false,
      });

      const token = createTestToken(user.id, user.email, [UserRole.STORE_MANAGER]);

      const req = mockRequest({
        headers: {
          authorization: `Bearer ${token}`,
        },
      });
      const res = mockResponse();

      await authenticate(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('inactive'),
        })
      );
    });

    it('should load roles from database on authentication', async () => {
      const user = await createTestUser({
        email: 'roles@test.com',
        roles: [UserRole.STORE_MANAGER, UserRole.ACCOUNTS_FINANCE],
      });

      const token = createTestToken(user.id, user.email, [UserRole.STORE_MANAGER]);

      const req = mockRequest({
        headers: {
          authorization: `Bearer ${token}`,
        },
      });
      const res = mockResponse();

      await authenticate(req as any, res, mockNext);

      expect(req.user?.roles).toHaveLength(2);
      expect(req.user?.roles).toContain(UserRole.STORE_MANAGER);
      expect(req.user?.roles).toContain(UserRole.ACCOUNTS_FINANCE);
    });
  });

  describe('Authorization Middleware', () => {
    it('should allow access for admin role', async () => {
      const req = mockRequest({
        user: {
          id: 'admin-id',
          roles: [UserRole.ADMIN],
        },
      });
      const res = mockResponse();

      authorize(UserRole.STORE_MANAGER)(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow access if user has required role', async () => {
      const req = mockRequest({
        user: {
          id: 'user-id',
          roles: [UserRole.STORE_MANAGER],
        },
      });
      const res = mockResponse();

      authorize(UserRole.STORE_MANAGER)(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow access if user has any of multiple required roles', async () => {
      const req = mockRequest({
        user: {
          id: 'user-id',
          roles: [UserRole.STORE_MANAGER],
        },
      });
      const res = mockResponse();

      authorize(UserRole.STORE_MANAGER, UserRole.ACCOUNTS_FINANCE)(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should reject access if user does not have required role', async () => {
      const req = mockRequest({
        user: {
          id: 'user-id',
          roles: [UserRole.STORE_MANAGER],
        },
      });
      const res = mockResponse();

      authorize(UserRole.ACCOUNTS_FINANCE)(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('permission'),
        })
      );
    });

    it('should reject access if user is not authenticated', async () => {
      const req = mockRequest({
        user: null,
      });
      const res = mockResponse();

      authorize(UserRole.STORE_MANAGER)(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Authentication required'),
        })
      );
    });

    it('should allow access for user with multiple roles if one matches', async () => {
      const req = mockRequest({
        user: {
          id: 'user-id',
          roles: [UserRole.STORE_MANAGER, UserRole.ACCOUNTS_FINANCE],
        },
      });
      const res = mockResponse();

      authorize(UserRole.ACCOUNTS_FINANCE)(req as any, res, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });
});

