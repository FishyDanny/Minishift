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
  listReceiptsForExport,
} from '../data-access/publish-receipt.repository';
import {
  addLocalDays,
  formatLocalDate,
  parseLocalDate,
  venueDateOf,
  venueTimeOfDay,
} from '../utils/venue-time';
import { badRequest, notFound } from '../utils/errors';
import { receiptsCsv } from './receipt-csv.service';

/** The longest span of weeks one export may cover, in days. */
export const MAX_EXPORT_DAYS = 366;

/** The most receipts one export may hold, a guard on memory and file size. */
export const MAX_EXPORT_RECEIPTS = 500;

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

  /**
   * Receipts for weeks starting between two local dates, as CSV (#3). The
   * range is capped so one request cannot read a venue's whole history into
   * memory; a venue with more narrows the dates.
   */
  static async exportCsv(
    companyId: string,
    from: string,
    to: string,
  ): Promise<{
    csv: string;
    receiptCount: number;
    filename: string;
    from: string;
    to: string;
  }> {
    const start = parseLocalDate(from);
    const end = parseLocalDate(to);
    if (!start || !end) {
      throw badRequest('from and to must be dates like 2026-10-05');
    }
    // parseLocalDate trims before it matches, so " 2026-10-05\r\n" is a valid
    // date. Rebuild both from the parsed parts and use only these from here
    // on: the comparisons, the query, the filename and the caller's log. The
    // raw strings would let padding past the range checks and put a line
    // break into the Content-Disposition header.
    const fromIso = formatLocalDate(start);
    const toIso = formatLocalDate(end);
    if (fromIso > toIso) throw badRequest('from must not be after to');
    if (formatLocalDate(addLocalDays(start, MAX_EXPORT_DAYS)) < toIso) {
      throw badRequest(
        `Choose at most ${MAX_EXPORT_DAYS} days at a time; export a longer period in parts.`,
      );
    }
    const receipts = await listReceiptsForExport(
      companyId,
      fromIso,
      toIso,
      MAX_EXPORT_RECEIPTS + 1,
    );
    if (receipts.length > MAX_EXPORT_RECEIPTS) {
      throw badRequest(
        `More than ${MAX_EXPORT_RECEIPTS} receipts in that period; choose fewer weeks.`,
      );
    }
    return {
      csv: receiptsCsv(receipts),
      receiptCount: receipts.length,
      filename: `publish-receipts-${fromIso}-to-${toIso}.csv`,
      from: fromIso,
      to: toIso,
    };
  }
}
