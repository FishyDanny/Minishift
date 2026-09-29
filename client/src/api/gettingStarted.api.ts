import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  OnboardingStatus,
  SampleDataResult,
} from '@shared/types/onboarding.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

const unwrap = async <T>(
  p: Promise<{ data: { success: boolean; data: T } }>,
): Promise<T> => {
  const { data } = await p;
  return data.data;
};

/** GET /getting-started/status — how far this company is from a published roster. */
export const getOnboardingStatus = (): Promise<OnboardingStatus> =>
  unwrap(
    axios.get(`${BACKEND_URL}/getting-started/status`, {
      headers: authHeaders(),
    }),
  );

/** POST /getting-started/sample-data — a solvable week of staff and open shifts. */
export const loadSampleData = (): Promise<SampleDataResult> =>
  unwrap(
    axios.post(
      `${BACKEND_URL}/getting-started/sample-data`,
      {},
      { headers: authHeaders() },
    ),
  );

/** DELETE /getting-started/sample-data — remove it again, leaving real data. */
export const clearSampleData = (): Promise<{ removed: number }> =>
  unwrap(
    axios.delete(`${BACKEND_URL}/getting-started/sample-data`, {
      headers: authHeaders(),
    }),
  );
