// utils/role.utils.ts or constants/role.constants.ts

import { Role } from '../../../shared/types/user.types';

/**
 * Role hierarchy from lowest to highest
 * employee -> team_leader -> manager -> admin
 */
const ROLE_HIERARCHY = [
  Role.TeamMember,
  Role.TeamLeader,
  Role.Manager,
  Role.Admin,
];

/**
 * Get the numeric level of a role (lower number = lower role)
 */
export const getRoleLevel = (role: string): number => {
  const index = ROLE_HIERARCHY.indexOf(role as Role);
  return index === -1 ? -1 : index;
};

/**
 * Check if an employee can bid on a shift based on role hierarchy
 * An employee can bid on shifts that require their role or lower
 * Admin cannot bid on any shifts
 *
 * @param employeeRole - The role of the employee trying to bid
 * @param shiftRole - The role required for the shift
 * @returns true if employee can bid, false otherwise
 */
export const canBidOnShift = (
  employeeRole: string,
  shiftRole: string,
): boolean => {
  // Admins cannot bid on shifts
  if (employeeRole === Role.Admin) {
    return false;
  }

  const employeeLevel = getRoleLevel(employeeRole);
  const shiftLevel = getRoleLevel(shiftRole);

  // Invalid roles
  if (employeeLevel === -1 || shiftLevel === -1) {
    return false;
  }

  // Employee can bid if their role is equal or higher than shift requirement
  // (higher level number = higher role)
  return employeeLevel >= shiftLevel;
};

/**
 * Get all roles that an employee can bid on (their role and below)
 * @param employeeRole - The role of the employee
 * @returns Array of roles the employee can bid on
 */
export const getBiddableRoles = (employeeRole: string): string[] => {
  // Admins cannot bid
  if (employeeRole === Role.Admin) {
    return [];
  }

  const employeeLevel = getRoleLevel(employeeRole);
  if (employeeLevel === -1) {
    return [];
  }

  // Return all roles from team_member up to and including employee's role
  return ROLE_HIERARCHY.slice(0, employeeLevel + 1);
};
