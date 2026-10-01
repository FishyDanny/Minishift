jest.mock('../../../src/utils/database', () => ({
  pool: { query: jest.fn() },
  redis: { ping: jest.fn() },
}));

const mockStripe = {
  customers: { create: jest.fn() },
  checkout: { sessions: { create: jest.fn() } },
  prices: { retrieve: jest.fn() },
  billingPortal: {
    sessions: { create: jest.fn() },
    configurations: { list: jest.fn(), create: jest.fn() },
  },
};
jest.mock('stripe', () => ({
  __esModule: true,
  default: jest.fn(() => mockStripe),
}));

import {
  BillingConflictError,
  createCheckoutSession,
  createPortalSession,
  hasLiveSubscription,
  portalConfigurationId,
  resetBillingCaches,
} from '../../../src/services/stripe.service';
import { pool } from '../../../src/utils/database';

const mockedQuery = pool.query as jest.Mock;

interface FakeConfig {
  id: string;
  metadata: Record<string, string>;
}

/** What `stripe.billingPortal.configurations.list` returns: an async iterable. */
function listOf(configs: FakeConfig[]): AsyncIterable<FakeConfig> {
  return {
    async *[Symbol.asyncIterator]() {
      yield* configs;
    },
  };
}

function companyRow(row: Record<string, string | null>): void {
  mockedQuery.mockImplementation((sql: string) =>
    Promise.resolve({
      rows: sql.includes('SELECT') ? [row] : [],
      rowCount: 1,
    }),
  );
}

