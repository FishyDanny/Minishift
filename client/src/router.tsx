import type { JSX } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AssignShift from './pages/Sidebar/AssignShift';
import ManageUsers from './pages/UserManagement';
import ShiftTrading from './pages/ShiftTrading/ShiftTrading';
import ShiftTemplate from './pages/ShiftTemplate';
// import Shift from './pages/Sidebar/Shift';
import Availability from './pages/Sidebar/Availability';
import { getUser } from './utils/sessionUtils';
import Bids from './pages/Bids';
import Billing from './pages/Billing';
import HRDashboard from './pages/HR/HRDashboard';
import OnboardingPortal from './pages/HR/OnboardingPortal';
import MonitorDashboard from './pages/Monitor/MonitorDashboard';
import EmployeeMonitorView from './pages/Monitor/EmployeeMonitorView';

// not logged in users get redirected to home
// - for routes we only want logged in users to be able to reach
function ProtectedRoute({ children }: { children: JSX.Element }) {
  const u = getUser();
  if (!u) return <Navigate to="/" replace />;
  return children;
}

// logged in users get redirected to dashboard
// - for routes we only want anonymous (not logged in) users to be able to reach
function AnonOnlyRoute({ children }: { children: JSX.Element }) {
  const u = getUser();
  if (u) return <Navigate to="/dashboard" replace />;
  return children;
}

export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      { path: '/', element: <Home /> },
      {
        path: '/register',
        element: (
          <AnonOnlyRoute>
            <Register />
          </AnonOnlyRoute>
        ),
      },
      {
        path: '/login',
        element: (
          <AnonOnlyRoute>
            <Login />
          </AnonOnlyRoute>
        ),
      },
      {
        path: '/dashboard',
        element: (
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: '/manage-users',
        element: (
          <ProtectedRoute>
            <ManageUsers />
          </ProtectedRoute>
        ),
      },
      // { path: '/shifts', element: <ProtectedRoute><Shift /></ProtectedRoute>},
      {
        path: '/assign-shifts',
        element: (
          <ProtectedRoute>
            <AssignShift />
          </ProtectedRoute>
        ),
      },
      {
        path: '/shift-templates',
        element: (
          <ProtectedRoute>
            <ShiftTemplate />
          </ProtectedRoute>
        ),
      },
      {
        path: '/availability',
        element: (
          <ProtectedRoute>
            <Availability />
          </ProtectedRoute>
        ),
      },
      {
        path: '/shift-trading',
        element: (
          <ProtectedRoute>
            <ShiftTrading />
          </ProtectedRoute>
        ),
      },
      {
        path: '/bidding',
        element: (
          <ProtectedRoute>
            <Bids />
          </ProtectedRoute>
        ),
      },
      {
        path: '/billing',
        element: (
          <ProtectedRoute>
            <Billing />
          </ProtectedRoute>
        ),
      },
      {
        path: '/hr',
        element: (
          <ProtectedRoute>
            <HRDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: '/onboarding',
        element: (
          <ProtectedRoute>
            <OnboardingPortal />
          </ProtectedRoute>
        ),
      },
      {
        path: '/monitor',
        element: (
          <ProtectedRoute>
            <MonitorDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: '/my-monitor',
        element: (
          <ProtectedRoute>
            <EmployeeMonitorView />
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
