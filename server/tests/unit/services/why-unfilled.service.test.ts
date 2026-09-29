jest.mock('axios', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

jest.mock('../../../src/data-access/roster-week.repository', () => ({
  getOpenShiftsBetween: jest.fn(),
  getAssignedShiftsBetween: jest.fn(async () => [
    {
      id: 30,
      employee_id: 'jordan',
      time_start: new Date('2026-10-10T05:00:00.000Z'),
      time_end: new Date('2026-10-10T10:00:00.000Z'),
    },
  ]),
  getAvailabilityOverlapping: jest.fn(async () => [
    {
      employee_id: 'jordan',
      start: new Date('2026-10-10T19:00:00.000Z'),
      end: new Date('2026-10-11T10:00:00.000Z'),
    },
  ]),
  getCompanyStaff: jest.fn(async () => [
    { id: 'owner', first_name: 'Dana', last_name: 'Reyes', role: 'admin' },
    { id: 'jordan', first_name: 'Jordan', last_name: 'Tan', role: 'employee' },
  ]),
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

import axios from 'axios';
import {
  WhyUnfilledService,
  contextWindow,
  nameBlockers,
} from '../../../src/services/why-unfilled.service';
import { getOpenShiftsBetween } from '../../../src/data-access/roster-week.repository';

const postMock = axios.post as jest.Mock;
const openMock = getOpenShiftsBetween as jest.Mock;

describe('contextWindow', () => {
  it('widens a week to whole months plus a day, across a month boundary', () => {
    const w = contextWindow(
      'Australia/Sydney',
      new Date('2026-09-27T14:00:00.000Z'),
      new Date('2026-10-04T13:00:00.000Z'),
    );
    // 1 Sep 00:00 AEST minus a day, to 1 Nov 00:00 AEDT plus a day.
    expect(w.from.toISOString()).toBe('2026-08-30T14:00:00.000Z');
    expect(w.to.toISOString()).toBe('2026-11-01T13:00:00.000Z');
  });
});

describe('nameBlockers', () => {
  it('labels people by name and survives someone who has left', () => {
    const named = nameBlockers(
      [
        {
          shift_id: 1,
          start: '2026-10-11T06:00:00',
          end: '2026-10-11T11:00:00',
          role_tag: 'employee',
          blockers: [
            { employee_id: 'jordan', reasons: [] },
            { employee_id: 'gone', reasons: [] },
          ],
        },
      ],
      [
        {
          id: 'jordan',
          first_name: 'Jordan',
          last_name: 'Tan',
          role: 'employee',
        },
      ],
    );
    expect(named[0].blockers?.map((b) => b.employee_name)).toEqual([
      'Jordan Tan',
      'Former staff member',
    ]);
  });
});

describe('WhyUnfilledService.forRange', () => {
  beforeEach(() => jest.clearAllMocks());

  it('asks nothing of the solver when every shift is filled', async () => {
    openMock.mockResolvedValue([]);
    const result = await WhyUnfilledService.forRange('co-1', {
      from: '2026-10-05',
      days: 7,
    });
    expect(result.shifts).toEqual([]);
    expect(postMock).not.toHaveBeenCalled();
  });

  it('sends the open shifts, context, roles, limits and zone to explain', async () => {
    openMock.mockResolvedValue([
      {
        id: 21,
        time_start: new Date('2026-10-10T19:00:00.000Z'),
        time_end: new Date('2026-10-11T00:00:00.000Z'),
        role_tag: 'employee',
      },
    ]);
    postMock.mockResolvedValue({
      data: {
        success: true,
        data: {
          unassigned_shifts: [
            {
              shift_id: 21,
              start: '2026-10-11T06:00:00',
              end: '2026-10-11T11:00:00',
              role_tag: 'employee',
              blockers: [
                {
                  employee_id: 'jordan',
                  reasons: [
                    {
                      code: 'rest',
                      source: 'existing',
                      other_start: '2026-10-10T16:00:00',
                      other_end: '2026-10-10T21:00:00',
                      rest_hours: 9,
                      limit_hours: 10,
                    },
                  ],
                },
              ],
              unexplained: [],
            },
          ],
        },
      },
    });

    const result = await WhyUnfilledService.forRange('co-1', {
      from: '2026-10-05',
      days: 7,
    });

    const [url, body] = postMock.mock.calls[0];
    expect(url).toMatch(/\/api\/scheduler\/explain$/);
    expect(body).toMatchObject({
      shifts: [
        {
          id: 21,
          start: '2026-10-10T19:00:00.000Z',
          end: '2026-10-11T00:00:00.000Z',
          role_tag: 'employee',
        },
      ],
      assigned_shifts: [{ shift_id: 30, employee_id: 'jordan' }],
      employee_roles: { owner: 'admin', jordan: 'employee' },
      timezone_name: 'Australia/Sydney',
      max_daily_hours: 12,
      max_monthly_hours: 152,
      min_rest_hours: 10,
    });
    expect(body.availabilities.jordan).toHaveLength(1);
    expect(result.shifts[0].blockers?.[0].employee_name).toBe('Jordan Tan');
  });
});
