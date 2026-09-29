import axios from 'axios';
import {
  getAssignedShiftsBetween,
  getAvailabilityOverlapping,
  getCompanyStaff,
  getOpenShiftsBetween,
  type StaffRow,
} from '../data-access/roster-week.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import { venueMonthBounds, venueMonthOf } from '../utils/venue-time';
import { rangeInstants, type DateRange } from './roster-week.service';
import { groupAvailability } from './solve-window.service';
import type {
  StaffName,
  UnassignedShift,
  WhyUnfilledResult,
} from '../../../shared/types/scheduler.types';

const SCHEDULER_URL = process.env.SCHEDULER_URL || 'http://localhost:3081';
const DAY_MS = 24 * 60 * 60 * 1000;

/** The request body POST /api/scheduler/explain reads. */
export interface ExplainRequest {
  shifts: { id: number; start: string; end: string; role_tag: string }[];
  assigned_shifts: {
    shift_id: number;
    employee_id: string;
    start: string;
    end: string;
  }[];
  availabilities: Record<string, { start: string; end: string }[]>;
  employee_roles: Record<string, string>;
  timezone_name: string;
  max_daily_hours: number;
  max_monthly_hours: number;
  min_rest_hours: number;
}

interface ExplainResponse {
  success: boolean;
  data: { unassigned_shifts: UnassignedShift[] };
}

export const fullName = (s: StaffRow): string =>
  `${s.first_name} ${s.last_name}`.trim();

/** Put names on blockers so the client does not need a second lookup. */
export function nameBlockers(
  shifts: UnassignedShift[],
  staff: StaffRow[],
): UnassignedShift[] {
  const names = new Map(staff.map((s) => [s.id, fullName(s)]));
  return shifts.map((shift) => ({
    ...shift,
    blockers: (shift.blockers ?? []).map((b) => ({
      ...b,
      employee_name: names.get(b.employee_id) ?? 'Former staff member',
    })),
  }));
}

/**
 * The window of context the explanation needs around a date range: whole
 * months, because the monthly cap counts every hour in the month, plus a day
 * either side for the rest rule.
 */
export function contextWindow(
  timeZone: string,
  start: Date,
  end: Date,
): { from: Date; to: Date } {
  const first = venueMonthOf(start, timeZone);
  const last = venueMonthOf(new Date(end.getTime() - 1), timeZone);
  return {
    from: new Date(
      venueMonthBounds(timeZone, first.year, first.month).start.getTime() -
        DAY_MS,
    ),
    to: new Date(
      venueMonthBounds(timeZone, last.year, last.month).end.getTime() + DAY_MS,
    ),
  };
}

export class WhyUnfilledService {
  /**
   * Why each open shift in a range is open, for the roster page.
   *
   * The roster has usually been saved by now, so every assigned shift is
   * sent as a fixed fact ("existing"). The rules are applied by the solver
   * service's explain.py, the same code the solver uses after a run, so the
   * roster page and the Auto-Scheduler can never disagree about a reason.
   */
  static async forRange(
    companyId: string,
    range: DateRange,
  ): Promise<WhyUnfilledResult> {
    const settings = await getCompanySettings(companyId);
    const { timezone } = settings;
    const { start, end } = rangeInstants(timezone, range);

    const open = await getOpenShiftsBetween(
      companyId,
      start.toISOString(),
      end.toISOString(),
    );
    if (open.length === 0) return { timezone, shifts: [], names: {} };

    const ctx = contextWindow(timezone, start, end);
    const [assigned, availability, staff] = await Promise.all([
      getAssignedShiftsBetween(
        companyId,
        ctx.from.toISOString(),
        ctx.to.toISOString(),
      ),
      getAvailabilityOverlapping(
        companyId,
        ctx.from.toISOString(),
        ctx.to.toISOString(),
      ),
      getCompanyStaff(companyId),
    ]);

    const availabilities: ExplainRequest['availabilities'] = groupAvailability(
      availability,
      timezone,
    );

    const body: ExplainRequest = {
      shifts: open.map((s) => ({
        id: Number(s.id),
        start: new Date(s.time_start).toISOString(),
        end: new Date(s.time_end).toISOString(),
        role_tag: s.role_tag,
      })),
      assigned_shifts: assigned.map((s) => ({
        shift_id: Number(s.id),
        employee_id: s.employee_id,
        start: new Date(s.time_start).toISOString(),
        end: new Date(s.time_end).toISOString(),
      })),
      availabilities,
      employee_roles: Object.fromEntries(staff.map((s) => [s.id, s.role])),
      timezone_name: timezone,
      max_daily_hours: settings.maxDailyHours,
      max_monthly_hours: settings.maxMonthlyHours,
      min_rest_hours: settings.minRestHours,
    };

    const { data } = await axios.post<ExplainResponse>(
      `${SCHEDULER_URL}/api/scheduler/explain`,
      body,
      { timeout: 15_000 },
    );
    return {
      timezone,
      shifts: nameBlockers(data.data.unassigned_shifts, staff),
      names: Object.fromEntries(staff.map((s) => [s.id, fullName(s)])),
    };
  }

  static async staffNames(companyId: string): Promise<StaffName[]> {
    const staff = await getCompanyStaff(companyId);
    return staff.map((s) => ({
      id: s.id,
      firstName: s.first_name,
      lastName: s.last_name,
      role: s.role,
    }));
  }
}
