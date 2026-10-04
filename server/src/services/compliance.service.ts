import { Shift } from '../../../shared/types/shift.types';
import { ComplianceResult } from '../types/compliance.types';
import type { ComplianceLimits } from '../../../shared/types/settings.types';
import type { RosterViolation } from '../../../shared/types/roster.types';
import {
  isSameMonth,
  isSameDay,
  getShiftLength,
  getRestLength,
} from '../utils/compliance.utils';
import { localDateParts } from '../utils/timezone';

/** Totals and breaches for a set of shifts already on the roster. */
export interface RosterAudit {
  totalShifts: number;
  assignedShifts: number;
  unassignedShifts: number;
  totalHours: number;
  staffCount: number;
  violations: RosterViolation[];
}

const dayKey = (value: Date | string, timeZone: string): string => {
  const { year, month, day } = localDateParts(value, timeZone);
  return `${year}-${month}-${day}`;
};

const monthKey = (value: Date | string, timeZone: string): string => {
  const { year, month } = localDateParts(value, timeZone);
  return `${year}-${month}`;
};

const nameOf = (shift: Shift): string =>
  shift.employee
    ? `${shift.employee.first_name} ${shift.employee.last_name}`.trim()
    : 'Unassigned';

/** One decimal place, so 8.5h reads as 8.5 rather than 8.499999999999998. */
const round1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * Everything the check needs from a company's settings: its thresholds, plus
 * the venue timezone that decides where one day ends and the next begins.
 */
export type ComplianceContext = ComplianceLimits & { timezone: string };

export class ComplianceService {
  /**
   *
   * @param existingShifts - an array of existing shifts with the same company_id as newShift for a single employee
   * @param newShift - the new shift to be checked for compliance
   * @param context - the company's configured limits and venue timezone
   * @returns `ComplianceResult` - a type that consists of a boolean on whether the new shift is compliant and an array of warnings for all the laws broken.
   */
  static checkShiftCompliance(
    existingShifts: Shift[],
    newShift: Shift,
    context: ComplianceContext,
  ): ComplianceResult {
    const warnings: string[] = [];
    const newStart: Date = new Date(newShift.time_start);

    const newEnd: Date = new Date(newShift.time_end);

    const { timezone } = context;

    // get the length of the new shift
    const newShiftHours: number = getShiftLength(newShift);

    // check daily hours against the company's cap
    const sameDayHours: number = existingShifts
      .filter((s) => isSameDay(s, newShift, timezone))
      .reduce((hours, s) => hours + getShiftLength(s), 0);
    if (sameDayHours + newShiftHours > context.maxDailyHours) {
      warnings.push(
        `Non-compliant: if new shift is added, daily cap will exceed ${context.maxDailyHours} hrs.`,
      );
    }

    // check monthly hours against the company's cap
    const sameMonthHours: number = existingShifts
      .filter((s) => isSameMonth(s, newShift, timezone))
      .reduce((hours, s) => hours + getShiftLength(s), 0);
    if (sameMonthHours + newShiftHours > context.maxMonthlyHours) {
      warnings.push(
        `Non-compliant: if new shift is added, monthly cap will exceed ${context.maxMonthlyHours} hrs.`,
      );
    }

    // check shifts on consecutive days have at least the minimum rest between

    // check the day before and after newShift
    const prevShift: Shift | undefined = existingShifts
      .filter((s) => new Date(s.time_end).getTime() <= newStart.getTime())
      .pop();
    const nextShift: Shift | undefined = existingShifts.find(
      (s) => new Date(s.time_start).getTime() >= newEnd.getTime(),
    );

    if (prevShift && !isSameDay(prevShift, newShift, timezone)) {
      if (getRestLength(newShift, prevShift) < context.minRestHours)
        warnings.push(
          `Non-compliant: less than ${context.minRestHours} hrs between shift on previous day.`,
        );
    }

    if (nextShift && !isSameDay(newShift, nextShift, timezone)) {
      if (getRestLength(nextShift, newShift) < context.minRestHours)
        warnings.push(
          `Non-compliant: less than ${context.minRestHours} hrs between shift on next day.`,
        );
    }

    return {
      compliant: warnings.length === 0,
      warnings,
    };
  }

