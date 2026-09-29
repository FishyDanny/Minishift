const calls: string[] = [];
const mockPost = jest.fn();
const mockOpen = jest.fn();
const mockAssigned = jest.fn();
const mockBulk = jest.fn();

jest.mock('axios', () => ({
  __esModule: true,
  default: { post: (...a: unknown[]) => mockPost(...a) },
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    timezone: 'Australia/Sydney',
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
  })),
}));
jest.mock('../../../src/services/availability.service', () => ({
  AvailabilityService: {
    getEmployeeRoles: jest.fn(async () => ({ sara: 'employee' })),
  },
}));
jest.mock('../../../src/services/shift.service', () => ({
  ShiftService: {
    bulkAssignShifts: (...a: unknown[]) => {
      calls.push('assign');
      return mockBulk(...a);
    },
  },
}));
jest.mock('../../../src/services/solve-window.service', () => {
  const actual = jest.requireActual(
    '../../../src/services/solve-window.service',
  );
  return {
    ...actual,
    openShiftsForSolve: (...a: unknown[]) => mockOpen(...a),
    assignedShiftsForSolve: (...a: unknown[]) => {
      calls.push('read-assigned');
      return mockAssigned(...a);
    },
    availabilityForSolve: jest.fn(async () => ({ sara: [] })),
  };
});

import {
  RangeSolveService,
  combineResults,
  monthParts,
} from '../../../src/services/range-solve.service';
import type { SchedulerResult } from '../../../../shared/types/scheduler.types';

const SYD = 'Australia/Sydney';

const shift = (id: number, start: string) => ({
  id,
  start,
  end: new Date(new Date(start).getTime() + 5 * 3_600_000).toISOString(),
  role_tag: 'employee',
});

const result = (
  scheduled: number[],
  unassigned: number[],
  minutes: Record<string, number>,
  status: SchedulerResult['status'] = 'optimal',
): SchedulerResult => ({
  status,
  scheduled_shifts: scheduled.map((id) => ({
    shift_id: id,
    employee_id: 'sara',
    start: '',
    end: '',
    duration_mins: 300,
  })),
  unassigned_shifts: unassigned.map((id) => ({
    shift_id: id,
    start: '',
    end: '',
    role_tag: 'employee',
  })),
  statistics: {
    total_shifts_requested: scheduled.length + unassigned.length,
    total_shifts_scheduled: scheduled.length,
    unassigned_shifts: unassigned.length,
    worker_minutes: minutes,
  },
});

describe('monthParts (#125)', () => {
  it('splits the week of Mon 28 Sep at local midnight on 1 October', () => {
    // Mon 28 Sep 00:00 AEST to Mon 5 Oct 00:00 AEDT.
    const parts = monthParts(
      SYD,
      new Date('2026-09-27T14:00:00.000Z'),
      new Date('2026-10-04T13:00:00.000Z'),
    );
    expect(
      parts.map((p) => [
        p.window.month,
        p.start.toISOString(),
        p.end.toISOString(),
      ]),
    ).toEqual([
      [9, '2026-09-27T14:00:00.000Z', '2026-09-30T14:00:00.000Z'],
      [10, '2026-09-30T14:00:00.000Z', '2026-10-04T13:00:00.000Z'],
    ]);
  });

  it('keeps a week inside one month as one part', () => {
    const parts = monthParts(
      SYD,
      new Date('2026-10-04T13:00:00.000Z'),
      new Date('2026-10-11T13:00:00.000Z'),
    );
    expect(parts).toHaveLength(1);
  });
});

describe('combineResults', () => {
  it('adds up shifts and hours per person across months', () => {
    const combined = combineResults([
      result([1, 2], [3], { sara: 600 }),
      result([4], [], { sara: 300, jo: 300 }, 'feasible'),
    ]);
    expect(combined.status).toBe('feasible');
    expect(combined.statistics).toMatchObject({
      total_shifts_requested: 4,
      total_shifts_scheduled: 3,
      unassigned_shifts: 1,
      workers_used: 2,
      worker_minutes: { sara: 900, jo: 300 },
      worker_hours: { sara: 15, jo: 5 },
    });
    expect(combined.scheduled_shifts.map((s) => s.shift_id)).toEqual([1, 2, 4]);
  });

  it('says no_shifts when neither month had any', () => {
    expect(combineResults([]).status).toBe('no_shifts');
  });
});

describe('RangeSolveService.solve', () => {
  beforeEach(() => {
    calls.length = 0;
    jest.clearAllMocks();
    mockAssigned.mockResolvedValue([]);
  });

  it('offers only the week, month by month, and reads assignments after each part', async () => {
    mockOpen.mockImplementation(async (_co: string, w: { month: number }) =>
      w.month === 9
        ? [
            shift(1, '2026-09-10T20:00:00.000Z'), // earlier in September
            shift(2, '2026-09-28T20:00:00.000Z'), // Tue 29 Sep 06:00
          ]
        : [
            shift(3, '2026-09-30T20:00:00.000Z'), // Thu 1 Oct 06:00
            shift(4, '2026-10-20T19:00:00.000Z'), // later in October
          ],
    );
    mockPost
      .mockResolvedValueOnce({
        data: { success: true, data: result([2], [], { sara: 300 }) },
      })
      .mockResolvedValueOnce({
        data: { success: true, data: result([3], [], { sara: 300 }) },
      });

    const out = await RangeSolveService.solve('co-1', {
      from: '2026-09-28',
      days: 7,
    });

    const offered = mockPost.mock.calls.map((c) =>
      (c[1] as { shifts: { id: number }[]; month: number }).shifts.map(
        (s) => s.id,
      ),
    );
    expect(offered).toEqual([[2], [3]]);
    expect(
      mockPost.mock.calls.map((c) => (c[1] as { month: number }).month),
    ).toEqual([9, 10]);
    // The monthly limit uses each whole month's existing assignments, read
    // only after the September part was saved.
    expect(calls).toEqual([
      'read-assigned',
      'assign',
      'read-assigned',
      'assign',
    ]);
    expect(out.statistics.total_shifts_scheduled).toBe(2);
    expect(out.months).toEqual([
      { year: 2026, month: 9, openShifts: 1 },
      { year: 2026, month: 10, openShifts: 1 },
    ]);
  });

  it('skips a month part with nothing open and does not call the solver', async () => {
    mockOpen.mockResolvedValue([]);
    const out = await RangeSolveService.solve('co-1', {
      from: '2026-09-28',
      days: 7,
    });
    expect(mockPost).not.toHaveBeenCalled();
    expect(out.status).toBe('no_shifts');
  });
});
