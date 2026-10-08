import type {
  PublishReceipt,
  ReceiptShift,
} from '../../../shared/types/receipt.types';
import type { RosterViolation } from '../../../shared/types/roster.types';
import { toCsv, type CsvCell } from '../utils/csv';
import { venueStamp } from '../utils/venue-time';

/**
 * The compliance export (#3 of docs/BETTER-ROSTER-DIFF.md): publish receipts
 * as one table a venue can hand an auditor, an insurer or its accountant.
 *
 * One row per shift per receipt, so a spreadsheet can filter and pivot it,
 * with the receipt's own facts (who published, when, the limits in force)
 * repeated on each row. A person's hours for the week and the breaches that
 * name them sit on each of their rows. It records the owner's own limits and
 * what the check found at the time; it is not an award check.
 */
export const RECEIPT_CSV_HEADER: ReadonlyArray<string> = [
  'Receipt ID',
  'Published at',
  'Published by',
  'Week start',
  'Week end',
  'Daily limit (h)',
  'Monthly limit (h)',
  'Rest limit (h)',
  'Breaches in receipt',
  'Shift start date',
  'Start',
  'End',
  'Role',
  'Staff member',
  'Shift hours',
  'Staff hours in week',
  'Breach rules',
  'Breach detail',
];

const roleLabel = (tag: string): string =>
  tag === 'team_leader' ? 'Team leader' : 'Team member';

/**
 * Breaches are recorded against a name and the receipt's shifts carry only a
 * name, so two staff who share one name both show the breach. That errs on
 * the side of showing a breach rather than hiding it.
 */
function violationsByName(
  violations: ReadonlyArray<RosterViolation>,
): Map<string, RosterViolation[]> {
  const byName = new Map<string, RosterViolation[]>();
  for (const v of violations) {
    const list = byName.get(v.employeeName) ?? [];
    list.push(v);
    byName.set(v.employeeName, list);
  }
  return byName;
}

function receiptRows(receipt: PublishReceipt): CsvCell[][] {
  const context: CsvCell[] = [
    receipt.id,
    venueStamp(receipt.publishedAt, receipt.timezone),
    receipt.publishedByName,
    receipt.weekStart,
    receipt.weekEnd,
    receipt.limits.maxDailyHours,
    receipt.limits.maxMonthlyHours,
    receipt.limits.minRestHours,
    receipt.violations.length,
  ];
  const hoursByName = new Map(
    receipt.hoursByPerson.map((p) => [p.employeeName, p.hours]),
  );
  const breaches = violationsByName(receipt.violations);

  const shiftColumns = (s: ReceiptShift): CsvCell[] => {
    const own = s.employeeName ? (breaches.get(s.employeeName) ?? []) : [];
    return [
      s.date,
      s.startTime,
      s.endTime,
      roleLabel(s.roleTag),
      s.employeeName ?? 'Open',
      s.hours,
      s.employeeName ? (hoursByName.get(s.employeeName) ?? null) : null,
      Array.from(new Set(own.map((v) => v.rule))).join('; '),
      own.map((v) => v.detail).join(' | '),
    ];
  };

  // A receipt with no shifts still appears, so it is not lost from the file.
  if (receipt.shifts.length === 0) {
    return [[...context, ...new Array<CsvCell>(9).fill(null)]];
  }
  return receipt.shifts.map((s) => [...context, ...shiftColumns(s)]);
}

/** Receipts, in the order given, as CSV text (no byte-order mark). */
export function receiptsCsv(receipts: ReadonlyArray<PublishReceipt>): string {
  return toCsv(RECEIPT_CSV_HEADER, receipts.flatMap(receiptRows));
}
