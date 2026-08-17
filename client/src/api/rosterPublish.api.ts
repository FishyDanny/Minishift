import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  RosterPublishPreview,
  RosterPublishResult,
} from '@shared/types/roster.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

const unwrap = async <T>(
  p: Promise<{ data: { success: boolean; data: T } }>,
): Promise<T> => {
  const { data } = await p;
  return data.data;
};

/**
 * GET /rosters/publish-preview — the real state of a week.
 *
 * The company is not sent: the server reads it from the session, so a caller
 * cannot ask for another venue's roster.
 */
export const getPublishPreview = (
  weekStart: Date,
): Promise<RosterPublishPreview> =>
  unwrap(
    axios.get(`${BACKEND_URL}/rosters/publish-preview`, {
      params: { weekStart: weekStart.toISOString() },
      headers: authHeaders(),
    }),
  );

/** POST /rosters/publish — commit the week. */
export const publishWeek = (weekStart: Date): Promise<RosterPublishResult> =>
  unwrap(
    axios.post(
      `${BACKEND_URL}/rosters/publish`,
      { weekStart: weekStart.toISOString() },
      { headers: authHeaders() },
    ),
  );
