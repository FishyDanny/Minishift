import { isPlanActive } from '../../../src/services/stripe.service';
import type {
  Plan,
  SubscriptionStatus,
} from '../../../../shared/types/billing.types';

/**
 * The trial expiry check. Nothing else in the codebase expires a trial -- no
 * cron, no job, no sweep -- so if this function says an expired trial is still
 * active, the 14-day trial is a free tier and no company is ever asked to pay.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const inDays = (n: number): string =>
  new Date(Date.now() + n * DAY_MS).toISOString();

describe('isPlanActive', () => {
  const originalKey = process.env.STRIPE_SECRET_KEY;

  describe('with billing configured', () => {
    beforeEach(() => {
      process.env.STRIPE_SECRET_KEY = 'sk_test_gate';
    });

    afterEach(() => {
      if (originalKey === undefined) delete process.env.STRIPE_SECRET_KEY;
      else process.env.STRIPE_SECRET_KEY = originalKey;
    });

    describe('trials', () => {
      it('is active while the trial still has time left', () => {
        expect(
          isPlanActive(
            'trial' as Plan,
            'trialing' as SubscriptionStatus,
            inDays(3),
          ),
        ).toBe(true);
      });

      // The bug this file exists for.
      it('is NOT active once the trial end date has passed', () => {
        expect(
          isPlanActive(
            'trial' as Plan,
            'trialing' as SubscriptionStatus,
            inDays(-1),
          ),
        ).toBe(false);
      });

      it('is not active on a long-expired trial', () => {
        expect(
          isPlanActive(
            'trial' as Plan,
            'trialing' as SubscriptionStatus,
            inDays(-400),
          ),
        ).toBe(false);
      });

      it('fails closed when a trial has no end date', () => {
        expect(
          isPlanActive('trial' as Plan, 'trialing' as SubscriptionStatus, null),
        ).toBe(false);
      });

      it('fails closed on an unparseable end date', () => {
        expect(
          isPlanActive(
            'trial' as Plan,
            'trialing' as SubscriptionStatus,
            'not-a-date',
          ),
        ).toBe(false);
      });

      it('accepts a Date as well as an ISO string', () => {
        expect(
          isPlanActive(
            'trial' as Plan,
            'trialing' as SubscriptionStatus,
            new Date(Date.now() + DAY_MS),
          ),
        ).toBe(true);
      });
    });

    describe('paid plans', () => {
      it('is active on a paid plan regardless of any trial date', () => {
        expect(
          isPlanActive(
            'pro' as Plan,
            'active' as SubscriptionStatus,
            inDays(-99),
          ),
        ).toBe(true);
        expect(
          isPlanActive('small' as Plan, 'active' as SubscriptionStatus, null),
        ).toBe(true);
      });

      // Stripe retries a failed payment for a while before giving up; cutting
      // access on the first failure would lock out a customer whose card just
      // expired.
      it('keeps past_due active as a grace window', () => {
        expect(
          isPlanActive('pro' as Plan, 'past_due' as SubscriptionStatus, null),
        ).toBe(true);
      });

      it.each(['canceled', 'unpaid', 'incomplete'])(
        'blocks a %s subscription',
        (status) => {
          expect(
            isPlanActive('pro' as Plan, status as SubscriptionStatus, null),
          ).toBe(false);
        },
      );

      it('blocks a canceled plan', () => {
        expect(isPlanActive('canceled' as Plan, null, null)).toBe(false);
      });
    });

    it('grandfathers companies that predate billing (plan null)', () => {
      expect(isPlanActive(null as Plan, null, null)).toBe(true);
    });
  });

  describe('with billing not configured', () => {
    beforeEach(() => {
      delete process.env.STRIPE_SECRET_KEY;
    });

    afterEach(() => {
      if (originalKey !== undefined)
        process.env.STRIPE_SECRET_KEY = originalKey;
    });

    // The soft-launch configuration: no Stripe, so nobody is gated at all --
    // including expired trials.
    it('treats everything as active, expired trials included', () => {
      expect(
        isPlanActive(
          'trial' as Plan,
          'trialing' as SubscriptionStatus,
          inDays(-30),
        ),
      ).toBe(true);
      expect(
        isPlanActive(
          'canceled' as Plan,
          'canceled' as SubscriptionStatus,
          null,
        ),
      ).toBe(true);
    });
  });
});
