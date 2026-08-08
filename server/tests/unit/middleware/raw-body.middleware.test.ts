import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  isWebhookPath,
  captureWebhookRawBody,
} from '../../../src/middleware/raw-body.middleware';
import type { WebhookRequest } from '../../../src/types/webhook-request';

/**
 * If this stops matching, `stripeWebhook` rejects every delivery with 400 and
 * subscriptions silently stop syncing: Stripe charges the customer, the app
 * never records the plan, and nothing anywhere looks broken. Worth pinning
 * down precisely.
 */

const BODY = Buffer.from('{"id":"evt_123"}');

function fakeReq(url: string | undefined): IncomingMessage {
  return { url } as IncomingMessage;
}

const RES = {} as ServerResponse;

describe('isWebhookPath', () => {
  it('matches the bare mount', () => {
    expect(isWebhookPath('/billing/webhook')).toBe(true);
  });

  // Every router is mounted twice, bare and under /api. Stripe may be pointed
  // at either, so both must capture the body.
  it('matches the /api mount', () => {
    expect(isWebhookPath('/api/billing/webhook')).toBe(true);
  });

  it('matches with a query string appended', () => {
    expect(isWebhookPath('/billing/webhook?retry=2')).toBe(true);
    expect(isWebhookPath('/api/billing/webhook?x=1&y=2')).toBe(true);
  });

  it('matches with a trailing slash', () => {
    expect(isWebhookPath('/billing/webhook/')).toBe(true);
  });

  describe('does not match', () => {
    it.each([
      '/billing',
      '/billing/checkout',
      '/billing/portal',
      '/api/billing/subscription',
      '/auth/login',
      '/health',
    ])('%s', (url) => {
      expect(isWebhookPath(url)).toBe(false);
    });

    // A path that merely contains the suffix mid-way is not the webhook. The
    // original implementation used includes(), which would have accepted this.
    it('a path with the suffix in the middle', () => {
      expect(isWebhookPath('/billing/webhook/extra')).toBe(false);
    });

    it('a missing or empty url', () => {
      expect(isWebhookPath(undefined)).toBe(false);
      expect(isWebhookPath('')).toBe(false);
    });
  });
});

describe('captureWebhookRawBody', () => {
  it('stashes the exact buffer on the webhook path', () => {
    const req = fakeReq('/api/billing/webhook');
    captureWebhookRawBody(req, RES, BODY);
    expect((req as unknown as WebhookRequest).rawBody).toBe(BODY);
  });

  // Holding a copy of every request body would mean passwords sitting in
  // memory on the auth routes for no reason.
  it('leaves other routes untouched', () => {
    const req = fakeReq('/auth/login');
    captureWebhookRawBody(req, RES, BODY);
    expect((req as unknown as WebhookRequest).rawBody).toBeUndefined();
  });

  it('does not throw when the url is absent', () => {
    const req = fakeReq(undefined);
    expect(() => captureWebhookRawBody(req, RES, BODY)).not.toThrow();
    expect((req as unknown as WebhookRequest).rawBody).toBeUndefined();
  });

  it('preserves bytes exactly, not a re-serialised copy', () => {
    // Stripe signs these bytes. Key order and spacing must survive.
    const odd = Buffer.from('{"b":1,  "a":2}');
    const req = fakeReq('/billing/webhook');
    captureWebhookRawBody(req, RES, odd);
    expect((req as unknown as WebhookRequest).rawBody?.toString()).toBe(
      '{"b":1,  "a":2}',
    );
  });
});
