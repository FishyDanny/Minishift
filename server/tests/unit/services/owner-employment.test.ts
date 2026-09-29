const mockClientQuery = jest.fn();
jest.mock('../../../src/utils/database', () => ({
  pool: {
    connect: jest.fn(async () => ({
      query: (...a: unknown[]) => mockClientQuery(...a),
      release: jest.fn(),
    })),
    query: jest.fn(),
  },
}));
jest.mock('../../../src/services/hr.service', () => ({
  OnboardingService: { generate: jest.fn(async () => []) },
}));

import { AuthService } from '../../../src/services/auth.service';

/** #124: the person who creates the venue is not a casual employee. */
describe('employment type on sign-up', () => {
  const insertedEmploymentType = (): unknown => {
    const call = mockClientQuery.mock.calls.find((c) =>
      String(c[0]).includes('INSERT INTO profiles'),
    );
    return (call?.[1] as unknown[])[6];
  };

  beforeEach(() => {
    mockClientQuery.mockReset();
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes('INSERT INTO companies'))
        return { rows: [{ id: 'co-1' }] };
      if (sql.includes('FROM codes')) {
        return {
          rows: [
            {
              company_id: 'co-1',
              is_valid: true,
              expires_at: null,
              role: 'employee',
            },
          ],
        };
      }
      if (sql.includes('INSERT INTO profiles'))
        return { rows: [{ id: 'p-1' }] };
      return { rows: [] };
    });
  });

  it('makes the owner of a new venue full-time', async () => {
    await AuthService.register(
      'dana@laneway.test',
      'Laneway2026',
      'Dana',
      'Reyes',
      'Laneway Coffee',
    );
    expect(insertedEmploymentType()).toBe('full-time');
  });

  it('keeps casual for someone joining with an invite code', async () => {
    await AuthService.register(
      'sam@laneway.test',
      'Laneway2026',
      'Sam',
      'Wu',
      undefined,
      'AB12CD34',
    );
    expect(insertedEmploymentType()).toBe('casual');
  });
});
