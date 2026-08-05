/**
 * Current UTC offset of an IANA timezone, in hours east of Greenwich
 * (Australia/Sydney is +10 in winter, +11 in daylight saving).
 *
 * Uses Intl rather than a fixed table so daylight saving is handled: a roster
 * generated in January and one generated in July for the same Sydney venue
 * need different offsets, and hardcoding either would shift every shift by an
 * hour for half the year.
 */
export function utcOffsetHoursFor(
  timeZone: string,
  at: Date = new Date(),
): number {
  try {
    // Format the same instant in UTC and in the target zone, then diff. Taking
    // the parts avoids any dependence on locale string layout.
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = dtf.formatToParts(at);
    const get = (type: Intl.DateTimeFormatPartTypes): number =>
      Number(parts.find((p) => p.type === type)?.value ?? '0');

    const asUtc = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour'),
      get('minute'),
      get('second'),
    );
    // Round rather than mutating `at`, so callers keep the date they passed.
    const diffMinutes = Math.round((asUtc - at.getTime()) / 60000);
    return diffMinutes / 60;
  } catch {
    // Unknown zone: treat as UTC rather than silently using the server's.
    return 0;
  }
}
