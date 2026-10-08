/**
 * The date range behind the receipts CSV export. The server accepts at most
 * this many days at a time (MAX_EXPORT_DAYS in publish-receipt.service.ts);
 * checking here saves a round trip that would only answer 400.
 */
export const MAX_EXPORT_DAYS = 366;

/** How many weeks the dialog offers by default, ending at the week on screen. */
export const DEFAULT_EXPORT_WEEKS = 12;

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Milliseconds for a "YYYY-MM-DD" date, or null if it is not a real date. */
function utcMillis(iso: string): number | null {
  if (!ISO_DATE.test(iso)) return null;
  const ms = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(ms)) return null;
  // Date.parse rolls 2026-02-30 forward; a real date round-trips unchanged.
  return new Date(ms).toISOString().slice(0, 10) === iso ? ms : null;
}

/** "YYYY-MM-DD" a number of days after (or before, if negative) another. */
export function addDaysIso(iso: string, days: number): string {
  const ms = utcMillis(iso);
  if (ms === null) return iso;
  return new Date(ms + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The default range: the weeks leading up to, and including, the week on
 * screen. `weekKey` is that week's Monday.
 */
export function defaultExportRange(weekKey: string): {
  from: string;
  to: string;
} {
  return {
    from: addDaysIso(weekKey, -7 * (DEFAULT_EXPORT_WEEKS - 1)),
    to: weekKey,
  };
}

/** Why a range cannot be exported, or null when it can. */
export function exportRangeError(from: string, to: string): string | null {
  const start = utcMillis(from);
  const end = utcMillis(to);
  if (start === null || end === null) return 'Choose both dates.';
  if (start > end) return 'The first date must not be after the last.';
  if ((end - start) / DAY_MS > MAX_EXPORT_DAYS) {
    return `Choose at most ${MAX_EXPORT_DAYS} days; export a longer period in parts.`;
  }
  return null;
}
