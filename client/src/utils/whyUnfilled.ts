import type {
  BlockReason,
  BlockReasonCode,
  UnassignedShift,
} from '@shared/types/scheduler.types';

/*
 * Turns the solver's structured reasons into the sentences a venue owner
 * reads. Times from the solver are already on the venue's clock and carry no
 * offset ("2026-10-11T06:00:00"), so they are formatted from their parts and
 * never passed through the browser's timezone.
 */

const ROLE_NAMES: Record<string, string> = {
  employee: 'team member',
  team_leader: 'team leader',
  manager: 'manager',
  admin: 'owner',
};

export const roleName = (role: string): string => ROLE_NAMES[role] ?? role;

/** "06:00" from "2026-10-11T06:00:00". */
export const clockOf = (localIso: string): string => localIso.slice(11, 16);

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * "Sun 11 Oct" from "2026-10-11T06:00:00" or "2026-10-11". Built by hand
 * rather than with toLocaleDateString, whose punctuation varies between
 * browsers and ICU versions.
 */
export function dayOf(localIso: string): string {
  const [y, m, d] = localIso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return localIso;
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[dow]} ${d} ${MONTHS_SHORT[m - 1]}`;
}

/** "October 2026" from "2026-10". */
export function monthOf(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return yearMonth;
  return `${MONTHS_LONG[m - 1]} ${y}`;
}

/** 9 -> "9h", 9.5 -> "9.5h", 9.25 -> "9.25h". */
export function hoursOf(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return `${rounded}h`;
}

const span = (start: string, end: string): string =>
  `${clockOf(start)}–${clockOf(end)}`;

/**
 * One reason as the end of a sentence that starts with the person's name:
 * "Sam Wu" + " is only available 07:00–21:00 that day."
 */
export function describeReason(
  reason: BlockReason,
  shift: Pick<UnassignedShift, 'start' | 'end'>,
): string {
  switch (reason.code) {
    case 'no_availability':
      return 'has no availability entered for this period.';
    case 'unavailable':
      if (reason.windows.length === 0) {
        return `isn't available on ${dayOf(shift.start)}.`;
      }
      return `is only available ${reason.windows
        .map((w) => span(w.start, w.end))
        .join(' and ')} that day.`;
    case 'role':
      return `is a ${roleName(reason.employee_role)}, and this shift needs a ${roleName(reason.shift_role)}.`;
    case 'overlap':
      return `is already working ${span(reason.other_start, reason.other_end)} that day.`;
    case 'daily':
      return `would work ${hoursOf(reason.hours_already + reason.shift_hours)} on ${dayOf(reason.date)}, over the ${hoursOf(reason.limit_hours)} daily limit.`;
    case 'monthly':
      return `would reach ${hoursOf(reason.hours_already + reason.shift_hours)} in ${monthOf(reason.month)}, over the ${hoursOf(reason.limit_hours)} monthly limit.`;
    case 'rest': {
      const before = reason.other_end <= shift.start;
      return before
        ? `would get only ${hoursOf(reason.rest_hours)} rest after finishing at ${clockOf(reason.other_end)} on ${dayOf(reason.other_end)} (your minimum is ${hoursOf(reason.limit_hours)}).`
        : `would get only ${hoursOf(reason.rest_hours)} rest before starting at ${clockOf(reason.other_start)} on ${dayOf(reason.other_start)} (your minimum is ${hoursOf(reason.limit_hours)}).`;
    }
    default:
      return 'is ruled out by a rule this screen does not know about.';
  }
}

/** A few words for a reason, for chips and summaries. */
export const REASON_LABEL: Record<BlockReasonCode, string> = {
  no_availability: 'No availability',
  unavailable: 'Not available',
  role: 'Role',
  overlap: 'Already working',
  daily: 'Daily limit',
  monthly: 'Monthly limit',
  rest: 'Rest period',
};

/**
 * The one-line answer to "why is this open?": the reasons that ruled people
 * out, most common first. "4 not available, 1 rest period".
 */
export function summariseShift(
  shift: UnassignedShift,
  context: 'solve' | 'roster' = 'solve',
): string {
  const counts = new Map<BlockReasonCode, number>();
  for (const b of shift.blockers ?? []) {
    const seen = new Set<BlockReasonCode>();
    for (const r of b.reasons) {
      if (seen.has(r.code)) continue;
      seen.add(r.code);
      counts.set(r.code, (counts.get(r.code) ?? 0) + 1);
    }
  }
  const free = (shift.unexplained ?? []).length;
  if (free > 0 && context === 'roster') {
    return `${free} ${free === 1 ? 'person' : 'people'} could take it`;
  }
  if (counts.size === 0) {
    return free > 0
      ? 'Someone could take it; run the scheduler again.'
      : 'Nobody on staff to consider.';
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([code, n]) => `${n} ${REASON_LABEL[code].toLowerCase()}`)
    .join(', ');
}

/** True when any reason depends on another shift in this run's roster. */
export const dependsOnRoster = (shift: UnassignedShift): boolean =>
  (shift.blockers ?? []).some((b) =>
    b.reasons.some((r) => r.source === 'roster'),
  );
