import {
  ANALYTICS_WEEK_CHOICES,
  type AnalyticsOverview,
  type CoverageCell,
  type StaffHours,
  type WeekPoint,
} from '../../../shared/types/analytics.types';
import {
  getActivityCounts,
  getReceiptViolations,
  getShiftsForAnalytics,
  type ActivityCounts,
  type AnalyticsShift,
  type ReceiptViolations,
} from '../data-access/analytics.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import { localDateParts } from '../utils/timezone';
import {
  addLocalDays,
  formatLocalDate,
  isoWeekday,
  mondayOf,
  venueInstant,
  venueTimeOfDay,
  venueToday,
} from '../utils/venue-time';
import { badRequest } from '../utils/errors';

const HOUR_MS = 3_600_000;
const HALF_HOUR_MS = 1_800_000;
const round1 = (n: number): number => Math.round(n * 10) / 10;
const ratio = (part: number, whole: number): number =>
  whole === 0 ? 0 : Math.round((part / whole) * 1000) / 1000;

export interface OverviewInput {
  shifts: ReadonlyArray<AnalyticsShift>;
  receipts: ReadonlyArray<ReceiptViolations>;
  activity: ActivityCounts;
  timezone: string;
  /** Venue-local Monday the range starts on, "2026-08-10". */
  from: string;
  weeks: number;
  maxMonthlyHours: number;
}

/**
 * The whole overview from rows already read. Pure: weeks, months and hours of
 * the day are the venue's, never the server's, so a week with a daylight
 * saving change or a shift past midnight lands where the venue would put it.
 * A shift counts in the week it starts, and its hours in full.
 */
