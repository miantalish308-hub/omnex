import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import prisma from '../../utils/prisma';
import { createTestUser, createTestToken, cleanupTestData } from '../helpers/testHelpers';
import { login, register, getCurrentUser, changePassword } from '../../controllers/auth.controller';
import { AppError } from '../../middleware/errorHandler';

// Mock request and response objects
const mockRequest = (overrides?: any) => ({
  body: {},
  user: null,
  ip: '127.0.0.1',
  ...overrides,
});

const mockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Module 1: Authentication & Authorization', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('User Registration', () => {
    it('should register a new user with single role', async () => {
      const req = mockRequest({
        body: {
          email: 'newuser@test.com',
          password: 'Test@123',
          firstName: 'New',
          lastName: 'User',
          roles: [UserRole.STORE_MANAGER],
        },
        user: { id: 'admin-id', roles: [UserRole.ADMIN] },
      });
      const res = mockResponse();

      await register(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'User created successfully',
        })
      );

      // Verify user was created
      const user = await prisma.user.findUnique({
        where: { email: 'newuser@test.com' },
        include: { userRoles: true },
      });

      expect(user).toBeTruthy();
      expect(user?.firstName).toBe('New');
      expect(user?.userRoles).toHaveLength(1);
      expect(user?.userRoles[0].role).toBe(UserRole.STORE_MANAGER);
    });

    it('should register a new user with multiple roles', async () => {
      const req = mockRequest({
        body: {
          email: 'multirole@test.com',
          password: 'Test@123',
          firstName: 'Multi',
          lastName: 'Role',
          roles: [UserRole.STORE_MANAGER, UserRole.ACCOUNTS_FINANCE],
        },
        user: { id: 'admin-id', roles: [UserRole.ADMIN] },
      });
      const res = mockResponse();

      await register(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);

      const user = await prisma.user.findUnique({
        where: { email: 'multirole@test.com' },
        include: { userRoles: true },
      });

      expect(user?.userRoles).toHaveLength(2);
      expect(user?.userRoles.map((r) => r.role)).toContain(UserRole.STORE_MANAGER);
      expect(user?.userRoles.map((r) => r.role)).toContain(UserRole.ACCOUNTS_FINANCE);
    });

    it('should reject registration with invalid email', async () => {
      const req = mockRequest({
        body: {
          email: 'invalid-email',
          password: 'Test@123',
          firstName: 'Test',
          lastName: 'User',
          roles: [UserRole.STORE_MANAGER],
        },
        user: { id: 'admin-id', roles: [UserRole.ADMIN] },
      });
      const res = mockResponse();

      await expect(register(req as any, res)).rejects.toThrow();
    });

    it('should reject registration with short password', async () => {
      const req = mockRequest({
        body: {
          email: 'test@test.com',
          password: '123',
          firstName: 'Test',
          lastName: 'User',
          roles: [UserRole.STORE_MANAGER],
        },
        user: { id: 'admin-id', roles: [UserRole.ADMIN] },
      });
      const res = mockResponse();

      await expect(register(req as any, res)).rejects.toThrow();
    });

    it('should reject duplicate email registration', async () => {
      const existingUser = await createTestUser({ email: 'duplicate@test.com' });

      const req = mockRequest({
        body: {
          email: 'duplicate@test.com',
          password: 'Test@123',
          firstName: 'Test',
          lastName: 'User',
          roles: [UserRole.STORE_MANAGER],
        },
        user: { id: 'admin-id', roles: [UserRole.ADMIN] },
      });
      const res = mockResponse();

      await expect(register(req as any, res)).rejects.toThrow('already exists');
    });
  });

  describe('User Login', () => {
    it('should login with valid credentials', async () => {
      const password = 'Test@123';
      const user = await createTestUser({
        email: 'login@test.com',
        password,
        roles: [UserRole.STORE_MANAGER],
      });

      const req = mockRequest({
        body: {
          email: 'login@test.com',
          password,
        },
      });
      const res = mockResponse();

      await login(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Login successful',
          data: expect.objectContaining({
            token: expect.any(String),
            user: expect.objectContaining({
              email: 'login@test.com',
              roles: expect.arrayContaining([UserRole.STORE_MANAGER]),
            }),
          }),
        })
      );
    });

    it('should reject login with invalid email', async () => {
      const req = mockRequest({
        body: {
          email: 'nonexistent@test.com',
          password: 'Test@123',
        },
      });
      const res = mockResponse();

      await expect(login(req as any, res)).rejects.toThrow('Invalid email or password');
    });

    it('should reject login with invalid password', async () => {
      await createTestUser({
        email: 'wrongpass@test.com',
        password: 'Correct@123',
      });

      const req = mockRequest({
        body: {
          email: 'wrongpass@test.com',
          password: 'Wrong@123',
        },
      });
      const res = mockResponse();

      await expect(login(req as any, res)).rejects.toThrow('Invalid email or password');
    });

    it('should reject login for inactive user', async () => {
      await createTestUser({
        email: 'inactive@test.com',
        password: 'Test@123',
        isActive: false,
      });

      const req = mockRequest({
        body: {
          email: 'inactive@test.com',
          password: 'Test@123',
        },
      });
      const res = mockResponse();

      await expect(login(req as any, res)).rejects.toThrow('deactivated');
    });

    it('should update lastLogin on successful login', async () => {
      const user = await createTestUser({
        email: 'lastlogin@test.com',
        password: 'Test@123',
      });

      const req = mockRequest({
        body: {
          email: 'lastlogin@test.com',
          password: 'Test@123',
        },
      });
      const res = mockResponse();

      await login(req as any, res);

      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.lastLogin).toBeTruthy();
    });
  });

  describe('Get Current User', () => {
    it('should return current user with roles', async () => {
      const user = await createTestUser({
        email: 'current@test.com',
        roles: [UserRole.STORE_MANAGER, UserRole.ACCOUNTS_FINANCE],
      });

      const req = mockRequest({
        user: { id: user.id },
      });
      const res = mockResponse();

      await getCurrentUser(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            user: expect.objectContaining({
              email: 'current@test.com',
              roles: expect.arrayContaining([
                UserRole.STORE_MANAGER,
                UserRole.ACCOUNTS_FINANCE,
              ]),
            }),
          }),
        })
      );
    });

    it('should return 404 for non-existent user', async () => {
      const req = mockRequest({
        user: { id: 'non-existent-id' },
      });
      const res = mockResponse();

      await expect(getCurrentUser(req as any, res)).rejects.toThrow('not found');
    });
  });

  describe('Change Password', () => {
    it('should change password with correct current password', async () => {
      const oldPassword = 'Old@123';
      const newPassword = 'New@123';
      const user = await createTestUser({
        email: 'changepass@test.com',
        password: oldPassword,
      });

      const req = mockRequest({
        body: {
          currentPassword: oldPassword,
          newPassword,
        },
        user: { id: user.id },
        ip: '127.0.0.1',
      });
      const res = mockResponse();

      await changePassword(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Password changed successfully',
        })
      );

      // Verify new password works
      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      const isValid = await bcrypt.compare(newPassword, updatedUser!.password);
      expect(isValid).toBe(true);
    });

    it('should reject password change with incorrect current password', async () => {
      const user = await createTestUser({
        email: 'wrongpass@test.com',
        password: 'Correct@123',
      });

      const req = mockRequest({
        body: {
          currentPassword: 'Wrong@123',
          newPassword: 'New@123',
        },
        user: { id: user.id },
      });
      const res = mockResponse();

      await expect(changePassword(req as any, res)).rejects.toThrow('incorrect');
    });

    it('should reject password change with short new password', async () => {
      const user = await createTestUser({
        email: 'shortpass@test.com',
        password: 'Old@123',
      });

      const req = mockRequest({
        body: {
          currentPassword: 'Old@123',
          newPassword: '123',
        },
        user: { id: user.id },
      });
      const res = mockResponse();

      await expect(changePassword(req as any, res)).rejects.toThrow();
    });
  });

  describe('Multiple Roles Support', () => {
    it('should login user with multiple roles and return all roles', async () => {
      const user = await createTestUser({
        email: 'multirole@test.com',
        password: 'Test@123',
        roles: [UserRole.STORE_MANAGER, UserRole.ACCOUNTS_FINANCE, UserRole.SALES_DISPATCH_MANAGER],
      });

      const req = mockRequest({
        body: {
          email: 'multirole@test.com',
          password: 'Test@123',
        },
      });
      const res = mockResponse();

      await login(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      expect(responseData.data.user.roles).toHaveLength(3);
      expect(responseData.data.user.roles).toContain(UserRole.STORE_MANAGER);
      expect(responseData.data.user.roles).toContain(UserRole.ACCOUNTS_FINANCE);
      expect(responseData.data.user.roles).toContain(UserRole.SALES_DISPATCH_MANAGER);
    });

    it('should migrate legacy single role to roles array on login', async () => {
      // Create user with only legacy role field
      const hashedPassword = await bcrypt.hash('Test@123', 10);
      const user = await prisma.user.create({
        data: {
          email: 'legacy@test.com',
          password: hashedPassword,
          firstName: 'Legacy',
          lastName: 'User',
          role: UserRole.STORE_MANAGER,
          isActive: true,
        },
      });

      const req = mockRequest({
        body: {
          email: 'legacy@test.com',
          password: 'Test@123',
        },
      });
      const res = mockResponse();

      await login(req as any, res);

      // Verify role was migrated
      const roleAssignments = await prisma.userRoleAssignment.findMany({
        where: { userId: user.id },
      });

      expect(roleAssignments).toHaveLength(1);
      expect(roleAssignments[0].role).toBe(UserRole.STORE_MANAGER);
    });
  });
});

