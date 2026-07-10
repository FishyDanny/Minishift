import { Request } from 'express';

/**
 * Express request carrying the raw (unparsed) body buffer captured by the
 * express.json() verify hook. Stripe webhook signature verification requires
 * the exact bytes, so we stash them before JSON parsing for the webhook path.
 */
export interface WebhookRequest extends Request {
  rawBody?: Buffer;
}
