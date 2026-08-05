import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';
import AppShellLayout from './layouts/AppShellLayout';
import PublicLayout from './layouts/PublicLayout';
import AnonOnlyRoute from './routing/AnonOnlyRoute';
import RoleRoute from './routing/RoleRoute';
import { Role } from '@shared/types/user.types';

// Public pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';

// Workforce
import Dashboard from './pages/Dashboard';
import AssignShift from './pages/Sidebar/AssignShift';
import Scheduler from './pages/Scheduler';
import ShiftTrading from './pages/ShiftTrading/ShiftTrading';
import Bids from './pages/Bids';
import Availability from './pages/Sidebar/Availability';
import ShiftTemplate from './pages/ShiftTemplate';

// People & HR
import Employees from './pages/Employees';
import HRDashboard from './pages/HR/HRDashboard';
import OnboardingPortal from './pages/HR/OnboardingPortal';
import PolicyManager from './pages/HR/PolicyManager';
import Profile from './pages/Profile';

// Monitor
import MonitorDashboard from './pages/Monitor/MonitorDashboard';
import EmployeeMonitorView from './pages/Monitor/EmployeeMonitorView';
import BlocklistManager from './pages/Monitor/BlocklistManager';

// Account
import Billing from './pages/Billing';
import Settings from './pages/Settings';
import ModalsReference from './pages/ModalsReference';

const managerUp = [Role.Manager, Role.Admin];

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
        ],
      },

      // Authenticated app — sidebar + topbar shell. AppShellLayout wraps the
      // whole branch in ProtectedRoute so every child is auth-gated once.
      {
        element: <AppShellLayout />,
        children: [
          { path: '/dashboard', element: <Dashboard /> },
          { path: '/roster', element: <AssignShift /> },
          { path: '/scheduler', element: <Scheduler /> },
          { path: '/shift-trading', element: <ShiftTrading /> },
          { path: '/bidding', element: <Bids /> },
          { path: '/availability', element: <Availability /> },
          { path: '/shift-templates', element: <ShiftTemplate /> },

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
          { path: '/policies', element: <PolicyManager /> },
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
            element: (
              <RoleRoute allow={[Role.Admin]}>
                <Billing />
              </RoleRoute>
            ),
          },
          { path: '/settings', element: <Settings /> },
          {
            path: '/modals',
            element: (
              <RoleRoute allow={[Role.Admin]}>
                <ModalsReference />
              </RoleRoute>
            ),
          },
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
