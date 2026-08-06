import { Shift } from '../../../shared/types/shift.types';
import { ComplianceResult } from '../types/compliance.types';
import type { ComplianceLimits } from '../../../shared/types/settings.types';
import {
  isSameMonth,
  isSameDay,
  getShiftLength,
  getRestLength,
} from '../utils/compliance.utils';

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
}
