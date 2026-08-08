import type { IncomingMessage, ServerResponse } from 'node:http';
import type { WebhookRequest } from '../types/webhook-request';

/**
 * Stash the unparsed request body for the Stripe webhook route.
 *
 * Stripe signs the exact bytes it sent. `express.json()` consumes the stream
 * and hands the route a parsed object, and re-serialising that object does not
 * reliably reproduce the original bytes -- key order and whitespace are not
 * preserved -- so the signature check would fail on a body that is genuinely
 * authentic. The buffer has to be captured during parsing, which is what
 * `express.json({ verify })` is for.
 *
 * This lives here rather than inline in app.ts because it is the single point
 * where billing silently breaks. If the path match ever stops matching,
 * `rawBody` is undefined, `stripeWebhook` returns 400 to every delivery, and
 * subscriptions stop syncing -- customers are charged by Stripe and get no
 * access, with nothing in the app looking wrong. Inline in app.ts it could not
 * be tested without booting the whole server; here it can.
 */

/** Route suffix that needs the raw body. */
const WEBHOOK_SUFFIX = '/billing/webhook';

/**
 * True when this request targets the Stripe webhook.
 *
 * Suffix rather than equality because every router is mounted twice, bare and
 * under `/api` (see app.ts), so the webhook answers on both `/billing/webhook`
 * and `/api/billing/webhook`. A query string may be appended by a proxy, so
 * that is trimmed before comparing -- `endsWith` on the raw url would miss
 * `/billing/webhook?x=1` and silently disable verification.
 */
export function isWebhookPath(url: string | undefined): boolean {
  if (typeof url !== 'string' || url === '') return false;
  const path = url.split('?')[0].replace(/\/+$/, '');
  return path === WEBHOOK_SUFFIX || path.endsWith(WEBHOOK_SUFFIX);
}

/**
 * `verify` callback for `express.json()`. Signature is fixed by express, which
 * types the first two arguments as the Node core request/response rather than
 * the express ones.
 */
export function captureWebhookRawBody(
  req: IncomingMessage,
  _res: ServerResponse,
  buf: Buffer,
): void {
  if (isWebhookPath(req.url)) {
    (req as unknown as WebhookRequest).rawBody = buf;
  }
}
