import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';
import PublicLayout from './layouts/PublicLayout';
import AnonOnlyRoute from './routing/AnonOnlyRoute';
import RoleRoute from './routing/RoleRoute';
import { Role } from '@shared/types/user.types';
import { EARLY_ACCESS } from './earlyAccess';

// The landing and login pages are loaded up front. Everything else is its
// own chunk, so a first visit does not download the whole signed-in app (it
// was one 343 KB script, and the landing page scored 73 for mobile
// performance). Suspense boundaries live in App, PublicLayout and AppShell.
import Home from './pages/Home';
import Login from './pages/Login';
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Legal = lazy(() => import('./pages/Legal'));
const AppShellLayout = lazy(() => import('./layouts/AppShellLayout'));

// Workforce
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AssignShift = lazy(() => import('./pages/Sidebar/AssignShift'));
const Scheduler = lazy(() => import('./pages/Scheduler'));
const ShiftTrading = lazy(() => import('./pages/ShiftTrading/ShiftTrading'));
const Bids = lazy(() => import('./pages/Bids'));
const Availability = lazy(() => import('./pages/Sidebar/Availability'));
const ShiftTemplate = lazy(() => import('./pages/ShiftTemplate'));
const AuditTrail = lazy(() => import('./pages/AuditTrail'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Timecards = lazy(() => import('./pages/Timecards'));

// People & HR
const Employees = lazy(() => import('./pages/Employees'));
const HRDashboard = lazy(() => import('./pages/HR/HRDashboard'));
const OnboardingPortal = lazy(() => import('./pages/HR/OnboardingPortal'));
const PolicyManager = lazy(() => import('./pages/HR/PolicyManager'));
const PolicyView = lazy(() => import('./pages/HR/PolicyView'));
const Profile = lazy(() => import('./pages/Profile'));

// Monitor
const MonitorDashboard = lazy(() => import('./pages/Monitor/MonitorDashboard'));
const EmployeeMonitorView = lazy(
  () => import('./pages/Monitor/EmployeeMonitorView'),
);
const BlocklistManager = lazy(() => import('./pages/Monitor/BlocklistManager'));

// Account. During free early access /billing shows the early access page and
// the plans-and-checkout page is never loaded.
const Billing = lazy(() => import('./pages/Billing'));
const EarlyAccess = lazy(() => import('./pages/EarlyAccess'));
const Settings = lazy(() => import('./pages/Settings'));

const managerUp = [Role.Manager, Role.Admin];
// Team leaders build and edit the roster, so they clear the roster-side gates
// but not the scheduler. These lists must mirror navConfig.ts: the sidebar
// hiding a link is not a permission check, and /roster, /scheduler and
// /shift-templates were reachable by URL until #90's dogfooding pass.
const teamLeaderUp = [Role.TeamLeader, Role.Manager, Role.Admin];

export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      // Public (marketing + auth) — no shell.
      {
        element: <PublicLayout />,
        children: [
          { path: '/', element: <Home /> },
          {
            path: '/login',
            element: (
              <AnonOnlyRoute>
                <Login />
              </AnonOnlyRoute>
            ),
          },
          {
            path: '/register',
            element: (
              <AnonOnlyRoute>
                <Register />
              </AnonOnlyRoute>
            ),
          },
          {
            path: '/forgot-password',
            element: (
              <AnonOnlyRoute>
                <ForgotPassword />
              </AnonOnlyRoute>
            ),
          },
          // Not anon-only: someone still signed in on this browser who
          // follows a reset link should be able to use it.
          { path: '/reset-password', element: <ResetPassword /> },
          // Draft legal pages (#75). Public, signed in or not.
          { path: '/privacy', element: <Legal slug="privacy" /> },
          { path: '/terms', element: <Legal slug="terms" /> },
        ],
      },

      // Authenticated app — sidebar + topbar shell. AppShellLayout wraps the
      // whole branch in ProtectedRoute so every child is auth-gated once.
      {
        element: <AppShellLayout />,
        children: [
          { path: '/dashboard', element: <Dashboard /> },
          {
            path: '/roster',
            element: (
              <RoleRoute allow={teamLeaderUp}>
                <AssignShift />
              </RoleRoute>
            ),
          },
          {
            path: '/scheduler',
            element: (
              <RoleRoute allow={managerUp}>
                <Scheduler />
              </RoleRoute>
            ),
          },
          { path: '/shift-trading', element: <ShiftTrading /> },
          { path: '/bidding', element: <Bids /> },
          { path: '/availability', element: <Availability /> },
          {
            path: '/shift-templates',
            element: (
              <RoleRoute allow={teamLeaderUp}>
                <ShiftTemplate />
              </RoleRoute>
            ),
          },

          { path: '/timecards', element: <Timecards /> },
          {
            path: '/analytics',
            element: (
              <RoleRoute allow={managerUp}>
                <Analytics />
              </RoleRoute>
            ),
          },
          {
            path: '/audit',
            element: (
              <RoleRoute allow={managerUp}>
                <AuditTrail />
              </RoleRoute>
            ),
          },

          {
            path: '/employees',
            element: (
              <RoleRoute allow={managerUp}>
                <Employees />
              </RoleRoute>
            ),
          },
          {
            path: '/hr',
            element: (
              <RoleRoute allow={managerUp}>
                <HRDashboard />
              </RoleRoute>
            ),
          },
          { path: '/onboarding', element: <OnboardingPortal /> },
          // Everyone reads policies (#112); the API decides what each role sees.
          { path: '/policies', element: <PolicyManager /> },
          { path: '/policies/:id', element: <PolicyView /> },
          { path: '/profile', element: <Profile /> },

          {
            path: '/monitor',
            element: (
              <RoleRoute allow={managerUp}>
                <MonitorDashboard />
              </RoleRoute>
            ),
          },
          {
            path: '/blocklist',
            element: (
              <RoleRoute allow={managerUp}>
                <BlocklistManager />
              </RoleRoute>
            ),
          },
          { path: '/my-monitor', element: <EmployeeMonitorView /> },

          {
            path: '/billing',
            // Open to everyone in the workspace. A 402 from any API sends
            // the browser here (config.ts), so staff of a workspace whose
            // plan has ended must be able to land on it: bouncing them to
            // the dashboard would 402 straight back, in a reload loop. Only
            // the owner gets the buttons that change the plan (Billing.tsx).
            element: EARLY_ACCESS ? <EarlyAccess /> : <Billing />,
          },
          { path: '/settings', element: <Settings /> },
        ],
      },

      // Legacy route redirects.
      { path: '/assign-shifts', element: <Navigate to="/roster" replace /> },
      { path: '/manage-users', element: <Navigate to="/employees" replace /> },
      { path: '/hr-center', element: <Navigate to="/hr" replace /> },

      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
