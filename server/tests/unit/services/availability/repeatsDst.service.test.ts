import { AvailabilityService } from '../../../../src/services/availability.service';
import * as availabilityRepository from '../../../../src/data-access/availability.repository';
import { getCompanySettings } from '../../../../src/data-access/settings.repository';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../../../shared/types/availability.types';

/**
 * The service end of the daylight-saving fix: it expands repeats on the
 * venue's own clock (from company settings), moves a Weekday or Weekend
 * parent to the right local day, and extending an old series written before
 * the fix does not create a second copy of its post-change occurrences.
 *
 * "Now" is pinned to 1 Sep 2026 so the October 2026 dates stay in the future.
 */

jest.mock('../../../../src/data-access/availability.repository');
jest.mock('../../../../src/data-access/settings.repository', () => {
  // testCompanySettings gives the venue Australia/Sydney.
  const { testCompanySettings } = jest.requireActual(
    '../../../helpers/mockSettings',
  );
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

const COMPANY = 'company-dst';
const EMPLOYEE = 'employee-dst';

const entry = (overrides: Partial<AvailabilityEntry>): AvailabilityEntry => ({
  id: 'new',
  employee_id: EMPLOYEE,
  company_id: COMPANY,
  start: '2026-09-30T20:00:00.000Z',
  end: '2026-10-01T04:00:00.000Z',
  full_day: false,
  repeat: RepeatOptions.None,
  repeat_end: undefined,
  parent_id: null,
  ...overrides,
});

/** Every `start` the service asked the repository to insert, in order. */
const createdStarts = (): string[] =>
  (availabilityRepository.createAvailability as jest.Mock).mock.calls.map(
    ([row]: [AvailabilityEntry]) => row.start,
  );

describe('availability repeats across daylight saving (service)', () => {
  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2026-09-01T00:00:00.000Z'),
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'],
    });
    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue([]);
    (availabilityRepository.createAvailability as jest.Mock).mockImplementation(
      async (row: AvailabilityEntry) => ({ ...row, id: `id-${row.start}` }),
    );
    (availabilityRepository.updateAvailability as jest.Mock).mockImplementation(
      async (row: AvailabilityEntry) => row,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('creates a daily 06:00 series that stays at 06:00 after AEDT starts', async () => {
    await AvailabilityService.createAvailability(
      entry({
        repeat: RepeatOptions.Daily,
        repeat_end: '2026-10-06T12:00:00.000Z',
      }),
    );

    expect(getCompanySettings).toHaveBeenCalledWith(COMPANY);
    expect(createdStarts()).toEqual([
      '2026-09-30T20:00:00.000Z', // parent, Thu 1 Oct 06:00 AEST
      '2026-10-01 20:00:00+00', // Fri 2 Oct 06:00 AEST
      '2026-10-02 20:00:00+00', // Sat 3 Oct 06:00 AEST
      '2026-10-03 19:00:00+00', // Sun 4 Oct 06:00 AEDT
      '2026-10-04 19:00:00+00', // Mon 5 Oct 06:00 AEDT
      '2026-10-05 19:00:00+00', // Tue 6 Oct 06:00 AEDT
    ]);
  });

  it('moves a Saturday weekday-repeat parent to Monday on the venue clock', async () => {
    // Sat 10 Oct 2026 06:00-14:00 AEDT is still Friday in UTC.
    await AvailabilityService.createAvailability(
      entry({
        start: '2026-10-09T19:00:00.000Z',
        end: '2026-10-10T03:00:00.000Z',
        repeat: RepeatOptions.Weekday,
        repeat_end: '2026-10-13T12:00:00.000Z',
      }),
    );

    const rows = (
      availabilityRepository.createAvailability as jest.Mock
    ).mock.calls.map(([row]: [AvailabilityEntry]) => row);
    // Mon 12 Oct 06:00-14:00 AEDT.
    expect(rows[0].start).toBe('2026-10-11T19:00:00.000Z');
    expect(rows[0].end).toBe('2026-10-12T03:00:00.000Z');
    // Tue 13 Oct 06:00 AEDT.
    expect(rows.slice(1).map((r) => r.start)).toEqual([
      '2026-10-12 19:00:00+00',
    ]);
  });

  it('moves a Monday weekend-repeat parent to Saturday on the venue clock', async () => {
    // Mon 12 Oct 2026 06:00-14:00 AEDT is still Sunday in UTC.
    await AvailabilityService.createAvailability(
      entry({
        start: '2026-10-11T19:00:00.000Z',
        end: '2026-10-12T03:00:00.000Z',
        repeat: RepeatOptions.Weekend,
        repeat_end: '2026-10-18T12:00:00.000Z',
      }),
    );

    expect(createdStarts()).toEqual([
      '2026-10-16T19:00:00.000Z', // Sat 17 Oct 06:00 AEDT
      '2026-10-17 19:00:00+00', // Sun 18 Oct 06:00 AEDT
    ]);
  });

  it('extends a series written before the fix without duplicating its October days', async () => {
    // A daily 06:00 series from Thu 1 Oct, expanded the old way in UTC steps:
    // the 4th, 5th and 6th were stored at 07:00 AEDT (20:00Z).
    const parent = entry({
      id: 'parent',
      repeat: RepeatOptions.Daily,
      repeat_end: '2026-10-06T12:00:00.000Z',
    });
    const child = (id: string, start: string, end: string) =>
      entry({
        id,
        start,
        end,
        parent_id: 'parent',
        repeat: RepeatOptions.Daily,
      });
    const series: AvailabilityEntry[] = [
      parent,
      child('c2', '2026-10-01T20:00:00.000Z', '2026-10-02T04:00:00.000Z'),
      child('c3', '2026-10-02T20:00:00.000Z', '2026-10-03T04:00:00.000Z'),
      child('c4', '2026-10-03T20:00:00.000Z', '2026-10-04T04:00:00.000Z'),
      child('c5', '2026-10-04T20:00:00.000Z', '2026-10-05T04:00:00.000Z'),
      child('c6', '2026-10-05T20:00:00.000Z', '2026-10-06T04:00:00.000Z'),
    ];
    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue(series);
    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue(series);

    await AvailabilityService.updateAvailability({
      ...parent,
      repeat_end: '2026-10-08T12:00:00.000Z',
    });

    // Only Wed 7 and Thu 8 Oct are new, both at 06:00 AEDT.
    expect(createdStarts()).toEqual([
      '2026-10-06 19:00:00+00',
      '2026-10-07 19:00:00+00',
    ]);
  });
});
