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

/**
 * Thrown when a request is valid but the workspace's billing state rules it
 * out, such as a second checkout for a workspace that already pays. The
 * controller answers these with 409 and the message as written.
 */
export class BillingConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BillingConflictError';
  }
}

let stripeInstance: Stripe | null = null;

/** The portal configuration this server made, keyed by the prices it offers. */
let portalConfiguration: { prices: string; id: string } | null = null;

/** Clears the cached Stripe client and portal configuration (tests only). */
export function resetBillingCaches(): void {
  stripeInstance = null;
  portalConfiguration = null;
}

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

/**
 * True while a company holds a subscription Stripe is still billing, or
 * trying to bill. A second Checkout for such a company would start a second
 * subscription on the same customer and charge twice, so plan changes and
 * card updates go through the billing portal instead.
 */
export function hasLiveSubscription(
  plan: Plan,
  status: SubscriptionStatus,
): boolean {
  const paidPlan = plan === 'small' || plan === 'pro' || plan === 'premium';
  const billing =
    status === 'active' ||
    status === 'trialing' ||
    status === 'past_due' ||
    status === 'unpaid';
  return paidPlan && billing;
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
 * so payment starts immediately on subscribe. Refused for a company that
 * already has a live subscription (see hasLiveSubscription).
 */
export async function createCheckoutSession(
  companyDbId: string,
  tier: PayableTier,
  customerEmail?: string,
): Promise<string> {
  const { rows } = await pool.query(
    `SELECT plan, subscription_status FROM companies WHERE id = $1`,
    [companyDbId],
  );
  const current = rows[0];
  if (
    current &&
    hasLiveSubscription(
      (current.plan ?? null) as Plan,
      (current.subscription_status ?? null) as SubscriptionStatus,
    )
  ) {
    throw new BillingConflictError(
      'This workspace already has a plan. Change or cancel it with Manage subscription.',
    );
  }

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

/** Marks the portal configuration this server creates and reuses. */
const PORTAL_CONFIGURATION_TAG = 'minishift-billing-portal';

/**
 * The billing portal configuration for Minishift: update the card, see
 * invoices, switch between Small and Pro, and cancel at the end of the paid
 * month. Stripe has no default configuration until one is saved in the
 * Dashboard, and without one every portal session fails, so the server finds
 * or creates its own. It is tagged with the two price ids, so changing a
 * price makes a fresh one rather than offering a stale price. Test and live
 * mode each get their own the first time the portal opens.
 */
export async function portalConfigurationId(): Promise<string> {
  const small = priceIdForTier('small');
  const pro = priceIdForTier('pro');
  const prices = `${small},${pro}`;
  if (portalConfiguration?.prices === prices) return portalConfiguration.id;

  const stripe = getStripe();
  for await (const config of stripe.billingPortal.configurations.list({
    active: true,
    limit: 100,
  })) {
    if (
      config.metadata?.app === PORTAL_CONFIGURATION_TAG &&
      config.metadata?.prices === prices
    ) {
      portalConfiguration = { prices, id: config.id };
      return config.id;
    }
  }

  // Group the prices by product: the portal lists switchable prices per product.
  const productPrices = new Map<string, string[]>();
  for (const priceId of [small, pro]) {
    const price = await stripe.prices.retrieve(priceId);
    const product =
      typeof price.product === 'string' ? price.product : price.product.id;
    productPrices.set(product, [
      ...(productPrices.get(product) ?? []),
      priceId,
    ]);
  }

  const base = appUrl().replace(/\/+$/, '');
  const businessProfile: Stripe.BillingPortal.ConfigurationCreateParams.BusinessProfile =
    { headline: 'Minishift: your plan, card and invoices' };
  // Stripe only accepts public https links for these.
  if (base.startsWith('https://')) {
    businessProfile.privacy_policy_url = `${base}/privacy`;
    businessProfile.terms_of_service_url = `${base}/terms`;
  }

  const created = await stripe.billingPortal.configurations.create({
    business_profile: businessProfile,
    default_return_url: `${base}/billing`,
    features: {
      customer_update: {
        enabled: true,
        allowed_updates: ['email', 'name', 'address'],
      },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: {
        enabled: true,
        mode: 'at_period_end',
        cancellation_reason: {
          enabled: true,
          options: [
            'too_expensive',
            'missing_features',
            'switched_service',
            'unused',
            'other',
          ],
        },
      },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ['price'],
        proration_behavior: 'create_prorations',
        products: [...productPrices].map(([product, ids]) => ({
          product,
          prices: ids,
        })),
      },
    },
    metadata: { app: PORTAL_CONFIGURATION_TAG, prices },
  });
  portalConfiguration = { prices, id: created.id };
  return created.id;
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
    throw new BillingConflictError(
      'This workspace has no billing account yet. Choose a plan first.',
    );
  }
  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    configuration: await portalConfigurationId(),
    return_url: `${appUrl()}/billing`,
  });
  return session.url;
}

