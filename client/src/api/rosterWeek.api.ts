import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  CreateRosterShiftRequest,
  RosterWeek,
} from '@shared/types/roster-week.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** GET /roster-week?from=YYYY-MM-DD&days=N — every shift in the range. */
export const getRosterRange = async (
  from: string,
  days: number,
): Promise<RosterWeek> => {
  const { data } = await axios.get<{ success: boolean; data: RosterWeek }>(
    `${BACKEND_URL}/roster-week`,
    { params: { from, days }, headers: authHeaders() },
  );
  return data.data;
};

/** POST /roster-week/shifts — an open shift in the roster for its date. */
export const createRosterShift = async (
  body: CreateRosterShiftRequest,
): Promise<{ id: number; rosterId: number }> => {
  const { data } = await axios.post<{
    success: boolean;
    data: { id: number; rosterId: number };
  }>(`${BACKEND_URL}/roster-week/shifts`, body, { headers: authHeaders() });
  return data.data;
};
