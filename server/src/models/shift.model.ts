// server/src/models/shift.model.ts

/**
 * Interface representing a work shift.
 * Includes details such as employee ID, start and end times, location, department, and role.
 * All fields are required.
 * @interface Shift
 * @property {string} id - Unique identifier for the shift.
 * @property {string} employee_id - Identifier for the employee assigned to the shift.
 * @property {string} company_id - Identifier for the company.
 * @property {string} created_by - Identifier for the user who created the shift.
 * @property {Date} time_start - Start time of the shift.
 * @property {Date} time_end - End time of the shift.
 * @property {string} location - Location where the shift takes place.
 * @property {string} role_tag - Role of the employee during the shift.
 * @property {'scheduled' | 'active' | 'completed' | 'cancelled'} status - Current status of the shift.
 * @property {Date} created_at - Timestamp when the shift was created.
 */
export interface Shift {
    id: string;
    company_id: string;
    created_by: string;
    employee_id: string;
    role_tag: string;
    time_start: Date;
    time_end: Date;
    location: string;
    status: 'scheduled' | 'active' | 'completed' | 'cancelled';
    created_at: Date;
}