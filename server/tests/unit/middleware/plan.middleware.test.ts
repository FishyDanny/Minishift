import { Response, NextFunction } from 'express';

// Mock the billing service so the gate is unit-testable without a DB. The
// end-to-end suite cannot cover this: local runs have no STRIPE_SECRET_KEY, so
// isBillingEnabled() is false there and the gate short-circuits.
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

import { requirePlan } from '../../../src/middleware/plan.middleware';
import {
  isBillingEnabled,
  getCompanySubscription,
} from '../../../src/services/stripe.service';
import type { Plan } from '../../../../shared/types/billing.types';

const mockedIsBillingEnabled = isBillingEnabled as jest.Mock;
const mockedGetSubscription = getCompanySubscription as jest.Mock;

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
}

function mockNext(): NextFunction {
  return jest.fn() as unknown as NextFunction;
}

function authedReq(companyId = 'comp-1') {
  return { user: { id: 'u1', company_id: companyId } } as never;
}

function subscription(plan: Plan, status: string) {
  return {
    plan,
    status,
    active: true,
    trialDaysRemaining: status === 'trialing' ? 10 : null,
    trialEndsAt: null,
  };
}

// The HR module is Pro-or-better; Monitor is Premium only.
const hrGate = requirePlan('pro', 'premium' as Plan);
const monitorGate = requirePlan('premium' as Plan);

describe('requirePlan (feature-scope gate)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedIsBillingEnabled.mockReturnValue(true);
  });

  it('passes through with no DB hit when billing is disabled (dev/test)', async () => {
    mockedIsBillingEnabled.mockReturnValue(false);
    const res = mockRes();
    const next = mockNext();

    await hrGate(authedReq(), res, next);

    expect(next).toHaveBeenCalled();
    expect(mockedGetSubscription).not.toHaveBeenCalled();
  });

  it('passes when the company holds an allowed plan', async () => {
    mockedGetSubscription.mockResolvedValue(subscription('pro', 'active'));
    const res = mockRes();
    const next = mockNext();

    await hrGate(authedReq(), res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('refuses a company whose plan is below the gate', async () => {
    mockedGetSubscription.mockResolvedValue(subscription('small', 'active'));
    const res = mockRes();
    const next = mockNext();

    await hrGate(authedReq(), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(402);
  });

  it('refuses a grandfathered company with no plan', async () => {
    mockedGetSubscription.mockResolvedValue(
      subscription(null as unknown as Plan, 'active'),
    );
    const res = mockRes();
    const next = mockNext();

    await hrGate(authedReq(), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(402);
  });

  // The pricing page sells the 14-day trial as a Pro trial. A trialing company
  // that could not open HR would be evaluating a product it cannot see.
  it('lets a trialing company through a Pro gate', async () => {
    mockedGetSubscription.mockResolvedValue(subscription('trial', 'trialing'));
    const res = mockRes();
    const next = mockNext();

    await hrGate(authedReq(), res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  // Monitor is a Premium-only add-on billed on top of Pro. The trial must not
  // hand it out: that would give away a paid module for free.
  it('still refuses a trialing company at a Premium-only gate', async () => {
    mockedGetSubscription.mockResolvedValue(subscription('trial', 'trialing'));
    const res = mockRes();
    const next = mockNext();

    await monitorGate(authedReq(), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(402);
  });

  it('passes a Premium company at a Premium-only gate', async () => {
    mockedGetSubscription.mockResolvedValue(subscription('premium', 'active'));
    const res = mockRes();
    const next = mockNext();

    await monitorGate(authedReq(), res, next);

    expect(next).toHaveBeenCalled();
  });

  it('rejects a request with no company context', async () => {
    const res = mockRes();
    const next = mockNext();

    await hrGate({ user: { id: 'u1' } } as never, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 500 when the billing lookup throws', async () => {
    mockedGetSubscription.mockRejectedValue(new Error('stripe down'));
    const res = mockRes();
    const next = mockNext();

    await hrGate(authedReq(), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
