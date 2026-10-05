/**
 * The sky for each hour of the day. The colours themselves live in
 * `index.css` as `--hr-0` to `--hr-23`; this file only maps an hour to its
 * custom property so every drawing on the site reads the same ramp.
 */

/** Wraps any hour count (negative or past midnight) onto 0 to 23. */
export function hourOfDay(hours: number): number {
  return ((Math.floor(hours) % 24) + 24) % 24;
}

/** The CSS value for the flat colour of an hour: `var(--hr-6)` and so on. */
export function hourColourVar(hours: number): string {
  return `var(--hr-${hourOfDay(hours)})`;
}
