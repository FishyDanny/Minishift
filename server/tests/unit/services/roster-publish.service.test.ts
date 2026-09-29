const mockGetShiftsInRange = jest.fn(async (..._args: unknown[]) => []);
const mockGetCompanyRostersBetween = jest.fn(async (..._args: unknown[]) => []);

jest.mock('../../../src/data-access/roster.repository', () => ({
  getShiftsInRange: (...args: unknown[]) => mockGetShiftsInRange(...args),
  markRostersPublished: jest.fn(async () => []),
}));
jest.mock('../../../src/data-access/roster-week.repository', () => ({
  attachLooseShifts: jest.fn(async () => 0),
  getCompanyRostersBetween: (...args: unknown[]) =>
    mockGetCompanyRostersBetween(...args),
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
    timezone: 'Australia/Sydney',
  })),
}));

import { RosterPublishService } from '../../../src/services/roster-publish.service';

describe('RosterPublishService.preview week bounds (#129)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does not reach into the Monday after daylight saving starts', async () => {
    const preview = await RosterPublishService.preview(
      'co-1',
      '2026-09-27T14:00:00.000Z',
    );
    expect(mockGetCompanyRostersBetween).toHaveBeenCalledWith(
      'co-1',
      '2026-09-28',
      '2026-10-04',
    );
    expect(mockGetShiftsInRange).toHaveBeenCalledWith(
      'co-1',
      '2026-09-27T14:00:00.000Z',
      '2026-10-04T12:59:59.999Z',
    );
    expect(preview.weekEnd).toBe('2026-10-04T12:59:59.999Z');
  });

  it('keeps Sunday night in the week daylight saving ends', async () => {
    await RosterPublishService.preview('co-1', '2026-03-29T13:00:00.000Z');
    expect(mockGetCompanyRostersBetween).toHaveBeenCalledWith(
      'co-1',
      '2026-03-30',
      '2026-04-05',
    );
    expect(mockGetShiftsInRange).toHaveBeenCalledWith(
      'co-1',
      '2026-03-29T13:00:00.000Z',
      '2026-04-05T13:59:59.999Z',
    );
  });

  it('rejects a missing or invalid week start', async () => {
    await expect(RosterPublishService.preview('co-1', '')).rejects.toThrow(
      /weekStart is required/,
    );
    await expect(
      RosterPublishService.preview('co-1', 'not a date'),
    ).rejects.toThrow(/not a valid date/);
  });
});
