import Stripe from 'stripe';
import { pool } from '../utils/database';
import type {
  Plan,
  SubscriptionInfo,
  SubscriptionStatus,
} from '../../../shared/types/billing.types';

/**
 * M1 billing service — Stripe subscriptions + a 14-day no-card trial that
 * is tracked in OUR database (not Stripe-side), so the trial requires no
 * payment method. Companies subscribe (pay) only when the trial ends or
 * they choose to upgrade early. See docs/PRICING.md §3-5 and
 * docs/ARCHITECTURE.md §6.
 *
 * Grandfathering / dev bypass: when STRIPE_SECRET_KEY is unset, billing is
 * "disabled" and every company is treated as active, so local dev and the
 * test suite run without a Stripe account.
 */

const TRIAL_DAYS = 14;

type PayableTier = 'small' | 'pro' | 'premium';

const TIER_PRICE_ENV: Record<PayableTier, string> = {
  small: 'STRIPE_SMALL_PRICE_ID',
  pro: 'STRIPE_PRO_PRICE_ID',
  premium: 'STRIPE_PREMIUM_PRICE_ID',
};

let stripeInstance: Stripe | null = null;

/** True when Stripe is configured (production). False in dev/test → gate stays open. */
export function isBillingEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Lazily construct the Stripe client so importing this module never crashes dev. */
export function getStripe(): Stripe {
  if (stripeInstance) return stripeInstance;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('Billing is not configured: STRIPE_SECRET_KEY is unset.');
  }
  stripeInstance = new Stripe(key);
  return stripeInstance;
}

function appUrl(): string {
  return process.env.APP_URL || 'http://localhost:3000';
}

export function priceIdForTier(tier: PayableTier): string {
  const envName = TIER_PRICE_ENV[tier];
  const id = process.env[envName];
  if (!id) {
    throw new Error(
      `Price ID for tier "${tier}" is not configured (${envName}).`,
    );
  }
  return id;
}

/** Reverse map a Stripe price id back to a payable tier (null if unknown). */
function tierFromPriceId(priceId: string | undefined): PayableTier | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_SMALL_PRICE_ID) return 'small';
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return 'pro';
  if (priceId === process.env.STRIPE_PREMIUM_PRICE_ID) return 'premium';
  return null;
}

/** Ensure the company has a Stripe customer; create + persist one if not. */
async function ensureCustomer(
  companyDbId: string,
  customerEmail?: string,
): Promise<string> {
  const { rows } = await pool.query(
    `SELECT stripe_customer_id FROM companies WHERE id = $1`,
    [companyDbId],
  );
  const existing = rows[0]?.stripe_customer_id;
  if (existing) return existing;

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email: customerEmail,
    metadata: { companyId: companyDbId },
  });
  await pool.query(
    `UPDATE companies SET stripe_customer_id = $1 WHERE id = $2`,
    [customer.id, companyDbId],
  );
  return customer.id;
}

/**
 * Create a Stripe Checkout session for a paid subscription. No Stripe-side
 * trial — the company has already used (or is finishing) the app-side trial,
 * so payment starts immediately on subscribe.
 */
export async function createCheckoutSession(
  companyDbId: string,
  tier: PayableTier,
  customerEmail?: string,
): Promise<string> {
  const stripe = getStripe();
  const priceId = priceIdForTier(tier);
  const customerId = await ensureCustomer(companyDbId, customerEmail);

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl()}/billing?status=success`,
    cancel_url: `${appUrl()}/billing?status=cancelled`,
    metadata: { companyId: companyDbId, tier },
    subscription_data: {
      metadata: { companyId: companyDbId, tier },
    },
  });

  if (!session.url) {
    throw new Error('Stripe did not return a checkout URL.');
  }
  return session.url;
}

/** Create a Stripe Billing Portal session so the admin can manage their card/plan. */
export async function createPortalSession(
  companyDbId: string,
): Promise<string> {
  const { rows } = await pool.query(
    `SELECT stripe_customer_id FROM companies WHERE id = $1`,
    [companyDbId],
  );
  const customerId = rows[0]?.stripe_customer_id;
  if (!customerId) {
    throw new Error('No Stripe customer found for this company.');
  }
  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${appUrl()}/billing`,
  });
  return session.url;
}

/** Compute the SubscriptionInfo that drives the Billing page + trial banner. */
export async function getCompanySubscription(
  companyDbId: string,
): Promise<SubscriptionInfo> {
  const { rows } = await pool.query(
    `SELECT plan, subscription_status, trial_ends_at
     FROM companies WHERE id = $1`,
    [companyDbId],
  );

  if (rows.length === 0) {
    // No company row (shouldn't happen for an authed user) — fail closed.
    return {
      plan: 'canceled' as Plan,
      status: null,
      trialDaysRemaining: null,
      trialEndsAt: null,
      active: false,
      billingEnabled: isBillingEnabled(),
    };
  }

  const row = rows[0];
  const plan: Plan = (row.plan ?? null) as Plan;
  const status: SubscriptionStatus = (row.subscription_status ??
    null) as SubscriptionStatus;
  const trialEndsAt: string | null = row.trial_ends_at ?? null;

  let trialDaysRemaining: number | null = null;
  if (plan === 'trial' && trialEndsAt) {
    const ms = new Date(trialEndsAt).getTime() - Date.now();
    trialDaysRemaining = Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
  }

  return {
    plan,
    status,
    trialDaysRemaining,
    trialEndsAt,
    active: isPlanActive(plan, status, trialEndsAt),
    billingEnabled: isBillingEnabled(),
  };
}

