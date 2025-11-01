import { Role } from './user.types';

/**
 * Defines the current status of a shift
 */
export type ShiftStatus = 'scheduled' | 'active' | 'completed' | 'cancelled';

/**
 * Interface representing a work shift.
 * Includes details such as employee ID, start and end times, location, department, and role.
 * @param {string} id - Unique identifier for the shift.
 * @param {string} employee_id - Identifier for the employee assigned to the shift.
 * @param {string} company_id - Identifier for the company.
 * @param {string} created_by - Identifier for the user who created the shift.
 * @param {string} time_start - Start time of the shift.
 * @param {string} time_end - End time of the shift.
 * @param {string} location - Location where the shift takes place.
 * @param {string} role_tag - Role of the employee during the shift.
 * @param {ShiftStatus} status - Current status of the shift.
 * @param {string} created_at - Timestamp when the shift was created.
 */
export interface Shift {
  id: string;
  company_id: string;
  created_by?: string;
  employee_id?: string | null;
  role_tag: Role;
  time_start: string;
  time_end: string;
  location: string;
  status: ShiftStatus;
  created_at: string;
}

export interface ShiftSubset {
  id: string;
  start: string;
  end: string;
}

export const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export enum ViewMode {
  Day = '1d',
  ThreeDay = '3d',
  Week = '7d',
  Month = '1m',

}

export interface ShiftAssignment {
  id: number;
  employee_id: string;
  start: Date;
  end: Date;
}
