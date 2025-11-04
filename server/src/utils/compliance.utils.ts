import { Shift } from '../../../shared/types/shift.types';

export function isSameDay(a: Shift, b: Shift): boolean {
  return (
    new Date(a.time_start).getFullYear() ===
      new Date(b.time_start).getFullYear() &&
    new Date(a.time_start).getMonth() === new Date(b.time_start).getMonth() &&
    new Date(a.time_start).getDate() === new Date(b.time_start).getDate()
  );
}

export function isSameMonth(a: Shift, b: Shift): boolean {
  return (
    new Date(a.time_start).getFullYear() ===
      new Date(b.time_start).getFullYear() &&
    new Date(a.time_start).getMonth() === new Date(b.time_start).getMonth()
  );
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
