const mockCountStaff = jest.fn();
const mockGetCompanyPlan = jest.fn();
const mockCompanyForInviteCode = jest.fn();

jest.mock('../../../src/data-access/staff-limit.repository', () => ({
  countStaff: (...a: unknown[]) => mockCountStaff(...a),
  getCompanyPlan: (...a: unknown[]) => mockGetCompanyPlan(...a),
  companyForInviteCode: (...a: unknown[]) => mockCompanyForInviteCode(...a),
}));

import type { NextFunction, Request, Response } from 'express';
import {
  requireStaffCapacity,
  type StaffLimitOptions,
} from '../../../src/middleware/staff-limit.middleware';
import { LIMITS_ENFORCED } from '../../../../shared/types/plans';
import { isEarlyAccess } from '../../../src/utils/early-access';

interface FakeRes {
  statusCode: number;
  body: Record<string, unknown> | null;
  status: (_code: number) => FakeRes;
  json: (_body: Record<string, unknown>) => FakeRes;
}

const fakeRes = (): FakeRes => {
  const res: FakeRes = {
    statusCode: 200,
    body: null,
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(body) {
      res.body = body;
      return res;
    },
  };
  return res;
};

// Plans being sold: early access over, limits enforced, payments on.
const ON: StaffLimitOptions = {
  enforced: () => true,
  billingOn: () => true,
  earlyAccess: () => false,
};

const run = async (
  source: 'session' | 'invite-code',
  req: { user?: { company_id: string }; body?: Record<string, unknown> },
  options: StaffLimitOptions = ON,
) => {
  const res = fakeRes();
  const next = jest.fn() as jest.MockedFunction<NextFunction>;
  await requireStaffCapacity(source, options)(
    req as unknown as Request,
    res as unknown as Response,
    next,
  );
  return { res, next };
};

describe('requireStaffCapacity (#123)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCompanyPlan.mockResolvedValue('small');
  });

  it('is off today: free early access, limits not enforced, payments off', async () => {
    expect(isEarlyAccess({})).toBe(true);
    expect(LIMITS_ENFORCED).toBe(false);
    mockCountStaff.mockResolvedValue(500);
    const { next, res } = await run(
      'session',
      { user: { company_id: 'co-1' } },
      {},
    );
    expect(next).toHaveBeenCalledWith();
    expect(res.statusCode).toBe(200);
    expect(mockCountStaff).not.toHaveBeenCalled();
  });

  it('lets everything through when enforced but billing is off', async () => {
    mockCountStaff.mockResolvedValue(500);
    const { next } = await run(
      'session',
      { user: { company_id: 'co-1' } },
      {
        enforced: () => true,
        billingOn: () => false,
        earlyAccess: () => false,
      },
    );
    expect(next).toHaveBeenCalledWith();
  });

  it('early access lifts the staff limit even with enforcement and payments on', async () => {
    mockCountStaff.mockResolvedValue(500);
    for (const source of ['session', 'invite-code'] as const) {
      const { next, res } = await run(
        source,
        { user: { company_id: 'co-1' }, body: { inviteCode: 'AB12CD34' } },
        { enforced: () => true, billingOn: () => true },
      );
      expect(next).toHaveBeenCalledWith();
      expect(res.statusCode).toBe(200);
    }
    expect(mockCountStaff).not.toHaveBeenCalled();
    expect(mockCompanyForInviteCode).not.toHaveBeenCalled();
  });

  it('allows an invite below the Small limit of 25', async () => {
    mockCountStaff.mockResolvedValue(24);
    const { next } = await run('session', { user: { company_id: 'co-1' } });
    expect(next).toHaveBeenCalledWith();
    expect(mockCountStaff).toHaveBeenCalledWith('co-1');
  });

  it('refuses a new code with 402 once a Small workspace has 25 people', async () => {
    mockCountStaff.mockResolvedValue(25);
    const { next, res } = await run('session', {
      user: { company_id: 'co-1' },
    });
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(402);
    expect(res.body).toMatchObject({
      code: 'STAFF_LIMIT_REACHED',
      limit: 25,
      used: 25,
      upgradeTo: 'pro',
    });
    expect(String(res.body?.error)).toMatch(/limit of 25 staff/);
  });

  it('uses the Pro limit for a Pro workspace', async () => {
    mockGetCompanyPlan.mockResolvedValue('pro');
    mockCountStaff.mockResolvedValue(60);
    const { next } = await run('session', { user: { company_id: 'co-1' } });
    expect(next).toHaveBeenCalledWith();
  });

  it('refuses to redeem a code into a full workspace', async () => {
    mockCompanyForInviteCode.mockResolvedValue('co-1');
    mockCountStaff.mockResolvedValue(25);
    const { res } = await run('invite-code', {
      body: { inviteCode: 'AB12CD34' },
    });
    expect(mockCompanyForInviteCode).toHaveBeenCalledWith('AB12CD34');
    expect(res.statusCode).toBe(402);
    expect(String(res.body?.error)).toMatch(/workspace is full/);
  });

  it('leaves a new-company signup and an unknown code to register', async () => {
    let r = await run('invite-code', { body: { companyName: 'New Cafe' } });
    expect(r.next).toHaveBeenCalledWith();
    mockCompanyForInviteCode.mockResolvedValue(null);
    r = await run('invite-code', { body: { inviteCode: 'NOPE' } });
    expect(r.next).toHaveBeenCalledWith();
    expect(mockCountStaff).not.toHaveBeenCalled();
  });

  it('passes a database failure to the error handler', async () => {
    mockCountStaff.mockRejectedValue(new Error('db down'));
    const { next } = await run('session', { user: { company_id: 'co-1' } });
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});
