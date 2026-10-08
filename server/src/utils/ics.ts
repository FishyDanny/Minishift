/**
 * iCalendar (RFC 5545) text for a person's own shifts (#5).
 *
 * Pure: no clock, no database, so the same input always gives the same bytes.
 * That matters, because the feed's ETag is a hash of this text and a calendar
 * app that polls every hour should get a 304, not the whole file, when
 * nothing changed.
 *
 * Times are written as UTC instants (`...Z`) and no VTIMEZONE is emitted, so
 * there is no daylight-saving table to get wrong: the calendar app shows each
 * shift at the right moment on the viewer's own clock, and the venue's
 * timezone is named only as a hint (X-WR-TIMEZONE).
 */

export interface FeedShift {
  /** Shift id, which makes the event's UID stable across polls. */
  id: number | string;
  start: Date | string;
  end: Date | string;
  /** `employee` or `team_leader`. Anything else is shown as written. */
  roleTag: string;
  location: string | null;
  /** When the shift was created, used as the event's DTSTAMP. */
  createdAt: Date | string;
}

export interface FeedCalendar {
  venueName: string;
  /** IANA name, for X-WR-TIMEZONE only. */
  timezone: string;
  /** Host part of each event's UID, for example `minishift.campsitestudios.net`. */
  uidDomain: string;
  /** Public origin of the app, for the link in each event. No trailing slash. */
  appUrl: string;
  shifts: ReadonlyArray<FeedShift>;
}

const CRLF = '\r\n';
/** RFC 5545 section 3.1: lines are folded at 75 octets. */
const MAX_LINE_OCTETS = 75;

/** TEXT values escape backslash, semicolon, comma and line breaks. */
export function icsEscape(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** `20261004T190000Z` for an instant. */
export function icsUtc(value: Date | string): string {
  return new Date(value)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Folds one content line at 75 octets, counting UTF-8 bytes, never splitting
 * a character. Each continuation line starts with one space, which counts
 * towards its 75.
 */
export function foldLine(line: string): string {
  if (Buffer.byteLength(line, 'utf8') <= MAX_LINE_OCTETS) return line;
  const pieces: string[] = [];
  let current = '';
  let octets = 0;
  for (const char of Array.from(line)) {
    const size = Buffer.byteLength(char, 'utf8');
    // The first line may use all 75 octets; continuations lose one to the
    // leading space.
    const limit = pieces.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
    if (octets + size > limit) {
      pieces.push(current);
      current = '';
      octets = 0;
    }
    current += char;
    octets += size;
  }
  pieces.push(current);
  return pieces.join(`${CRLF} `);
}

const roleLabel = (tag: string): string =>
  tag === 'team_leader'
    ? 'Team leader'
    : tag === 'employee'
      ? 'Team member'
      : tag;

function eventLines(shift: FeedShift, cal: FeedCalendar): string[] {
  const description = icsEscape(
    `Role: ${roleLabel(shift.roleTag)}\nOpen Minishift: ${cal.appUrl}/dashboard`,
  );
  const lines = [
    'BEGIN:VEVENT',
    `UID:shift-${shift.id}@${cal.uidDomain}`,
    `DTSTAMP:${icsUtc(shift.createdAt)}`,
    `DTSTART:${icsUtc(shift.start)}`,
    `DTEND:${icsUtc(shift.end)}`,
    `SUMMARY:${icsEscape(`Shift at ${cal.venueName}`)}`,
    `DESCRIPTION:${description}`,
  ];
  if (shift.location) lines.push(`LOCATION:${icsEscape(shift.location)}`);
  lines.push('STATUS:CONFIRMED', 'TRANSP:OPAQUE', 'END:VEVENT');
  return lines;
}

/**
 * The whole calendar, earliest shift first, every line folded and ended with
 * CRLF. It names the venue, the role and the times of the person's own
 * shifts. It never names another person.
 */
export function buildShiftCalendar(cal: FeedCalendar): string {
  const ordered = [...cal.shifts].sort(
    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
  );
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Minishift//Roster feed//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(`Minishift shifts - ${cal.venueName}`)}`,
    `X-WR-TIMEZONE:${cal.timezone}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    ...ordered.flatMap((shift) => eventLines(shift, cal)),
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}
