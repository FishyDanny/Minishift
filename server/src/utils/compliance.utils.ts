import { Shift } from '../../../shared/types/shift.types';
import { localDateParts } from './timezone';

export function isSameDay(a: Shift, b: Shift, timeZone: string): boolean {
  const left = localDateParts(a.time_start, timeZone);
  const right = localDateParts(b.time_start, timeZone);
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day
  );
}

export function isSameMonth(a: Shift, b: Shift, timeZone: string): boolean {
  const left = localDateParts(a.time_start, timeZone);
  const right = localDateParts(b.time_start, timeZone);
  return left.year === right.year && left.month === right.month;
}

export function getShiftLength(shift: Shift): number {
  return (
    (new Date(shift.time_end).getTime() -
      new Date(shift.time_start).getTime()) /
    (1000 * 60 * 60)
  );
}

export function getRestLength(after: Shift, before: Shift): number {
  return (
    (new Date(after.time_start).getTime() -
      new Date(before.time_end).getTime()) /
    (1000 * 60 * 60)
  );
}
