import type { SubscriptionInfo } from '@shared/types/billing.types';
import {
  formatBillingDate,
  isSubscribed,
  subscriptionNotice,
} from './billingStatus';

function sub(overrides: Partial<SubscriptionInfo>): SubscriptionInfo {
  return {
    plan: 'pro',
    status: 'active',
    trialDaysRemaining: null,
    trialEndsAt: null,
    active: true,
    billingEnabled: true,
    currentPeriodEnd: '2026-11-01T00:00:00.000Z',
    cancelAtPeriodEnd: false,
    ...overrides,
  };
}

describe('isSubscribed', () => {
  it('is true while Stripe is billing or retrying', () => {
    expect(isSubscribed(sub({}))).toBe(true);
    expect(isSubscribed(sub({ status: 'past_due' }))).toBe(true);
    expect(isSubscribed(sub({ status: 'unpaid' }))).toBe(true);
  });

  it('is false on a trial, after cancelling, or with billing off', () => {
    expect(isSubscribed(sub({ plan: 'trial', status: 'trialing' }))).toBe(
      false,
    );
    expect(isSubscribed(sub({ plan: 'canceled', status: 'canceled' }))).toBe(
      false,
    );
    expect(isSubscribed(sub({ billingEnabled: false }))).toBe(false);
    expect(isSubscribed(null)).toBe(false);
  });
});

describe('subscriptionNotice', () => {
  it('says nothing for a plan in good standing, or while billing is off', () => {
    expect(subscriptionNotice(sub({}))).toBeNull();
    expect(
      subscriptionNotice(sub({ billingEnabled: false, status: 'unpaid' })),
    ).toBeNull();
  });

  it('covers an ended trial, an ended plan and failed payments', () => {
    expect(
      subscriptionNotice(
        sub({ plan: 'trial', status: 'trialing', active: false }),
      )?.title,
    ).toBe('Your free trial has ended');
    expect(
      subscriptionNotice(sub({ plan: 'canceled', status: 'canceled' }))?.title,
    ).toBe('Your plan has ended');
    expect(subscriptionNotice(sub({ status: 'past_due' }))?.tone).toBe('warn');
    expect(subscriptionNotice(sub({ status: 'unpaid' }))?.tone).toBe('err');
  });

  it('gives the end date of a plan cancelled at period end', () => {
    const notice = subscriptionNotice(sub({ cancelAtPeriodEnd: true }));
    expect(notice?.title).toBe('Your Pro plan ends on 1 November 2026');
    expect(notice?.body).toMatch(/will not be charged again/);
  });
});

describe('subscriptionNotice for staff', () => {
  it('keeps the news but says only the owner can act on it', () => {
    const failed = subscriptionNotice(sub({ status: 'unpaid' }), false);
    expect(failed?.title).toBe('Payments have failed');
    expect(failed?.body).toMatch(/Only the workspace owner/);
    expect(failed?.body).not.toMatch(/Manage subscription/);
  });
});

describe('formatBillingDate', () => {
  it('writes the date out in full, or nothing for a missing date', () => {
    expect(formatBillingDate('2026-11-01T00:00:00.000Z')).toBe(
      '1 November 2026',
    );
    expect(formatBillingDate(null)).toBeNull();
    expect(formatBillingDate('not a date')).toBeNull();
  });
});
