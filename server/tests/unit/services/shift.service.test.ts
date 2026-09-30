import { ShiftService } from '../../../src/services/shift.service';
import * as shiftRepository from '../../../src/data-access/shift.repository';
import * as rosterRepository from '../../../src/data-access/roster.repository';
import { Role } from '../../../../shared/types/user.types';
import { Shift } from '../../../../shared/types/shift.types';

// Mock the repositories
jest.mock('../../../src/data-access/shift.repository');
jest.mock('../../../src/data-access/roster.repository');

// createShift reads the venue timezone to decide whether a shift is overnight;
// this suite has no database behind it.
jest.mock('../../../src/data-access/settings.repository', () => {
  const { testCompanySettings } = jest.requireActual(
    '../../helpers/mockSettings',
  );
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

describe('ShiftService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockShift: Shift = {
    id: '1',
    time_start: new Date('2023-12-01T09:00:00Z'),
    time_end: new Date('2023-12-01T17:00:00Z'),
    role_tag: Role.Employee,
    employee_id: 'test-employee',
    company_id: 'test-company',
    location: 'Office',
    status: 'scheduled',
    created_at: new Date('2023-12-01T00:00:00Z'),
    employee: {
      first_name: 'Test',
      last_name: 'Employee',
    },
    is_trading: false,
  };

  describe('createShift', () => {
    it('should create a regular day shift', async () => {
      // Sydney Dec 1, 09:00 to 17:00 -- one venue day, whatever the server's.
      const startDate = new Date('2023-11-30T22:00:00Z');
      const endDate = new Date('2023-12-01T06:00:00Z');
      const role = Role.Employee;
      const rosterId = 1;
      const userId = 'user123';
      const companyId = 'company123';

      (shiftRepository.createShift as jest.Mock).mockResolvedValue(mockShift);

      await ShiftService.createShift(
        startDate,
        endDate,
        role,
        rosterId,
        userId,
        companyId,
      );

      expect(shiftRepository.createShift).toHaveBeenCalledWith(
        startDate,
        endDate,
        role,
        rosterId,
        userId,
        companyId,
        false, // isOvernight
      );
    });

    it('should correctly identify and create overnight shift', async () => {
      // Sydney Dec 1 22:00 to Dec 2 06:00. Both instants fall on Dec 1 in UTC,
      // so a server-clock answer here would be false.
      const startDate = new Date('2023-12-01T11:00:00Z');
      const endDate = new Date('2023-12-01T19:00:00Z');
      const role = Role.Employee;
      const rosterId = 1;
      const userId = 'user123';
      const companyId = 'company123';

      (shiftRepository.createShift as jest.Mock).mockResolvedValue(mockShift);

      await ShiftService.createShift(
        startDate,
        endDate,
        role,
        rosterId,
        userId,
        companyId,
      );

      expect(shiftRepository.createShift).toHaveBeenCalledWith(
        startDate,
        endDate,
        role,
        rosterId,
        userId,
        companyId,
        true, // isOvernight
      );
    });

    it('puts a shift with no roster on the roster for its local day', async () => {
      // 09:00 on Dec 1 in Sydney is still Nov 30 in UTC; the roster page asks
      // for Dec 1, so that is the roster the shift has to be listed on.
      const startDate = new Date('2023-11-30T22:00:00Z');
      const endDate = new Date('2023-12-01T06:00:00Z');

      (shiftRepository.createShift as jest.Mock).mockResolvedValue(mockShift);
      (
        rosterRepository.findOrCreateRosterForDate as jest.Mock
      ).mockResolvedValue(42);

      await ShiftService.createShift(
        startDate,
        endDate,
        Role.Employee,
        null,
        'user123',
        'company123',
      );

      expect(rosterRepository.findOrCreateRosterForDate).toHaveBeenCalledWith(
        'company123',
        '2023-12-01',
        'user123',
      );
      expect(shiftRepository.createShift).toHaveBeenCalledWith(
        startDate,
        endDate,
        Role.Employee,
        42,
        'user123',
        'company123',
        false,
      );
      expect(rosterRepository.updateRoster).toHaveBeenCalledWith(1, 42);
    });

    it('lists the shift on the roster it was given', async () => {
      (shiftRepository.createShift as jest.Mock).mockResolvedValue(mockShift);

      await ShiftService.createShift(
        new Date('2023-11-30T22:00:00Z'),
        new Date('2023-12-01T06:00:00Z'),
        Role.Employee,
        7,
        'user123',
        'company123',
      );

      expect(rosterRepository.findOrCreateRosterForDate).not.toHaveBeenCalled();
      expect(rosterRepository.updateRoster).toHaveBeenCalledWith(1, 7);
    });

    it('should handle repository errors', async () => {
      const startDate = new Date('2023-11-30T22:00:00Z');
      const endDate = new Date('2023-12-01T06:00:00Z');
      const error = new Error('Database error');

      (shiftRepository.createShift as jest.Mock).mockRejectedValue(error);

      await expect(
        ShiftService.createShift(
          startDate,
          endDate,
          Role.Employee,
          1,
          'user123',
          'company123',
        ),
      ).rejects.toThrow('Database error');
    });
  });

  describe('getShiftsByEmployee', () => {
    it('should return shifts for a specific employee', async () => {
      const employeeId = 'employee123';
      const mockRepoShifts = [
        { ...mockShift, id: 1 },
        { ...mockShift, id: 2 },
      ];

      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue(mockRepoShifts);

      const result = await ShiftService.getShiftsByEmployee(employeeId);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('1');
      expect(result[1].id).toBe('2');
      expect(shiftRepository.getScheduledShiftsByEmployee).toHaveBeenCalledWith(
        employeeId,
      );
    });

    it('should return empty array when no shifts found', async () => {
      const employeeId = 'employee123';

      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue(null);

      const result = await ShiftService.getShiftsByEmployee(employeeId);

      expect(result).toEqual([]);
    });
  });

  describe('getShiftById', () => {
    it('should return a specific shift by ID', async () => {
      const shiftId = 1;

      (shiftRepository.getShiftById as jest.Mock).mockResolvedValue(mockShift);

      const result = await ShiftService.getShiftById(shiftId);

      expect(result).toEqual(mockShift);
      expect(shiftRepository.getShiftById).toHaveBeenCalledWith(shiftId);
    });
  });

  describe('assignShift', () => {
    it('should assign shift when no overlap exists', async () => {
      const employeeId = 'employee123';
      const newShift = mockShift;

      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue([]);
      (shiftRepository.assignShift as jest.Mock).mockResolvedValue(newShift);

      const result = await ShiftService.assignShift(newShift, employeeId);

      expect(result).toEqual(newShift);
      expect(shiftRepository.assignShift).toHaveBeenCalledWith(
        newShift,
        employeeId,
      );
    });

    it('should throw error when shift overlaps with existing shift', async () => {
      const employeeId = 'employee123';
      const newShift: Shift = {
        ...mockShift,
        time_start: new Date('2023-12-01T10:00:00Z'),
        time_end: new Date('2023-12-01T18:00:00Z'),
      };

      const existingRepoShift = {
        ...mockShift,
        id: 1,
        time_start: new Date('2023-12-01T09:00:00Z'),
        time_end: new Date('2023-12-01T17:00:00Z'),
      };

      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue([existingRepoShift]);

      await expect(
        ShiftService.assignShift(newShift, employeeId),
      ).rejects.toThrow(
        `Employee with id: ${employeeId}, already has a shift assigned at this time.`,
      );

      expect(shiftRepository.assignShift).not.toHaveBeenCalled();
    });
  });

  describe('checkShiftOverlap', () => {
    it('should return true when shifts overlap', async () => {
      const employeeId = 'employee123';
      const newShift: Shift = {
        ...mockShift,
        time_start: new Date('2023-12-01T10:00:00Z'),
        time_end: new Date('2023-12-01T18:00:00Z'),
      };

      const existingRepoShift = {
        ...mockShift,
        id: 1,
        time_start: new Date('2023-12-01T09:00:00Z'),
        time_end: new Date('2023-12-01T17:00:00Z'),
      };

      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue([existingRepoShift]);

      const result = await ShiftService.checkShiftOverlap(newShift, employeeId);

      expect(result).toBe(true);
    });

    it('should return false when shifts do not overlap', async () => {
      const employeeId = 'employee123';
      const newShift: Shift = {
        ...mockShift,
        time_start: new Date('2023-12-01T18:00:00Z'),
        time_end: new Date('2023-12-01T22:00:00Z'),
      };

      const existingRepoShift = {
        ...mockShift,
        id: 1,
        time_start: new Date('2023-12-01T09:00:00Z'),
        time_end: new Date('2023-12-01T17:00:00Z'),
      };

      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue([existingRepoShift]);

      const result = await ShiftService.checkShiftOverlap(newShift, employeeId);

      expect(result).toBe(false);
    });

    it('should return false when employee has no existing shifts', async () => {
      const employeeId = 'employee123';
      const newShift = mockShift;

      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockResolvedValue([]);

      const result = await ShiftService.checkShiftOverlap(newShift, employeeId);

      expect(result).toBe(false);
    });
  });

  describe('getShiftsByDepartment', () => {
    it('should return all shifts for a company', async () => {
      const employeeId = 'employee123';
      const companyId = 'company123';
      const mockShifts = [mockShift, { ...mockShift, id: '2' }];

      (shiftRepository.getUserCompanyId as jest.Mock).mockResolvedValue(
        companyId,
      );
      (shiftRepository.getShiftsByCompany as jest.Mock).mockResolvedValue(
        mockShifts,
      );

      const result = await ShiftService.getShiftsByDepartment(employeeId);

      expect(result).toEqual(mockShifts);
      expect(shiftRepository.getUserCompanyId).toHaveBeenCalledWith(employeeId);
      expect(shiftRepository.getShiftsByCompany).toHaveBeenCalledWith(
        companyId,
      );
    });
  });

  describe('getShiftsByEmployeeFirstName', () => {
    it('should return shifts for employees matching first name', async () => {
      const employeeId = 'employee123';
      const searchName = 'John';
      const companyId = 'company123';
      const mockEmployees = [{ id: 'emp1' }, { id: 'emp2' }];
      const mockShifts = [mockShift];

      (shiftRepository.getUserCompanyId as jest.Mock).mockResolvedValue(
        companyId,
      );
      (
        shiftRepository.searchEmployeesByFirstName as jest.Mock
      ).mockResolvedValue(mockEmployees);
      (shiftRepository.getShiftsByEmployeeIds as jest.Mock).mockResolvedValue(
        mockShifts,
      );

      const result = await ShiftService.getShiftsByEmployeeFirstName(
        employeeId,
        searchName,
      );

      expect(result).toEqual(mockShifts);
      expect(shiftRepository.searchEmployeesByFirstName).toHaveBeenCalledWith(
        companyId,
        searchName,
      );
      expect(shiftRepository.getShiftsByEmployeeIds).toHaveBeenCalledWith([
        'emp1',
        'emp2',
      ]);
    });

    it('should return empty array when no employees found', async () => {
      const employeeId = 'employee123';
      const searchName = 'NonExistent';
      const companyId = 'company123';

      (shiftRepository.getUserCompanyId as jest.Mock).mockResolvedValue(
        companyId,
      );
      (
        shiftRepository.searchEmployeesByFirstName as jest.Mock
      ).mockResolvedValue([]);

      const result = await ShiftService.getShiftsByEmployeeFirstName(
        employeeId,
        searchName,
      );

      expect(result).toEqual([]);
      expect(shiftRepository.getShiftsByEmployeeIds).not.toHaveBeenCalled();
    });
  });

  describe('getUnassignedShiftsForMonth', () => {
    it('should return unassigned shifts for a specific month', async () => {
      const companyId = 'company123';
      const month = 11;
      const year = 2025;

      const mockShifts = [
        {
          id: '1',
          time_start: new Date('2025-11-01T09:00:00Z'),
          time_end: new Date('2025-11-01T17:00:00Z'),
        },
        {
          id: '2',
          time_start: new Date('2025-11-15T09:00:00Z'),
          time_end: new Date('2025-11-15T17:00:00Z'),
        },
      ];

      (
        shiftRepository.getUnassignedShiftsByCompanyAndDateRange as jest.Mock
      ).mockResolvedValue(mockShifts);

      const result = await ShiftService.getUnassignedShiftsForMonth(
        companyId,
        month,
        year,
      );

      expect(result).toEqual([
        {
          id: '1',
          start: new Date('2025-11-01T09:00:00Z'),
          end: new Date('2025-11-01T17:00:00Z'),
          role_tag: undefined,
        },
        {
          id: '2',
          start: new Date('2025-11-15T09:00:00Z'),
          end: new Date('2025-11-15T17:00:00Z'),
          role_tag: undefined,
        },
      ]);
      expect(
        shiftRepository.getUnassignedShiftsByCompanyAndDateRange,
      ).toHaveBeenCalledWith(
        companyId,
        expect.stringContaining('2025-11-01'),
        expect.stringContaining('2025-11-30'),
      );
    });
  });

  describe('bulkAssignShifts', () => {
    it('should successfully assign multiple shifts', async () => {
      const assignments = [
        { shift_id: 1, employee_id: 'emp1' },
        { shift_id: 2, employee_id: 'emp2' },
      ];

      (shiftRepository.updateShiftEmployee as jest.Mock).mockResolvedValue(
        undefined,
      );

      await ShiftService.bulkAssignShifts(assignments);

      expect(shiftRepository.updateShiftEmployee).toHaveBeenCalledTimes(2);
      expect(shiftRepository.updateShiftEmployee).toHaveBeenCalledWith(
        1,
        'emp1',
      );
      expect(shiftRepository.updateShiftEmployee).toHaveBeenCalledWith(
        2,
        'emp2',
      );
    });

    it('should throw error when bulk assignment fails', async () => {
      const assignments = [
        { shift_id: 1, employee_id: 'emp1' },
        { shift_id: 2, employee_id: 'emp2' },
      ];

      const error = new Error('Database error');
      (shiftRepository.updateShiftEmployee as jest.Mock).mockRejectedValue(
        error,
      );

      await expect(ShiftService.bulkAssignShifts(assignments)).rejects.toThrow(
        'Failed to bulk assign shifts: Database error',
      );
    });
  });

  describe('getExistingShiftsForScheduling', () => {
    it('should return assigned shifts within date range', async () => {
      const companyId = 'company123';
      const month = 11;
      const year = 2025;

      const mockShifts = [
        {
          id: 1,
          employee_id: 'emp1',
          time_start: new Date('2025-11-01T09:00:00Z'),
          time_end: new Date('2025-11-01T17:00:00Z'),
        },
        {
          id: 2,
          employee_id: 'emp2',
          time_start: new Date('2025-11-15T09:00:00Z'),
          time_end: new Date('2025-11-15T17:00:00Z'),
        },
      ];

      (
        shiftRepository.getAssignedShiftsByCompany as jest.Mock
      ).mockResolvedValue(mockShifts);

      const result = await ShiftService.getExistingShiftsForScheduling(
        companyId,
        month,
        year,
      );

      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('employee_id');
      expect(result[0]).toHaveProperty('start');
      expect(result[0]).toHaveProperty('end');
    });

    it('should return empty array when no shifts exist', async () => {
      const companyId = 'company123';
      const month = 11;
      const year = 2025;

      (
        shiftRepository.getAssignedShiftsByCompany as jest.Mock
      ).mockResolvedValue([]);

      const result = await ShiftService.getExistingShiftsForScheduling(
        companyId,
        month,
        year,
      );

      expect(result).toEqual([]);
    });

    it('should handle errors gracefully and return empty array', async () => {
      const companyId = 'company123';
      const month = 11;
      const year = 2025;

      (
        shiftRepository.getAssignedShiftsByCompany as jest.Mock
      ).mockRejectedValue(new Error('Database error'));

      await expect(
        ShiftService.getExistingShiftsForScheduling(companyId, month, year),
      ).rejects.toThrow(
        'Failed to get existing shifts for scheduling: Database error',
      );
    });
  });
});
