import { Response, NextFunction } from 'express';

// The payment gates with the real early access setting (EARLY_ACCESS unset,
// which means on) and billing switched on, as it would be if Stripe keys were
// added before early access ends. The other gate suites pin early access off
// to test the gates as they will run once plans are sold.
jest.mock('../../../src/services/stripe.service', () => ({
  isBillingEnabled: jest.fn(() => true),
  getCompanySubscription: jest.fn(),
}));

import { requirePlan } from '../../../src/middleware/plan.middleware';
import { requireActiveSubscription } from '../../../src/middleware/subscription.middleware';
import { getCompanySubscription } from '../../../src/services/stripe.service';
import { isEarlyAccess } from '../../../src/utils/early-access';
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
  const saved = process.env.EARLY_ACCESS;
  afterAll(() => {
    if (saved === undefined) delete process.env.EARLY_ACCESS;
    else process.env.EARLY_ACCESS = saved;
  });

  beforeEach(() => {
    delete process.env.EARLY_ACCESS;
    jest.clearAllMocks();
    mockedGetSubscription.mockResolvedValue({
      plan: 'canceled',
      status: 'canceled',
      active: false,
      trialDaysRemaining: null,
      trialEndsAt: null,
    });
  });

  it('runs with early access on when EARLY_ACCESS is unset', () => {
    expect(isEarlyAccess()).toBe(true);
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

  it('applies the gates once EARLY_ACCESS=false', async () => {
    process.env.EARLY_ACCESS = 'false';
    const res = mockRes();
    const next = jest.fn() as unknown as NextFunction;
    await requireActiveSubscription(authedReq(), res, next);
    expect(mockedGetSubscription).toHaveBeenCalledWith('comp-1');
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(402);
  });
});
