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
  // One suite (tests/integration/mcp-bulk-assign.test.ts) drives the MCP tool
  // and agent SDK under packages/ against these routes. Those packages have no
  // install of their own, so their runtime dependency (axios) resolves from
  // here, and their types are left to their own tsconfig rather than this one.
  modulePaths: ['<rootDir>/node_modules'],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      { diagnostics: { exclude: ['**/packages/**'] } },
    ],
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.d.ts'],
};
