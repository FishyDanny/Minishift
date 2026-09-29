import { utcOffsetHoursFor } from './timezone';

/**
 * Put a repeated availability window back on its parent's wall clock.
 *
 * availability.service expands a repeating window by adding whole days,
 * weeks or months in UTC. Across a daylight-saving change that moves the
 * local time: a daily 06:00 window entered on 1 October in Sydney (AEST,
 * +10) is stored as 07:00 local from 4 October (AEDT, +11). The scheduler
 * then treats that person as unavailable for the 06:00 open they asked for.
 *
 * Until the expansion itself steps in local time (it lives in a file another
 * branch is changing; see docs/AUDIT.md "Merge notes"), readers that feed the
 * scheduler correct each child by the difference between the offset at the
 * parent's start and at the child's start. A child with no parent, or one in
 * the same offset as its parent, is returned unchanged.
 */
export function realignToParent(
  child: { start: Date; end: Date },
  parentStart: Date | null,
  timeZone: string,
): { start: Date; end: Date } {
  if (!parentStart) return child;
  const drift =
    utcOffsetHoursFor(timeZone, child.start) -
    utcOffsetHoursFor(timeZone, parentStart);
  if (drift === 0) return child;
  const ms = drift * 3_600_000;
  return {
    start: new Date(child.start.getTime() - ms),
    end: new Date(child.end.getTime() - ms),
  };
}
