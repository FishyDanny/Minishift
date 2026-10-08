import type { TimecardFlag } from '../../../shared/types/timecard.types';
import type { Shift } from '../../../shared/types/shift.types';
import {
  ComplianceService,
  type ComplianceContext,
} from '../services/compliance.service';

/** A rostered shift a card may be matched to. */
export interface RosterSlot {
  id: number;
  start: Date;
  end: Date;
  roleTag: string;
}

/** Clock in up to this long before a shift starts and it still counts as that shift. */
export const EARLY_CLOCK_IN_MINUTES = 30;
/** More than this off the rostered start or end is flagged. */
export const SHIFT_TOLERANCE_MINUTES = 30;
/** An open card older than this is flagged, never closed for the person. */
export const STALE_OPEN_HOURS = 16;

const MIN_MS = 60_000;

/**
 * The rostered shift this punch belongs to: one that has started, or starts
 * within `earlyMinutes`, and has not ended; the one starting latest wins.
 * Null means unrostered. Nothing is refused either way: the card records what
 * happened and the flag tells the manager.
 */
export function matchRosteredShift(
  now: Date,
  slots: ReadonlyArray<RosterSlot>,
  earlyMinutes: number = EARLY_CLOCK_IN_MINUTES,
): RosterSlot | null {
  const t = now.getTime();
  const live = slots.filter(
    (s) =>
      s.start.getTime() - earlyMinutes * MIN_MS <= t && t < s.end.getTime(),
  );
  live.sort((a, b) => b.start.getTime() - a.start.getTime());
  return live[0] ?? null;
}

/** Flags for a card against the shift it was matched to (or none). */
export function deviationFlags(
  clockIn: Date,
  clockOut: Date | null,
  slot: RosterSlot | null,
  tolerance: number = SHIFT_TOLERANCE_MINUTES,
): TimecardFlag[] {
  if (!slot) return ['unrostered'];
  const off = (a: Date, b: Date): number =>
    Math.abs(a.getTime() - b.getTime()) / MIN_MS;
  const outside =
    off(clockIn, slot.start) > tolerance ||
    (clockOut !== null && off(clockOut, slot.end) > tolerance);
  return outside ? ['outside_shift'] : [];
}

/** Whole minutes worked, less the unpaid break, never below zero. */
export function workedMinutes(
  clockIn: Date,
  clockOut: Date,
  breakMinutes: number,
): number {
  const gross = Math.round((clockOut.getTime() - clockIn.getTime()) / MIN_MS);
  return Math.max(0, gross - breakMinutes);
}

/** Rounds to the nearest `step` minutes; 0 leaves minutes exact. Export only. */
export function roundMinutes(minutes: number, step: number): number {
  return step === 0 ? minutes : Math.round(minutes / step) * step;
}

/** Hours to two places. */
export const paidHours = (minutes: number): number =>
  Math.round((minutes / 60) * 100) / 100;

export const isStaleOpen = (
  clockIn: Date,
  now: Date,
  hours: number = STALE_OPEN_HOURS,
): boolean => now.getTime() - clockIn.getTime() > hours * 3_600_000;

/** A worked interval, for judging it against the venue's limits. */
export interface WorkedInterval {
  start: Date;
  end: Date;
}

const asShift = (w: WorkedInterval, i: number): Shift =>
  ({
    id: String(i),
    employee_id: 'self',
    time_start: w.start,
    time_end: w.end,
  }) as Shift;

/**
 * The venue's daily, monthly and rest limits applied to worked time, with the
 * same rules the roster uses (ComplianceService.checkShiftCompliance): the
 * card's interval against the person's other worked intervals. The answer is
 * flags on the card. It is never a reason to refuse a punch, and worked hours
 * do not feed the roster's monthly cap.
 */
export function complianceFlags(
  card: WorkedInterval,
  others: ReadonlyArray<WorkedInterval>,
  context: ComplianceContext,
): TimecardFlag[] {
  const existing = [...others]
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map(asShift);
  const { warnings } = ComplianceService.checkShiftCompliance(
    existing,
    asShift(card, -1),
    context,
  );
  const flags: TimecardFlag[] = [];
  for (const w of warnings) {
    if (w.includes('daily cap')) flags.push('over_daily');
    else if (w.includes('monthly cap')) flags.push('over_monthly');
    else flags.push('short_rest');
  }
  return Array.from(new Set(flags));
}