  /**
   * Audit a week that has already been rostered.
   *
   * `checkShiftCompliance` answers "may I add this one shift?" — it is the
   * gate every write that rosters someone runs first (assign, bulk-assign,
   * edit, trade offer and approval; see AssignmentComplianceService). This
   * answers the different question the publish confirmation asks: given
   * everything now sitting in this range, what actually breaches a limit?
   *
   * The two are not interchangeable. The gate judges one change against the
   * roster as it stood at that moment, and the venue can tighten its limits
   * later, so a week can still hold a breach that no single write made: one
   * rostered before the limits changed, or before the gate covered every
   * write path. A published week therefore has to be re-read rather than
   * assumed clean.
   *
   * Unassigned shifts count toward the totals but breach nothing — there is
   * no person to over-roster.
   */
  static auditShifts(shifts: Shift[], context: ComplianceContext): RosterAudit {
    const { timezone } = context;
    const violations: RosterViolation[] = [];

    const assigned = shifts.filter((s) => s.employee_id);
    const byEmployee = new Map<string, Shift[]>();
    for (const shift of assigned) {
      const list = byEmployee.get(shift.employee_id) ?? [];
      list.push(shift);
      byEmployee.set(shift.employee_id, list);
    }

    for (const [employeeId, employeeShifts] of byEmployee) {
      const ordered = [...employeeShifts].sort(
        (a, b) =>
          new Date(a.time_start).getTime() - new Date(b.time_start).getTime(),
      );
      const employeeName = nameOf(ordered[0]);

      // Daily cap, per venue-local day.
      const perDay = new Map<string, number>();
      for (const shift of ordered) {
        const key = dayKey(shift.time_start, timezone);
        perDay.set(key, (perDay.get(key) ?? 0) + getShiftLength(shift));
      }
      for (const [key, hours] of perDay) {
        if (hours > context.maxDailyHours) {
          violations.push({
            employeeId,
            employeeName,
            rule: 'daily',
            detail: `${employeeName} is rostered ${round1(hours)}h on ${key.split('-').reverse().join('/')} — over the ${context.maxDailyHours}h daily maximum.`,
          });
        }
      }

      // Monthly cap, per venue-local month. Only the shifts in range are
      // visible here, so this catches a week that breaches the cap on its
      // own; the solver enforces it across the whole month.
      const perMonth = new Map<string, number>();
      for (const shift of ordered) {
        const key = monthKey(shift.time_start, timezone);
        perMonth.set(key, (perMonth.get(key) ?? 0) + getShiftLength(shift));
      }
      for (const hours of perMonth.values()) {
        if (hours > context.maxMonthlyHours) {
          violations.push({
            employeeId,
            employeeName,
            rule: 'monthly',
            detail: `${employeeName} is rostered ${round1(hours)}h this month — over the ${context.maxMonthlyHours}h cap.`,
          });
        }
      }

      // Rest between shifts on different venue-local days. Two shifts on the
      // same day are a split shift, not a rest breach.
      for (let i = 1; i < ordered.length; i += 1) {
        const before = ordered[i - 1];
        const after = ordered[i];
        if (isSameDay(before, after, timezone)) continue;

        const rest = getRestLength(after, before);
        if (rest < context.minRestHours) {
          violations.push({
            employeeId,
            employeeName,
            rule: 'rest',
            detail: `${employeeName} has ${round1(rest)}h between finishing ${dayKey(before.time_start, timezone).split('-').reverse().join('/')} and starting the next shift — under the ${context.minRestHours}h rest period.`,
          });
        }
      }
    }

    return {
      totalShifts: shifts.length,
      assignedShifts: assigned.length,
      unassignedShifts: shifts.length - assigned.length,
      totalHours: round1(shifts.reduce((sum, s) => sum + getShiftLength(s), 0)),
      staffCount: byEmployee.size,
      violations,
    };
  }
}
