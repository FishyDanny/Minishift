import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { SubscriptionInfo } from '@shared/types/billing.types';
import Billing from './Billing';
import { getSubscription } from '../api/billing.api';
import { getOnboardingStatus } from '../api/gettingStarted.api';

jest.mock('../api/billing.api', () => ({
  getSubscription: jest.fn(),
  createCheckout: jest.fn(),
  createPortal: jest.fn(),
}));
jest.mock('../api/gettingStarted.api', () => ({
  getOnboardingStatus: jest.fn(),
}));
let mockRole = 'admin';
jest.mock('../utils/sessionUtils', () => ({
  getUser: () => ({ id: 'u1', role: mockRole }),
}));

const mockedGetSubscription = getSubscription as jest.Mock;
const mockedOnboarding = getOnboardingStatus as jest.Mock;

function sub(overrides: Partial<SubscriptionInfo>): SubscriptionInfo {
  return {
    plan: 'trial',
    status: 'trialing',
    trialDaysRemaining: 9,
    trialEndsAt: '2026-10-10T00:00:00.000Z',
    active: true,
    billingEnabled: true,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    ...overrides,
  };
}

async function renderBilling(info: SubscriptionInfo, url = '/billing') {
  mockedGetSubscription.mockResolvedValue(info);
  const view = render(
    <MemoryRouter initialEntries={[url]}>
      <Billing />
    </MemoryRouter>,
  );
  await screen.findByText('Plans');
  return view;
}

describe('Billing page with payments on', () => {
  // CRA resets mock implementations before every test.
  beforeEach(() => {
    mockRole = 'admin';
    mockedOnboarding.mockResolvedValue({ staffCount: 4 });
  });

  it('offers Small A$29/month and Pro A$69/month on a trial, with honest GST and trial copy', async () => {
    const { container } = await renderBilling(sub({}));
    const text = container.textContent ?? '';

    expect(text).toMatch(/A\$29\/month/);
    expect(text).toMatch(/A\$69\/month/);
    expect(text).toMatch(
      /No GST is charged: the business is not registered for GST/,
    );
    expect(text).toMatch(/14-day free trial first, with no card/);
    expect(text).toMatch(
      /Choosing a plan now starts billing today and ends the free trial/,
    );
    expect(text).not.toMatch(/GST-free|excl/i);
    expect(screen.getByRole('button', { name: 'Choose Small' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Choose Pro' })).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: 'Manage subscription' }),
    ).not.toBeInTheDocument();
  });

  it('sends a paying workspace to the portal instead of a second Checkout', async () => {
    await renderBilling(
      sub({
        plan: 'pro',
        status: 'active',
        trialDaysRemaining: null,
        trialEndsAt: null,
        currentPeriodEnd: '2026-11-01T00:00:00.000Z',
      }),
    );

    expect(screen.getByRole('button', { name: 'Current plan' })).toBeDisabled();
    expect(
      screen.getByRole('button', {
        name: 'Switch to Small in Manage subscription',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Choose/ })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Manage subscription' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Renews on 1 November 2026/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/free trial first/);
  });

  it('says when a cancelled plan ends', async () => {
    await renderBilling(
      sub({
        plan: 'pro',
        status: 'active',
        trialEndsAt: null,
        cancelAtPeriodEnd: true,
        currentPeriodEnd: '2026-11-01T00:00:00.000Z',
      }),
    );

    expect(
      screen.getByText('Your Pro plan ends on 1 November 2026'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Renews on/)).toBeNull();
  });

  it('flags a failed renewal and keeps the portal one click away', async () => {
    await renderBilling(
      sub({
        plan: 'pro',
        status: 'past_due',
        trialEndsAt: null,
        currentPeriodEnd: '2026-11-01T00:00:00.000Z',
      }),
    );

    expect(
      screen.getByText('Your last payment did not go through'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Renews on/)).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Manage subscription' }),
    ).toBeInTheDocument();
  });

  it('offers the plans again once a plan has ended', async () => {
    await renderBilling(
      sub({ plan: 'canceled', status: 'canceled', active: false }),
    );

    expect(screen.getByText('Your plan has ended')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose Pro' })).toBeEnabled();
  });

  it('does not claim the plan is active until Stripe has confirmed it', async () => {
    await renderBilling(sub({}), '/billing?status=success');

    expect(screen.getByText('Payment received')).toBeInTheDocument();
    expect(screen.queryByText('Subscription active')).toBeNull();
  });

  it('thanks the owner once the plan is confirmed', async () => {
    await renderBilling(
      sub({ plan: 'pro', status: 'active', trialEndsAt: null }),
      '/billing?status=success',
    );

    expect(screen.getByText('Subscription active')).toBeInTheDocument();
    expect(screen.getByText(/Your Pro plan is active/)).toBeInTheDocument();
  });

  it('tells staff of an ended plan who can fix it, with no plan buttons', async () => {
    mockRole = 'employee';
    await renderBilling(
      sub({ plan: 'canceled', status: 'canceled', active: false }),
    );

    expect(screen.getByText('Your plan has ended')).toBeInTheDocument();
    expect(
      screen.getByText('Only the workspace owner can change the plan.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Choose/ })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Manage subscription' }),
    ).toBeNull();
  });
});
