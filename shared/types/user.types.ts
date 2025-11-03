/**
 * enum containing 4 roles: team leader, team member, manager, admin
 */
export enum Role {
  TeamLeader = 'team_leader',
  TeamMember = 'team_member',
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
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  employment_type: EmploymentType;
  company_id: string;
  created_at: string;
}

export interface EmployeeSubset {
  id: string;
  role: string;
  first_name: string;
  last_name: string;
}
