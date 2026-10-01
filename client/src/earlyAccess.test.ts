import type { NavGroup } from './components/AppShell/navConfig';

// The flag is read once, when the module loads, the way CRA bakes it into a
// build. Each case loads a fresh copy with the variable set as a build would.
async function loadWith(value: string | undefined): Promise<{
  flag: boolean;
  nav: NavGroup[];
}> {
  const saved = process.env.REACT_APP_EARLY_ACCESS;
  if (value === undefined) delete process.env.REACT_APP_EARLY_ACCESS;
  else process.env.REACT_APP_EARLY_ACCESS = value;
  try {
    jest.resetModules();
    const { EARLY_ACCESS } = await import('./earlyAccess');
    const { NAV_GROUPS } = await import('./components/AppShell/navConfig');
    return { flag: EARLY_ACCESS, nav: NAV_GROUPS };
  } finally {
    if (saved === undefined) delete process.env.REACT_APP_EARLY_ACCESS;
    else process.env.REACT_APP_EARLY_ACCESS = saved;
  }
}

const billingItem = (nav: NavGroup[]) =>
  nav.flatMap((g) => g.items).find((i) => i.path === '/billing');

describe('REACT_APP_EARLY_ACCESS', () => {
  it('defaults to on when unset, so existing builds stay free', async () => {
    const { flag, nav } = await loadWith(undefined);
    expect(flag).toBe(true);
    expect(billingItem(nav)?.label).toBe('Early access');
  });

  it('stays on for any value other than an explicit off', async () => {
    expect((await loadWith('true')).flag).toBe(true);
    expect((await loadWith('')).flag).toBe(true);
  });

  it('=false shows Billing to the owner, with Pro badges', async () => {
    const { flag, nav } = await loadWith('false');
    expect(flag).toBe(false);
    expect(billingItem(nav)?.label).toBe('Billing');
    expect(billingItem(nav)?.roles).toEqual(['admin']);
    expect(nav.flatMap((g) => g.items).some((i) => i.tag === 'pro')).toBe(true);
  });
});
