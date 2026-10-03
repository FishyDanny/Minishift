import { generateRepeats } from '../../../../src/services/availability.service';
import { RepeatOptions } from '../../../../../shared/types/availability.types';
import { venueDateOf, venueTimeOfDay } from '../../../../src/utils/venue-time';

/**
 * Repeated availability across the Sydney daylight-saving changes.
 *
 * AEDT (+11) starts at 02:00 on the first Sunday of October and AEST (+10)
 * comes back at 03:00 on the first Sunday of April. A repeat expanded in UTC
 * days moved every occurrence after a change by an hour on the venue's clock:
 * a daily 06:00 start became 07:00 in October and 05:00 in April. The
 * expansion now steps in venue-local days, so every occurrence keeps the
 * parent's wall-clock times.
 */

const SYD = 'Australia/Sydney';

/** The first Sunday of a month, as a day of the month. */
function firstSunday(year: number, month: number): number {
  const dow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return 1 + ((7 - dow) % 7);
}

interface Occurrence {
  start: string;
  end: string;
  parent_id: string;
}

/** Parse the stored "2026-10-03 19:00:00+00" form; fails loudly if it cannot. */
function at(value: string): Date {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`Unparseable: ${value}`);
  return d;
}

const clock = (occ: Occurrence) => ({
  date: venueDateOf(at(occ.start), SYD),
  start: venueTimeOfDay(at(occ.start), SYD),
  end: venueTimeOfDay(at(occ.end), SYD),
});

const instant = (value: string) => at(value).toISOString();

