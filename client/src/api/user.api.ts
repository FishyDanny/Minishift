import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import { Role } from '@shared/types/user.types';
import type { Employee } from '@shared/types/user.types';
import type { InviteEmailResult } from '@shared/types/invite.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** A profile as returned by GET /auth/profile (flat, with company_name). */
export interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  employment_type: string;
  company_id: string;
  company_name: string | null;
  created_at: string;
}

/** Response from POST /auth/generate-code — a single-use invite code. */
export interface InviteCode {
  code: string;
  expiresAt: string;
}

/** Unwrap the `{ success, data }` envelope used by most write endpoints. */
const unwrap = async <T>(
  p: Promise<{ data: { success: boolean; data: T } }>,
): Promise<T> => {
  const { data } = await p;
  return data.data;
};

/**
 * Employee directory for the current admin/manager. The server returns a raw
 * array (no envelope) of everyone in the caller's company except themselves.
 */
export const getEmployees = async (): Promise<Employee[]> => {
  const user = getUser();
  if (!user?.company_id || !user?.id) return [];
  const { data } = await axios.get<Employee[]>(
    `${BACKEND_URL}/user/get-employees`,
    {
      params: { companyId: user.company_id, userId: user.id },
      headers: authHeaders(),
    },
  );
  return Array.isArray(data) ? data : [];
};

/** Change a user's role (admin only). Returns the updated employee. */
export const changeUserRole = async (
  userId: string,
  role: Role,
): Promise<Employee> =>
  unwrap(
    axios.patch(
      `${BACKEND_URL}/user/${userId}/change-role`,
      { role },
      { headers: authHeaders() },
    ),
  );

/** Generate a 24-hour invite code for a given role (admin only). */
export const generateInviteCode = async (role: Role): Promise<InviteCode> => {
  const { data } = await axios.post<InviteCode>(
    `${BACKEND_URL}/auth/generate-code`,
    { role },
    { headers: authHeaders() },
  );
  return data;
};

/** Make an invite code and email it with a sign-up link (#73, admin only). */
export const emailInvite = async (
  email: string,
  role: Role,
): Promise<InviteEmailResult> => {
  const { data } = await axios.post<InviteEmailResult>(
    `${BACKEND_URL}/auth/invite-email`,
    { email, role },
    { headers: authHeaders() },
  );
  return data;
};

/** POST /auth/logout — revoke the server session and clear the cookie. */
export const logout = async (): Promise<void> => {
  await axios.post(
    `${BACKEND_URL}/auth/logout`,
    {},
    { headers: authHeaders() },
  );
};

/** Fetch a profile by id (defaults to the authed user). */
export const getProfile = async (userId?: string): Promise<UserProfile> => {
  const id = userId ?? getUser()?.id;
  const { data } = await axios.get<UserProfile>(
    `${BACKEND_URL}/auth/profile/${id ?? ''}`,
    {
      headers: authHeaders(),
    },
  );
  return data;
};
