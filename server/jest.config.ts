// Run every test in UTC, like the backend container and CI. Date code that
// leans on the process timezone (date-fns, Date#getDate) behaves differently
// on a laptop set to Australia/Sydney, which is how the repeat-availability
// drift across daylight saving passed locally and only showed in production.
// Set here, before the workers start, so every worker inherits it.
process.env.TZ = 'UTC';

module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.d.ts'],
};
