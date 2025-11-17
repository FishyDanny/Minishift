import { AvailabilityService } from '../../../../src/services/availability.service';
import * as availabilityRepository from '../../../../src/data-access/availability.repository';
import { RepeatOptions } from '../../../../../shared/types/availability.types';
import { resetMockData } from '../../../helpers/mockDatabase';
import { createTestAvailability } from '../../../helpers/factories';

//mock the repositories
jest.mock('../../../../src/data-access/availability.repository');

describe('deleteAvailability', () => {
  beforeEach(() => {
    resetMockData();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should throw an error if no ID is provided', async () => {
    await expect(
      AvailabilityService.deleteAvailability('', false),
    ).rejects.toThrow('Availability ID is required');
  });

  it('should not delete if any availability in the series is already in the past', async () => {
    const past = new Date();
    past.setUTCDate(past.getUTCDate() - 1);
    past.setUTCHours(23, 59, 0, 0);
    const pastEntry = createTestAvailability({
      start: past.toISOString(),
      id: 'past-avail',
    });

    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue([pastEntry]);

    await expect(
      AvailabilityService.deleteAvailability('past-avail', false),
    ).rejects.toThrow(
      'Cannot delete availability that has already started or is in the past',
    );
  });

  it('should delete a single availability when it is not part of a repeat series', async () => {
    const avail = createTestAvailability({ id: 'single-1' });

    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue([avail]);

    (
      availabilityRepository.deleteAvailabilities as jest.Mock
    ).mockResolvedValue([avail]);

    const result = await AvailabilityService.deleteAvailability(
      'single-1',
      false,
    );

    expect(result).toEqual([avail]);
    expect(availabilityRepository.deleteAvailabilities).toHaveBeenCalledWith([
      'single-1',
    ]);
  });

  it('should delete a parent availability and reassign children with repeat logic', async () => {
    const repeatEnd = new Date();
    repeatEnd.setUTCDate(repeatEnd.getUTCDate() + 5);
    repeatEnd.setUTCHours(23, 59, 0, 0);

    const parent = createTestAvailability({
      id: 'parent',
      repeat: RepeatOptions.Daily,
      repeat_end: repeatEnd.toISOString(),
    });

    const mockSeries = [];
    for (let i = 1; i < 5; i++) {
      const childStart = new Date(parent.start);
      childStart.setUTCDate(childStart.getUTCDate() + i);

      const childEnd = new Date(parent.end);
      childEnd.setUTCDate(childEnd.getUTCDate() + i);

      const child = createTestAvailability({
        id: `child-${i}`,
        parent_id: parent.id,
        start: childStart.toISOString(),
        end: childEnd.toISOString(),
      });
      mockSeries.push(child);
    }

    mockSeries.unshift(parent);

    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue(mockSeries);

    (
      availabilityRepository.deleteAvailabilities as jest.Mock
    ).mockResolvedValue([parent]);

    const newParent = { ...mockSeries[1], parent_id: null };
    const updatedChildren = mockSeries.slice(2).map((child) => ({
      ...child,
      parent_id: newParent.id,
    }));

    updatedChildren.forEach((child) =>
      (
        availabilityRepository.updateAvailability as jest.Mock
      ).mockResolvedValue(child),
    );
    (availabilityRepository.updateAvailability as jest.Mock).mockResolvedValue(
      newParent,
    );
    const result = await AvailabilityService.deleteAvailability(
      'parent',
      false,
    );

    expect(result).toEqual({
      deletedParent: [parent.id],
      newParent: newParent.id,
      reassignedChildren: updatedChildren.map((child) => child.id),
    });

    expect(availabilityRepository.updateAvailability).toHaveBeenCalledWith(
      newParent,
    );
    updatedChildren.forEach((child) =>
      expect(availabilityRepository.updateAvailability).toHaveBeenCalledWith(
        child,
      ),
    );

    expect(availabilityRepository.deleteAvailabilities).toHaveBeenCalledWith([
      parent.id,
    ]);
  });

  it('should delete all availabilities (parent and children) without reassigning a new parent', async () => {
    const repeatEnd = new Date();
    repeatEnd.setUTCDate(repeatEnd.getUTCDate() + 5);
    repeatEnd.setUTCHours(23, 59, 0, 0);

    const parent = createTestAvailability({
      id: 'parent',
      repeat: RepeatOptions.Daily,
      repeat_end: repeatEnd.toISOString(),
    });

    const mockSeries = [];
    for (let i = 1; i < 5; i++) {
      const childStart = new Date(parent.start);
      childStart.setUTCDate(childStart.getUTCDate() + i);

      const childEnd = new Date(parent.end);
      childEnd.setUTCDate(childEnd.getUTCDate() + i);

      const child = createTestAvailability({
        id: `child-${i}`,
        parent_id: parent.id,
        start: childStart.toISOString(),
        end: childEnd.toISOString(),
      });
      mockSeries.push(child);
    }

    mockSeries.unshift(parent);
    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue(mockSeries);

    (
      availabilityRepository.deleteAvailabilities as jest.Mock
    ).mockResolvedValue(mockSeries);

    const result = await AvailabilityService.deleteAvailability('parent', true);
    expect(result).toEqual(mockSeries);

    expect(availabilityRepository.deleteAvailabilities).toHaveBeenCalledWith(
      mockSeries.map((avail) => avail.id),
    );
  });

  it('should throw an error when trying to delete all availabilities (parent and children) with a parent in the past', async () => {
    const pastStart = new Date();
    pastStart.setUTCDate(pastStart.getUTCDate() - 1);
    pastStart.setUTCHours(9, 0, 0, 0);

    const pastEnd = new Date();
    pastEnd.setUTCDate(pastEnd.getUTCDate() - 1);
    pastEnd.setUTCHours(17, 0, 0, 0);

    const repeatEnd = new Date();
    repeatEnd.setUTCDate(repeatEnd.getUTCDate() + 4);
    repeatEnd.setUTCHours(23, 59, 0, 0);

    const parent = createTestAvailability({
      id: 'parent',
      start: pastStart.toISOString(),
      end: pastEnd.toISOString(),
      repeat: RepeatOptions.Daily,
      repeat_end: repeatEnd.toISOString(),
    });

    const mockSeries = [];
    for (let i = 1; i < 5; i++) {
      const childStart = new Date(parent.start);
      childStart.setUTCDate(childStart.getUTCDate() + i);

      const childEnd = new Date(parent.end);
      childEnd.setUTCDate(childEnd.getUTCDate() + i);

      const child = createTestAvailability({
        id: `child-${i}`,
        parent_id: parent.id,
        start: childStart.toISOString(),
        end: childEnd.toISOString(),
      });
      mockSeries.push(child);
    }

    mockSeries.unshift(parent);

    (
      availabilityRepository.getAvailabilitySeries as jest.Mock
    ).mockResolvedValue(mockSeries);

    await expect(
      AvailabilityService.deleteAvailability('parent', true),
    ).rejects.toThrow(
      'Cannot delete availability that has already started or is in the past',
    );
  });
});