/**
 * The subscription gate. Order matters:
 *  - billing disabled (dev/test) → always active
 *  - plan NULL (pre-billing companies) → grandfathered, active
 *  - trial → active only while trial_ends_at is still in the future
 *  - canceled / unpaid / incomplete → blocked
 *  - small/pro/premium with active/trialing/past_due → active (past_due gets
 *    a grace window; Stripe will flip to canceled/unpaid if retries fail)
 *
 * `trialEndsAt` is not optional in spirit even though it has a default. This
 * function previously ignored it entirely, which meant the 14-day trial never
 * ended: trial_ends_at was written at signup and rendered in the banner, but
 * nothing ever compared it to the clock, so plan 'trial' returned active
 * forever and no company was ever asked to pay. Nothing else in the codebase
 * expires a trial -- there is no cron, no job, no sweep -- so this check is the
 * only thing standing between a 14-day trial and a free tier.
 */
export function isPlanActive(
  plan: Plan,
  status: SubscriptionStatus,
  trialEndsAt: string | Date | null = null,
): boolean {
  if (!isBillingEnabled()) return true;
  if (plan === null) return true;
  if (plan === 'canceled') return false;
  if (status === 'canceled' || status === 'unpaid' || status === 'incomplete') {
    return false;
  }

  if (plan === 'trial') {
    // A trial is defined by the date it ends. Without one there is no trial to
    // be inside, so this fails closed -- and the way out is the same either
    // way: subscribe, which sets a real plan. auth.service.ts writes plan and
    // trial_ends_at in a single INSERT, so a null here is a data anomaly
    // rather than a normal state.
    if (!trialEndsAt) return false;
    const endsAt = new Date(trialEndsAt).getTime();
    if (Number.isNaN(endsAt)) return false;
    return endsAt > Date.now();
  }

  return true; // small, pro, premium (active/trialing/past_due)
}

/** Mark a newly-registered company as trialing. */
export async function startTrialForCompany(companyDbId: string): Promise<void> {
  await pool.query(
    `UPDATE companies
     SET plan = 'trial',
         trial_ends_at = NOW() + ($1 || ' days')::INTERVAL,
         subscription_status = 'trialing'
     WHERE id = $2`,
    [TRIAL_DAYS, companyDbId],
  );
}

/** Record a Stripe event for idempotency; returns true if newly inserted. */
async function recordEvent(
  event: Stripe.Event,
  companyId: string | null,
): Promise<boolean> {
  const result = await pool.query(
    `INSERT INTO subscription_events (event_id, company_id, event_type, payload)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (event_id) DO NOTHING`,
    [event.id, companyId, event.type, JSON.stringify(event)],
  );
  return (result.rowCount ?? 0) > 0;
}

function companyIdFromMetadata(
  metadata: Stripe.Metadata | null,
): string | null {
  const value = metadata?.companyId;
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Apply a subscription update onto the companies row. */
async function mirrorSubscription(
  companyDbId: string,
  sub: Stripe.Subscription,
): Promise<void> {
  const tier = tierFromPriceId(sub.items.data[0]?.price?.id);
  const status = String(sub.status);

  if (sub.status === 'canceled') {
    await pool.query(
      `UPDATE companies
       SET plan = 'canceled', subscription_status = 'canceled', trial_ends_at = NULL
       WHERE id = $1`,
      [companyDbId],
    );
  } else if (tier) {
    await pool.query(
      `UPDATE companies
       SET plan = $1, subscription_status = $2, trial_ends_at = NULL
       WHERE id = $3`,
      [tier, status, companyDbId],
    );
  } else {
    // Unknown price (e.g. plan migrated off our catalogue) — keep plan, mirror status.
    await pool.query(
      `UPDATE companies SET subscription_status = $1 WHERE id = $2`,
      [status, companyDbId],
    );
  }
}

/**
 * Process one Stripe webhook event. Operations are idempotent, so a Stripe
 * retry that re-applies the same event is harmless. We record the event id
 * AFTER applying so a mid-apply crash lets Stripe's retry heal it.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const companyId = companyIdFromMetadata(session.metadata);
      const tier = session.metadata?.tier as PayableTier | undefined;
      if (companyId && tier) {
        await pool.query(
          `UPDATE companies
           SET plan = $1, subscription_status = 'active', trial_ends_at = NULL
           WHERE id = $2`,
          [tier, companyId],
        );
      }
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      const companyId =
        companyIdFromMetadata(sub.metadata) ??
        companyIdFromMetadata(event.data.object.metadata);
      if (companyId) {
        await mirrorSubscription(companyId, sub);
      }
      break;
    }
    default:
      // Unhandled event types are still recorded for audit; no state change.
      break;
  }

  await recordEvent(event, resolveCompanyId(event));
}

/** Best-effort company id resolution for the audit log. */
function resolveCompanyId(event: Stripe.Event): string | null {
  const obj = event.data.object as { metadata?: Stripe.Metadata | null };
  return companyIdFromMetadata(obj?.metadata ?? null);
}
