import type { JSX } from 'react';
import { Navigate } from 'react-router-dom';
import { getUser } from '../utils/sessionUtils';

// Authed users only. Anonymous visitors are bounced to the landing page.
// Used as the gate for every app page via the AppShell layout route.
export default function ProtectedRoute({
  children,
}: {
  children: JSX.Element;
}) {
  const u = getUser();
  if (!u) return <Navigate to="/" replace />;
  return children;
}
