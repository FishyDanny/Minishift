import type { SchedulerResult } from './scheduler.types';

/**
 * The roster page's view of a date range, read in one request.
 *
 * The page used to fetch each day's roster rows, then each shift by id, then
 * each assignee's profile: dozens of requests for a week, and a shift with no
 * roster row (one created by the API, or before rosters existed) never showed
 * at all, even after the auto-scheduler had assigned it. This reads every
 * shift the company has in the range, whichever roster it hangs off.
 *
 * Dates and times are on the venue's clock, computed on the server from the
 * company's timezone, so the page shows the same thing whatever timezone the
 * browser is in.
 */

export interface RosterWeekShift {
  id: number;
  /** Venue-local date the shift starts on, "2026-10-05". */
  date: string;
  /** Venue-local wall-clock times, "06:00". */
  startTime: string;
  endTime: string;
  /** The instants, ISO 8601 UTC. */
  start: string;
  end: string;
  roleTag: string;
  employeeId: string | null;
  employeeName: string | null;
  rosterId: number | null;
  isOvernight: boolean;
  location: string | null;
  createdBy: string | null;
}

export interface RosterWeekRoster {
  id: number;
  date: string;
  publishedAt: string | null;
}

export interface RosterWeek {
  timezone: string;
  /** First and last venue-local dates covered, inclusive. */
  from: string;
  to: string;
  shifts: RosterWeekShift[];
  rosters: RosterWeekRoster[];
}

/** Body for POST /roster-week/shifts. */
export interface CreateRosterShiftRequest {
  /** Venue-local date, "2026-10-05". */
  date: string;
  /** Venue-local "HH:MM". An end at or before the start ends the next day. */
  startTime: string;
  endTime: string;
  roleTag: 'employee' | 'team_leader';
}

/**
 * POST /roster-week/solve (#125): the open shifts in a run of days, filled
 * one calendar month at a time and combined. `months` says how many open
 * shifts each month part held, so a week across two months shows both.
 */
export interface RangeSolveResult extends SchedulerResult {
  range: { from: string; days: number };
  months: { year: number; month: number; openShifts: number }[];
}
