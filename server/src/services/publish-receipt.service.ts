import type { Shift } from '../../../shared/types/shift.types';
import type {
  ReceiptPersonHours,
  ReceiptShift,
} from '../../../shared/types/receipt.types';
import type { RosterPublishPreview } from '../../../shared/types/roster.types';
import type { ComplianceLimits } from '../../../shared/types/settings.types';
import {
  getReceipt,
  insertReceipt,
  listReceipts,
} from '../data-access/publish-receipt.repository';
import { venueDateOf, venueTimeOfDay } from '../utils/venue-time';
import { notFound } from '../utils/errors';

const round2 = (n: number): number => Math.round(n * 100) / 100;

const hoursBetween = (start: Date | string, end: Date | string): number =>
  (new Date(end).getTime() - new Date(start).getTime()) / 3_600_000;

const nameOf = (s: Shift): string | null =>
  s.employee_id && s.employee
    ? `${s.employee.first_name} ${s.employee.last_name}`.trim()
    : null;

/**
 * The shift list and hours per person for a receipt, on the venue's clock.
 * Pure, so the snapshot a receipt stores can be tested without a database.
 */
export function snapshotShifts(
  shifts: Shift[],
  timeZone: string,
): { shifts: ReceiptShift[]; hoursByPerson: ReceiptPersonHours[] } {
  const list: ReceiptShift[] = shifts.map((s) => ({
    date: venueDateOf(s.time_start, timeZone),
    startTime: venueTimeOfDay(s.time_start, timeZone),
    endTime: venueTimeOfDay(s.time_end, timeZone),
    roleTag: s.role_tag,
    employeeName: nameOf(s),
    hours: round2(hoursBetween(s.time_start, s.time_end)),
  }));

  const perPerson = new Map<string, ReceiptPersonHours>();
  for (const s of list) {
    if (!s.employeeName) continue;
    const entry = perPerson.get(s.employeeName) ?? {
      employeeName: s.employeeName,
      hours: 0,
      shifts: 0,
    };
    entry.hours = round2(entry.hours + s.hours);
    entry.shifts += 1;
    perPerson.set(s.employeeName, entry);
  }

  return {
    shifts: list.sort((a, b) =>
      `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`),
    ),
    hoursByPerson: Array.from(perPerson.values()).sort(
      (a, b) =>
        b.hours - a.hours || a.employeeName.localeCompare(b.employeeName),
    ),
  };
}

export class PublishReceiptService {
  /** Save what was just published. Returns the receipt id. */
  static async record(input: {
    companyId: string;
    publishedBy: string;
    weekStart: Date;
    weekEnd: Date;
    timezone: string;
    limits: ComplianceLimits;
    preview: RosterPublishPreview;
    shifts: Shift[];
  }): Promise<number> {
    const snapshot = snapshotShifts(input.shifts, input.timezone);
    return insertReceipt({
      companyId: input.companyId,
      publishedBy: input.publishedBy,
      weekStart: venueDateOf(input.weekStart, input.timezone),
      weekEnd: venueDateOf(input.weekEnd, input.timezone),
      timezone: input.timezone,
      limits: {
        maxDailyHours: input.limits.maxDailyHours,
        maxMonthlyHours: input.limits.maxMonthlyHours,
        minRestHours: input.limits.minRestHours,
      },
      totals: {
        totalShifts: input.preview.totalShifts,
        assignedShifts: input.preview.assignedShifts,
        unassignedShifts: input.preview.unassignedShifts,
        totalHours: input.preview.totalHours,
        staffCount: input.preview.staffCount,
      },
      violations: input.preview.violations,
      shifts: snapshot.shifts,
      hoursByPerson: snapshot.hoursByPerson,
    });
  }

  static list(companyId: string, fromDate: string, toDate: string) {
    return listReceipts(companyId, fromDate, toDate);
  }

  static async get(companyId: string, id: number) {
    const receipt = await getReceipt(companyId, id);
    if (!receipt) throw notFound('No such receipt for this venue');
    return receipt;
  }
}
