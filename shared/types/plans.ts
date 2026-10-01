/**
 * Planned plans and plan limits, in one place.
 *
 * Minishift is a free early access build: there is no billing set up, so
 * nothing is charged and every feature is included. `EARLY_ACCESS` is the one
 * switch for that. While it is true, every limit that exists only because of a
 * paid plan is lifted (the staff limit, the HR plan gate, the subscription
 * gate) and no screen shows a price, a tier or an upgrade prompt.
 *
 * The tiers and limits below are kept so they can come back later: turn
 * `EARLY_ACCESS` off, switch payments on, and set `LIMITS_ENFORCED`. Safety
 * limits that protect the service (rate limits, upload size caps) live with
 * the code they protect and are not affected by any of this.
 * See docs/AUDIT.md "Free early access".
 */

/**
 * True while Minishift is offered as a free early access build. Lifts every
 * payment-only limit on the server and hides plan and price copy in the app.
 */
export const EARLY_ACCESS: boolean = true;

/** The two tiers that will be sold. Premium (Monitor) is not offered. */
export type PlanTier = 'small' | 'pro';

export interface PlanDefinition {
  tier: PlanTier;
  name: string;
  /** Monthly price in whole Australian dollars, GST-free until registration. */
  priceAudMonthly: number;
  /** Maximum staff profiles in the workspace, owner included. */
  staffLimit: number;
  /** HR: policies, onboarding and offboarding, screenings, violation feed. */
  includesHr: boolean;
  summary: string;
  features: readonly string[];
}

export const TRIAL_DAYS = 14;

/**
 * False while billing is off. Flip this when payments go live: the invite
 * dialog and the server's check (middleware/staff-limit.middleware.ts, #123)
 * both read it, and the server check also needs billing to be on and
 * `EARLY_ACCESS` to be off.
 */
export const LIMITS_ENFORCED: boolean = false;

/** The tier every workspace effectively has during early access. */
export const EARLY_ACCESS_TIER: PlanTier = 'pro';

export const PLANS: Record<PlanTier, PlanDefinition> = {
  small: {
    tier: 'small',
    name: 'Small',
    priceAudMonthly: 29,
    staffLimit: 25,
    includesHr: false,
    summary: 'One venue, up to 25 staff.',
    features: [
      'Auto-scheduler that keeps to your hour and rest limits',
      'Why-unfilled explanations for every gap',
      'Roster publishing with a saved receipt',
      'Availability, shift trading and open-shift bidding',
    ],
  },
  pro: {
    tier: 'pro',
    name: 'Pro',
    priceAudMonthly: 69,
    staffLimit: 100,
    includesHr: true,
    summary: 'One venue, up to 100 staff, with HR.',
    features: [
      'Everything in Small',
      'Policies and acknowledgements',
      'Onboarding and offboarding checklists',
      'Screenings and a rule-breach feed',
    ],
  },
};

export const PLAN_ORDER: readonly PlanTier[] = ['small', 'pro'];

/**
 * Whether limits that exist only because of a paid plan apply right now:
 * only once early access is over, limits are enforced and payments are on.
 * The one rule behind the invite dialog and the server's staff-limit check.
 */
export function paymentLimitsActive(
  billingOn: boolean,
  enforced: boolean = LIMITS_ENFORCED,
  earlyAccess: boolean = EARLY_ACCESS,
): boolean {
  return !earlyAccess && enforced && billingOn;
}

/** "A$29/month", the one way a price is written anywhere in the product. */
export function formatPlanPrice(plan: PlanDefinition): string {
  return `A$${plan.priceAudMonthly}/month`;
}

export interface StaffUsage {
  used: number;
  limit: number;
  remaining: number;
  /** True once another invite would take the workspace past the limit. */
  atLimit: boolean;
  /** True when the workspace already holds more staff than the plan allows. */
  overLimit: boolean;
  /** The next tier up with room, or null when there is none. */
  upgradeTo: PlanTier | null;
}

/**
 * Staff usage against a tier's limit. `used` counts every profile in the
 * workspace, the owner included, which is how the limit is described.
 */
export function staffUsage(used: number, tier: PlanTier): StaffUsage {
  const limit = PLANS[tier].staffLimit;
  const safeUsed = Math.max(0, Math.floor(used));
  const nextTier = PLAN_ORDER.find(
    (t) => PLANS[t].staffLimit > limit && PLANS[t].staffLimit > safeUsed,
  );
  return {
    used: safeUsed,
    limit,
    remaining: Math.max(0, limit - safeUsed),
    atLimit: safeUsed >= limit,
    overLimit: safeUsed > limit,
    upgradeTo: nextTier ?? null,
  };
}

/** The smallest tier whose limit fits a team of `staff` people, or null. */
export function smallestTierFor(staff: number): PlanTier | null {
  return PLAN_ORDER.find((t) => PLANS[t].staffLimit >= staff) ?? null;
}

export interface PlanLimitNotice {
  tone: 'info' | 'warn';
  title: string;
  body: string;
  /** True only when the limit is enforced and inviting would pass it. */
  blocksInvite: boolean;
  /** Where the prompt points: the billing page, when there is a tier up. */
  upgradeTo: PlanTier | null;
}

/**
 * What the invite dialog would say about the staff limit once plans are
 * sold. `billingOn` is whether the server can take payments. During early
 * access the dialog does not show this at all, and it never blocks an invite.
 */
export function planLimitNotice(
  used: number,
  tier: PlanTier,
  billingOn: boolean,
  enforced: boolean = LIMITS_ENFORCED,
  earlyAccess: boolean = EARLY_ACCESS,
): PlanLimitNotice {
  const usage = staffUsage(used, tier);
  const plan = PLANS[tier];
  const planned = billingOn ? '' : ' planned';
  const next = usage.upgradeTo ? PLANS[usage.upgradeTo] : null;
  const active = paymentLimitsActive(billingOn, enforced, earlyAccess);

  if (!usage.atLimit) {
    return {
      tone: 'info',
      title: `${usage.used} of ${usage.limit} staff`,
      body: billingOn
        ? `Your ${plan.name} plan covers up to ${plan.staffLimit} staff, including you.`
        : `The${planned} ${plan.name} plan covers up to ${plan.staffLimit} staff. Payments are not switched on yet, so every workspace has the Pro features and no limit is enforced.`,
      blocksInvite: false,
      upgradeTo: null,
    };
  }

  const move = next
    ? `${next.name} covers up to ${next.staffLimit} staff for ${formatPlanPrice(next)}.`
    : 'For a bigger team, get in touch.';
  return {
    tone: 'warn',
    title: `You have reached the${planned} ${plan.name} limit of ${plan.staffLimit} staff`,
    body: active
      ? `${move} Upgrade to invite more people.`
      : `${move} While payments are off this is not enforced, so you can still invite.`,
    blocksInvite: active,
    upgradeTo: usage.upgradeTo,
  };
}

/**
 * The tier whose limits apply to a workspace: its own plan once payments are
 * on and it has chosen Small or Pro, otherwise the early access tier. One rule for the invite dialog, Billing and the
 * server's staff-limit check (#123).
 */
export function workspaceTier(
  plan: string | null | undefined,
  billingOn: boolean,
): PlanTier {
  return billingOn && (plan === 'small' || plan === 'pro')
    ? plan
    : EARLY_ACCESS_TIER;
}
