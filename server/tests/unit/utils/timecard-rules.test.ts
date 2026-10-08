import {
  complianceFlags,
  deviationFlags,
  isStaleOpen,
  matchRosteredShift,
  paidHours,
  roundMinutes,
  workedMinutes,
  type RosterSlot,
} from '../../../src/utils/timecard-rules';

const at = (iso: string) => new Date(iso);
const slot = (start: string, end: string, id = 1): RosterSlot => ({
  id,
  start: at(start),
  end: at(end),
  roleTag: 'employee',
});
// 06:00 to 14:00 on Monday 5 October 2026 in Sydney (UTC+11).
const MORNING = slot('2026-10-04T19:00:00Z', '2026-10-05T03:00:00Z');

describe('matchRosteredShift', () => {
  it('matches a shift that has started, or starts within 30 minutes', () => {
    expect(matchRosteredShift(at('2026-10-04T19:10:00Z'), [MORNING])?.id).toBe(
      1,
    );
    expect(matchRosteredShift(at('2026-10-04T18:35:00Z'), [MORNING])?.id).toBe(
      1,
    );
  });

  it('does not match one that is too far off, or already over', () => {
    expect(
      matchRosteredShift(at('2026-10-04T18:20:00Z'), [MORNING]),
    ).toBeNull();
    expect(
      matchRosteredShift(at('2026-10-05T03:00:00Z'), [MORNING]),
    ).toBeNull();
  });

  it('prefers the shift that started latest when two overlap, and handles none', () => {
    const late = slot('2026-10-04T22:00:00Z', '2026-10-05T04:00:00Z', 2);
    expect(
      matchRosteredShift(at('2026-10-04T22:30:00Z'), [MORNING, late])?.id,
    ).toBe(2);
    expect(matchRosteredShift(at('2026-10-04T22:30:00Z'), [])).toBeNull();
  });
});

describe('deviationFlags', () => {
  it('flags a punch with no rostered shift as unrostered', () => {
    expect(deviationFlags(at('2026-10-04T19:00:00Z'), null, null)).toEqual([
      'unrostered',
    ]);
  });

  it('accepts a punch within 30 minutes of the roster, flags one beyond it', () => {
    expect(
      deviationFlags(
        at('2026-10-04T19:20:00Z'),
        at('2026-10-05T03:25:00Z'),
        MORNING,
      ),
    ).toEqual([]);
    expect(deviationFlags(at('2026-10-04T19:45:00Z'), null, MORNING)).toEqual([
      'outside_shift',
    ]);
    expect(
      deviationFlags(
        at('2026-10-04T19:00:00Z'),
        at('2026-10-05T04:00:00Z'),
        MORNING,
      ),
    ).toEqual(['outside_shift']);
  });
});

describe('minutes and rounding', () => {
  it('counts whole minutes less the unpaid break, never below zero', () => {
    expect(
      workedMinutes(at('2026-10-04T19:00:00Z'), at('2026-10-05T03:00:00Z'), 30),
    ).toBe(450);
    expect(
      workedMinutes(at('2026-10-04T19:00:00Z'), at('2026-10-04T19:10:00Z'), 30),
    ).toBe(0);
  });

  it('rounds to the nearest step, or not at all', () => {
    expect(roundMinutes(452, 0)).toBe(452);
    expect(roundMinutes(452, 15)).toBe(450);
    expect(roundMinutes(458, 15)).toBe(465);
    expect(roundMinutes(452, 6)).toBe(450);
  });

  it('writes hours to two places', () => {
    expect(paidHours(450)).toBe(7.5);
    expect(paidHours(452)).toBe(7.53);
  });

  it('calls an open card stale after the limit', () => {
    expect(
      isStaleOpen(at('2026-10-05T00:00:00Z'), at('2026-10-05T15:00:00Z')),
    ).toBe(false);
    expect(
      isStaleOpen(at('2026-10-05T00:00:00Z'), at('2026-10-05T17:00:00Z')),
    ).toBe(true);
  });
});

describe('complianceFlags: the roster rules, applied to worked time', () => {
  const limits = {
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
    timezone: 'Australia/Sydney',
  };
  const worked = (start: string, end: string) => ({
    start: at(start),
    end: at(end),
  });

  it('is clean for a normal shift', () => {
    expect(
      complianceFlags(
        worked('2026-10-04T19:00:00Z', '2026-10-05T03:00:00Z'),
        [],
        limits,
      ),
    ).toEqual([]);
  });

  it('flags a day over the daily limit, with the venue day deciding what is one day', () => {
    // 06:00-14:00 plus 15:00-21:00 on Monday 5 Oct Sydney is 14 hours that day.
    const flags = complianceFlags(
      worked('2026-10-05T04:00:00Z', '2026-10-05T10:00:00Z'),
      [worked('2026-10-04T19:00:00Z', '2026-10-05T03:00:00Z')],
      limits,
    );
    expect(flags).toContain('over_daily');
  });

  it('flags too little rest between days, and flags a month over the cap', () => {
    const rest = complianceFlags(
      worked('2026-10-05T19:00:00Z', '2026-10-06T03:00:00Z'),
      [worked('2026-10-04T23:00:00Z', '2026-10-05T11:00:00Z')],
      limits,
    );
    expect(rest).toContain('short_rest');
    const many = Array.from({ length: 20 }, (_v, i) =>
      worked(
        `2026-10-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
        `2026-10-${String(i + 1).padStart(2, '0')}T08:00:00Z`,
      ),
    );
    expect(
      complianceFlags(
        worked('2026-10-25T00:00:00Z', '2026-10-25T08:00:00Z'),
        many,
        limits,
      ),
    ).toContain('over_monthly');
  });
});
