import type { JSX } from 'react';
import { Navigate } from 'react-router-dom';
import { Role } from '@shared/types/user.types';
import { getUser } from '../utils/sessionUtils';

// Render children only when the authed user holds one of `allow` roles.
// Anonymous users are sent to the landing page; authed-but-unauthorised
// users are sent to their dashboard rather than shown a dead-end page.
export default function RoleRoute({
  allow,
  children,
}: {
  allow: Role[];
  children: JSX.Element;
}) {
  const u = getUser();
  if (!u) return <Navigate to="/" replace />;
  const role = (u.role ?? Role.Employee) as Role;
  if (!allow.includes(role)) return <Navigate to="/dashboard" replace />;
  return children;
}
