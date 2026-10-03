import type { ReactElement } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EarlyAccess from './EarlyAccess';
import Home from './Home';
import { EARLY_ACCESS } from '../earlyAccess';
import { COMMANDS, NAV_GROUPS } from '../components/AppShell/navConfig';
import { TERMS_OF_SERVICE, PRIVACY_POLICY } from '../content/legal';

// Words that would make a free early access build read like something to buy.
const SALES_WORDING =
  /A\$|\bupgrade\b|checkout|choose a plan|planned pricing|free trial|\btrial\b|\bPro plan\b|subscribe/i;

const renderIn = (ui: ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe('free early access (EARLY_ACCESS)', () => {
  it('is on when the build does not set REACT_APP_EARLY_ACCESS', () => {
    expect(import.meta.env.REACT_APP_EARLY_ACCESS).toBeUndefined();
    expect(EARLY_ACCESS).toBe(true);
  });

  it('the early access page says it is free, with nothing to pay and no price', () => {
    const { container } = renderIn(<EarlyAccess />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Early access' }),
    ).toBeInTheDocument();
    const text = container.textContent ?? '';
    expect(text).toMatch(/Minishift is a free early access build/);
    expect(text).toMatch(/nothing to pay and no card to enter/);
    expect(text).toMatch(/Every feature is included/);
    expect(text).toMatch(/things may change/);
    expect(text).toMatch(/hello\.campsitestudio@gmail\.com/);
    expect(text).not.toMatch(SALES_WORDING);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('the landing page has no prices, tiers or trial wording', () => {
    const { container } = renderIn(<Home />);
    const text = container.textContent ?? '';
    expect(text).toMatch(/Free early access/);
    expect(text).not.toMatch(SALES_WORDING);
    expect(text).not.toMatch(/\bSmall\b.*\/month|per month/i);
  });

  it('the app nav says Early access, with no plan badges', () => {
    const items = NAV_GROUPS.flatMap((g) => g.items);
    const billing = items.find((i) => i.path === '/billing');
    expect(billing?.label).toBe('Early access');
    expect(billing?.roles).toBeUndefined();
    expect(items.filter((i) => i.tag)).toEqual([]);
    expect(COMMANDS.filter((c) => c.hint === 'Pro')).toEqual([]);
    expect(COMMANDS.map((c) => c.label)).not.toContain('Plan and pricing');
  });

  it('the privacy and terms drafts describe free early access, not a trial', () => {
    const all = JSON.stringify([PRIVACY_POLICY, TERMS_OF_SERVICE]);
    expect(all).toMatch(/free early access build/);
    expect(all).not.toMatch(SALES_WORDING);
    expect(all).not.toMatch(/Stripe|paid plans/i);
  });
});
