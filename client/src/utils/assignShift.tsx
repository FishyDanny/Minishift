export type ViewMode = '1d' | '3d' | '7d' | '1m';

export interface Shift {
  start_time: string;
  end_time: string;
  role: string;
  assigned?: string | null;
  rosterId: number;
  creatorId: string;
  companyId: string;
  isOvernight: boolean;
  shiftId: number | null;
}

export interface Roster {
  id: number;
  roster_name: string;
  date: string;
  shifts: Shift[];
}

export interface Profile {
  company_id: string;
  created_at: string;
  employment_type: string;
  first_name: string;
  id: string;
  last_name: string;
  role: string;
}

export interface Option {
  label: string;
  value: string | number;
}

export interface TemporaryTemplate {
  label: string;
  value: string;
}

/* eslint-disable no-unused-vars */
export enum Role {
  TeamLeader = 'team_leader',
  TeamMember = 'employee',
}
/* eslint-enable no-unused-vars */
