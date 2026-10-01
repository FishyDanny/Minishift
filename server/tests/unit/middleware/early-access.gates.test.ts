import { Response, NextFunction } from 'express';

// The payment gates with the real EARLY_ACCESS flag and billing switched on,
// as it would be if Stripe keys were added before early access ends. The
// other gate suites pin the flag off to test the gates as they will run once
// plans are sold.
jest.mock('../../../src/services/stripe.service', () => ({
  isBillingEnabled: jest.fn(() => true),
  getCompanySubscription: jest.fn(),
}));

import { requirePlan } from '../../../src/middleware/plan.middleware';
import { requireActiveSubscription } from '../../../src/middleware/subscription.middleware';
import { getCompanySubscription } from '../../../src/services/stripe.service';
import { EARLY_ACCESS } from '../../../../shared/types/plans';
import type { Plan } from '../../../../shared/types/billing.types';

const mockedGetSubscription = getCompanySubscription as jest.Mock;

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
}

function authedReq() {
  return { user: { id: 'u1', company_id: 'comp-1' } } as never;
}

describe('payment gates during free early access', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetSubscription.mockResolvedValue({
      plan: 'canceled',
      status: 'canceled',
      active: false,
      trialDaysRemaining: null,
      trialEndsAt: null,
    });
  });

  it('runs with the flag on', () => {
    expect(EARLY_ACCESS).toBe(true);
  });

  it('does not require a subscription', async () => {
    const res = mockRes();
    const next = jest.fn() as unknown as NextFunction;
    await requireActiveSubscription(authedReq(), res, next);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
    expect(mockedGetSubscription).not.toHaveBeenCalled();
  });

  it('opens every Pro feature (HR) without a plan', async () => {
    const res = mockRes();
    const next = jest.fn() as unknown as NextFunction;
    await requirePlan('pro', 'premium' as Plan)(authedReq(), res, next);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('keeps the Premium-only Monitor gate, which is held back for legal sign-off', async () => {
    const res = mockRes();
    const next = jest.fn() as unknown as NextFunction;
    await requirePlan('premium' as Plan)(authedReq(), res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(402);
  });
});
