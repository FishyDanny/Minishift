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
