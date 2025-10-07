// server/src/models/shift.model.ts

/**
 * Interface representing a work shift.
 * Includes details such as employee ID, start and end times, location, department, and role.
 * All fields are required.
 * @interface Shift
 * @property {string} id - Unique identifier for the shift.
 * @property {string} employeeId - Identifier for the employee assigned to the shift.
 * @property {string} organisationId - Identifier for the organisation.
 * @property {Date} startTime - Start time of the shift.
 * @property {Date} endTime - End time of the shift.
 * @property {string} location - Location where the shift takes place.
 * @property {string} department - Department associated with the shift.
 * @property {string} role_tag - Role of the employee during the shift.
 * @property {'scheduled' | 'active' | 'completed' | 'cancelled'} status - Current status of the shift.
 * @property {Date} createdAt - Timestamp when the shift was created.
 * @property {Date} updatedAt - Timestamp when the shift was last updated.
 */
export interface Shift {
    id: string;
    employeeId: string;
    organisationId: string;
    startTime: Date;
    endTime: Date;
    location: string;
    department: string;
    role_tag: string;
    status: 'scheduled' | 'active' | 'completed' | 'cancelled';
    createdAt: Date;
    updatedAt: Date;
}