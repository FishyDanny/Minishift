/**
 * Timecards (#9): hours worked, clocked in and out, approved by a manager and
 * exported for payroll. A timecard records what happened; it never creates or
 * edits a shift, and worked time that breaches a limit is flagged, not refused.
 * There is no pay, no penalty rate and no award interpretation anywhere.
 */

export type TimecardStatus = 'open' | 'pending' | 'approved' | 'rejected';

export type TimecardFlag =
  | 'unrostered'
  | 'outside_shift'
  | 'manual'
  | 'edited'
  | 'stale_open'
  | 'over_daily'
  | 'over_monthly'
  | 'short_rest';

export interface Timecard {
  id: string;
  employeeId: string | null;
  employeeName: string;
  shiftId: number | null;
  /** The working times, which a manager may correct with a reason. */
  clockInAt: string;
  clockOutAt: string | null;
  /** The raw punches from the server's clock, never changed. */
  recordedClockInAt: string;
  recordedClockOutAt: string | null;
  breakMinutes: number;
  status: TimecardStatus;
  source: 'self' | 'manager';
  flags: TimecardFlag[];
  employeeNote: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  exported: boolean;
  /** Minutes worked less the unpaid break; null while the card is open. */
  workedMinutes: number | null;
}

export const TIMECARD_ROUNDING_CHOICES = [0, 5, 6, 10, 15] as const;
