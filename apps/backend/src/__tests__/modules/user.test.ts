import { UserRole } from '@prisma/client';
import prisma from '../../utils/prisma';
import { createTestUser, createTestToken, cleanupTestData } from '../helpers/testHelpers';
import { getAllUsers, getUserById, updateUser, deleteUser, toggleUserStatus } from '../../controllers/user.controller';

const mockRequest = (overrides?: any) => ({
  params: {},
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

describe('Module 2: User Management', () => {
  let adminUser: any;
  let testUser: any;

  beforeEach(async () => {
    await cleanupTestData();
    adminUser = await createTestUser({
      email: 'admin@test.com',
      roles: [UserRole.ADMIN],
    });
    testUser = await createTestUser({
      email: 'testuser@test.com',
      roles: [UserRole.STORE_MANAGER],
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await prisma.$disconnect();
  });

  describe('Get All Users', () => {
    it('should return all users with roles', async () => {
      const req = mockRequest({ user: { id: adminUser.id } });
      const res = mockResponse();

      await getAllUsers(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            users: expect.arrayContaining([
              expect.objectContaining({
                email: 'admin@test.com',
                roles: expect.arrayContaining([UserRole.ADMIN]),
              }),
              expect.objectContaining({
                email: 'testuser@test.com',
                roles: expect.arrayContaining([UserRole.STORE_MANAGER]),
              }),
            ]),
          }),
        })
      );
    });

    it('should return users ordered by creation date', async () => {
      const req = mockRequest({ user: { id: adminUser.id } });
      const res = mockResponse();

      await getAllUsers(req as any, res);

      const responseData = res.json.mock.calls[0][0];
      const users = responseData.data.users;
      
      // Check that users are ordered by createdAt desc
      for (let i = 0; i < users.length - 1; i++) {
        const currentDate = new Date(users[i].createdAt).getTime();
        const nextDate = new Date(users[i + 1].createdAt).getTime();
        expect(currentDate).toBeGreaterThanOrEqual(nextDate);
      }
    });
  });

  describe('Get User By ID', () => {
    it('should return user with roles by ID', async () => {
      const req = mockRequest({
        params: { id: testUser.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await getUserById(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            user: expect.objectContaining({
              id: testUser.id,
              email: 'testuser@test.com',
              roles: expect.arrayContaining([UserRole.STORE_MANAGER]),
            }),
          }),
        })
      );
    });

    it('should return 404 for non-existent user', async () => {
      const req = mockRequest({
        params: { id: 'non-existent-id' },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(getUserById(req as any, res)).rejects.toThrow('not found');
    });
  });

  describe('Update User', () => {
    it('should update user firstName and lastName', async () => {
      const req = mockRequest({
        params: { id: testUser.id },
        body: {
          firstName: 'Updated',
          lastName: 'Name',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateUser(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'User updated successfully',
        })
      );

      const updatedUser = await prisma.user.findUnique({
        where: { id: testUser.id },
      });

      expect(updatedUser?.firstName).toBe('Updated');
      expect(updatedUser?.lastName).toBe('Name');
    });

    it('should update user roles', async () => {
      const req = mockRequest({
        params: { id: testUser.id },
        body: {
          roles: [UserRole.ACCOUNTS_FINANCE, UserRole.SALES_DISPATCH_MANAGER],
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateUser(req as any, res);

      const updatedUser = await prisma.user.findUnique({
        where: { id: testUser.id },
        include: { userRoles: true },
      });

      expect(updatedUser?.userRoles).toHaveLength(2);
      expect(updatedUser?.userRoles.map((r: any) => r.role)).toContain(UserRole.ACCOUNTS_FINANCE);
      expect(updatedUser?.userRoles.map((r: any) => r.role)).toContain(UserRole.SALES_DISPATCH_MANAGER);
    });

    it('should replace all roles when updating', async () => {
      // User starts with STORE_MANAGER
      const req = mockRequest({
        params: { id: testUser.id },
        body: {
          roles: [UserRole.PRODUCTION_MANAGER],
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateUser(req as any, res);

      const updatedUser = await prisma.user.findUnique({
        where: { id: testUser.id },
        include: { userRoles: true },
      });

      expect(updatedUser?.userRoles).toHaveLength(1);
      expect(updatedUser?.userRoles[0].role).toBe(UserRole.PRODUCTION_MANAGER);
    });

    it('should log activity when updating user', async () => {
      const req = mockRequest({
        params: { id: testUser.id },
        body: {
          firstName: 'Logged',
        },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await updateUser(req as any, res);

      const activityLog = await prisma.activityLog.findFirst({
        where: {
          userId: adminUser.id,
          action: 'USER_UPDATED',
        },
      });

      expect(activityLog).toBeTruthy();
      expect(activityLog?.module).toBe('USER_MANAGEMENT');
    });
  });

  describe('Delete User', () => {
    it('should delete user successfully', async () => {
      const userToDelete = await createTestUser({
        email: 'todelete@test.com',
      });

      const req = mockRequest({
        params: { id: userToDelete.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await deleteUser(req as any, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'User deleted successfully',
        })
      );

      const deletedUser = await prisma.user.findUnique({
        where: { id: userToDelete.id },
      });

      expect(deletedUser).toBeNull();
    });

    it('should prevent self-deletion', async () => {
      const req = mockRequest({
        params: { id: adminUser.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(deleteUser(req as any, res)).rejects.toThrow('cannot delete your own account');
    });

    it('should delete user role assignments when deleting user', async () => {
      const userToDelete = await createTestUser({
        email: 'rolesdelete@test.com',
        roles: [UserRole.STORE_MANAGER, UserRole.ACCOUNTS_FINANCE],
      });

      const req = mockRequest({
        params: { id: userToDelete.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await deleteUser(req as any, res);

      const roleAssignments = await prisma.userRoleAssignment.findMany({
        where: { userId: userToDelete.id },
      });

      expect(roleAssignments).toHaveLength(0);
    });
  });

  describe('Toggle User Status', () => {
    it('should activate inactive user', async () => {
      const inactiveUser = await createTestUser({
        email: 'inactive@test.com',
        isActive: false,
      });

      const req = mockRequest({
        params: { id: inactiveUser.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await toggleUserStatus(req as any, res);

      const updatedUser = await prisma.user.findUnique({
        where: { id: inactiveUser.id },
      });

      expect(updatedUser?.isActive).toBe(true);
    });

    it('should deactivate active user', async () => {
      const req = mockRequest({
        params: { id: testUser.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await toggleUserStatus(req as any, res);

      const updatedUser = await prisma.user.findUnique({
        where: { id: testUser.id },
      });

      expect(updatedUser?.isActive).toBe(false);
    });

    it('should prevent self-deactivation', async () => {
      const req = mockRequest({
        params: { id: adminUser.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await expect(toggleUserStatus(req as any, res)).rejects.toThrow('cannot deactivate your own account');
    });

    it('should log activity when toggling status', async () => {
      const req = mockRequest({
        params: { id: testUser.id },
        user: { id: adminUser.id },
      });
      const res = mockResponse();

      await toggleUserStatus(req as any, res);

      const activityLog = await prisma.activityLog.findFirst({
        where: {
          userId: adminUser.id,
          action: 'USER_DEACTIVATED',
        },
      });

      expect(activityLog).toBeTruthy();
    });
  });
});

