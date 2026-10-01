/**
 * Billing / SaaS contracts shared by client and server (M1).
 * Per project TS rule: no `any` — only interfaces and enums.
 *
 * Source of truth for the tier/plan model. See docs/PRICING.md for the
 * commercial definitions and docs/ARCHITECTURE.md §6 for the wiring.
 */

/** A company's subscription tier. `null` = pre-billing (grandfathered, treated active). */
export type Plan = 'trial' | 'small' | 'pro' | 'premium' | 'canceled' | null;

/** Stripe subscription status mirrored onto companies.subscription_status. */
export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'unpaid'
  | 'canceled'
  | 'incomplete'
  | 'paused'
  | null;

/** Request body for POST /billing/checkout. */
export interface CheckoutRequest {
  /** One of 'small' | 'pro' | 'premium'. Maps to a Stripe price ID via env. */
  tier: 'small' | 'pro' | 'premium';
}

/** Response for POST /billing/checkout. */
export interface CheckoutResponse {
  /** Stripe Checkout session URL to redirect the browser to. */
  url: string;
}

/** Response for POST /billing/portal. */
export interface PortalResponse {
  /** Stripe Billing Portal session URL. */
  url: string;
}

/** Response for GET /billing/subscription — drives the Billing page + trial banner. */
export interface SubscriptionInfo {
  plan: Plan;
  status: SubscriptionStatus;
  /** Days remaining in trial (null if not on trial). */
  trialDaysRemaining: number | null;
  /** ISO timestamp of trial end (null if not on trial). */
  trialEndsAt: string | null;
  /** True when requireActiveSubscription would currently pass. */
  active: boolean;
  /**
   * False while the server has no Stripe keys. The client then shows planned
   * pricing with no checkout, and hides the trial countdown, because nothing
   * happens when a trial "ends" on a server that cannot charge.
   */
  billingEnabled: boolean;
  /**
   * ISO timestamp the paid period ends (or ended), mirrored from Stripe.
   * Null on a trial or before any subscription.
   */
  currentPeriodEnd: string | null;
  /**
   * True once the owner has cancelled in the billing portal: the plan stays
   * until currentPeriodEnd, then ends without another charge.
   */
  cancelAtPeriodEnd: boolean;
}

/** A Stripe webhook event as stored in subscription_events (payload subset). */
export interface SubscriptionEventRow {
  id: string;
  eventId: string;
  companyId: string | null;
  eventType: string;
  createdAt: string;
}
