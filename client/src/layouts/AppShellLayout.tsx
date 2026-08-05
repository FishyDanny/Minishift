import type { JSX } from 'react';
import ProtectedRoute from '../routing/ProtectedRoute';
import AppShell from '../components/AppShell/AppShell';

// Layout route for every authenticated app page. AppShell renders the
// persistent sidebar + topbar and an <Outlet /> for the page.
export default function AppShellLayout(): JSX.Element {
  return (
    <ProtectedRoute>
      <AppShell />
    </ProtectedRoute>
  );
}