export function buildOverview(input: OverviewInput): AnalyticsOverview {
  const { timezone } = input;
  const weekStarts: string[] = [];
  const first = input.from.split('-').map(Number);
  for (let i = 0; i < input.weeks; i += 1) {
    weekStarts.push(
      formatLocalDate(
        addLocalDays({ year: first[0], month: first[1], day: first[2] }, 7 * i),
      ),
    );
  }
  const weekly = new Map<
    string,
    { hours: number; assigned: number; open: number }
  >(weekStarts.map((w) => [w, { hours: 0, assigned: 0, open: 0 }]));
  const people = new Map<
    string,
    { name: string; hours: number; shifts: number; months: Map<string, number> }
  >();
  const cells = new Map<string, CoverageCell>();

  for (const s of input.shifts) {
    const start = new Date(s.start);
    const end = new Date(s.end);
    const hours = (end.getTime() - start.getTime()) / HOUR_MS;
    const parts = localDateParts(start, timezone);
    const week = formatLocalDate(mondayOf(parts));
    const bucket = weekly.get(week);
    if (!bucket) continue;
    bucket.hours += hours;
    if (s.employeeId) bucket.assigned += 1;
    else bucket.open += 1;

    if (s.employeeId) {
      const person = people.get(s.employeeId) ?? {
        name: s.name ?? 'Unknown',
        hours: 0,
        shifts: 0,
        months: new Map<string, number>(),
      };
      person.hours += hours;
      person.shifts += 1;
      const month = `${parts.year}-${parts.month}`;
      person.months.set(month, (person.months.get(month) ?? 0) + hours);
      people.set(s.employeeId, person);
    }

    // Staff-hours by weekday and hour, sampled at the middle of each half hour.
    for (let t = start.getTime(); t < end.getTime(); t += HALF_HOUR_MS) {
      const slice = Math.min(HALF_HOUR_MS, end.getTime() - t) / HOUR_MS;
      const at = new Date(t + Math.min(HALF_HOUR_MS, end.getTime() - t) / 2);
      const weekday = isoWeekday(localDateParts(at, timezone)) - 1;
      const hour = Number(venueTimeOfDay(at, timezone).slice(0, 2));
      const key = `${weekday}-${hour}`;
      const cell = cells.get(key) ?? {
        weekday,
        hour,
        assignedHours: 0,
        openHours: 0,
      };
      if (s.employeeId) cell.assignedHours += slice;
      else cell.openHours += slice;
      cells.set(key, cell);
    }
  }

  const weeklyPoints: WeekPoint[] = weekStarts.map((weekStart) => {
    const b = weekly.get(weekStart) as {
      hours: number;
      assigned: number;
      open: number;
    };
    return {
      weekStart,
      scheduledHours: round1(b.hours),
      assignedShifts: b.assigned,
      openShifts: b.open,
      fillRate: ratio(b.assigned, b.assigned + b.open),
    };
  });

  const staff: StaffHours[] = Array.from(people.entries())
    .map(([employeeId, p]) => {
      const peak = Math.max(0, ...Array.from(p.months.values()));
      return {
        employeeId,
        name: p.name,
        hours: round1(p.hours),
        shifts: p.shifts,
        peakMonthHours: round1(peak),
        nearMonthlyLimit: peak >= 0.9 * input.maxMonthlyHours,
      };
    })
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));

  const assignedShifts = weeklyPoints.reduce((n, w) => n + w.assignedShifts, 0);
  const openShifts = weeklyPoints.reduce((n, w) => n + w.openShifts, 0);

  const rules = { daily: 0, monthly: 0, rest: 0 };
  let withBreaches = 0;
  for (const receipt of input.receipts) {
    if (receipt.violations.length > 0) withBreaches += 1;
    for (const v of receipt.violations) rules[v.rule] += 1;
  }

  const lastDay = addLocalDays(
    { year: first[0], month: first[1], day: first[2] },
    7 * input.weeks - 1,
  );
  return {
    from: input.from,
    to: formatLocalDate(lastDay),
    weeks: input.weeks,
    timezone,
    maxMonthlyHours: input.maxMonthlyHours,
    totals: {
      scheduledHours: round1(
        weeklyPoints.reduce((n, w) => n + w.scheduledHours, 0),
      ),
      shifts: assignedShifts + openShifts,
      assignedShifts,
      openShifts,
      fillRate: ratio(assignedShifts, assignedShifts + openShifts),
      staffScheduled: staff.length,
    },
    weekly: weeklyPoints,
    staff,
    coverage: Array.from(cells.values()).map((c) => ({
      ...c,
      assignedHours: round1(c.assignedHours),
      openHours: round1(c.openHours),
    })),
    compliance: {
      publishes: input.receipts.length,
      publishesWithBreaches: withBreaches,
      breachesByRule: rules,
    },
    activity: input.activity,
  };
}

export class AnalyticsService {
  /** The overview for the last `weeks` venue weeks, ending with this one. */
  static async overview(
    companyId: string,
    weeksParam: unknown,
  ): Promise<AnalyticsOverview> {
    const weeks =
      weeksParam === undefined || weeksParam === '' ? 8 : Number(weeksParam);
    if (!(ANALYTICS_WEEK_CHOICES as readonly number[]).includes(weeks)) {
      throw badRequest(
        `weeks must be one of ${ANALYTICS_WEEK_CHOICES.join(', ')}`,
      );
    }
    const settings = await getCompanySettings(companyId);
    const today = venueToday(settings.timezone);
    const thisMonday = mondayOf(today);
    const firstMonday = addLocalDays(thisMonday, -7 * (weeks - 1));
    const from = venueInstant(settings.timezone, firstMonday);
    const to = venueInstant(settings.timezone, addLocalDays(thisMonday, 7));
    const [shifts, receipts, activity] = await Promise.all([
      getShiftsForAnalytics(companyId, from, to),
      getReceiptViolations(
        companyId,
        formatLocalDate(firstMonday),
        formatLocalDate(thisMonday),
      ),
      getActivityCounts(companyId, from, to),
    ]);
    return buildOverview({
      shifts,
      receipts,
      activity,
      timezone: settings.timezone,
      from: formatLocalDate(firstMonday),
      weeks,
      maxMonthlyHours: settings.maxMonthlyHours,
    });
  }
}
