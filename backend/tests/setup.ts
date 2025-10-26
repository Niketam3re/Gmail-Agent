import { beforeAll, afterAll, afterEach } from 'vitest';
import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

beforeAll(() => {
  // Set test environment
  process.env.NODE_ENV = 'test';

  // Mock logger to reduce noise in tests
  console.log = () => {};
  console.info = () => {};
  console.warn = () => {};
});

afterEach(() => {
  // Clear all mocks after each test
  vi.clearAllMocks();
});

afterAll(() => {
  // Cleanup after all tests
});