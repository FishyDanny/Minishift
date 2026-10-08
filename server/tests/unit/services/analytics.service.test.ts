const mockShifts = jest.fn();
const mockReceipts = jest.fn();
const mockActivity = jest.fn();
jest.mock('../../../src/data-access/analytics.repository', () => ({
  getShiftsForAnalytics: (...a: unknown[]) => mockShifts(...a),
  getReceiptViolations: (...a: unknown[]) => mockReceipts(...a),
  getActivityCounts: (...a: unknown[]) => mockActivity(...a),
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    timezone: 'Australia/Sydney',
    maxMonthlyHours: 152,
  })),
}));

import {
  AnalyticsService,
  buildOverview,
  type OverviewInput,
} from '../../../src/services/analytics.service';

const shift = (
  id: number,
  who: [string, string] | null,
  start: string,
  end: string,
) => ({
  id,
  employeeId: who ? who[0] : null,
  name: who ? who[1] : null,
  start: new Date(start),
  end: new Date(end),
});

const ACTIVITY = {
  tradesRequested: 2,
  tradesApproved: 1,
  tradesRejected: 0,
  bidsPlaced: 3,
};

// Sydney moves to daylight saving (UTC+11) at 02:00 on Sunday 4 October 2026.
const base = (over: Partial<OverviewInput> = {}): OverviewInput => ({
  shifts: [],
  receipts: [],
  activity: ACTIVITY,
  timezone: 'Australia/Sydney',
  from: '2026-09-28',
  weeks: 2,
  maxMonthlyHours: 152,
  ...over,
});

