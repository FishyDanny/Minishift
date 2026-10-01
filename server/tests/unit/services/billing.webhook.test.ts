import type Stripe from 'stripe';

// Mock the database pool so handleStripeEvent is unit-testable without Postgres.
jest.mock('../../../src/utils/database', () => ({
  pool: { query: jest.fn() },
  redis: { ping: jest.fn() },
}));

// The handler re-reads each subscription from Stripe, so Stripe is mocked too.
const mockStripe = {
  subscriptions: { retrieve: jest.fn() },
};
jest.mock('stripe', () => ({
  __esModule: true,
  default: jest.fn(() => mockStripe),
}));

import {
  handleStripeEvent,
  resetBillingCaches,
} from '../../../src/services/stripe.service';
import { pool } from '../../../src/utils/database';

const mockedQuery = pool.query as jest.Mock;

const SMALL = 'price_small_test';
const PRO = 'price_pro_test';

interface CompanyRow {
  id: string;
  plan: string | null;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
}

interface FakeSubscription {
  id: string;
  status: Stripe.Subscription.Status;
  priceId?: string;
  companyId?: string;
  customer?: string;
  cancelAtPeriodEnd?: boolean;
  cancelAt?: number | null;
  currentPeriodEnd?: number;
  endedAt?: number | null;
}

function subscription(s: FakeSubscription): Stripe.Subscription {
  return {
    id: s.id,
    object: 'subscription',
    status: s.status,
    customer: s.customer ?? 'cus_1',
    metadata: s.companyId ? { companyId: s.companyId } : {},
    items: { data: [{ price: { id: s.priceId ?? PRO } }] },
    cancel_at_period_end: s.cancelAtPeriodEnd ?? false,
    cancel_at: s.cancelAt ?? null,
    current_period_end: s.currentPeriodEnd ?? 1_800_000_000,
    ended_at: s.endedAt ?? null,
  } as unknown as Stripe.Subscription;
}

function event(
  type: string,
  id: string,
  object: Record<string, unknown>,
): Stripe.Event {
  return { id, type, data: { object } } as unknown as Stripe.Event;
}

/** Route pool.query by SQL, against one fake companies table. */
function useCompanies(rows: CompanyRow[]): void {
  mockedQuery.mockImplementation((sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM companies WHERE id')) {
      return Promise.resolve({
        rows: rows.filter((r) => r.id === params[0]),
        rowCount: 1,
      });
    }
    if (sql.includes('FROM companies WHERE stripe_customer_id')) {
      return Promise.resolve({
        rows: rows.filter((r) => r.stripe_customer_id === params[0]),
        rowCount: 1,
      });
    }
    return Promise.resolve({ rows: [], rowCount: 1 });
  });
}

const updates = (): unknown[][] =>
  mockedQuery.mock.calls.filter((c) =>
    String(c[0]).includes('UPDATE companies'),
  );

