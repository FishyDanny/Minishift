/**
 * CSV writing shared by every export (policy acknowledgements, publish
 * receipts, the audit trail, timecards).
 *
 * Lines end in CRLF, as RFC 4180 asks. Spreadsheets are the usual reader, so
 * a cell that starts like a formula is written as text (CSV injection): a
 * staff member whose name is `=HYPERLINK(...)` must not run in a manager's
 * Excel.
 */

/** A byte-order mark, so Excel reads accented names in a UTF-8 file. */
export const UTF8_BOM = String.fromCharCode(0xfeff);

export type CsvCell = string | number | null;

/**
 * One cell. Quoted when it holds a comma, quote or line break. Text that
 * starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading
 * apostrophe so a spreadsheet shows it rather than evaluating it. Numbers are
 * numbers, not text, so a negative one is left alone.
 */
export function csvCell(value: CsvCell): string {
  if (value === null) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** One line, without its line ending. */
export function csvLine(cells: ReadonlyArray<CsvCell>): string {
  return cells.map(csvCell).join(',');
}

/** A header and its rows, every line ending in CRLF. */
export function toCsv(
  header: ReadonlyArray<string>,
  rows: ReadonlyArray<ReadonlyArray<CsvCell>>,
): string {
  return [header, ...rows].map(csvLine).join('\r\n') + '\r\n';
}
