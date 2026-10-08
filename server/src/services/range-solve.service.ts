import axios from 'axios';
import { getCompanySettings } from '../data-access/settings.repository';
import { AvailabilityService } from './availability.service';
import { ShiftService } from './shift.service';
import {
  assignedShiftsForSolve,
  availabilityForSolve,
  openShiftsForSolve,
  venueSolveWindow,
  type SolveWindow,
} from './solve-window.service';
import { rangeInstants, type DateRange } from './roster-week.service';
import { venueMonthOf } from '../utils/venue-time';
import { AppError, badRequest } from '../utils/errors';
import { SOLVER_ACTOR } from '../utils/audit-actor';
import type {
  SchedulerResult,
  SchedulerStatus,
} from '../../../shared/types/scheduler.types';
import type { RangeSolveResult } from '../../../shared/types/roster-week.types';

/**
 * Fill the open shifts in a run of days, usually a week (#125).
 *
 * The solver works one calendar month at a time, because the monthly hour
 * limit is a calendar-month rule. A week that runs from the 28th to the 4th
 * therefore needed two runs, and each run filled the whole of its month, not
 * just the week. This splits the range at each month boundary on the venue's
 * calendar and solves the parts in order:
 *
 *   - each part is given its whole month's window, so the monthly limit
 *     still counts hours already assigned elsewhere in that month;
 *   - only the open shifts inside the range are offered;
 *   - the second part runs after the first part's assignments are saved,
 *     so the rest rule sees a close on the 30th before an open on the 1st.
 *
 * The company comes from the session. schedule.controller.ts (the month
 * solve) is left alone; it belongs to the tenant-scoping branch.
 */

const SCHEDULER_URL = process.env.SCHEDULER_URL || 'http://localhost:3081';

export interface MonthPart {
  window: SolveWindow;
  start: Date;
  end: Date;
}

/** Split [start, end) at each venue-local month boundary. */
export function monthParts(
  timeZone: string,
  start: Date,
  end: Date,
): MonthPart[] {
  const parts: MonthPart[] = [];
  let cursor = start;
  while (cursor < end) {
    const { year, month } = venueMonthOf(cursor, timeZone);
    const window = venueSolveWindow(timeZone, year, month);
    const partEnd = window.end < end ? window.end : end;
    parts.push({ window, start: cursor, end: partEnd });
    cursor = partEnd;
  }
  return parts;
}

interface SolverResponse {
  success: boolean;
  data: SchedulerResult;
}

const STATUS_RANK: Record<SchedulerStatus, number> = {
  no_shifts: 0,
  optimal: 1,
  feasible: 2,
  infeasible: 3,
};

/** Fold per-month results into one answer for the range. */
export function combineResults(results: SchedulerResult[]): SchedulerResult {
  const solved = results.filter((r) => r.status !== 'no_shifts');
  const minutes: Record<string, number> = {};
  for (const r of solved) {
    for (const [id, m] of Object.entries(r.statistics.worker_minutes ?? {})) {
      minutes[id] = (minutes[id] ?? 0) + m;
    }
  }
  const hours = Object.fromEntries(
    Object.entries(minutes).map(([id, m]) => [id, Math.floor(m / 60)]),
  );
  const requested = solved.reduce(
    (n, r) => n + r.statistics.total_shifts_requested,
    0,
  );
  const scheduled = solved.reduce(
    (n, r) => n + r.statistics.total_shifts_scheduled,
    0,
  );
  const status: SchedulerStatus =
    solved.length === 0
      ? 'no_shifts'
      : solved.reduce<SchedulerStatus>(
          (worst, r) =>
            STATUS_RANK[r.status] > STATUS_RANK[worst] ? r.status : worst,
          'optimal',
        );
  return {
    status,
    scheduled_shifts: solved.flatMap((r) => r.scheduled_shifts),
    unassigned_shifts: solved.flatMap((r) => r.unassigned_shifts),
    statistics: {
      total_shifts_requested: requested,
      total_shifts_scheduled: scheduled,
      unassigned_shifts: requested - scheduled,
      workers_used: Object.keys(minutes).length,
      worker_hours: hours,
      worker_minutes: minutes,
    },
  };
}

export class RangeSolveService {
  static async solve(
    companyId: string,
    range: DateRange,
  ): Promise<RangeSolveResult> {
    const settings = await getCompanySettings(companyId);
    const { start, end } = rangeInstants(settings.timezone, range);
    const parts = monthParts(settings.timezone, start, end);

    const results: SchedulerResult[] = [];
    const months: RangeSolveResult['months'] = [];
    for (const part of parts) {
      const inRange = (await openShiftsForSolve(companyId, part.window)).filter(
        (s) => {
          const t = new Date(s.start).getTime();
          return t >= part.start.getTime() && t < part.end.getTime();
        },
      );
      months.push({
        year: part.window.year,
        month: part.window.month,
        openShifts: inRange.length,
      });
      if (inRange.length === 0) continue;

      const [availabilities, employeeRoles, existingShifts] = await Promise.all(
        [
          availabilityForSolve(companyId, part.window),
          AvailabilityService.getEmployeeRoles(companyId),
          // Read after the previous part's assignments were saved.
          assignedShiftsForSolve(companyId, part.window),
        ],
      );
      if (Object.keys(employeeRoles).length === 0) {
        throw badRequest('There are no staff to roster yet.');
      }

      let response: SolverResponse;
      try {
        const res = await axios.post<SolverResponse>(
          `${SCHEDULER_URL}/api/scheduler/generate-schedule`,
          {
            company_id: companyId,
            month: part.window.month,
            year: part.window.year,
            shifts: inRange,
            availabilities,
            employee_roles: employeeRoles,
            existing_shifts: existingShifts,
            timezone_offset_hours: part.window.offsetAtStartHours,
            timezone_name: settings.timezone,
            max_daily_hours: settings.maxDailyHours,
            max_monthly_hours: settings.maxMonthlyHours,
            min_rest_hours: settings.minRestHours,
          },
        );
        response = res.data;
      } catch (err) {
        throw new AppError(
          'The scheduler could not be reached. Shifts filled before this point stay filled; run it again for the rest.',
          502,
          { cause: err instanceof Error ? err.message : String(err) },
        );
      }
      if (!response.success) {
        throw new AppError('The scheduler could not solve this range.', 502);
      }

      const assignments = response.data.scheduled_shifts.map((s) => ({
        shift_id: s.shift_id,
        employee_id: s.employee_id,
      }));
      if (assignments.length > 0) {
        await ShiftService.bulkAssignShifts(assignments, SOLVER_ACTOR);
      }
      results.push(response.data);
    }

    return { ...combineResults(results), range, months };
  }
}