describe('handleStripeEvent (M1 webhook handler)', () => {
  const saved = { ...process.env };

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_unit';
    process.env.STRIPE_SMALL_PRICE_ID = SMALL;
    process.env.STRIPE_PRO_PRICE_ID = PRO;
    resetBillingCaches();
    mockedQuery.mockReset();
    mockStripe.subscriptions.retrieve.mockReset();
    useCompanies([
      {
        id: 'comp-1',
        plan: 'trial',
        stripe_subscription_id: null,
        stripe_customer_id: 'cus_1',
      },
    ]);
  });

  afterAll(() => {
    process.env = saved;
  });

  it('activates the plan Stripe reports on checkout.session.completed', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_1', status: 'active', companyId: 'comp-1' }),
    );

    await handleStripeEvent(
      event('checkout.session.completed', 'evt_1', {
        mode: 'subscription',
        subscription: 'sub_1',
        metadata: { companyId: 'comp-1', tier: 'pro' },
      }),
    );

    expect(mockStripe.subscriptions.retrieve).toHaveBeenCalledWith('sub_1');
    const [sql, params] = updates()[0];
    expect(sql).toMatch(/SET plan = \$1, subscription_status = \$2/);
    expect(params).toEqual([
      'pro',
      'active',
      'sub_1',
      new Date(1_800_000_000 * 1000),
      false,
      'comp-1',
    ]);
    const insert = mockedQuery.mock.calls.find((c) =>
      String(c[0]).includes('subscription_events'),
    );
    expect(insert?.[1]).toEqual(
      expect.arrayContaining(['evt_1', 'comp-1', 'checkout.session.completed']),
    );
  });

  it('applies the subscription as it is now, not the out-of-order event payload', async () => {
    // The `created` event (status incomplete) lands after the subscription
    // went active. Writing the payload would lock a paying company out.
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_1', status: 'active', companyId: 'comp-1' }),
    );

    await handleStripeEvent(
      event('customer.subscription.created', 'evt_late', {
        id: 'sub_1',
        status: 'incomplete',
        metadata: { companyId: 'comp-1' },
      }),
    );

    expect(updates()[0][1]).toEqual(
      expect.arrayContaining(['pro', 'active', 'sub_1']),
    );
  });

  it('is safe to replay the same event (idempotent UPDATEs)', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_1', status: 'active', priceId: SMALL }),
    );
    const replayed = event('customer.subscription.updated', 'evt_replay', {
      id: 'sub_1',
    });

    await handleStripeEvent(replayed);
    await handleStripeEvent(replayed);

    expect(updates()).toHaveLength(2);
    expect(updates()[0][1]).toEqual(updates()[1][1]);
    expect(updates()[0][1]).toEqual(expect.arrayContaining(['small']));
  });

  it('finds the company by Stripe customer when the subscription has no metadata', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_1', status: 'active', customer: 'cus_1' }),
    );

    await handleStripeEvent(
      event('customer.subscription.updated', 'evt_cus', { id: 'sub_1' }),
    );

    expect(updates()[0][1]).toEqual(expect.arrayContaining(['comp-1']));
  });

  it('records a cancellation at period end and keeps the plan until then', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({
        id: 'sub_1',
        status: 'active',
        companyId: 'comp-1',
        cancelAtPeriodEnd: true,
        currentPeriodEnd: 1_900_000_000,
      }),
    );

    await handleStripeEvent(
      event('customer.subscription.updated', 'evt_cancel', { id: 'sub_1' }),
    );

    expect(updates()[0][1]).toEqual([
      'pro',
      'active',
      'sub_1',
      new Date(1_900_000_000 * 1000),
      true,
      'comp-1',
    ]);
  });

  it('mirrors past_due when a renewal payment fails', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_1', status: 'past_due', companyId: 'comp-1' }),
    );

    await handleStripeEvent(
      event('customer.subscription.updated', 'evt_pd', { id: 'sub_1' }),
    );

    expect(updates()[0][1]).toEqual(
      expect.arrayContaining(['pro', 'past_due']),
    );
  });

  it('marks the plan canceled on customer.subscription.deleted', async () => {
    useCompanies([
      {
        id: 'comp-1',
        plan: 'pro',
        stripe_subscription_id: 'sub_1',
        stripe_customer_id: 'cus_1',
      },
    ]);
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({
        id: 'sub_1',
        status: 'canceled',
        companyId: 'comp-1',
        endedAt: 1_850_000_000,
      }),
    );

    await handleStripeEvent(
      event('customer.subscription.deleted', 'evt_3', { id: 'sub_1' }),
    );

    const [sql, params] = updates()[0];
    expect(sql).toMatch(/plan = 'canceled', subscription_status = 'canceled'/);
    expect(params).toEqual(['sub_1', new Date(1_850_000_000 * 1000), 'comp-1']);
  });

  it('ignores a late event about an ended subscription the company has replaced', async () => {
    useCompanies([
      {
        id: 'comp-1',
        plan: 'pro',
        stripe_subscription_id: 'sub_new',
        stripe_customer_id: 'cus_1',
      },
    ]);
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_old', status: 'canceled', companyId: 'comp-1' }),
    );

    await handleStripeEvent(
      event('customer.subscription.deleted', 'evt_old', { id: 'sub_old' }),
    );

    expect(updates()).toHaveLength(0);
  });

  it('leaves a trial alone when a declined card leaves the new subscription incomplete', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_1', status: 'incomplete', companyId: 'comp-1' }),
    );

    await handleStripeEvent(
      event('customer.subscription.created', 'evt_declined', { id: 'sub_1' }),
    );

    expect(updates()).toHaveLength(0);
  });

  it('leaves a trial alone when that abandoned subscription expires', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({
        id: 'sub_1',
        status: 'incomplete_expired',
        companyId: 'comp-1',
      }),
    );

    await handleStripeEvent(
      event('customer.subscription.updated', 'evt_expired', { id: 'sub_1' }),
    );

    expect(updates()).toHaveLength(0);
  });

  it('cancels a paid plan recorded before subscription ids were kept', async () => {
    useCompanies([
      {
        id: 'comp-1',
        plan: 'small',
        stripe_subscription_id: null,
        stripe_customer_id: 'cus_1',
      },
    ]);
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({ id: 'sub_1', status: 'canceled', companyId: 'comp-1' }),
    );

    await handleStripeEvent(
      event('customer.subscription.deleted', 'evt_legacy', { id: 'sub_1' }),
    );

    expect(updates()[0][0]).toMatch(/plan = 'canceled'/);
  });

  it('keeps the plan but mirrors status for a price outside the catalogue', async () => {
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      subscription({
        id: 'sub_1',
        status: 'active',
        companyId: 'comp-1',
        priceId: 'price_unknown',
      }),
    );

    await handleStripeEvent(
      event('customer.subscription.updated', 'evt_unknown', { id: 'sub_1' }),
    );

    const [sql] = updates()[0];
    expect(sql).not.toMatch(/plan = /);
    expect(sql).toMatch(/subscription_status = \$1/);
  });

  it('records unhandled event types without changing plan', async () => {
    await handleStripeEvent(
      event('invoice.paid', 'evt_4', { metadata: { companyId: 'comp-1' } }),
    );

    expect(updates()).toHaveLength(0);
    expect(mockStripe.subscriptions.retrieve).not.toHaveBeenCalled();
    const insert = mockedQuery.mock.calls.find((c) =>
      String(c[0]).includes('subscription_events'),
    );
    expect(insert).toBeDefined();
  });
});
