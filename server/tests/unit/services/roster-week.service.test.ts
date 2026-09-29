jest.mock('../../../src/data-access/roster-week.repository', () => ({
  getCompanyShiftsBetween: jest.fn(),
  getCompanyRostersBetween: jest.fn(),
  insertShiftInRoster: jest.fn(async () => ({ id: 101, rosterId: 7 })),
}));

jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    companyId: 'co-1',
    companyName: 'Laneway Coffee',
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
    timezone: 'Australia/Sydney',
    updatedAt: '2026-09-29T00:00:00.000Z',
  })),
}));

import {
  RosterWeekService,
  parseRange,
  rangeInstants,
} from '../../../src/services/roster-week.service';
import {
  getCompanyShiftsBetween,
  getCompanyRostersBetween,
  insertShiftInRoster,
} from '../../../src/data-access/roster-week.repository';

const shiftsMock = getCompanyShiftsBetween as jest.Mock;
const rostersMock = getCompanyRostersBetween as jest.Mock;
const insertMock = insertShiftInRoster as jest.Mock;

describe('parseRange', () => {
  it('defaults to a week', () => {
    expect(parseRange('2026-10-05', undefined)).toEqual({
      from: '2026-10-05',
      days: 7,
    });
  });

  it('rejects bad dates and silly lengths', () => {
    expect(() => parseRange('5/10/2026', '7')).toThrow(/from must be a date/);
    expect(() => parseRange('2026-10-05', '0')).toThrow(/days must be/);
    expect(() => parseRange('2026-10-05', '100')).toThrow(/days must be/);
    expect(() => parseRange(undefined, '7')).toThrow(/from must be a date/);
  });
});

describe('rangeInstants', () => {
  it('uses the offset for each end of a week that crosses daylight saving', () => {
    const r = rangeInstants('Australia/Sydney', {
      from: '2026-09-28',
      days: 7,
    });
    // Mon 28 Sep 00:00 AEST and Mon 5 Oct 00:00 AEDT.
    expect(r.start.toISOString()).toBe('2026-09-27T14:00:00.000Z');
    expect(r.end.toISOString()).toBe('2026-10-04T13:00:00.000Z');
    expect(r.lastDate).toBe('2026-10-04');
  });
});

describe('RosterWeekService.getRange', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns every shift, with venue-local dates and times, including ones with no roster', async () => {
    shiftsMock.mockResolvedValue([
      {
        id: 1,
        time_start: new Date('2026-10-04T19:00:00.000Z'),
        time_end: new Date('2026-10-05T00:00:00.000Z'),
        role_tag: 'employee',
        employee_id: 'emp-1',
        first_name: 'Sara',
        last_name: 'Kaur',
        roster_id: null,
        is_overnight: false,
        location: null,
        created_by: 'owner',
      },
    ]);
    rostersMock.mockResolvedValue([]);

    const week = await RosterWeekService.getRange('co-1', {
      from: '2026-10-05',
      days: 7,
    });

    expect(shiftsMock).toHaveBeenCalledWith(
      'co-1',
      '2026-10-04T13:00:00.000Z',
      '2026-10-11T13:00:00.000Z',
    );
    expect(week.shifts).toEqual([
      expect.objectContaining({
        id: 1,
        date: '2026-10-05',
        startTime: '06:00',
        endTime: '11:00',
        employeeName: 'Sara Kaur',
        rosterId: null,
      }),
    ]);
    expect(week.to).toBe('2026-10-11');
  });
});

describe('RosterWeekService.createShift', () => {
  beforeEach(() => jest.clearAllMocks());

  it('turns a venue-local date and times into instants for that date', async () => {
    const result = await RosterWeekService.createShift('co-1', 'owner', {
      date: '2026-10-05',
      startTime: '06:00',
      endTime: '11:00',
      roleTag: 'employee',
    });
    expect(result).toEqual({ id: 101, rosterId: 7 });
    const arg = insertMock.mock.calls[0][0];
    expect(arg.companyId).toBe('co-1');
    expect(arg.date).toBe('2026-10-05');
    expect(arg.start.toISOString()).toBe('2026-10-04T19:00:00.000Z');
    expect(arg.end.toISOString()).toBe('2026-10-05T00:00:00.000Z');
    expect(arg.isOvernight).toBe(false);
  });

  it('ends an overnight shift the next day', async () => {
    await RosterWeekService.createShift('co-1', 'owner', {
      date: '2026-10-05',
      startTime: '22:00',
      endTime: '06:00',
      roleTag: 'employee',
    });
    const arg = insertMock.mock.calls[0][0];
    expect(arg.end.toISOString()).toBe('2026-10-05T19:00:00.000Z');
    expect(arg.isOvernight).toBe(true);
  });

  it('refuses a shift longer than the daily limit, saying how to fix it', async () => {
    await expect(
      RosterWeekService.createShift('co-1', 'owner', {
        date: '2026-10-05',
        startTime: '06:00',
        endTime: '20:00',
        roleTag: 'employee',
      }),
    ).rejects.toThrow(/longer than your 12-hour daily limit/);
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('validates its input', async () => {
    await expect(
      RosterWeekService.createShift('co-1', 'owner', {
        date: 'next monday',
        startTime: '06:00',
        endTime: '11:00',
      }),
    ).rejects.toThrow(/date must be/);
    await expect(
      RosterWeekService.createShift('co-1', 'owner', {
        date: '2026-10-05',
        startTime: '6am',
        endTime: '11:00',
      }),
    ).rejects.toThrow(/times like 06:00/);
    await expect(
      RosterWeekService.createShift('co-1', 'owner', {
        date: '2026-10-05',
        startTime: '06:00',
        endTime: '11:00',
        roleTag: 'admin' as 'employee',
      }),
    ).rejects.toThrow(/roleTag/);
  });
});
