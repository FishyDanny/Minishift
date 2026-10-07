import {
  addLocalDays,
  formatLocalDate,
  isoWeekday,
  mondayOf,
  nextVenueMonday,
  parseLocalDate,
  venueInstant,
  venueMonthBounds,
  venueOffsetAtMonthStart,
  venueStamp,
  venueWeek,
} from '../../../src/utils/venue-time';

const SYD = 'Australia/Sydney';
const BNE = 'Australia/Brisbane';

describe('venueInstant', () => {
  it('uses AEST before the October change and AEDT after it', () => {
    // Sydney moves from +10 to +11 at 02:00 on Sunday 4 October 2026.
    expect(
      venueInstant(SYD, { year: 2026, month: 10, day: 1 }, 6).toISOString(),
    ).toBe('2026-09-30T20:00:00.000Z');
    expect(
      venueInstant(SYD, { year: 2026, month: 10, day: 5 }, 6).toISOString(),
    ).toBe('2026-10-04T19:00:00.000Z');
  });

  it('handles the April change back to standard time', () => {
    // Sydney returns to +10 at 03:00 on Sunday 5 April 2026.
    expect(
      venueInstant(SYD, { year: 2026, month: 4, day: 4 }, 6).toISOString(),
    ).toBe('2026-04-03T19:00:00.000Z');
    expect(
      venueInstant(SYD, { year: 2026, month: 4, day: 6 }, 6).toISOString(),
    ).toBe('2026-04-05T20:00:00.000Z');
  });

  it('leaves a zone without daylight saving on one offset', () => {
    expect(
      venueInstant(BNE, { year: 2026, month: 10, day: 5 }, 6).toISOString(),
    ).toBe('2026-10-04T20:00:00.000Z');
  });

  it('moves a wall time that does not exist to the hour after', () => {
    // 02:30 on 4 October 2026 is skipped in Sydney.
    const t = venueInstant(SYD, { year: 2026, month: 10, day: 4 }, 2, 30);
    expect(t.toISOString()).toBe('2026-10-03T16:30:00.000Z');
  });
});

describe('venueMonthBounds', () => {
  it('starts October at +10 and ends it at +11 in Sydney', () => {
    const { start, end } = venueMonthBounds(SYD, 2026, 10);
    expect(start.toISOString()).toBe('2026-09-30T14:00:00.000Z');
    expect(end.toISOString()).toBe('2026-10-31T13:00:00.000Z');
    expect(venueOffsetAtMonthStart(SYD, 2026, 10)).toBe(10);
    expect(venueOffsetAtMonthStart(SYD, 2026, 11)).toBe(11);
  });

  it('rolls December into January', () => {
    const { end } = venueMonthBounds(SYD, 2026, 12);
    expect(end.toISOString()).toBe('2026-12-31T13:00:00.000Z');
  });
});

describe('local calendar helpers', () => {
  it('finds next Monday on the venue clock', () => {
    // Tuesday 29 Sep 2026, 09:00 in Sydney.
    const tue = new Date('2026-09-28T23:00:00.000Z');
    expect(formatLocalDate(nextVenueMonday(SYD, tue))).toBe('2026-10-05');
    // Sunday 4 Oct 2026, 20:00 in Sydney: next week starts tomorrow.
    const sun = new Date('2026-10-04T09:00:00.000Z');
    expect(formatLocalDate(nextVenueMonday(SYD, sun))).toBe('2026-10-05');
    // Monday 5 Oct 2026, 08:00 in Sydney: this week has started.
    const mon = new Date('2026-10-04T21:00:00.000Z');
    expect(formatLocalDate(nextVenueMonday(SYD, mon))).toBe('2026-10-12');
  });

  it('reads the venue date, not the UTC date', () => {
    // 23:30 UTC Sunday 4 Oct is 10:30 Monday 5 Oct in Sydney.
    const lateUtc = new Date('2026-10-04T23:30:00.000Z');
    expect(formatLocalDate(nextVenueMonday(SYD, lateUtc))).toBe('2026-10-12');
  });

  it('does date arithmetic across months', () => {
    expect(
      formatLocalDate(addLocalDays({ year: 2026, month: 9, day: 28 }, 7)),
    ).toBe('2026-10-05');
    expect(isoWeekday({ year: 2026, month: 10, day: 5 })).toBe(1);
    expect(isoWeekday({ year: 2026, month: 10, day: 11 })).toBe(7);
    expect(formatLocalDate(mondayOf({ year: 2026, month: 10, day: 11 }))).toBe(
      '2026-10-05',
    );
  });

  it('parses only real dates', () => {
    expect(parseLocalDate('2026-10-05')).toEqual({
      year: 2026,
      month: 10,
      day: 5,
    });
    expect(parseLocalDate('2026-02-30')).toBeNull();
    expect(parseLocalDate('5/10/2026')).toBeNull();
  });
});

