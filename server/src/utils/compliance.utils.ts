import { Shift } from "../models/shift.model";
import { ComplianceResult } from "../types/compliance.types";
import { LABOUR_LAW_CONFIG } from '../constants/compliance.constants';

/**
 * 
 * @param existingShifts - an array of existing shifts with the same company_id as newShift for a single employee
 * @param newShift - the new shift to be checked for compliance
 * @returns `ComplianceResult` - a type that consists of a boolean on whether the new shift is compliant and an array of warnings for all the laws broken.
 */
export function checkShiftCompliance(existingShifts: Shift[], newShift: Shift): ComplianceResult {
  const warnings: string[] = [];
  const newStart = newShift.time_start;
  const newEnd = newShift.time_end;

  // get the length of the new shift
  const newShiftHours = getShiftLength(newShift);

  // check daily hours <= 12
  const sameDayHours = existingShifts.filter(s => isSameDay(s, newShift)).reduce((hours, s) => hours + getShiftLength(s), 0);
  if (sameDayHours + newShiftHours > LABOUR_LAW_CONFIG.maxDailyHours) {
    warnings.push('Non-compliant: if new shift is added, daily cap will exceed 12 hrs.');
  }

  // check monthly hours <= 152
  const sameMonthHours = existingShifts.filter(s => s.time_start.getMonth() === newStart.getMonth() && s.time_start.getFullYear() === newStart.getFullYear()).reduce((hours, s) => hours + getShiftLength(s), 0);
  if (sameMonthHours + newShiftHours > LABOUR_LAW_CONFIG.maxMonthlyHours) {
    warnings.push('Non-compliant: if new shift is added, monthly cap will exceed 152 hrs.');
  }

  // check shifts on consecutive days have >= 10 hours in between
  // sorting existingShifts by time --> can delete this if existingShifts is already sorted
  const sortedShifts = [...existingShifts].sort((a, b) => a.time_start.getTime() - b.time_start.getTime());
  
  // check the day before and after newShift
  const prevShift = sortedShifts.filter(s => s.time_end.getTime() <= newStart.getTime()).pop();
  const nextShift = sortedShifts.find(s => s.time_start.getTime() >= newEnd.getTime())
  
  if (prevShift && !isSameDay(prevShift, newShift)) {
    if (getRestLength(newShift, prevShift) < LABOUR_LAW_CONFIG.minRestHours) warnings.push('Non-compliant: less than 10 hrs between shift on previous day.');
  }

  if (nextShift && !isSameDay(newShift, nextShift)) {
    if (getRestLength(nextShift, newShift) < LABOUR_LAW_CONFIG.minRestHours) warnings.push('Non-compliant: less than 10 hrs between shift on next day.');
  }
  
  return {
    compliant: warnings.length === 0,
    warnings,
  };
}

// get the length of a shift
function getShiftLength(shift: Shift): number {
  return (shift.time_end.getTime() - shift.time_start.getTime()) / (1000 * 60 * 60);
}

// get the rest length between two shifts
function getRestLength(after: Shift, before: Shift): number {
  return (after.time_start.getTime() - before.time_end.getTime()) / (1000 * 60 * 60);
}

// checks if two shifts are on the same day
function isSameDay(a: Shift, b: Shift): boolean {
  return (
    a.time_start.getFullYear() === b.time_start.getFullYear() &&
    a.time_start.getMonth() === b.time_start.getMonth() &&
    a.time_start.getDate() === b.time_start.getDate()
  );
}
