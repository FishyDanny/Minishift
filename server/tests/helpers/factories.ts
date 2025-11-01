import { mockData } from './mockDatabase';
import { Employee, Role } from '../../../shared/types/user.types';
import { Shift } from '../../../shared/types/shift.types';
import { Roster } from '../../../shared/types/roster.types';
import { Availability } from '../../../shared/types/availability.types';

export const createTestUser = (overrides: Partial<Employee> = {}): Employee => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const user: Employee = {
    id: `user-${timestamp}-${random}`,
    first_name: 'Test',
    last_name: 'User',
    email: `test-${timestamp}@example.com`,
    role: Role.TeamMember,
    employment_type: 'full-time',
    company_id: 'test-company-123',
    created_at: new Date().toISOString(),
    ...overrides,
  };
  mockData.profiles.set(user.id, user);
  return user;
};

export const createTestShift = (overrides: Partial<Shift> = {}): Shift => {
  const numericId = Math.floor(Math.random() * 100000);
  const shift: Shift = {
    id: numericId.toString(), // Store as string but starts as number
    time_start: new Date('2025-11-01T09:00:00Z').toISOString(),
    time_end: new Date('2025-11-01T17:00:00Z').toISOString(),
    role_tag: Role.TeamMember,
    employee_id: 'test-user-123',
    company_id: 'test-company-123',
    status: 'scheduled',
    location: 'Office',
    created_at: new Date().toISOString(),
    created_by: 'test-user-123',
    ...overrides,
  };
  mockData.shifts.set(shift.id, shift);
  return shift;
};

export const createTestRoster = (overrides: Partial<Roster> = {}) => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const roster: Roster = {
    id: `roster-${timestamp}-${random}`,
    company_id: 'test-company-123',
    department_id: 'test-dept-123',
    start_date: '2025-11-01',
    end_date: '2025-11-30',
    status: 'active',
    ...overrides,
  };
  mockData.rosters.set(roster.id, roster);
  return roster;
};

export const createTestAvailability = (
  overrides: Partial<Availability> = {},
) => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  const availability: Availability = {
    id: `availability-${timestamp}-${random}`,
    employee_id: 'test-user-123',
    start_time: '2025-11-01T09:00:00Z',
    end_time: '2025-11-01T17:00:00Z',
    status: 'available',
    ...overrides,
  };
  mockData.availability.set(availability.id, availability);
  return availability;
};
