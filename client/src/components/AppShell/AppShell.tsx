import { useState, useEffect, useCallback, Suspense } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Box, Drawer } from '@mui/material';
import { colors } from '../../theme/colors';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import CommandPalette from './CommandPalette';
import ErrorBoundary from '../ErrorBoundary';
import TrialBanner from './TrialBanner';
import LoadingState from '../ui/LoadingState';
import { getSubscription } from '../../api/billing.api';
import { getUser } from '../../utils/sessionUtils';
import type { SubscriptionInfo } from '@shared/types/billing.types';
import { EARLY_ACCESS } from '@shared/types/plans';

// App shell: persistent sidebar + topbar + scrollable content. Owns the
// command palette, global keyboard shortcuts and the best-effort trial
// fetch that feeds both the sidebar foot and the trial banner.
export default function AppShell() {
  const navigate = useNavigate();
  const isAdmin = getUser()?.role === 'admin';
  const [cmdOpen, setCmdOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [sub, setSub] = useState<SubscriptionInfo | null>(null);

  // Best-effort: a missing/failed subscription fetch just leaves the trial
  // banner hidden rather than blocking the whole shell. During free early
  // access there is no trial and no plan to show, so it is not fetched.
  useEffect(() => {
    if (EARLY_ACCESS) return undefined;
    let mounted = true;
    getSubscription()
      .then((info) => {
        if (mounted) setSub(info);
      })
      .catch(() => {
        /* backend down / not billing-gated — ignore */
      });
    return () => {
      mounted = false;
    };
  }, []);

  // No countdown while billing is off: nothing happens when a trial "ends" on
  // a server that cannot charge, so counting down to it would be a false
  // deadline.
  const trialDaysRemaining =
    !EARLY_ACCESS && sub && sub.billingEnabled && sub.status === 'trialing'
      ? sub.trialDaysRemaining
      : null;

  const openCmd = useCallback(() => setCmdOpen(true), []);
  const closeCmd = useCallback(() => setCmdOpen(false), []);
  const openNav = useCallback(() => setNavOpen(true), []);
  const closeNav = useCallback(() => setNavOpen(false), []);

  // Global shortcuts: ⌘K palette, ⌘1 dashboard, ⌘2 roster, ⌘G scheduler,
  // ⌘I invite (employees). Ignore when typing in an input/textarea so the
  // palette does not steal editor keystrokes (⌘K still opens from anywhere).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(true);
        return;
      }
      if (typing) return;
      if (e.key === '1') {
        e.preventDefault();
        navigate('/dashboard');
      } else if (e.key === '2') {
        e.preventDefault();
        navigate('/roster');
      } else if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        navigate('/scheduler');
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        navigate('/employees');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          md: `${colors.layout.sidebarW}px 1fr`,
        },
        minHeight: '100vh',
      }}
    >
      {/* First tab stop on every signed-in page, ahead of the sidebar. */}
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 12,
          top: -48,
          zIndex: 1300,
          padding: '8px 12px',
          borderRadius: colors.radii.sm,
          backgroundColor: colors.heading,
          color: colors.surface,
          fontSize: 13,
          fontWeight: 600,
          textDecoration: 'none',
          '&:focus': { top: 12 },
        }}
      >
        Skip to content
      </Box>
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <Sidebar trialDaysRemaining={isAdmin ? trialDaysRemaining : null} />
      </Box>
      {/* Below md the sidebar column collapses, so the same nav is served in a
          drawer behind the topbar's menu button. Without this there is no way
          to change page on a phone — the audience most likely to be on one. */}
      <Drawer
        open={navOpen}
        onClose={closeNav}
        sx={{ display: { xs: 'block', md: 'none' } }}
        PaperProps={{ sx: { width: colors.layout.sidebarW, border: 'none' } }}
      >
        <Sidebar
          trialDaysRemaining={isAdmin ? trialDaysRemaining : null}
          onNavigate={closeNav}
        />
      </Drawer>
      <Box
        component="main"
        sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}
      >
        <Topbar onOpenCommand={openCmd} onOpenNav={openNav} />
        <Box
          id="main-content"
          tabIndex={-1}
          sx={{
            padding: { xs: '16px', md: '22px' },
            maxWidth: 1240,
            margin: '0 auto',
            width: '100%',
            minWidth: 0,
            '&:focus': { outline: 'none' },
          }}
        >
          {/* Only an admin can act on this: /billing is admin-gated, so
              showing a casual staff member "upgrade to keep rosters
              publishing" is both unactionable and a leak of the company's
              commercial state. */}
          {isAdmin && (
            <TrialBanner
              daysLeft={trialDaysRemaining}
              onUpgrade={() => navigate('/billing')}
            />
          )}
          {/* Inner boundary: a page crash keeps the sidebar and topbar usable
              so the user can navigate somewhere else. */}
          <ErrorBoundary>
            <Suspense fallback={<LoadingState label="Loading…" />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </Box>
      </Box>
      <CommandPalette open={cmdOpen} onClose={closeCmd} />
    </Box>
  );
}
