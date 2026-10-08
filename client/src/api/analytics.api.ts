import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type { AnalyticsOverview } from '@shared/types/analytics.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** GET /analytics/overview: the last `weeks` venue weeks, ending with this one. */
export const getAnalyticsOverview = async (
  weeks: number,
): Promise<AnalyticsOverview> => {
  const { data } = await axios.get<{
    success: boolean;
    data: AnalyticsOverview;
  }>(`${BACKEND_URL}/analytics/overview`, {
    params: { weeks },
    headers: authHeaders(),
  });
  return data.data;
};
