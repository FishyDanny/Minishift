import { AvailabilityService } from '../../../../src/services/availability.service';
import * as availabilityRepository from '../../../../src/data-access/availability.repository';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../../../shared/types/availability.types';
import { resetMockData } from '../../../helpers/mockDatabase';
import { createTestAvailability } from '../../../helpers/factories';

jest.mock('../../../../src/data-access/availability.repository');
// Repeats are stepped on the venue's clock, read from company settings.
jest.mock('../../../../src/data-access/settings.repository', () => {
  const { testCompanySettings } = jest.requireActual(
    '../../../helpers/mockSettings',
  );
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

describe('updateAvailability', () => {
  beforeEach(() => {
    resetMockData();
    (availabilityRepository.updateAvailability as jest.Mock).mockImplementation(
      async (entry: AvailabilityEntry) => entry,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should throw an error if no ID is provided', async () => {
    const entry = createTestAvailability({ id: '' });

    await expect(AvailabilityService.updateAvailability(entry)).rejects.toThrow(
      'Availability ID is required',
    );
  });

  it('should throw a validation error if start/end/repeatEnd is invalid', async () => {
    const invalid = createTestAvailability({
      end: '2000-01-01T00:00:00.000Z',
    });

    await expect(
      AvailabilityService.updateAvailability(invalid),
    ).rejects.toThrow();
  });

  it('should throw if no availabilities exist in the series', async () => {
    const entry = createTestAvailability({ id: 'a1' });

    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue([]);

    await expect(AvailabilityService.updateAvailability(entry)).rejects.toThrow(
      'No availabilities found for this series.',
    );
  });

  it('should throw if the update causes an overlap with another availability', async () => {
    const parent = createTestAvailability({
      id: 'parent',
      start: '2026-11-21T09:00:00.000Z',
      end: '2026-11-21T11:00:00.000Z',
    });

    const overlapping = createTestAvailability({
      id: 'other',
      start: '2026-11-21T12:00:00.000Z',
      end: '2026-11-21T14:00:00.000Z',
    });

    const updated = {
      ...parent,
      start: '2026-11-21T09:00:00.000Z',
      end: '2026-11-21T13:00:00.000Z',
    };

    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue([parent]);

    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue([overlapping]);

    await expect(
      AvailabilityService.updateAvailability(updated),
    ).rejects.toThrow('You already have availability during this time.');
  });
  it('updates a repeating availability correctly', async () => {
    const parent = createTestAvailability({
      id: 'parent',
      start: '2026-11-21T09:00:00.000Z',
      end: '2026-11-21T10:00:00.000Z',
      repeat: RepeatOptions.Daily,
      repeat_end: '2026-11-23T10:00:00.000Z',
    });

    const child1 = createTestAvailability({
      id: 'child1',
      parent_id: 'parent',
      start: '2026-11-22T09:00:00.000Z',
      end: '2026-11-22T10:00:00.000Z',
    });

    const child2 = createTestAvailability({
      id: 'child2',
      parent_id: 'parent',
      start: '2026-11-23T09:00:00.000Z',
      end: '2026-11-23T10:00:00.000Z',
    });

    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue([parent, child1, child2]);

    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue([parent, child1, child2]);

    const updatedParent = {
      ...parent,
      start: '2026-11-21T10:00:00.000Z',
      end: '2026-11-21T11:00:00.000Z',
    };

    const result = (await AvailabilityService.updateAvailability(
      updatedParent,
    )) as AvailabilityEntry[];
    expect(result).toHaveLength(3);
    expect(result.find((a) => a.id === 'parent')?.start).toBe(
      '2026-11-21T10:00:00.000Z',
    );
    expect(result.find((a) => a.id === 'child1')?.start).toBe(
      '2026-11-22T10:00:00.000Z',
    );
    expect(result.find((a) => a.id === 'child2')?.start).toBe(
      '2026-11-23T10:00:00.000Z',
    );
  });
});
