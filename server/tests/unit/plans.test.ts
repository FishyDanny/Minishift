import {
  PLANS,
  PLAN_ORDER,
  LIMITS_ENFORCED,
  EARLY_ACCESS_TIER,
  TRIAL_DAYS,
  formatPlanPrice,
  staffUsage,
  smallestTierFor,
} from '../../../shared/types/plans';

describe('planned pricing constants', () => {
  it('match the planned pricing: Small A$29 for 25 staff, Pro A$69 for 100 with HR', () => {
    expect(PLANS.small).toMatchObject({
      priceAudMonthly: 29,
      staffLimit: 25,
      includesHr: false,
    });
    expect(PLANS.pro).toMatchObject({
      priceAudMonthly: 69,
      staffLimit: 100,
      includesHr: true,
    });
    expect(TRIAL_DAYS).toBe(14);
    expect(PLAN_ORDER).toEqual(['small', 'pro']);
  });

  it('are display-only while payments are off, with everyone on Pro', () => {
    expect(LIMITS_ENFORCED).toBe(false);
    expect(EARLY_ACCESS_TIER).toBe('pro');
  });

  it('formats prices one way everywhere', () => {
    expect(formatPlanPrice(PLANS.small)).toBe('A$29/month');
    expect(formatPlanPrice(PLANS.pro)).toBe('A$69/month');
  });
});

describe('staffUsage', () => {
  it('reports room left under the limit', () => {
    expect(staffUsage(10, 'small')).toEqual({
      used: 10,
      limit: 25,
      remaining: 15,
      atLimit: false,
      overLimit: false,
      upgradeTo: 'pro',
    });
  });

  it('is at the limit when the next invite would pass it', () => {
    const usage = staffUsage(25, 'small');
    expect(usage.atLimit).toBe(true);
    expect(usage.overLimit).toBe(false);
    expect(usage.remaining).toBe(0);
    expect(usage.upgradeTo).toBe('pro');
  });

  it('flags a workspace already over the limit', () => {
    const usage = staffUsage(30, 'small');
    expect(usage.overLimit).toBe(true);
    expect(usage.remaining).toBe(0);
  });

  it('has nowhere to upgrade to from a full Pro workspace', () => {
    const usage = staffUsage(100, 'pro');
    expect(usage.atLimit).toBe(true);
    expect(usage.upgradeTo).toBeNull();
  });

  it('treats negative or fractional counts sanely', () => {
    expect(staffUsage(-3, 'small').used).toBe(0);
    expect(staffUsage(4.7, 'small').used).toBe(4);
  });
});

describe('smallestTierFor', () => {
  it('picks the cheapest tier that fits the team', () => {
    expect(smallestTierFor(1)).toBe('small');
    expect(smallestTierFor(25)).toBe('small');
    expect(smallestTierFor(26)).toBe('pro');
    expect(smallestTierFor(100)).toBe('pro');
    expect(smallestTierFor(101)).toBeNull();
  });
});
