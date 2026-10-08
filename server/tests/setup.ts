import { resetMockData } from './helpers/mockDatabase';
import './helpers/mockAudit';

// Reset mock data before each test
beforeEach(() => {
  resetMockData();
});

// Set test environment variables
process.env.NODE_ENV = 'test';
