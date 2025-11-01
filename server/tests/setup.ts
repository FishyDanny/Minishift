import { resetMockData } from './helpers/mockDatabase';

// Reset mock data before each test
beforeEach(() => {
  resetMockData();
});

// Set test environment variables
process.env.NODE_ENV = 'test';
