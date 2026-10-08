import { loadRequiredEnv } from '../../../src/utils/env';

/**
 * Boot-time validation. These assertions are about whether the process starts,
 * so a regression here is not a failing request -- it is a container that will
 * not come up, or worse, one that comes up with billing quietly disabled.
 */

const BASE_ENV = {
  DATABASE_URL: 'postgres://user:pass@localhost:5432/minishift',
  REDIS_URL: 'redis://localhost:6379',
  JWT_SECRET: 'test-secret',
  PORT: '3080',
  CORS_ORIGIN: 'http://localhost:3000',
};

const FULL_STRIPE = {
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_x',
  STRIPE_SMALL_PRICE_ID: 'price_small',
  STRIPE_PRO_PRICE_ID: 'price_pro',
  APP_URL: 'https://minishift.app',
};

describe('loadRequiredEnv', () => {
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  describe('core variables', () => {
    it('returns the validated environment when all core vars are present', () => {
      const env = loadRequiredEnv({ ...BASE_ENV } as NodeJS.ProcessEnv);
      expect(env.DATABASE_URL).toBe(BASE_ENV.DATABASE_URL);
      expect(env.PORT).toBe('3080');
    });

    it('lists every missing core var in one error, not just the first', () => {
      const partial = { ...BASE_ENV } as Partial<typeof BASE_ENV>;
      delete partial.JWT_SECRET;
      delete partial.REDIS_URL;

      expect(() => loadRequiredEnv(partial as NodeJS.ProcessEnv)).toThrow(
        /JWT_SECRET/,
      );
      expect(() => loadRequiredEnv(partial as NodeJS.ProcessEnv)).toThrow(
        /REDIS_URL/,
      );
    });

    it('treats a whitespace-only value as missing', () => {
      expect(() =>
        loadRequiredEnv({
          ...BASE_ENV,
          JWT_SECRET: '   ',
        } as NodeJS.ProcessEnv),
      ).toThrow(/JWT_SECRET/);
    });

    it('falls back to a default SCHEDULER_URL when unset', () => {
      const env = loadRequiredEnv({ ...BASE_ENV } as NodeJS.ProcessEnv);
      expect(env.SCHEDULER_URL).toBe('http://localhost:3081');
    });
  });

  describe('billing in production', () => {
    it('accepts a fully configured Stripe account without warning', () => {
      const env = loadRequiredEnv({
        ...BASE_ENV,
        ...FULL_STRIPE,
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv);

      expect(env.STRIPE_SECRET_KEY).toBe('sk_test_x');
      expect(warnSpy).not.toHaveBeenCalled();
    });

    // The soft-launch case. Stripe live mode is gated on an ABN, so the
    // product has to be able to ship before that paperwork clears.
    it('boots with no Stripe configuration at all, warning loudly', () => {
      const env = loadRequiredEnv({
        ...BASE_ENV,
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv);

      expect(env.STRIPE_SECRET_KEY).toBe('');
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy.mock.calls[0][0]).toMatch(/Billing is DISABLED/);
    });

    // The dangerous middle: checkout that 500s, or webhooks that cannot be
    // verified because the signing secret is absent.
    it('refuses to boot when Stripe is only partly configured', () => {
      const partial = { ...FULL_STRIPE } as Partial<typeof FULL_STRIPE>;
      delete partial.STRIPE_WEBHOOK_SECRET;

      expect(() =>
        loadRequiredEnv({
          ...BASE_ENV,
          ...partial,
          NODE_ENV: 'production',
        } as NodeJS.ProcessEnv),
      ).toThrow(/partly configured/);
    });

    it('names the specific missing billing var when partly configured', () => {
      const partial = { ...FULL_STRIPE } as Partial<typeof FULL_STRIPE>;
      delete partial.STRIPE_PRO_PRICE_ID;

      expect(() =>
        loadRequiredEnv({
          ...BASE_ENV,
          ...partial,
          NODE_ENV: 'production',
        } as NodeJS.ProcessEnv),
      ).toThrow(/STRIPE_PRO_PRICE_ID/);
    });

    it('does not warn or throw about Stripe outside production', () => {
      const env = loadRequiredEnv({
        ...BASE_ENV,
        NODE_ENV: 'development',
      } as NodeJS.ProcessEnv);

      expect(env.APP_URL).toBe('http://localhost:3000');
      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  describe('email transport', () => {
    const RESEND = {
      EMAIL_TRANSPORT: 'resend',
      RESEND_API_KEY: 're_x',
      EMAIL_FROM: 'Minishift <minishift@campsitestudios.net>',
    };

    it('accepts log, memory and a fully configured resend', () => {
      for (const EMAIL_TRANSPORT of ['', 'log', 'memory']) {
        expect(() =>
          loadRequiredEnv({
            ...BASE_ENV,
            EMAIL_TRANSPORT,
          } as NodeJS.ProcessEnv),
        ).not.toThrow();
      }
      expect(() =>
        loadRequiredEnv({ ...BASE_ENV, ...RESEND } as NodeJS.ProcessEnv),
      ).not.toThrow();
    });

    // A missing key would otherwise show up as the first password reset
    // quietly going nowhere, which an anonymous caller is never told about.
    it('refuses resend without its key and names what is missing', () => {
      const noKey = { ...RESEND } as Partial<typeof RESEND>;
      delete noKey.RESEND_API_KEY;
      expect(() =>
        loadRequiredEnv({ ...BASE_ENV, ...noKey } as NodeJS.ProcessEnv),
      ).toThrow(/RESEND_API_KEY/);

      expect(() =>
        loadRequiredEnv({
          ...BASE_ENV,
          ...RESEND,
          EMAIL_FROM: '   ',
        } as NodeJS.ProcessEnv),
      ).toThrow(/EMAIL_FROM/);
    });

    it('still refuses a transport nobody wrote', () => {
      expect(() =>
        loadRequiredEnv({
          ...BASE_ENV,
          EMAIL_TRANSPORT: 'smtp',
        } as NodeJS.ProcessEnv),
      ).toThrow(/not supported/);
    });
  });

  // The deploy note promises that anything but "critical" or "off" refuses to
  // boot, so a typo cannot quietly switch notification email on or off.
  describe('notification email', () => {
    it('accepts critical, off and unset, in any case', () => {
      for (const NOTIFICATION_EMAIL of ['', 'critical', 'off', 'OFF']) {
        expect(() =>
          loadRequiredEnv({
            ...BASE_ENV,
            NOTIFICATION_EMAIL,
          } as NodeJS.ProcessEnv),
        ).not.toThrow();
      }
    });

    it('refuses anything else', () => {
      expect(() =>
        loadRequiredEnv({
          ...BASE_ENV,
          NOTIFICATION_EMAIL: 'sometimes',
        } as NodeJS.ProcessEnv),
      ).toThrow(/NOTIFICATION_EMAIL=sometimes is not supported/);
    });
  });
});
