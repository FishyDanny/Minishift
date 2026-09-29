import type { RosterViolation } from './roster.types';
import type { ComplianceLimits } from './settings.types';

/**
 * A snapshot of a roster at the moment it was published. It records the
 * owner's own limits and what the check found; it is not an award check or
 * legal advice, and it does not change if the roster is edited afterwards.
 */
export interface ReceiptShift {
  /** Venue-local date and times. */
  date: string;
  startTime: string;
  endTime: string;
  roleTag: string;
  employeeName: string | null;
  hours: number;
}

export interface ReceiptPersonHours {
  employeeName: string;
  hours: number;
  shifts: number;
}

export interface ReceiptTotals {
  totalShifts: number;
  assignedShifts: number;
  unassignedShifts: number;
  totalHours: number;
  staffCount: number;
}

export interface PublishReceipt {
  id: number;
  publishedAt: string;
  publishedByName: string;
  /** Venue-local dates, inclusive. */
  weekStart: string;
  weekEnd: string;
  timezone: string;
  limits: ComplianceLimits;
  totals: ReceiptTotals;
  /** Empty when every check passed. Otherwise published anyway, named. */
  violations: RosterViolation[];
  shifts: ReceiptShift[];
  hoursByPerson: ReceiptPersonHours[];
}

/** Receipts for one week, newest first, without the shift lists. */
export type PublishReceiptSummary = Omit<
  PublishReceipt,
  'shifts' | 'hoursByPerson'
>;
