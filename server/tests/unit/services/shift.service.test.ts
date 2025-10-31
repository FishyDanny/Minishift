import { ShiftService } from '../../../src/services/shift.service';
import * as shiftRepository from '../../../src/data-access/shift.repository';
import { Role } from '../../../../shared/types/user.types';

// Mock the repository
jest.mock('../../../src/data-access/shift.repository', () => ({
  createShift: jest.fn(),
}));

describe('ShiftService.createShift', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockShift = {
    id: 1,
    time_start: new Date(),
    time_end: new Date(),
    role: Role.TeamMember,
    employee_id: 'test-employee',
  };

  it('should create a regular day shift', async () => {
    // Arrange
    const startDate = new Date('2023-12-01T09:00:00');
    const endDate = new Date('2023-12-01T17:00:00');
    const role = Role.TeamMember;
    const rosterId = 1;
    const userId = 'user123';
    const companyId = 'company123';

    (shiftRepository.createShift as jest.Mock).mockResolvedValue(mockShift);

    // Act
    await ShiftService.createShift(
      startDate,
      endDate,
      role,
      rosterId,
      userId,
      companyId,
    );

    // Assert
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
    // Arrange
    const startDate = new Date('2023-12-01T22:00:00');
    const endDate = new Date('2023-12-02T06:00:00');
    const role = Role.TeamMember;
    const rosterId = 1;
    const userId = 'user123';
    const companyId = 'company123';

    (shiftRepository.createShift as jest.Mock).mockResolvedValue(mockShift);

    // Act
    await ShiftService.createShift(
      startDate,
      endDate,
      role,
      rosterId,
      userId,
      companyId,
    );

    // Assert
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

  it('should handle repository errors', async () => {
    // Arrange
    const startDate = new Date('2023-12-01T09:00:00');
    const endDate = new Date('2023-12-01T17:00:00');
    const error = new Error('Database error');

    (shiftRepository.createShift as jest.Mock).mockRejectedValue(error);

    // Act & Assert
    await expect(
      ShiftService.createShift(
        startDate,
        endDate,
        Role.TeamMember,
        1,
        'user123',
        'company123',
      ),
    ).rejects.toThrow('Database error');
  });

  it('should create shift with exact input parameters', async () => {
    // Arrange
    const startDate = new Date('2023-12-01T09:00:00');
    const endDate = new Date('2023-12-01T17:00:00');
    const role = Role.Manager;
    const rosterId = 2;
    const userId = 'user456';
    const companyId = 'company456';

    (shiftRepository.createShift as jest.Mock).mockResolvedValue(mockShift);

    // Act
    await ShiftService.createShift(
      startDate,
      endDate,
      role,
      rosterId,
      userId,
      companyId,
    );

    // Assert
    expect(shiftRepository.createShift).toHaveBeenCalledWith(
      startDate,
      endDate,
      role,
      rosterId,
      userId,
      companyId,
      false,
    );
    expect(shiftRepository.createShift).toHaveBeenCalledTimes(1);
  });
});
