import { useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { colors } from '../../theme/colors';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import CommandPalette from './CommandPalette';
import TrialBanner from './TrialBanner';
import { getSubscription } from '../../api/billing.api';
import type { SubscriptionInfo } from '@shared/types/billing.types';

// App shell: persistent sidebar + topbar + scrollable content. Owns the
// command palette, global keyboard shortcuts and the best-effort trial
// fetch that feeds both the sidebar foot and the trial banner.
export default function AppShell() {
  const navigate = useNavigate();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [sub, setSub] = useState<SubscriptionInfo | null>(null);

  // Best-effort: a missing/failed subscription fetch just leaves the trial
  // banner hidden rather than blocking the whole shell.
  useEffect(() => {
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

  const trialDaysRemaining =
    sub && sub.status === 'trialing' ? sub.trialDaysRemaining : null;

  const openCmd = useCallback(() => setCmdOpen(true), []);
  const closeCmd = useCallback(() => setCmdOpen(false), []);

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
        gridTemplateColumns: { xs: '1fr', md: `${colors.layout.sidebarW}px 1fr` },
        minHeight: '100vh',
      }}
    >
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <Sidebar trialDaysRemaining={trialDaysRemaining} />
      </Box>
      <Box
        component="main"
        sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}
      >
        <Topbar onOpenCommand={openCmd} />
        <Box
          sx={{
            padding: '22px',
            maxWidth: 1240,
            margin: '0 auto',
            width: '100%',
          }}
        >
          <TrialBanner daysLeft={trialDaysRemaining} onUpgrade={() => navigate('/billing')} />
          <Outlet />
        </Box>
      </Box>
      <CommandPalette open={cmdOpen} onClose={closeCmd} />
    </Box>
  );
}