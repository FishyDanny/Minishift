import {
  getCompanyShiftsBetween,
  getCompanyRostersBetween,
  insertShiftInRoster,
} from '../data-access/roster-week.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import {
  addLocalDays,
  formatLocalDate,
  parseLocalDate,
  parseTimeOfDay,
  venueDateOf,
  venueInstant,
  venueTimeOfDay,
} from '../utils/venue-time';
import { badRequest } from '../utils/errors';
import { userActor } from '../utils/audit-actor';
import { AuditService } from './audit.service';
import type {
  CreateRosterShiftRequest,
  RosterWeek,
} from '../../../shared/types/roster-week.types';

/** The widest range the page asks for: its month view. */
export const MAX_RANGE_DAYS = 42;

const ROLE_TAGS = ['employee', 'team_leader'] as const;

export interface DateRange {
  from: string;
  days: number;
}

/** Validate ?from=YYYY-MM-DD&days=N from a query string. */
export function parseRange(fromInput: unknown, daysInput: unknown): DateRange {
  if (typeof fromInput !== 'string' || !parseLocalDate(fromInput)) {
    throw badRequest('from must be a date like 2026-10-05');
  }
  const days =
    daysInput === undefined || daysInput === '' ? 7 : Number(daysInput);
  if (!Number.isInteger(days) || days < 1 || days > MAX_RANGE_DAYS) {
    throw badRequest(`days must be a whole number from 1 to ${MAX_RANGE_DAYS}`);
  }
  return { from: fromInput, days };
}

/**
 * The instants bounding a run of local dates: from local midnight on the
 * first day to local midnight after the last, each with its own offset.
 */
export function rangeInstants(
  timeZone: string,
  range: DateRange,
): { start: Date; end: Date; lastDate: string } {
  const first = parseLocalDate(range.from);
  if (!first) throw badRequest('Invalid from date');
  const afterLast = addLocalDays(first, range.days);
  return {
    start: venueInstant(timeZone, first),
    end: venueInstant(timeZone, afterLast),
    lastDate: formatLocalDate(addLocalDays(first, range.days - 1)),
  };
}

export class RosterWeekService {
  static async getRange(
    companyId: string,
    range: DateRange,
  ): Promise<RosterWeek> {
    const { timezone } = await getCompanySettings(companyId);
    const { start, end, lastDate } = rangeInstants(timezone, range);

    const [shiftRows, rosterRows] = await Promise.all([
      getCompanyShiftsBetween(
        companyId,
        start.toISOString(),
        end.toISOString(),
      ),
      getCompanyRostersBetween(companyId, range.from, lastDate),
    ]);

    return {
      timezone,
      from: range.from,
      to: lastDate,
      shifts: shiftRows.map((r) => ({
        id: Number(r.id),
        date: venueDateOf(r.time_start, timezone),
        startTime: venueTimeOfDay(r.time_start, timezone),
        endTime: venueTimeOfDay(r.time_end, timezone),
        start: new Date(r.time_start).toISOString(),
        end: new Date(r.time_end).toISOString(),
        roleTag: r.role_tag,
        employeeId: r.employee_id,
        employeeName:
          r.employee_id && r.first_name
            ? `${r.first_name} ${r.last_name ?? ''}`.trim()
            : null,
        rosterId: r.roster_id === null ? null : Number(r.roster_id),
        isOvernight: Boolean(r.is_overnight),
        location: r.location,
        createdBy: r.created_by,
      })),
      rosters: rosterRows.map((r) => ({
        id: Number(r.id),
        date: r.date,
        publishedAt: r.published_at
          ? new Date(r.published_at).toISOString()
          : null,
      })),
    };
  }

  /**
   * Create an open shift from what the manager typed: a venue-local date and
   * wall-clock times. The instants are worked out here, with the offset for
   * that date, rather than in the browser.
   */
  static async createShift(
    companyId: string,
    userId: string,
    body: Partial<CreateRosterShiftRequest>,
  ): Promise<{ id: number; rosterId: number }> {
    const date =
      typeof body.date === 'string' ? parseLocalDate(body.date) : null;
    if (!date) throw badRequest('date must be a date like 2026-10-05');
    const startTod =
      typeof body.startTime === 'string'
        ? parseTimeOfDay(body.startTime)
        : null;
    const endTod =
      typeof body.endTime === 'string' ? parseTimeOfDay(body.endTime) : null;
    if (!startTod || !endTod) {
      throw badRequest('startTime and endTime must be times like 06:00');
    }
    const roleTag = body.roleTag ?? 'employee';
    if (!(ROLE_TAGS as readonly string[]).includes(roleTag)) {
      throw badRequest('roleTag must be employee or team_leader');
    }

    const { timezone, maxDailyHours } = await getCompanySettings(companyId);
    const start = venueInstant(timezone, date, startTod.hour, startTod.minute);
    const endsNextDay =
      endTod.hour * 60 + endTod.minute <= startTod.hour * 60 + startTod.minute;
    const endDate = endsNextDay ? addLocalDays(date, 1) : date;
    const end = venueInstant(timezone, endDate, endTod.hour, endTod.minute);

    const hours = (end.getTime() - start.getTime()) / 3_600_000;
    if (hours <= 0) throw badRequest('The shift must end after it starts');
    if (hours > maxDailyHours) {
      throw badRequest(
        `This shift is ${Math.round(hours * 10) / 10} hours, longer than your ${maxDailyHours}-hour daily limit. Change the limit in Settings or shorten the shift.`,
      );
    }

    const created = await insertShiftInRoster({
      companyId,
      createdBy: userId,
      date: formatLocalDate(date),
      start,
      end,
      roleTag,
      isOvernight: endsNextDay,
    });
    await AuditService.record({
      companyId,
      type: 'shift.created',
      actor: userActor(userId),
      shiftId: created.id,
      rosterId: created.rosterId,
      detail: {
        start: start.toISOString(),
        end: end.toISOString(),
        roleTag,
        employeeId: null,
        source: 'roster page',
      },
    });
    return created;
  }
}
