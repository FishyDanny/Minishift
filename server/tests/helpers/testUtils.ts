import { Response } from 'supertest';

/**
 * Extract error message from response
 */
export function extractError(res: Response): string {
  return res.body.error || res.body.message || 'Unknown error';
}

/**
 * Generate random string for testing
 */
export function randomString(length: number = 10): string {
  return Math.random()
    .toString(36)
    .substring(2, length + 2);
}

/**
 * Generate random email
 */
export function randomEmail(): string {
  return `test-${randomString(8)}@example.com`;
}

/**
 * Create test date in ISO format
 */
export function testDate(daysFromNow: number = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString();
}

/**
 * Mock authenticated user headers
 */
export function authHeaders(userId: string) {
  return {
    'x-employee-id': userId,
  };
}

/**
 * Sleep for testing async operations
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