function isoOrNull(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Compute the SubscriptionInfo that drives the Billing page + trial banner. */
export async function getCompanySubscription(
  companyDbId: string,
): Promise<SubscriptionInfo> {
  const { rows } = await pool.query(
    `SELECT plan, subscription_status, trial_ends_at,
            current_period_end, cancel_at_period_end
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
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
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
    currentPeriodEnd: isoOrNull(row.current_period_end),
    cancelAtPeriodEnd: row.cancel_at_period_end === true,
  };
}

/**
 * The subscription gate. Order matters:
 *  - billing disabled (dev/test) → always active
 *  - plan NULL (pre-billing companies) → grandfathered, active
 *  - trial → active only while trial_ends_at is still in the future
 *  - canceled / unpaid / incomplete / paused → blocked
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
  if (
    status === 'canceled' ||
    status === 'unpaid' ||
    status === 'incomplete' ||
    status === 'paused'
  ) {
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
  metadata: Stripe.Metadata | null | undefined,
): string | null {
  const value = metadata?.companyId;
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function idOf(ref: string | { id: string } | null | undefined): string | null {
  if (!ref) return null;
  return typeof ref === 'string' ? ref : ref.id;
}

/**
 * The company a subscription belongs to: from the metadata Checkout writes,
 * or, for a subscription made some other way (the Dashboard, say), from its
 * Stripe customer.
 */
async function companyForSubscription(
  sub: Stripe.Subscription,
): Promise<string | null> {
  const fromMetadata = companyIdFromMetadata(sub.metadata);
  if (fromMetadata) return fromMetadata;
  const customerId = idOf(sub.customer);
  if (!customerId) return null;
  const { rows } = await pool.query(
    `SELECT id FROM companies WHERE stripe_customer_id = $1`,
    [customerId],
  );
  return rows[0]?.id ?? null;
}

/** Stripe statuses after which a subscription will never bill again. */
function hasEnded(status: Stripe.Subscription.Status): boolean {
  return status === 'canceled' || status === 'incomplete_expired';
}

function timestamp(seconds: number | null | undefined): Date | null {
  return typeof seconds === 'number' ? new Date(seconds * 1000) : null;
}

/**
 * Whether an ended subscription is the one the company's plan comes from.
 * Rows from before stripe_subscription_id was recorded follow whichever
 * subscription they pay for, so a paid plan with no id counts as following.
 */
function followsSubscription(
  row: { plan: Plan; stripe_subscription_id: string | null },
  subscriptionId: string,
): boolean {
  const following = row.stripe_subscription_id ?? null;
  if (following) return following === subscriptionId;
  return row.plan === 'small' || row.plan === 'pro' || row.plan === 'premium';
}

/**
 * Apply a subscription's current state onto the companies row.
 *
 * Two kinds of subscription leave the company as it is:
 *  - one still `incomplete`: Checkout creates the subscription before the
 *    first payment goes through, so a declined card would otherwise end a
 *    company's free trial and lock it out. It is applied once it is paid.
 *  - one that has ended but is not the company's plan: a late or retried
 *    event about a plan since replaced, or a Checkout abandoned after a
 *    decline (incomplete_expired). Applying it would cancel the plan the
 *    company has now.
 */
async function mirrorSubscription(
  companyDbId: string,
  sub: Stripe.Subscription,
): Promise<void> {
  if (sub.status === 'incomplete') return;
  const { rows } = await pool.query(
    `SELECT plan, stripe_subscription_id FROM companies WHERE id = $1`,
    [companyDbId],
  );
  if (rows.length === 0) return;
  if (hasEnded(sub.status) && !followsSubscription(rows[0], sub.id)) return;

  if (hasEnded(sub.status)) {
    await pool.query(
      `UPDATE companies
       SET plan = 'canceled', subscription_status = 'canceled',
           trial_ends_at = NULL, stripe_subscription_id = $1,
           current_period_end = $2, cancel_at_period_end = false
       WHERE id = $3`,
      [sub.id, timestamp(sub.ended_at), companyDbId],
    );
    return;
  }

  const tier = tierFromPriceId(sub.items.data[0]?.price?.id);
  // The portal cancels at the end of the paid month. Newer API versions
  // express that as a cancel_at date instead of the boolean.
  const cancelling = sub.cancel_at_period_end || sub.cancel_at !== null;
  const periodEnd = timestamp(sub.cancel_at ?? sub.current_period_end);

  if (tier) {
    await pool.query(
      `UPDATE companies
       SET plan = $1, subscription_status = $2, trial_ends_at = NULL,
           stripe_subscription_id = $3, current_period_end = $4,
           cancel_at_period_end = $5
       WHERE id = $6`,
      [tier, sub.status, sub.id, periodEnd, cancelling, companyDbId],
    );
  } else {
    // Unknown price (e.g. plan migrated off our catalogue) — keep plan, mirror status.
    await pool.query(
      `UPDATE companies
       SET subscription_status = $1, stripe_subscription_id = $2,
           current_period_end = $3, cancel_at_period_end = $4
       WHERE id = $5`,
      [sub.status, sub.id, periodEnd, cancelling, companyDbId],
    );
  }
}

/**
 * Process one Stripe webhook event. Operations are idempotent, so a Stripe
 * retry that re-applies the same event is harmless. We record the event id
 * AFTER applying so a mid-apply crash lets Stripe's retry heal it.
 *
 * Stripe does not deliver events in order: the `created` event of a new
 * subscription (status incomplete) can arrive after the `updated` one that
 * made it active. So the payload is only used to find the subscription, and
 * what gets applied is the subscription as Stripe has it now.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  let companyId: string | null = null;

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const subscriptionId = idOf(session.subscription);
      if (session.mode === 'subscription' && subscriptionId) {
        const sub = await getStripe().subscriptions.retrieve(subscriptionId);
        companyId =
          companyIdFromMetadata(session.metadata) ??
          (await companyForSubscription(sub));
        if (companyId) await mirrorSubscription(companyId, sub);
      }
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = await getStripe().subscriptions.retrieve(
        event.data.object.id,
      );
      companyId = await companyForSubscription(sub);
      if (companyId) await mirrorSubscription(companyId, sub);
      break;
    }
    default:
      // Unhandled event types are still recorded for audit; no state change.
      companyId = resolveCompanyId(event);
      break;
  }

  await recordEvent(event, companyId);
}

/** Best-effort company id resolution for the audit log. */
function resolveCompanyId(event: Stripe.Event): string | null {
  const obj = event.data.object as { metadata?: Stripe.Metadata | null };
  return companyIdFromMetadata(obj?.metadata ?? null);
}
