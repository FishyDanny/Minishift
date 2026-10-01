import type { SubscriptionInfo } from '@shared/types/billing.types';
import type { CalloutTone } from '../components/ui/Callout';

/** What the Billing page says about the workspace's subscription, if anything. */
export interface BillingNotice {
  tone: CalloutTone;
  title: string;
  body: string;
}

const PLAN_NAMES: Record<string, string> = {
  small: 'Small',
  pro: 'Pro',
  premium: 'Premium',
};

/**
 * True while Stripe is billing the workspace, or still trying to. Such a
 * workspace changes plan or card in the billing portal: a second Checkout
 * would start a second subscription and charge twice (the server refuses it).
 */
export function isSubscribed(info: SubscriptionInfo | null): boolean {
  if (!info?.billingEnabled) return false;
  const paidPlan =
    info.plan === 'small' || info.plan === 'pro' || info.plan === 'premium';
  return (
    paidPlan &&
    (info.status === 'active' ||
      info.status === 'trialing' ||
      info.status === 'past_due' ||
      info.status === 'unpaid')
  );
}

/** "1 November 2026": dates on this page are always written out in full. */
export function formatBillingDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * The one notice the Billing page shows about where the subscription stands,
 * or null when there is nothing to say. Nothing is shown while billing is off.
 */
export function subscriptionNotice(
  info: SubscriptionInfo | null,
  canManage: boolean = true,
): BillingNotice | null {
  if (!info?.billingEnabled) return null;
  const notice = ownerNotice(info);
  // Staff see the same news, with who can act on it in place of how.
  if (notice && !canManage && notice.tone !== 'info') {
    return {
      ...notice,
      body: 'Only the workspace owner can sort this out. Let them know.',
    };
  }
  if (notice && !canManage) {
    return {
      ...notice,
      body: 'Only the workspace owner can change the plan.',
    };
  }
  return notice;
}

function ownerNotice(info: SubscriptionInfo): BillingNotice | null {
  const planName = info.plan ? PLAN_NAMES[info.plan] : undefined;

  if (info.plan === 'trial' && !info.active) {
    return {
      tone: 'warn',
      title: 'Your free trial has ended',
      body: 'Choose a plan below to keep using Minishift. Nothing has been deleted.',
    };
  }
  if (info.plan === 'canceled' || info.status === 'canceled') {
    return {
      tone: 'info',
      title: 'Your plan has ended',
      body: 'Nothing has been deleted. Choose a plan below to pick up where you left off.',
    };
  }
  if (info.status === 'unpaid') {
    return {
      tone: 'err',
      title: 'Payments have failed',
      body: 'The workspace is paused until the card is updated. Open Manage subscription to update it.',
    };
  }
  if (info.status === 'past_due') {
    return {
      tone: 'warn',
      title: 'Your last payment did not go through',
      body: 'Stripe will try the card again automatically, and everything keeps working meanwhile. Update the card in Manage subscription to sort it out now.',
    };
  }
  if (info.status === 'incomplete') {
    return {
      tone: 'warn',
      title: 'The first payment did not go through',
      body: 'No plan is active yet. Choose a plan below to try again.',
    };
  }
  if (isSubscribed(info) && info.cancelAtPeriodEnd && planName) {
    const ends = formatBillingDate(info.currentPeriodEnd);
    return {
      tone: 'info',
      title: ends
        ? `Your ${planName} plan ends on ${ends}`
        : `Your ${planName} plan is cancelled`,
      body: 'You will not be charged again. To keep the plan, open Manage subscription and renew it.',
    };
  }
  return null;
}