describe('buildOverview', () => {
  it('is all zeros, not NaN, when there are no shifts', () => {
    const o = buildOverview(base());
    expect(o.totals).toEqual({
      scheduledHours: 0,
      shifts: 0,
      assignedShifts: 0,
      openShifts: 0,
      fillRate: 0,
      staffScheduled: 0,
    });
    expect(o.weekly.map((w) => w.weekStart)).toEqual([
      '2026-09-28',
      '2026-10-05',
    ]);
    expect(o.weekly.every((w) => w.fillRate === 0)).toBe(true);
    expect(o.from).toBe('2026-09-28');
    expect(o.to).toBe('2026-10-11');
  });

  it('counts a shift in the venue week it starts in, whatever the server clock says', () => {
    const o = buildOverview(
      base({
        shifts: [
          // Sunday 4 Oct 23:00 Sydney (12:00Z) is still the week of 28 Sept.
          shift(
            1,
            ['a', 'Ann Lee'],
            '2026-10-04T12:00:00Z',
            '2026-10-04T16:00:00Z',
          ),
          // Monday 5 Oct 06:00 Sydney (19:00Z on the 4th) starts the next week.
          shift(
            2,
            ['a', 'Ann Lee'],
            '2026-10-04T19:00:00Z',
            '2026-10-05T03:00:00Z',
          ),
        ],
      }),
    );
    expect(o.weekly.map((w) => [w.weekStart, w.scheduledHours])).toEqual([
      ['2026-09-28', 4],
      ['2026-10-05', 8],
    ]);
  });

  it('measures hours as elapsed time, so a shift over the daylight saving change is an hour shorter', () => {
    // 22:00 Sat 3 Oct (+10) to 06:00 Sun 4 Oct (+11) is 7 hours, not 8.
    const o = buildOverview(
      base({
        shifts: [
          shift(
            1,
            ['a', 'Ann Lee'],
            '2026-10-03T12:00:00Z',
            '2026-10-03T19:00:00Z',
          ),
        ],
      }),
    );
    expect(o.totals.scheduledHours).toBe(7);
  });

  it('works out the fill rate from assigned and open shifts', () => {
    const o = buildOverview(
      base({
        shifts: [
          shift(
            1,
            ['a', 'Ann Lee'],
            '2026-10-04T19:00:00Z',
            '2026-10-05T03:00:00Z',
          ),
          shift(
            2,
            ['b', 'Ben Wu'],
            '2026-10-05T19:00:00Z',
            '2026-10-06T03:00:00Z',
          ),
          shift(3, null, '2026-10-06T19:00:00Z', '2026-10-07T03:00:00Z'),
          shift(4, null, '2026-10-07T19:00:00Z', '2026-10-08T03:00:00Z'),
        ],
      }),
    );
    expect(o.weekly[1]).toMatchObject({
      assignedShifts: 2,
      openShifts: 2,
      fillRate: 0.5,
    });
    expect(o.totals).toMatchObject({
      shifts: 4,
      assignedShifts: 2,
      openShifts: 2,
      fillRate: 0.5,
    });
  });

  it('ranks staff by hours and flags anyone near the monthly limit', () => {
    const long = (id: number, day: number) =>
      shift(
        id,
        ['a', 'Ann Lee'],
        `2026-10-${String(day).padStart(2, '0')}T00:00:00Z`,
        `2026-10-${String(day).padStart(2, '0')}T10:00:00Z`,
      );
    const o = buildOverview(
      base({
        from: '2026-09-28',
        weeks: 2,
        maxMonthlyHours: 20,
        shifts: [
          long(1, 5),
          long(2, 6),
          shift(
            3,
            ['b', 'Ben Wu'],
            '2026-10-07T00:00:00Z',
            '2026-10-07T04:00:00Z',
          ),
        ],
      }),
    );
    expect(o.staff.map((s) => [s.name, s.hours, s.shifts])).toEqual([
      ['Ann Lee', 20, 2],
      ['Ben Wu', 4, 1],
    ]);
    expect(o.staff[0]).toMatchObject({
      peakMonthHours: 20,
      nearMonthlyLimit: true,
    });
    expect(o.staff[1].nearMonthlyLimit).toBe(false);
  });

  it('names a holder whose profile is gone as Unknown rather than dropping the hours', () => {
    const o = buildOverview(
      base({
        shifts: [
          shift(
            1,
            ['gone', ''],
            '2026-10-04T19:00:00Z',
            '2026-10-05T03:00:00Z',
          ),
        ].map((s) => ({ ...s, name: null })),
      }),
    );
    expect(o.staff[0]).toMatchObject({ name: 'Unknown', hours: 8 });
  });

  it('builds coverage by weekday and venue hour, assigned and open apart', () => {
    // Mon 5 Oct 06:00 to 08:00 Sydney, one assigned and one open.
    const o = buildOverview(
      base({
        shifts: [
          shift(
            1,
            ['a', 'Ann Lee'],
            '2026-10-04T19:00:00Z',
            '2026-10-04T21:00:00Z',
          ),
          shift(2, null, '2026-10-04T19:00:00Z', '2026-10-04T20:00:00Z'),
        ],
      }),
    );
    const at = (hour: number) =>
      o.coverage.find((c) => c.weekday === 0 && c.hour === hour);
    expect(at(6)).toMatchObject({ assignedHours: 1, openHours: 1 });
    expect(at(7)).toMatchObject({ assignedHours: 1, openHours: 0 });
    expect(at(8)).toBeUndefined();
  });

  it('summarises what the publishes recorded, and passes activity through', () => {
    const v = (rule: 'daily' | 'monthly' | 'rest') => ({
      employeeId: 'a',
      employeeName: 'Ann Lee',
      rule,
      detail: '',
    });
    const o = buildOverview(
      base({
        receipts: [
          { violations: [] },
          { violations: [v('daily'), v('rest'), v('rest')] },
        ],
      }),
    );
    expect(o.compliance).toEqual({
      publishes: 2,
      publishesWithBreaches: 1,
      breachesByRule: { daily: 1, monthly: 0, rest: 2 },
    });
    expect(o.activity).toEqual(ACTIVITY);
  });

  it('has no cost figure anywhere in what it returns', () => {
    const text = JSON.stringify(buildOverview(base()));
    expect(text).not.toMatch(/cost|wage|pay|dollar|\$/i);
  });
});

describe('AnalyticsService.overview', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockShifts.mockResolvedValue([]);
    mockReceipts.mockResolvedValue([]);
    mockActivity.mockResolvedValue(ACTIVITY);
  });

  it('defaults to eight weeks, scoped to the company', async () => {
    const o = await AnalyticsService.overview('co-1', undefined);
    expect(o.weeks).toBe(8);
    expect(o.weekly).toHaveLength(8);
    expect(mockShifts.mock.calls[0][0]).toBe('co-1');
    // The range starts on a Monday and runs to the end of this week.
    const [, from, to] = mockShifts.mock.calls[0];
    expect(
      (to as Date).getTime() - (from as Date).getTime(),
    ).toBeGreaterThanOrEqual(8 * 7 * 86_400_000 - 3_600_000);
  });

  it('accepts only the offered ranges', async () => {
    for (const bad of ['3', '5', '52', 'all', '-8']) {
      await expect(
        AnalyticsService.overview('co-1', bad),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    }
    for (const good of ['4', '8', '13', '26']) {
      expect((await AnalyticsService.overview('co-1', good)).weeks).toBe(
        Number(good),
      );
    }
  });
});
