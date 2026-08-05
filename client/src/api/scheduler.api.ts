import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  GenerateScheduleResponse,
  SchedulerResult,
} from '@shared/types/scheduler.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/**
 * POST /scheduler/generate-schedule — run the CP-SAT solver over a calendar
 * month's unassigned shifts. The server applies the assignments it returns, so
 * a resolved promise means the roster has already been updated.
 */
export const generateSchedule = async (
  companyId: string,
  month: number,
  year: number,
): Promise<SchedulerResult> => {
  const { data } = await axios.post<GenerateScheduleResponse>(
    `${BACKEND_URL}/scheduler/generate-schedule`,
    { company_id: companyId, month, year },
    { headers: authHeaders() },
  );
  return data.data;
};
