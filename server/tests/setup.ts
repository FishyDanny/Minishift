import { resetMockData } from './helpers/mockDatabase';

// Reset mock data before each test
beforeEach(() => {
  resetMockData();
});

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://ljzryscbrrxevrxvmwux.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqenJ5c2NicnJ4ZXZyeHZtd3V4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk2NDY3OSwiZXhwIjoyMDc1NTQwNjc5fQ._d0EnVVOH1oZ_o6YaCCUIL3W1to2tAgBq21G6WYyH28';
