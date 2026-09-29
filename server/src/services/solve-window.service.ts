import {
  getAssignedShiftsBetween,
  getAvailabilityOverlapping,
  getOpenShiftsBetween,
} from '../data-access/roster-week.repository';
import { venueMonthBounds } from '../utils/venue-time';
import { utcOffsetHoursFor } from '../utils/timezone';
import { realignToParent } from '../utils/repeat-wallclock';
import type { SolverAvailabilityRow } from '../data-access/roster-week.repository';

/**
 * What the auto-scheduler is given for one calendar month, worked out on the
 * venue's calendar.
 *
 * The controller used to take the venue's offset once, at "now", and derive
 * the month's edges from it. A run on 29 September (AEST, +10) then treated
 * every October shift (AEDT, +11) as an hour early, and the edge arithmetic
 * for zones east of UTC started the month at 20:00 on the 1st, so an opening
 * shift on the 1st was never offered to the solver at all. The month here
 * runs from local midnight on the 1st to local midnight on the 1st of the
 * next month, each end with its own offset, and the solver is sent the zone
 * name so it converts every shift with the offset for that shift's date.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SolveWindow {
  timezone: string;
  year: number;
  month: number;
  start: Date;
  end: Date;
  /** Offset at the start of the month, for callers that still need a number. */
  offsetAtStartHours: number;
}

export function venueSolveWindow(
  timezone: string,
  year: number,
  month: number,
): SolveWindow {
  const { start, end } = venueMonthBounds(timezone, year, month);
  return {
    timezone,
    year,
    month,
    start,
    end,
    offsetAtStartHours: utcOffsetHoursFor(timezone, start),
  };
}

export interface SolverShift {
  id: number;
  start: string;
  end: string;
  role_tag: string;
}

export interface SolverAssignedShift {
  id: number;
  employee_id: string;
  start: string;
  end: string;
}

/** The month's open shifts, in the shape the solver reads. */
export async function openShiftsForSolve(
  companyId: string,
  window: SolveWindow,
): Promise<SolverShift[]> {
  const rows = await getOpenShiftsBetween(
    companyId,
    window.start.toISOString(),
    window.end.toISOString(),
  );
  return rows.map((r) => ({
    id: Number(r.id),
    start: new Date(r.time_start).toISOString(),
    end: new Date(r.time_end).toISOString(),
    role_tag: r.role_tag,
  }));
}

/**
 * Shifts already assigned in the month, plus a day either side so the rest
 * rule sees a close on the 31st before an open on the 1st.
 */
export async function assignedShiftsForSolve(
  companyId: string,
  window: SolveWindow,
): Promise<SolverAssignedShift[]> {
  const rows = await getAssignedShiftsBetween(
    companyId,
    new Date(window.start.getTime() - DAY_MS).toISOString(),
    new Date(window.end.getTime() + DAY_MS).toISOString(),
  );
  return rows.map((r) => ({
    id: Number(r.id),
    employee_id: r.employee_id,
    start: new Date(r.time_start).toISOString(),
    end: new Date(r.time_end).toISOString(),
  }));
}

/**
 * Staff availability overlapping the month, keyed by employee. The month-level
 * fetch it replaces bounded the month in UTC, so for an Australian venue every
 * window in the first ten or eleven hours of the 1st was missing and an
 * opening shift on the 1st looked like nobody could work it.
 */
export async function availabilityForSolve(
  companyId: string,
  window: SolveWindow,
): Promise<Record<string, Array<{ start: string; end: string }>>> {
  const rows = await getAvailabilityOverlapping(
    companyId,
    window.start.toISOString(),
    window.end.toISOString(),
  );
  return groupAvailability(rows, window.timezone);
}

/**
 * Availability keyed by employee, with repeated windows put back on their
 * parent's wall clock across daylight-saving changes (see
 * utils/repeat-wallclock.ts).
 */
export function groupAvailability(
  rows: SolverAvailabilityRow[],
  timeZone: string,
): Record<string, Array<{ start: string; end: string }>> {
  const out: Record<string, Array<{ start: string; end: string }>> = {};
  for (const r of rows) {
    const fixed = realignToParent(
      { start: new Date(r.start), end: new Date(r.end) },
      r.parent_start ? new Date(r.parent_start) : null,
      timeZone,
    );
    (out[r.employee_id] ??= []).push({
      start: fixed.start.toISOString(),
      end: fixed.end.toISOString(),
    });
  }
  return out;
}
