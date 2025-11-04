import { Shift } from '../../../shared/types/shift.types';
import { ComplianceResult } from '../types/compliance.types';
import { LABOUR_LAW_CONFIG } from '../constants/compliance.constants';
import {
  isSameMonth,
  isSameDay,
  getShiftLength,
  getRestLength,
} from '../utils/compliance.utils';

export class ComplianceService {
  /**
   *
   * @param existingShifts - an array of existing shifts with the same company_id as newShift for a single employee
   * @param newShift - the new shift to be checked for compliance
   * @returns `ComplianceResult` - a type that consists of a boolean on whether the new shift is compliant and an array of warnings for all the laws broken.
   */
  static checkShiftCompliance(
    existingShifts: Shift[],
    newShift: Shift,
  ): ComplianceResult {
    const warnings: string[] = [];
    const newStart: Date = new Date(newShift.time_start);

    const newEnd: Date = new Date(newShift.time_end);

    // get the length of the new shift
    const newShiftHours: number = getShiftLength(newShift);

    // check daily hours <= 12
    const sameDayHours: number = existingShifts
      .filter((s) => isSameDay(s, newShift))
      .reduce((hours, s) => hours + getShiftLength(s), 0);
    if (sameDayHours + newShiftHours > LABOUR_LAW_CONFIG.maxDailyHours) {
      warnings.push(
        'Non-compliant: if new shift is added, daily cap will exceed 12 hrs.',
      );
    }

    // check monthly hours <= 152
    const sameMonthHours: number = existingShifts
      .filter((s) => isSameMonth(s, newShift))
      .reduce((hours, s) => hours + getShiftLength(s), 0);
    if (sameMonthHours + newShiftHours > LABOUR_LAW_CONFIG.maxMonthlyHours) {
      warnings.push(
        'Non-compliant: if new shift is added, monthly cap will exceed 152 hrs.',
      );
    }

    // check shifts on consecutive days have >= 10 hours in between

    // check the day before and after newShift
    const prevShift: Shift | undefined = existingShifts
      .filter((s) => new Date(s.time_end).getTime() <= newStart.getTime())
      .pop();
    const nextShift: Shift | undefined = existingShifts.find(
      (s) => new Date(s.time_start).getTime() >= newEnd.getTime(),
    );

    if (prevShift && !isSameDay(prevShift, newShift)) {
      if (getRestLength(newShift, prevShift) < LABOUR_LAW_CONFIG.minRestHours)
        warnings.push(
          'Non-compliant: less than 10 hrs between shift on previous day.',
        );
    }

    if (nextShift && !isSameDay(newShift, nextShift)) {
      if (getRestLength(nextShift, newShift) < LABOUR_LAW_CONFIG.minRestHours)
        warnings.push(
          'Non-compliant: less than 10 hrs between shift on next day.',
        );
    }

    return {
      compliant: warnings.length === 0,
      warnings,
    };
  }
}