describe('venueWeek (#129)', () => {
  it('ends the spring-forward week at Sunday midnight, not in Monday', () => {
    // Mon 28 Sep 00:00 AEST to Mon 5 Oct 00:00 AEDT is 167 hours.
    const week = venueWeek(new Date('2026-09-27T14:00:00.000Z'), SYD);
    expect(week.start.toISOString()).toBe('2026-09-27T14:00:00.000Z');
    expect(week.end.toISOString()).toBe('2026-10-04T12:59:59.999Z');
  });

  it('keeps the last hour of Sunday in the fall-back week', () => {
    // Mon 30 Mar 00:00 AEDT to Mon 6 Apr 00:00 AEST is 169 hours.
    const week = venueWeek(new Date('2026-03-29T13:00:00.000Z'), SYD);
    expect(week.end.toISOString()).toBe('2026-04-05T13:59:59.999Z');
    // 23:30 on Sunday 5 April, AEST.
    expect(new Date('2026-04-05T13:30:00.000Z') <= week.end).toBe(true);
  });

  it('snaps a start that is not local midnight to the start of its local day', () => {
    // 02:00 on Monday in Sydney, e.g. Monday midnight in a Perth browser.
    const week = venueWeek(new Date('2026-10-04T15:00:00.000Z'), SYD);
    expect(week.start.toISOString()).toBe('2026-10-04T13:00:00.000Z');
  });

  it('is exactly seven days where there is no daylight saving', () => {
    const week = venueWeek(new Date('2026-09-27T14:00:00.000Z'), BNE);
    expect(week.end.getTime() - week.start.getTime()).toBe(
      7 * 24 * 3_600_000 - 1,
    );
  });
});

describe('venueStamp', () => {
  it('writes date, time and the offset in force on that date', () => {
    // 21:15 UTC on 4 October is 08:15 on the 5th in Sydney, after the change.
    expect(venueStamp('2026-10-04T21:15:00.000Z', SYD)).toBe(
      '2026-10-05 08:15 GMT+11',
    );
    // The same wall time in July is on standard time.
    expect(venueStamp('2026-07-04T21:15:00.000Z', SYD)).toBe(
      '2026-07-05 07:15 GMT+10',
    );
  });

  it('writes just after midnight as 00:05, not 24:05', () => {
    // 13:05 UTC on 4 October is five past midnight on the 5th in Sydney. A
    // 24-hour clock that counts midnight as 24 would write "2026-10-05 24:05".
    expect(venueStamp('2026-10-04T13:05:00.000Z', SYD)).toBe(
      '2026-10-05 00:05 GMT+11',
    );
  });

  it('switches offset at the exact instant daylight saving starts', () => {
    // Sydney clocks go from 02:00 to 03:00 on 4 October 2026, which is 16:00
    // UTC on the 3rd. One minute before is still +10, the minute itself +11.
    expect(venueStamp('2026-10-03T15:59:00.000Z', SYD)).toBe(
      '2026-10-04 01:59 GMT+10',
    );
    expect(venueStamp('2026-10-03T16:00:00.000Z', SYD)).toBe(
      '2026-10-04 03:00 GMT+11',
    );
  });

  it('falls back to UTC for a zone it does not know', () => {
    // How ICU spells a zero offset differs between Node versions ("GMT" or
    // "GMT+0"), so only the wall time is pinned.
    expect(
      venueStamp(new Date('2026-10-04T21:15:00.000Z'), 'Nowhere/Land'),
    ).toMatch(/^2026-10-04 21:15 GMT/);
  });
});
