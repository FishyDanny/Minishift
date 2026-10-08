import {
  buildShiftCalendar,
  foldLine,
  icsEscape,
  icsUtc,
  type FeedCalendar,
  type FeedShift,
} from '../../../src/utils/ics';

const shift = (over: Partial<FeedShift> = {}): FeedShift => ({
  id: 41,
  // 06:00 to 14:00 on Monday 5 October 2026 in Sydney, which is on
  // daylight saving (UTC+11) from the 4th.
  start: '2026-10-04T19:00:00.000Z',
  end: '2026-10-05T03:00:00.000Z',
  roleTag: 'employee',
  location: null,
  createdAt: '2026-09-28T01:30:00.000Z',
  ...over,
});

const calendar = (over: Partial<FeedCalendar> = {}): FeedCalendar => ({
  venueName: 'Laneway Cafe',
  timezone: 'Australia/Sydney',
  uidDomain: 'minishift.example.test',
  appUrl: 'https://minishift.example.test',
  shifts: [shift()],
  ...over,
});

/** Undo folding: a line break followed by one space is not a break. */
const unfold = (text: string): string => text.replace(/\r\n /g, '');

describe('icsEscape', () => {
  it('escapes backslash, semicolon, comma and line breaks', () => {
    expect(icsEscape('a\\b;c,d\ne\r\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf');
  });

  it('leaves colons and plain text alone', () => {
    expect(icsEscape('Role: Team member')).toBe('Role: Team member');
  });
});

describe('icsUtc', () => {
  it('writes an instant as basic-format UTC with no separators', () => {
    expect(icsUtc('2026-10-04T19:00:00.000Z')).toBe('20261004T190000Z');
    expect(icsUtc(new Date('2026-01-01T00:00:05.123Z'))).toBe(
      '20260101T000005Z',
    );
  });
});

describe('foldLine', () => {
  it('leaves a short line alone', () => {
    expect(foldLine('SUMMARY:Shift')).toBe('SUMMARY:Shift');
  });

  it('keeps every physical line to 75 octets and loses nothing', () => {
    const line = `DESCRIPTION:${'word '.repeat(60)}`;
    const folded = foldLine(line);
    for (const physical of folded.split('\r\n')) {
      expect(Buffer.byteLength(physical, 'utf8')).toBeLessThanOrEqual(75);
    }
    expect(unfold(folded)).toBe(line);
    expect(folded).toContain('\r\n ');
  });

  it('never splits a multi-byte character', () => {
    const line = `SUMMARY:${'café '.repeat(40)}${'日本'.repeat(30)}`;
    const folded = foldLine(line);
    for (const physical of folded.split('\r\n')) {
      expect(Buffer.byteLength(physical, 'utf8')).toBeLessThanOrEqual(75);
      // A split character would leave a lone surrogate or a replacement mark.
      expect(physical).not.toMatch(/�/);
    }
    expect(unfold(folded)).toBe(line);
  });
});

describe('buildShiftCalendar', () => {
  it('writes a complete calendar for one shift, with CRLF line ends', () => {
    expect(buildShiftCalendar(calendar())).toBe(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Minishift//Roster feed//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'X-WR-CALNAME:Minishift shifts - Laneway Cafe',
        'X-WR-TIMEZONE:Australia/Sydney',
        'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
        'X-PUBLISHED-TTL:PT1H',
        'BEGIN:VEVENT',
        'UID:shift-41@minishift.example.test',
        'DTSTAMP:20260928T013000Z',
        'DTSTART:20261004T190000Z',
        'DTEND:20261005T030000Z',
        'SUMMARY:Shift at Laneway Cafe',
        'DESCRIPTION:Role: Team member\\nOpen Minishift: https://minishift.example.te',
        ' st/dashboard',
        'STATUS:CONFIRMED',
        'TRANSP:OPAQUE',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n'),
    );
  });

  it('is a valid empty calendar when there are no shifts', () => {
    const text = buildShiftCalendar(calendar({ shifts: [] }));
    expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(text).not.toContain('VEVENT');
  });

  it('lists shifts earliest first, whatever order they arrive in', () => {
    const text = buildShiftCalendar(
      calendar({
        shifts: [
          shift({ id: 2, start: '2026-10-06T19:00:00.000Z' }),
          shift({ id: 1, start: '2026-10-04T19:00:00.000Z' }),
          shift({ id: 3, start: '2026-10-05T19:00:00.000Z' }),
        ],
      }),
    );
    const uids = Array.from(text.matchAll(/UID:shift-(\d+)@/g)).map(
      (m) => m[1],
    );
    expect(uids).toEqual(['1', '3', '2']);
  });

  it('writes a shift that crosses midnight and a daylight saving change as UTC instants', () => {
    // 22:00 Saturday 3 October to 06:00 Sunday 4 October in Sydney spans the
    // change at 02:00 (AEST to AEDT): 22:00 AEST is 12:00Z, 06:00 AEDT is 19:00Z
    // the day before, so the shift is 7 elapsed hours, not 8.
    const text = buildShiftCalendar(
      calendar({
        shifts: [
          shift({
            start: '2026-10-03T12:00:00.000Z',
            end: '2026-10-03T19:00:00.000Z',
          }),
        ],
      }),
    );
    expect(text).toContain('DTSTART:20261003T120000Z');
    expect(text).toContain('DTEND:20261003T190000Z');
    expect(text).not.toContain('VTIMEZONE');
    expect(text).not.toContain('TZID');
  });

  it('shows a team leader shift as one, and an unknown role as written', () => {
    const text = buildShiftCalendar(
      calendar({
        shifts: [
          shift({ id: 1, roleTag: 'team_leader' }),
          shift({ id: 2, roleTag: 'barista' }),
        ],
      }),
    );
    const flat = unfold(text);
    expect(flat).toContain('Role: Team leader');
    expect(flat).toContain('Role: barista');
  });

  it('includes a location only when the shift has one, escaped', () => {
    const text = buildShiftCalendar(
      calendar({
        shifts: [
          shift({ id: 1, location: 'Shop 2, 10 Lane St; rear door' }),
          shift({ id: 2, location: null }),
        ],
      }),
    );
    expect(text).toContain('LOCATION:Shop 2\\, 10 Lane St\\; rear door');
    expect(text.match(/LOCATION:/g)).toHaveLength(1);
  });

  it('escapes the venue name in every field it appears in', () => {
    const text = buildShiftCalendar(
      calendar({ venueName: 'Smith, Jones; & Co\nBar' }),
    );
    const flat = unfold(text);
    expect(flat).toContain('SUMMARY:Shift at Smith\\, Jones\\; & Co\\nBar');
    expect(flat).toContain(
      'X-WR-CALNAME:Minishift shifts - Smith\\, Jones\\; & Co\\nBar',
    );
  });

  it('cannot be made to inject a property through the venue name', () => {
    const text = buildShiftCalendar(
      calendar({ venueName: 'Evil\r\nATTENDEE:mailto:x@example.test' }),
    );
    expect(text).not.toMatch(/^ATTENDEE:/m);
  });

  it('keeps every physical line within 75 octets', () => {
    const text = buildShiftCalendar(
      calendar({ venueName: 'A very long venue name '.repeat(10) }),
    );
    for (const physical of text.split('\r\n')) {
      expect(Buffer.byteLength(physical, 'utf8')).toBeLessThanOrEqual(75);
    }
  });

  it('gives the same bytes for the same input, so its hash can be an ETag', () => {
    expect(buildShiftCalendar(calendar())).toBe(buildShiftCalendar(calendar()));
  });

  it('names the venue, the role and the times, and no person', () => {
    const text = unfold(buildShiftCalendar(calendar()));
    expect(text).not.toMatch(/ATTENDEE|ORGANIZER|CONTACT/);
    expect(text).not.toMatch(/@(?!minishift\.example\.test)/);
  });
});
