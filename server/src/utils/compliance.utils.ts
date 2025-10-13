import { Shift } from "../models/shift.model";

export function isSameDay(a: Shift, b: Shift): boolean {
  return (
    a.time_start.getFullYear() === b.time_start.getFullYear() &&
    a.time_start.getMonth() === b.time_start.getMonth() &&
    a.time_start.getDate() === b.time_start.getDate()
  );
}

export function isSameMonth(a: Shift, b: Shift): boolean {
  return (
    a.time_start.getFullYear() === b.time_start.getFullYear() &&
    a.time_start.getMonth() === b.time_start.getMonth()
  );
}

export function getShiftLength(shift: Shift): number {
  return (
    (shift.time_end.getTime() - shift.time_start.getTime()) / (1000 * 60 * 60)
  );
}

export function getRestLength(after: Shift, before: Shift): number {
  return (
    (after.time_start.getTime() - before.time_end.getTime()) / (1000 * 60 * 60)
  );
}
