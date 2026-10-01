import { Response, NextFunction } from 'express';

// Mock the billing service so the gate is unit-testable without a DB.
jest.mock('../../../src/services/stripe.service', () => ({
  isBillingEnabled: jest.fn(),
  getCompanySubscription: jest.fn(),
}));

// These tests cover the gate as it will run once plans are sold, so free early
// access is switched off here. early-access.gates.test.ts covers it switched on.
jest.mock('../../../../shared/types/plans', () => ({
  ...jest.requireActual('../../../../shared/types/plans'),
  EARLY_ACCESS: false,
}));

import { requireActiveSubscription } from '../../../src/middleware/subscription.middleware';
import {
  isBillingEnabled,
  getCompanySubscription,
} from '../../../src/services/stripe.service';

const mockedIsBillingEnabled = isBillingEnabled as jest.Mock;
const mockedGetSubscription = getCompanySubscription as jest.Mock;

function mockRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

function mockNext(): NextFunction {
  return jest.fn() as unknown as NextFunction;
}

function authedReq(companyId = 'comp-1') {
  return { user: { id: 'u1', company_id: companyId } } as never;
}

describe('requireActiveSubscription (M1 billing gate)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('passes through with no DB hit when billing is disabled (dev/test)', async () => {
    mockedIsBillingEnabled.mockReturnValue(false);
    const res = mockRes();
    const next = mockNext();

    await requireActiveSubscription(authedReq(), res, next);

    expect(next).toHaveBeenCalled();
    expect(mockedGetSubscription).not.toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('passes for an active trial', async () => {
    mockedIsBillingEnabled.mockReturnValue(true);
    mockedGetSubscription.mockResolvedValue({
      plan: 'trial',
      status: 'trialing',
      active: true,
      trialDaysRemaining: 10,
      trialEndsAt: null,
    });
    const res = mockRes();
    const next = mockNext();

    await requireActiveSubscription(authedReq(), res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('passes for grandfathered (plan NULL) companies', async () => {
    mockedIsBillingEnabled.mockReturnValue(true);
    mockedGetSubscription.mockResolvedValue({
      plan: null,
      status: null,
      active: true,
      trialDaysRemaining: null,
      trialEndsAt: null,
    });
    const res = mockRes();
    const next = mockNext();

    await requireActiveSubscription(authedReq(), res, next);

    expect(next).toHaveBeenCalled();
  });

  it('returns 402 for a canceled subscription', async () => {
    mockedIsBillingEnabled.mockReturnValue(true);
    mockedGetSubscription.mockResolvedValue({
      plan: 'canceled',
      status: 'canceled',
      active: false,
      trialDaysRemaining: null,
      trialEndsAt: null,
    });
    const res = mockRes();
    const next = mockNext();

    await requireActiveSubscription(authedReq(), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(402);
  });

  it('returns 401 when the authed user has no company_id', async () => {
    mockedIsBillingEnabled.mockReturnValue(true);
    const res = mockRes();
    const next = mockNext();

    await requireActiveSubscription({ user: { id: 'u1' } } as never, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(mockedGetSubscription).not.toHaveBeenCalled();
  });

  it('returns 500 if the subscription lookup throws', async () => {
    mockedIsBillingEnabled.mockReturnValue(true);
    mockedGetSubscription.mockRejectedValue(new Error('db down'));
    const res = mockRes();
    const next = mockNext();

    await requireActiveSubscription(authedReq(), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
