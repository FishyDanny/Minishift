import {
  PLANS,
  PLAN_ORDER,
  LIMITS_ENFORCED,
  EARLY_ACCESS_TIER,
  TRIAL_DAYS,
  formatPlanPrice,
  staffUsage,
  smallestTierFor,
  planLimitNotice,
  workspaceTier,
  paymentLimitsActive,
  parseEarlyAccess,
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

  it('are kept for later but lifted: free early access, everyone on Pro', () => {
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

describe('parseEarlyAccess', () => {
  it('is on when the setting is unset or blank', () => {
    expect(parseEarlyAccess(undefined)).toBe(true);
    expect(parseEarlyAccess(null)).toBe(true);
    expect(parseEarlyAccess('')).toBe(true);
    expect(parseEarlyAccess('   ')).toBe(true);
  });

  it('is turned off only by an explicit off value', () => {
    for (const off of ['false', 'FALSE', ' False ', '0', 'off', 'no']) {
      expect(parseEarlyAccess(off)).toBe(false);
    }
  });

  it('stays on for "true" and for anything it does not recognise', () => {
    for (const on of ['true', '1', 'yes', 'flase', 'disabled']) {
      expect(parseEarlyAccess(on)).toBe(true);
    }
  });
});

describe('paymentLimitsActive', () => {
  it('is off during early access, whatever else is switched on', () => {
    expect(paymentLimitsActive(true, true, true)).toBe(false);
    expect(paymentLimitsActive(true, LIMITS_ENFORCED, true)).toBe(false);
    expect(paymentLimitsActive(false, true, true)).toBe(false);
  });

  it('needs early access over, limits enforced and payments on', () => {
    expect(paymentLimitsActive(true, true, false)).toBe(true);
    expect(paymentLimitsActive(false, true, false)).toBe(false);
    expect(paymentLimitsActive(true, false, false)).toBe(false);
  });
});

describe('planLimitNotice', () => {
  it('shows usage and says nothing is enforced while payments are off', () => {
    const n = planLimitNotice(7, 'pro', false, LIMITS_ENFORCED, true);
    expect(n.tone).toBe('info');
    expect(n.title).toBe('7 of 100 staff');
    expect(n.body).toMatch(/no limit is enforced/);
    expect(n.blocksInvite).toBe(false);
  });

  it('prompts an upgrade at the limit but still lets you invite while billing is off', () => {
    const n = planLimitNotice(25, 'small', false, LIMITS_ENFORCED, true);
    expect(n.tone).toBe('warn');
    expect(n.title).toBe(
      'You have reached the planned Small limit of 25 staff',
    );
    expect(n.body).toMatch(/Pro covers up to 100 staff for A\$69\/month/);
    expect(n.body).toMatch(/not enforced/);
    expect(n.blocksInvite).toBe(false);
    expect(n.upgradeTo).toBe('pro');
  });

  it('blocks an invite past the limit only when enforced, billing on and early access over', () => {
    expect(planLimitNotice(25, 'small', true, true, false).blocksInvite).toBe(
      true,
    );
    expect(planLimitNotice(25, 'small', true, false, false).blocksInvite).toBe(
      false,
    );
    expect(planLimitNotice(24, 'small', true, true, false).blocksInvite).toBe(
      false,
    );
  });

  it('never blocks an invite during early access', () => {
    expect(planLimitNotice(25, 'small', true, true, true).blocksInvite).toBe(
      false,
    );
    expect(planLimitNotice(500, 'pro', true, true, true).blocksInvite).toBe(
      false,
    );
  });

  it('does not claim payments are off once they are on but the limit is not enforced', () => {
    const n = planLimitNotice(25, 'small', true, false, false);
    expect(n.title).toBe('You have reached the Small limit of 25 staff');
    expect(n.body).toMatch(
      /The limit is not enforced yet, so you can still invite/,
    );
    expect(n.body).not.toMatch(/payments are off/i);
    expect(n.blocksInvite).toBe(false);
  });

  it('has no tier to offer past Pro', () => {
    const n = planLimitNotice(100, 'pro', true, true, false);
    expect(n.upgradeTo).toBeNull();
    expect(n.body).toMatch(/get in touch/);
  });
});

describe('workspaceTier (#123)', () => {
  it('uses the chosen plan only once payments are on', () => {
    expect(workspaceTier('small', true)).toBe('small');
    expect(workspaceTier('pro', true)).toBe('pro');
    expect(workspaceTier('small', false)).toBe(EARLY_ACCESS_TIER);
  });

  it('treats a trial, a cancelled plan or no plan as early access', () => {
    expect(workspaceTier('trial', true)).toBe(EARLY_ACCESS_TIER);
    expect(workspaceTier(null, true)).toBe(EARLY_ACCESS_TIER);
    expect(workspaceTier(undefined, false)).toBe(EARLY_ACCESS_TIER);
  });
});
