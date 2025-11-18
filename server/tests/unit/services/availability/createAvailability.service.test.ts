import { AvailabilityService } from '../../../../src/services/availability.service';
import * as availabilityRepository from '../../../../src/data-access/availability.repository';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../../../shared/types/availability.types';
import { Employee } from '../../../../../shared/types/user.types';
import { resetMockData } from '../../../helpers/mockDatabase';
import {
  createTestAvailability,
  createTestUser,
} from '../../../helpers/factories';

//mock the repositories
jest.mock('../../../../src/data-access/availability.repository');

describe('createAvailability', () => {
  let employee: Employee;
  beforeEach(() => {
    employee = createTestUser();
    resetMockData();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create a single availability when no repeat is set', async () => {
    const availability: AvailabilityEntry = createTestAvailability({
      employee_id: employee.id,
      repeat: RepeatOptions.None,
    });

    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue([]);
    (availabilityRepository.createAvailability as jest.Mock).mockImplementation(
      async (data) => ({
        ...data,
        id: 'availability-1',
      }),
    );

    const result = await AvailabilityService.createAvailability(availability);

    expect(result).toHaveLength(1);
    expect(result[0].employee_id).toBe(employee.id);
    expect(availabilityRepository.createAvailability).toHaveBeenCalledTimes(1);
  });

  it('should throw an error if availability partially overlaps an existing entry', async () => {
    const existingAvailability: AvailabilityEntry = createTestAvailability({
      employee_id: employee.id,
      id: 'existing-1',
    });

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const start = new Date(tomorrow);
    start.setUTCHours(12, 0, 0, 0);

    // New availability that overlaps
    const newAvailability: AvailabilityEntry = createTestAvailability({
      employee_id: employee.id,
      start: start.toISOString(),
      end: existingAvailability.end,
    });

    // Mock repository to return existing availability
    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue([existingAvailability]);

    // Expect the service to throw an overlap error
    await expect(
      AvailabilityService.createAvailability(newAvailability),
    ).rejects.toThrow('You already have availability during this time.');
  });

  it('should throw an error if availability completely overlaps an existing entry', async () => {
    const existingAvailability: AvailabilityEntry = createTestAvailability({
      employee_id: employee.id,
      id: 'existing-1',
    });

    const newAvailability: AvailabilityEntry = createTestAvailability({
      employee_id: employee.id,
      start: existingAvailability.start,
      end: existingAvailability.end,
    });

    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue([existingAvailability]);

    await expect(
      AvailabilityService.createAvailability(newAvailability),
    ).rejects.toThrow('You already have availability during this time.');
  });

  it('should create a multiday availability as a single entry', async () => {
    const today = new Date();
    const dayAfterTomorrow = new Date(today);
    dayAfterTomorrow.setDate(today.getDate() + 2);

    const end = new Date(dayAfterTomorrow);
    end.setUTCHours(17, 0, 0, 0);

    const availability: AvailabilityEntry = createTestAvailability({
      employee_id: employee.id,
      end: end.toISOString(),
    });

    (
      availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
    ).mockResolvedValue([]);
    (availabilityRepository.createAvailability as jest.Mock).mockImplementation(
      async (data) => ({ ...data, id: 'availability-1' }),
    );

    const result = await AvailabilityService.createAvailability(availability);

    expect(result).toHaveLength(1);
    expect(result[0].employee_id).toBe(employee.id);
    expect(result[0].start).toBe(availability.start);
    expect(result[0].end).toBe(end.toISOString());
  });

  describe('Create Repeats', () => {
    const getExpectedCount = (
      repeat: RepeatOptions,
      startDate: Date,
      repeatEnd: Date,
    ) => {
      const current = new Date(startDate);
      let count = 0;

      // Handle the case where repeatEnd is before startDate
      if (repeatEnd < startDate) return 0;

      switch (repeat) {
        case RepeatOptions.Daily:
          while (current <= repeatEnd) {
            count++;
            current.setUTCDate(current.getUTCDate() + 1);
          }
          break;

        case RepeatOptions.Weekly:
          while (current <= repeatEnd) {
            count++;
            current.setUTCDate(current.getUTCDate() + 7);
          }
          break;

        case RepeatOptions.Fortnightly:
          while (current <= repeatEnd) {
            count++;
            current.setUTCDate(current.getUTCDate() + 14);
          }
          break;

        case RepeatOptions.Monthly:
          while (current <= repeatEnd) {
            count++;
            current.setMonth(current.getMonth() + 1);
          }
          break;

        case RepeatOptions.Weekday:
          while (current <= repeatEnd) {
            const day = current.getUTCDay();
            if (day >= 1 && day <= 5) count++;
            current.setUTCDate(current.getUTCDate() + 1);
          }
          break;

        case RepeatOptions.Weekend:
          while (current <= repeatEnd) {
            const day = current.getUTCDay();
            if (day === 0 || day === 6) count++;
            current.setUTCDate(current.getUTCDate() + 1);
          }
          break;

        default:
          break;
      }
      return count;
    };

    const repeatOptions: RepeatOptions[] = [
      RepeatOptions.Daily,
      RepeatOptions.Weekly,
      RepeatOptions.Fortnightly,
      RepeatOptions.Monthly,
      RepeatOptions.Weekday,
      RepeatOptions.Weekend,
    ];

    repeatOptions.forEach((repeat) => {
      it(`should create correct number of ${repeat} availabilities`, async () => {
        const startDate = new Date();
        startDate.setUTCDate(startDate.getUTCDate() + 1);
        startDate.setUTCHours(9, 0, 0, 0);

        const endDate = new Date();
        endDate.setUTCDate(endDate.getUTCDate() + 1);
        endDate.setUTCHours(17, 0, 0, 0);

        // Set repeatEnd to 2 months from tomorrow
        const repeatEnd = new Date(endDate);
        repeatEnd.setMonth(repeatEnd.getMonth() + 2);

        const availability: AvailabilityEntry = createTestAvailability({
          employee_id: employee.id,
          repeat_end: repeatEnd.toISOString(),
          repeat,
        });

        (
          availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
        ).mockResolvedValue([]);
        const savedAvailabilities: AvailabilityEntry[] = [];
        (
          availabilityRepository.createAvailability as jest.Mock
        ).mockImplementation(async (data) => {
          const saved = { ...data, id: `availability-${Math.random()}` };
          savedAvailabilities.push(saved);
          return saved;
        });

        const result =
          await AvailabilityService.createAvailability(availability);

        let expectedCount = getExpectedCount(repeat, startDate, repeatEnd);

        if (
          repeat === RepeatOptions.Weekday ||
          repeat === RepeatOptions.Weekend
        ) {
          const today = new Date().getUTCDay();
          if (
            (repeat === RepeatOptions.Weekend && today >= 1 && today <= 5) ||
            (repeat === RepeatOptions.Weekday && (today === 0 || today === 6))
          ) {
            expectedCount += 1;
          }
        }

        expect(result).toHaveLength(expectedCount);
        expect(result.every((entry) => entry.employee_id === employee.id)).toBe(
          true,
        );

        // Check repeats have the correct parent id
        const parentAvailability = result[0];
        expect(parentAvailability.parent_id).toBeUndefined();

        result.slice(1).forEach((childAvailability) => {
          expect(childAvailability.parent_id).toBe(parentAvailability.id);
        });

        const allChildrenHaveParent = result.every((entry, index) => {
          if (index === 0) {
            return entry.parent_id === undefined;
          } else {
            return entry.parent_id === parentAvailability.id;
          }
        });
        expect(allChildrenHaveParent).toBe(true);
      });
    });

    it('should not allow creating a multiday availability with repeat options', async () => {
      const startDate = new Date();
      startDate.setUTCDate(startDate.getUTCDate() + 1);
      startDate.setUTCHours(9, 0, 0, 0);

      const endDate = new Date(startDate);
      endDate.setUTCDate(endDate.getUTCDate() + 2);

      const repeatEnd = new Date(endDate);
      repeatEnd.setMonth(repeatEnd.getDate() + 10);

      const availability: AvailabilityEntry = createTestAvailability({
        employee_id: employee.id,
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        repeat_end: repeatEnd.toISOString(),
        repeat: RepeatOptions.Daily,
      });

      await expect(
        AvailabilityService.createAvailability(availability),
      ).rejects.toThrow(
        'You cannot create a daily repeat availability for more than one day.',
      );
    });

    it('Throw an error if a repeat overlaps with an availability', async () => {
      const startDate = new Date();
      startDate.setUTCDate(startDate.getUTCDate() + 3);
      startDate.setUTCHours(9, 0, 0, 0);

      const endDate = new Date(startDate);
      endDate.setUTCHours(17, 0, 0, 0);
      const existingAvailability: AvailabilityEntry = createTestAvailability({
        employee_id: employee.id,
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        id: 'existing-1',
      });

      const errorAvailStart = new Date();
      errorAvailStart.setUTCDate(errorAvailStart.getUTCDate() + 1);
      errorAvailStart.setUTCHours(9, 0, 0, 0);

      const errorAvailEnd = new Date();
      errorAvailEnd.setUTCDate(errorAvailEnd.getUTCDate() + 1);
      errorAvailEnd.setUTCHours(17, 0, 0, 0);

      const errorAvailRepeatEnd = new Date();
      errorAvailRepeatEnd.setUTCDate(errorAvailRepeatEnd.getUTCDate() + 5);
      errorAvailRepeatEnd.setUTCHours(17, 0, 0, 0);

      const newAvailability: AvailabilityEntry = createTestAvailability({
        employee_id: employee.id,
        start: errorAvailStart.toISOString(),
        end: errorAvailEnd.toISOString(),
        repeat: RepeatOptions.Daily,
        repeat_end: errorAvailRepeatEnd.toISOString(),
        id: 'new-2',
      });

      (
        availabilityRepository.getAvailabilitiesByEmployee as jest.Mock
      ).mockResolvedValue([existingAvailability]);

      await expect(
        AvailabilityService.createAvailability(newAvailability),
      ).rejects.toThrow(
        'The repeated availability conflicts with an existing availability.',
      );
    });
  });
});
