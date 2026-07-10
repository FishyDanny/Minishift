import type Stripe from 'stripe';

// Mock the database pool so handleStripeEvent is unit-testable without Postgres.
jest.mock('../../../src/utils/database', () => ({
  pool: { query: jest.fn() },
  redis: { ping: jest.fn() },
}));

import { handleStripeEvent } from '../../../src/services/stripe.service';
import { pool } from '../../../src/utils/database';

const mockedQuery = pool.query as jest.Mock;

/** Build a minimal Stripe.Event-shaped object for a given type + metadata. */
function fakeEvent(
  type: string,
  id: string,
  metadata: { companyId?: string; tier?: string },
  extra: Record<string, unknown> = {},
): Stripe.Event {
  return {
    id,
    type,
    data: { object: { metadata, ...extra } },
  } as unknown as Stripe.Event;
}

describe('handleStripeEvent (M1 webhook handler)', () => {
  beforeEach(() => {
    mockedQuery.mockReset();
    // All queries succeed by default (UPDATEs, the idempotency INSERT).
    mockedQuery.mockResolvedValue({ rowCount: 1, rows: [] });
  });

  it('activates the plan on checkout.session.completed', async () => {
    const event = fakeEvent('checkout.session.completed', 'evt_1', {
      companyId: 'comp-1',
      tier: 'small',
    });

    await handleStripeEvent(event);

    // First call is the UPDATE companies ... plan = 'small'.
    const updateCall = mockedQuery.mock.calls[0];
    expect(updateCall[0]).toMatch(/UPDATE companies/);
    expect(updateCall[1]).toEqual(['small', 'comp-1']);
    // A recordEvent INSERT was made.
    const insertCall = mockedQuery.mock.calls.find((c) =>
      String(c[0]).includes('subscription_events'),
    );
    expect(insertCall).toBeDefined();
    expect(insertCall[1]).toContain('evt_1');
  });

  it('is safe to replay the same event (idempotent UPDATEs)', async () => {
    const event = fakeEvent('checkout.session.completed', 'evt_replay', {
      companyId: 'comp-2',
      tier: 'pro',
    });

    await handleStripeEvent(event);
    await handleStripeEvent(event);

    // The UPDATE must be applied identically on both deliveries; the
    // idempotency INSERT collides on the second (rowCount 0) but the state
    // UPDATE is itself idempotent, so replay never corrupts plan.
    const updates = mockedQuery.mock.calls.filter((c) =>
      String(c[0]).includes('UPDATE companies'),
    );
    expect(updates.length).toBe(2);
    expect(updates[0][1]).toEqual(['pro', 'comp-2']);
    expect(updates[1][1]).toEqual(['pro', 'comp-2']);
  });

  it('marks the plan canceled on customer.subscription.deleted', async () => {
    const event = fakeEvent(
      'customer.subscription.deleted',
      'evt_3',
      { companyId: 'comp-3' },
      { status: 'canceled', items: { data: [{ price: { id: 'price_x' } }] } },
    );

    await handleStripeEvent(event);

    const updateCall = mockedQuery.mock.calls.find((c) =>
      String(c[0]).includes("'canceled'"),
    );
    expect(updateCall).toBeDefined();
    expect(updateCall[1]).toEqual(['comp-3']);
  });

  it('records unhandled event types without changing plan', async () => {
    const event = fakeEvent('invoice.paid', 'evt_4', {
      companyId: 'comp-4',
    });

    await handleStripeEvent(event);

    // No UPDATE companies call for an unhandled event type...
    const updates = mockedQuery.mock.calls.filter((c) =>
      String(c[0]).includes('UPDATE companies'),
    );
    expect(updates.length).toBe(0);
    // ...but the event is still recorded for the audit log.
    const insertCall = mockedQuery.mock.calls.find((c) =>
      String(c[0]).includes('subscription_events'),
    );
    expect(insertCall).toBeDefined();
  });
});