describe('billing checkout and portal', () => {
  const saved = { ...process.env };

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_unit';
    process.env.STRIPE_SMALL_PRICE_ID = 'price_small';
    process.env.STRIPE_PRO_PRICE_ID = 'price_pro';
    process.env.APP_URL = 'https://app.example.test';
    resetBillingCaches();
    jest.clearAllMocks();
    mockedQuery.mockReset();
    mockStripe.checkout.sessions.create.mockResolvedValue({
      url: 'https://checkout.stripe.test/s',
    });
    mockStripe.customers.create.mockResolvedValue({ id: 'cus_new' });
    mockStripe.billingPortal.sessions.create.mockResolvedValue({
      url: 'https://billing.stripe.test/p',
    });
    mockStripe.billingPortal.configurations.list.mockReturnValue(listOf([]));
    mockStripe.billingPortal.configurations.create.mockResolvedValue({
      id: 'bpc_new',
    });
    mockStripe.prices.retrieve.mockImplementation((id: string) =>
      Promise.resolve({
        id,
        product: id === 'price_small' ? 'prod_small' : 'prod_pro',
      }),
    );
  });

  afterAll(() => {
    process.env = saved;
  });

  describe('hasLiveSubscription', () => {
    it('is true for a paid plan Stripe is still billing', () => {
      expect(hasLiveSubscription('pro', 'active')).toBe(true);
      expect(hasLiveSubscription('small', 'past_due')).toBe(true);
      expect(hasLiveSubscription('pro', 'unpaid')).toBe(true);
    });

    it('is false on a trial, after cancelling, or before any plan', () => {
      expect(hasLiveSubscription('trial', 'trialing')).toBe(false);
      expect(hasLiveSubscription('canceled', 'canceled')).toBe(false);
      expect(hasLiveSubscription('pro', 'canceled')).toBe(false);
      expect(hasLiveSubscription(null, null)).toBe(false);
    });
  });

  describe('createCheckoutSession', () => {
    it('opens Checkout for the chosen tier on a trial workspace', async () => {
      companyRow({
        plan: 'trial',
        subscription_status: 'trialing',
        stripe_customer_id: null,
      });

      const url = await createCheckoutSession('comp-1', 'pro', 'a@b.test');

      expect(url).toBe('https://checkout.stripe.test/s');
      expect(mockStripe.customers.create).toHaveBeenCalledWith({
        email: 'a@b.test',
        metadata: { companyId: 'comp-1' },
      });
      expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'subscription',
          customer: 'cus_new',
          line_items: [{ price: 'price_pro', quantity: 1 }],
          success_url: 'https://app.example.test/billing?status=success',
          subscription_data: {
            metadata: { companyId: 'comp-1', tier: 'pro' },
          },
        }),
      );
    });

    it('lets a cancelled workspace subscribe again on its existing customer', async () => {
      companyRow({
        plan: 'canceled',
        subscription_status: 'canceled',
        stripe_customer_id: 'cus_old',
      });

      await createCheckoutSession('comp-1', 'small');

      expect(mockStripe.customers.create).not.toHaveBeenCalled();
      expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({ customer: 'cus_old' }),
      );
    });

    it('refuses a second subscription for a workspace that already pays', async () => {
      companyRow({
        plan: 'pro',
        subscription_status: 'active',
        stripe_customer_id: 'cus_1',
      });

      await expect(
        createCheckoutSession('comp-1', 'small'),
      ).rejects.toBeInstanceOf(BillingConflictError);
      expect(mockStripe.checkout.sessions.create).not.toHaveBeenCalled();
    });
  });

  describe('billing portal', () => {
    it('creates a configuration for Small and Pro that cancels at period end', async () => {
      const id = await portalConfigurationId();

      expect(id).toBe('bpc_new');
      const params =
        mockStripe.billingPortal.configurations.create.mock.calls[0][0];
      expect(params.features.subscription_cancel).toMatchObject({
        enabled: true,
        mode: 'at_period_end',
      });
      expect(params.features.payment_method_update).toEqual({
        enabled: true,
      });
      expect(params.features.invoice_history).toEqual({ enabled: true });
      expect(params.features.subscription_update.products).toEqual([
        { product: 'prod_small', prices: ['price_small'] },
        { product: 'prod_pro', prices: ['price_pro'] },
      ]);
      expect(params.default_return_url).toBe(
        'https://app.example.test/billing',
      );
      expect(params.business_profile.terms_of_service_url).toBe(
        'https://app.example.test/terms',
      );
      expect(params.metadata).toEqual({
        app: 'minishift-billing-portal',
        prices: 'price_small,price_pro',
      });
    });

    it('reuses a configuration it made before, and caches it', async () => {
      mockStripe.billingPortal.configurations.list.mockReturnValue(
        listOf([
          { id: 'bpc_other', metadata: {} },
          {
            id: 'bpc_ours',
            metadata: {
              app: 'minishift-billing-portal',
              prices: 'price_small,price_pro',
            },
          },
        ]),
      );

      expect(await portalConfigurationId()).toBe('bpc_ours');
      expect(await portalConfigurationId()).toBe('bpc_ours');
      expect(
        mockStripe.billingPortal.configurations.list,
      ).toHaveBeenCalledTimes(1);
      expect(
        mockStripe.billingPortal.configurations.create,
      ).not.toHaveBeenCalled();
    });

    it('leaves out the legal links on a non-https APP_URL, which Stripe rejects', async () => {
      process.env.APP_URL = 'http://localhost:5260';

      await portalConfigurationId();

      const params =
        mockStripe.billingPortal.configurations.create.mock.calls[0][0];
      expect(params.business_profile.privacy_policy_url).toBeUndefined();
      expect(params.default_return_url).toBe('http://localhost:5260/billing');
    });

    it('opens the portal for the company customer with that configuration', async () => {
      companyRow({ stripe_customer_id: 'cus_1' });

      const url = await createPortalSession('comp-1');

      expect(url).toBe('https://billing.stripe.test/p');
      expect(mockStripe.billingPortal.sessions.create).toHaveBeenCalledWith({
        customer: 'cus_1',
        configuration: 'bpc_new',
        return_url: 'https://app.example.test/billing',
      });
    });

    it('has nothing to open before the company has a Stripe customer', async () => {
      companyRow({ stripe_customer_id: null });

      await expect(createPortalSession('comp-1')).rejects.toBeInstanceOf(
        BillingConflictError,
      );
    });
  });
});
