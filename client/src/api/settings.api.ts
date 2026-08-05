import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  CompanySettings,
  ComplianceLimits,
} from '@shared/types/settings.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

const unwrap = async <T>(
  p: Promise<{ data: { success: boolean; data: T } }>,
): Promise<T> => {
  const { data } = await p;
  return data.data;
};

/** GET /settings — the company's compliance thresholds (defaults if unset). */
export const getSettings = (): Promise<CompanySettings> =>
  unwrap(axios.get(`${BACKEND_URL}/settings`, { headers: authHeaders() }));

/** PUT /settings — save the thresholds and venue timezone. Admin only. */
export const updateSettings = (
  settings: ComplianceLimits & { timezone: string },
): Promise<CompanySettings> =>
  unwrap(
    axios.put(`${BACKEND_URL}/settings`, settings, { headers: authHeaders() }),
  );
