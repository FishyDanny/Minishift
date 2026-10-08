import type { CoverageCell } from '@shared/types/analytics.types';
import type {
  CoverageLevel,
  CoverageRow,
} from '../components/ui/CoverageHeatmap';

/** Staff-hours as a 0 to 4 shade, relative to the busiest cell. */
export function coverageLevel(value: number, max: number): CoverageLevel {
  if (value <= 0 || max <= 0) return 0;
  return Math.min(
    4,
    Math.max(1, Math.ceil((value / max) * 4)),
  ) as CoverageLevel;
}

/**
 * Rows for the heatmap: one per venue hour from the first to the last hour
 * that has any cover, each with a shade per weekday (Monday first).
 */
export function coverageRows(
  cells: ReadonlyArray<CoverageCell>,
): CoverageRow[] {
  const covered = cells.filter((c) => c.assignedHours > 0);
  if (covered.length === 0) return [];
  const max = Math.max(...covered.map((c) => c.assignedHours));
  const first = Math.min(...covered.map((c) => c.hour));
  const last = Math.max(...covered.map((c) => c.hour));
  const rows: CoverageRow[] = [];
  for (let hour = first; hour <= last; hour += 1) {
    rows.push({
      hour: String(hour).padStart(2, '0'),
      days: Array.from({ length: 7 }, (_v, weekday) => {
        const cell = covered.find(
          (c) => c.weekday === weekday && c.hour === hour,
        );
        return coverageLevel(cell?.assignedHours ?? 0, max);
      }),
    });
  }
  return rows;
}

export const percent = (ratio: number): string => `${Math.round(ratio * 100)}%`;
