import { PrismaClient } from '@prisma/client';
import prisma from '../utils/prisma';

// Setup test database
beforeAll(async () => {
  // Clean up test data if needed
  // This runs before all tests
});

afterAll(async () => {
  // Clean up after all tests
  await prisma.$disconnect();
});

beforeEach(async () => {
  // Clean up before each test if needed
});

afterEach(async () => {
  // Clean up after each test if needed
});

// Mock environment variables
process.env.JWT_SECRET = 'test-secret-key-for-jwt-tokens';
process.env.JWT_EXPIRES_IN = '7d';
process.env.NODE_ENV = 'test';

