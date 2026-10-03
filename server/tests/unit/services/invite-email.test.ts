const mockGenerateInviteCode = jest.fn();
const mockQuery = jest.fn();

jest.mock('../../../src/services/auth.service', () => ({
  AuthService: {
    generateInviteCode: (...a: unknown[]) => mockGenerateInviteCode(...a),
  },
}));
jest.mock('../../../src/data-access/roster-notice.repository', () => ({
  getVenueName: jest.fn(async () => 'Laneway Coffee'),
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({ timezone: 'Australia/Sydney' })),
}));
jest.mock('../../../src/utils/database', () => ({
  pool: { query: (...a: unknown[]) => mockQuery(...a) },
}));

import type { Response } from 'express';
import { sendInviteEmail } from '../../../src/controllers/invite-email.controller';
import {
  EmailService,
  MemoryTransport,
} from '../../../src/services/email.service';
import { countStaff } from '../../../src/data-access/staff-limit.repository';
import type { AuthRequest } from '../../../src/types/auth-request';
import { Role } from '../../../../shared/types/user.types';

const outbox = new MemoryTransport();
EmailService.setTransport(outbox);
process.env.APP_URL = 'http://localhost:5200';

const owner = {
  id: 'owner-1',
  company_id: 'co-1',
  first_name: 'Dana',
  last_name: 'Reyes',
  role: Role.Admin,
  created_at: '',
  employment_type: 'full-time',
};

const call = async (body: Record<string, unknown>) => {
  const res = {
    statusCode: 0,
    body: null as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(b: unknown) {
      this.body = b;
      return this;
    },
  };
  await sendInviteEmail(
    { user: owner, body } as unknown as AuthRequest,
    res as unknown as Response,
  );
  return res;
};

describe('POST /auth/invite-email (#73)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    outbox.clear();
    mockGenerateInviteCode.mockResolvedValue({
      code: 'AB12CD34',
      expiresAt: new Date('2026-10-01T11:15:00.000Z'),
    });
  });

  it('makes a code for the signed-in owner and emails a sign-up link', async () => {
    const res = await call({ email: 'sam@laneway.test', role: 'employee' });
    expect(mockGenerateInviteCode).toHaveBeenCalledWith('owner-1', 'employee');
    expect(res.statusCode).toBe(201);
    expect(res.body).toEqual({
      code: 'AB12CD34',
      expiresAt: '2026-10-01T11:15:00.000Z',
      emailed: false,
      emailEnabled: false,
    });
    const [mail] = outbox.outbox;
    expect(mail.kind).toBe('staff_invite');
    expect(mail.to).toBe('sam@laneway.test');
    expect(mail.subject).toBe(
      'Dana Reyes invited you to Laneway Coffee on Minishift',
    );
    expect(mail.text).toContain('http://localhost:5200/register?code=AB12CD34');
    expect(mail.text).toContain('as a team member');
    // 11:15 UTC is 21:15 in Sydney (AEST).
    expect(mail.text).toMatch(/expires Thu,? 1 Oct,? 21:15/);
  });

  it('rejects a bad address or role before making a code', async () => {
    await expect(
      call({ email: 'not-an-email', role: 'employee' }),
    ).rejects.toThrow(/valid email/);
    await expect(
      call({ email: 'sam@laneway.test', role: 'boss' }),
    ).rejects.toThrow(/Choose a role/);
    expect(mockGenerateInviteCode).not.toHaveBeenCalled();
  });

  it('checks the address shape without backtracking on runs of dots', async () => {
    for (const email of [
      'sam@laneway',
      'sam@laneway.',
      'sam@.test',
      'sam@laneway..test',
      `sam@${'.'.repeat(200)}!`,
      `${'a'.repeat(250)}@laneway.test`,
    ]) {
      await expect(call({ email, role: 'employee' })).rejects.toThrow(
        /valid email/,
      );
    }
    expect(mockGenerateInviteCode).not.toHaveBeenCalled();

    const res = await call({
      email: 'sam.lee+roster@mail.laneway.test',
      role: 'employee',
    });
    expect(res.statusCode).toBe(201);
  });
});

describe('countStaff (#123)', () => {
  it('leaves sample-week staff out of the count', async () => {
    mockQuery.mockResolvedValue({ rows: [{ count: 7 }] });
    expect(await countStaff('co-1')).toBe(7);
    expect(String(mockQuery.mock.calls[0][0])).toMatch(
      /NOT COALESCE\(is_sample, false\)/,
    );
  });
});
