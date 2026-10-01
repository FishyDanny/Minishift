import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { WebhookRequest } from '../types/webhook-request';
import { isEarlyAccess } from '../utils/early-access';
import {
  BillingConflictError,
  isBillingEnabled,
  getStripe,
  createCheckoutSession,
  createPortalSession,
  getCompanySubscription,
  handleStripeEvent,
} from '../services/stripe.service';

const PAYABLE_TIERS = ['small', 'pro', 'premium'] as const;
type PayableTier = (typeof PAYABLE_TIERS)[number];

function isPayableTier(value: unknown): value is PayableTier {
  return (
    typeof value === 'string' &&
    (PAYABLE_TIERS as readonly string[]).includes(value)
  );
}

/** POST /billing/checkout — start a Stripe Checkout session for a paid tier. */
export async function createCheckout(req: AuthRequest, res: Response) {
  try {
    if (!isBillingEnabled()) {
      return res
        .status(503)
        .json({ error: 'Billing is not configured on this server.' });
    }
    // Free early access charges nobody, even on a server that has Stripe keys.
    if (isEarlyAccess()) {
      return res.status(409).json({
        error: 'Minishift is in free early access, so there is nothing to pay.',
      });
    }
    const tier = req.body?.tier;
    if (!isPayableTier(tier)) {
      return res
        .status(400)
        .json({ error: 'Invalid tier. Must be one of: small, pro, premium.' });
    }
    const companyId = req.user!.company_id;
    const url = await createCheckoutSession(companyId, tier, req.user?.email);
    return res.json({ url });
  } catch (error: unknown) {
    if (error instanceof BillingConflictError) {
      return res.status(409).json({ error: error.message });
    }
    const message = error instanceof Error ? error.message : 'Unexpected error';
    console.error('Billing checkout error:', message);
    return res.status(400).json({ error: message });
  }
}

/** POST /billing/portal — open the Stripe Billing Portal for the company. */
export async function createPortal(req: AuthRequest, res: Response) {
  try {
    if (!isBillingEnabled()) {
      return res
        .status(503)
        .json({ error: 'Billing is not configured on this server.' });
    }
    const companyId = req.user!.company_id;
    const url = await createPortalSession(companyId);
    return res.json({ url });
  } catch (error: unknown) {
    if (error instanceof BillingConflictError) {
      return res.status(409).json({ error: error.message });
    }
    const message = error instanceof Error ? error.message : 'Unexpected error';
    console.error('Billing portal error:', message);
    return res.status(400).json({ error: message });
  }
}

/** GET /billing/subscription — current plan/status/trial for the Billing page. */
export async function getSubscription(req: AuthRequest, res: Response) {
  try {
    const companyId = req.user!.company_id;
    const info = await getCompanySubscription(companyId);
    return res.json(info);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    console.error('Billing subscription read error:', message);
    return res.status(500).json({ error: message });
  }
}

/**
 * POST /billing/webhook — Stripe webhook. Mounted BEFORE auth; verifies the
 * Stripe signature against the raw body, applies the event idempotently, and
 * records it for replay-safety. Returns 200 on success so Stripe stops
 * retrying; returns 500 on apply failure so Stripe retries.
 */
export async function stripeWebhook(req: WebhookRequest, res: Response) {
  if (!isBillingEnabled()) {
    return res.status(501).json({ error: 'Billing is not configured.' });
  }

  const signature = req.headers['stripe-signature'];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || typeof signature !== 'string' || !secret) {
    return res
      .status(400)
      .json({ error: 'Missing signature or webhook secret.' });
  }
  if (!req.rawBody) {
    return res.status(400).json({ error: 'Missing raw request body.' });
  }

  let event: import('stripe').default.Event;
  try {
    event = getStripe().webhooks.constructEvent(req.rawBody, signature, secret);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Signature verification failed';
    console.error('Stripe webhook signature error:', message);
    return res
      .status(400)
      .json({ error: `Webhook signature error: ${message}` });
  }

  try {
    await handleStripeEvent(event);
    return res.json({ received: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Event handling failed';
    console.error('Stripe webhook handling error:', message);
    // 500 so Stripe retries — our handlers are idempotent so retries are safe.
    return res.status(500).json({ error: message });
  }
}
