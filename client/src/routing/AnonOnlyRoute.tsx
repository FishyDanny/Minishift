import type { JSX } from 'react';
import { Navigate } from 'react-router-dom';
import { getUser } from '../utils/sessionUtils';

// Anonymous visitors only. Authed users are sent to their dashboard so they
// do not see the marketing/login pages again.
export default function AnonOnlyRoute({ children }: { children: JSX.Element }) {
  const u = getUser();
  if (u) return <Navigate to="/dashboard" replace />;
  return children;
}