describe('generateRepeats across the AEST/AEDT changes', () => {
  it('uses the right change dates (first Sunday of October and of April)', () => {
    expect(firstSunday(2026, 10)).toBe(4);
    expect(firstSunday(2026, 4)).toBe(5);
    expect(firstSunday(2027, 10)).toBe(3);
    expect(firstSunday(2027, 4)).toBe(4);
  });

  it('keeps a daily 06:00-14:00 window at 06:00 after AEDT starts (Sun 4 Oct 2026)', () => {
    // Thu 1 Oct 2026, 06:00-14:00 AEST (+10).
    const out = generateRepeats(
      'p1',
      '2026-09-30T20:00:00.000Z',
      '2026-10-01T04:00:00.000Z',
      RepeatOptions.Daily,
      '2026-10-07T12:00:00.000Z', // 23:00 Wed 7 Oct AEDT
      SYD,
    );

    expect(out.map(clock)).toEqual([
      { date: '2026-10-02', start: '06:00', end: '14:00' },
      { date: '2026-10-03', start: '06:00', end: '14:00' },
      { date: '2026-10-04', start: '06:00', end: '14:00' },
      { date: '2026-10-05', start: '06:00', end: '14:00' },
      { date: '2026-10-06', start: '06:00', end: '14:00' },
      { date: '2026-10-07', start: '06:00', end: '14:00' },
    ]);
    // The change morning itself: 06:00 AEDT is 19:00 UTC the day before.
    expect(instant(out[2].start)).toBe('2026-10-03T19:00:00.000Z');
    expect(out.every((o) => o.parent_id === 'p1')).toBe(true);
  });

  it('keeps a weekly 06:00 window at 06:00 after AEST returns (Sun 5 Apr 2026)', () => {
    // Fri 3 Apr 2026, 06:00-14:00 AEDT (+11).
    const out = generateRepeats(
      'p2',
      '2026-04-02T19:00:00.000Z',
      '2026-04-03T03:00:00.000Z',
      RepeatOptions.Weekly,
      '2026-04-17T13:00:00.000Z', // 23:00 Fri 17 Apr AEST
      SYD,
    );

    expect(out.map(clock)).toEqual([
      { date: '2026-04-10', start: '06:00', end: '14:00' },
      { date: '2026-04-17', start: '06:00', end: '14:00' },
    ]);
    // 06:00 AEST is 20:00 UTC the day before.
    expect(instant(out[0].start)).toBe('2026-04-09T20:00:00.000Z');
  });

  it('keeps a fortnightly window on its wall clock across the October 2027 change', () => {
    // Mon 27 Sep 2027, 09:00-17:00 AEST.
    const out = generateRepeats(
      'p3',
      '2027-09-26T23:00:00.000Z',
      '2027-09-27T07:00:00.000Z',
      RepeatOptions.Fortnightly,
      '2027-10-12T12:00:00.000Z',
      SYD,
    );

    expect(out.map(clock)).toEqual([
      { date: '2027-10-11', start: '09:00', end: '17:00' },
    ]);
    expect(instant(out[0].start)).toBe('2027-10-10T22:00:00.000Z');
  });

  it('keeps a monthly window on its wall clock across the April 2027 change', () => {
    // Mon 15 Mar 2027, 06:00-14:00 AEDT.
    const out = generateRepeats(
      'p4',
      '2027-03-14T19:00:00.000Z',
      '2027-03-15T03:00:00.000Z',
      RepeatOptions.Monthly,
      '2027-04-30T13:00:00.000Z',
      SYD,
    );

    expect(out.map(clock)).toEqual([
      { date: '2027-04-15', start: '06:00', end: '14:00' },
    ]);
    expect(instant(out[0].start)).toBe('2027-04-14T20:00:00.000Z');
  });

  it('keeps a full-day window whole on the day the clocks go forward', () => {
    // Sat 3 Oct 2026, 00:00-23:59 AEST; the next day is 23 hours long.
    const out = generateRepeats(
      'p5',
      '2026-10-02T14:00:00.000Z',
      '2026-10-03T13:59:00.000Z',
      RepeatOptions.Daily,
      '2026-10-05T12:00:00.000Z',
      SYD,
    );

    expect(out.map(clock)).toEqual([
      { date: '2026-10-04', start: '00:00', end: '23:59' },
      { date: '2026-10-05', start: '00:00', end: '23:59' },
    ]);
  });

  it('picks weekdays on the venue clock: a Friday 06:00 repeat skips Sat and Sun', () => {
    // Fri 9 Oct 2026, 06:00-14:00 AEDT is still Thursday in UTC.
    const out = generateRepeats(
      'p6',
      '2026-10-08T19:00:00.000Z',
      '2026-10-09T03:00:00.000Z',
      RepeatOptions.Weekday,
      '2026-10-13T12:00:00.000Z', // 23:00 Tue 13 Oct
      SYD,
    );

    expect(out.map((o) => clock(o).date)).toEqual(['2026-10-12', '2026-10-13']);
  });

  it('picks weekends on the venue clock: a Saturday 06:00 repeat stops at Sunday', () => {
    // Sat 10 Oct 2026, 06:00-14:00 AEDT is still Friday in UTC.
    const out = generateRepeats(
      'p7',
      '2026-10-09T19:00:00.000Z',
      '2026-10-10T03:00:00.000Z',
      RepeatOptions.Weekend,
      '2026-10-12T12:00:00.000Z', // 23:00 Mon 12 Oct
      SYD,
    );

    expect(out.map((o) => clock(o).date)).toEqual(['2026-10-11']);
  });

  it('is unchanged for a series with no change in it (June 2026)', () => {
    const out = generateRepeats(
      'p8',
      '2026-06-01T20:00:00.000Z',
      '2026-06-02T04:00:00.000Z',
      RepeatOptions.Daily,
      '2026-06-04T12:00:00.000Z',
      SYD,
    );

    expect(out.map((o) => instant(o.start))).toEqual([
      '2026-06-02T20:00:00.000Z',
      '2026-06-03T20:00:00.000Z',
    ]);
  });

  it('returns nothing without a repeat end or a repeat', () => {
    expect(
      generateRepeats(
        'p9',
        '2026-06-01T20:00:00.000Z',
        '2026-06-02T04:00:00.000Z',
        RepeatOptions.Daily,
        undefined,
        SYD,
      ),
    ).toEqual([]);
    expect(
      generateRepeats(
        'p9',
        '2026-06-01T20:00:00.000Z',
        '2026-06-02T04:00:00.000Z',
        RepeatOptions.None,
        '2026-06-04T12:00:00.000Z',
        SYD,
      ),
    ).toEqual([]);
  });
});
