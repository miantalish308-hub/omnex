# Testing Guide - Omnex ERP Backend

## Overview

This directory contains comprehensive tests for the Omnex ERP system, organized module-by-module for systematic testing.

## Test Structure

```
__tests__/
├── setup.ts                 # Test setup and teardown
├── helpers/
│   └── testHelpers.ts       # Reusable test utilities
├── modules/                 # Module-specific unit tests
│   ├── auth.test.ts
│   ├── user.test.ts
│   ├── yarn.test.ts
│   └── ...
├── integration/            # Integration tests
│   ├── production-workflow.test.ts
│   ├── sales-workflow.test.ts
│   └── ...
└── e2e/                    # End-to-end tests
    └── complete-order.test.ts
```

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Tests for Specific Module
```bash
npm run test:modules -- --testPathPattern=auth
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

### Run Integration Tests Only
```bash
npm run test:integration
```

### Run E2E Tests Only
```bash
npm run test:e2e
```

### Run Module-by-Module (Using Script)
```bash
bash src/__tests__/run-tests.sh
```

## Test Execution Order

1. **Unit Tests** - Test each module independently
2. **Integration Tests** - Test module interactions
3. **E2E Tests** - Test complete workflows

## Writing New Tests

### Test File Naming
- Unit tests: `*.test.ts`
- Integration tests: `integration/*.test.ts`
- E2E tests: `e2e/*.test.ts`

### Test Structure
```typescript
describe('Module Name', () => {
  beforeEach(async () => {
    // Setup test data
  });

  afterAll(async () => {
    // Cleanup
  });

  describe('Feature Name', () => {
    it('should do something', async () => {
      // Test implementation
    });
  });
});
```

### Using Test Helpers
```typescript
import { createTestUser, createTestToken, cleanupTestData } from '../helpers/testHelpers';

// Create test user
const user = await createTestUser({
  email: 'test@example.com',
  roles: [UserRole.ADMIN],
});

// Create test token
const token = createTestToken(user.id, user.email, [UserRole.ADMIN]);
```

## Test Coverage Goals

- **Unit Tests**: 80%+ coverage
- **Integration Tests**: 70%+ coverage
- **E2E Tests**: Critical paths 100% coverage

## Best Practices

1. **Isolation**: Each test should be independent
2. **Cleanup**: Always clean up test data
3. **Naming**: Use descriptive test names
4. **Assertions**: Test both success and failure cases
5. **Mocking**: Mock external dependencies
6. **Performance**: Keep tests fast (< 1s per test)

## Debugging Tests

### Run Single Test File
```bash
npm test -- auth.test.ts
```

### Run Single Test Case
```bash
npm test -- --testNamePattern="should login with valid credentials"
```

### Debug Mode
```bash
node --inspect-brk node_modules/.bin/jest --runInBand
```

## CI/CD Integration

Tests run automatically on:
- Pre-commit hooks
- Pull requests
- Main branch merges
- Nightly builds

## Test Database

Tests use a separate test database. Ensure:
- `DATABASE_URL` points to test database
- Test database is cleaned between runs
- Migrations are up to date

## Common Issues

### Database Connection Errors
- Ensure test database exists
- Check `DATABASE_URL` in `.env.test`

### Timeout Errors
- Increase timeout in `jest.config.js`
- Check for hanging database connections

### Cleanup Errors
- Ensure `afterAll` disconnects Prisma
- Check for foreign key constraints

