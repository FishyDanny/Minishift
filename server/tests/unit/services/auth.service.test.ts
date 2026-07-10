import { AuthService } from '../../../src/services/auth.service';

jest.mock('../../../src/utils/database', () => ({
  supabase: {
    auth: {
      admin: { createUser: jest.fn() },
      signInWithPassword: jest.fn(),
    },
    from: jest.fn(() => ({
      insert: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      single: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
    })),
  },
  pool: {
    connect: jest.fn().mockResolvedValue({
      query: jest.fn(),
      release: jest.fn(),
    }),
    query: jest.fn(),
  },
}));

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should validate password complexity on register', async () => {
    await expect(
      AuthService.register(
        'test@test.com',
        'weakpass',
        'John',
        'Doe',
        'MyCompany',
      ),
    ).rejects.toThrow(
      'Password must be at least 8 characters long and include uppercase, lowercase, and a number.',
    );
  });

  it('should validate the absence of both companyName and inviteCode', async () => {
    await expect(
      AuthService.register('test@test.com', 'StrongPass123!', 'John', 'Doe'),
    ).rejects.toThrow('Must provide companyName or inviteCode');
  });
});
