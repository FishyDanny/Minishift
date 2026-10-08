/**
 * The manager analytics dashboard (#8): hours, coverage, compliance and
 * activity, computed from the rosters, receipts, trades and bids Minishift
 * already holds.
 *
 * There is deliberately no labour cost anywhere in these types. The schema
 * holds no pay rates and Minishift does not interpret awards, so any dollar
 * figure would be invented. Hours are the unit; a payroll tool prices them.
 */

export const ANALYTICS_WEEK_CHOICES = [4, 8, 13, 26] as const;
export type AnalyticsWeeks = (typeof ANALYTICS_WEEK_CHOICES)[number];

export interface WeekPoint {
  /** Venue-local Monday, "2026-10-05". */
  weekStart: string;
  scheduledHours: number;
  assignedShifts: number;
  openShifts: number;
  /** Assigned shifts over all shifts, 0 to 1. 0 when the week has none. */
  fillRate: number;
}

export interface StaffHours {
  employeeId: string;
  name: string;
  hours: number;
  shifts: number;
  /** Hours in this person's busiest calendar month in the range. */
  peakMonthHours: number;
  /** True at 90 percent of the monthly limit or more. */
  nearMonthlyLimit: boolean;
}

/** Staff-hours in one weekday and hour of the venue's day, across the range. */
export interface CoverageCell {
  /** 0 = Monday ... 6 = Sunday. */
  weekday: number;
  /** 0 to 23, the venue-local hour. */
  hour: number;
  assignedHours: number;
  openHours: number;
}

export interface ComplianceSummary {
  /** Publishes in the range, and how many recorded at least one breach. */
  publishes: number;
  publishesWithBreaches: number;
  breachesByRule: { daily: number; monthly: number; rest: number };
}

export interface ActivitySummary {
  tradesRequested: number;
  tradesApproved: number;
  tradesRejected: number;
  bidsPlaced: number;
}

export interface AnalyticsOverview {
  /** Venue-local first Monday and the Sunday that ends the range. */
  from: string;
  to: string;
  weeks: number;
  timezone: string;
  maxMonthlyHours: number;
  totals: {
    scheduledHours: number;
    shifts: number;
    assignedShifts: number;
    openShifts: number;
    fillRate: number;
    staffScheduled: number;
  };
  weekly: WeekPoint[];
  staff: StaffHours[];
  coverage: CoverageCell[];
  compliance: ComplianceSummary;
  activity: ActivitySummary;
}
