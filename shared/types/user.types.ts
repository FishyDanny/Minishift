/**
 * enum containing 4 roles: team leader, team member, manager, admin
 */
export enum Role {
  Employee = 'employee',
  TeamLeader = 'team_leader',
  Manager = 'manager',
  Admin = 'admin',
}

/**
 * Defines the employment type
 */
export type EmploymentType = 'casual' | 'part-time' | 'full-time';

/**
 * @interface Employee
 * @param {string} id - staff id
 * @param {string} first_name
 * @param {string} last_name
 * @param {string} email
 * @param {Role} role - team leader/team member/manager/admin
 * @param {EmploymentType} employment_type - casual/part-time/full-time
 * @param {string} company_id
 * @param {string} created_at
 *
 */
export interface Employee {
  company_id: string;
  created_at: string;
  employment_type: string;
  first_name: string;
  id: string;
  last_name: string;
  role: Role;
  /** Email is selected by the auth layer and used for Stripe customer records. */
  email?: string;
}

export interface EmployeeSubset {
  id: string;
  role: string;
  first_name: string;
  last_name: string;
}
