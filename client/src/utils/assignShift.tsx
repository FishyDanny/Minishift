// Classes and interfaces:
export class Shift {
    start_time: string;
    end_time: string;
    role: Role;
    rosterId: number;
    creatorId: string;
    companyId: string;
    isOvernight: boolean;
    shiftId: number | null;
    assigned?: string | null;
    constructor(
      start_time: string,
      end_time: string,
      role: Role,
      rosterId: number,
      creatorId: string,
      companyId: string,
      isOvernight: boolean,
      shiftId?: number | null,
      assigned: string | null = null,
    ) {
      this.start_time = start_time;
      this.end_time = end_time;
      this.role = role;
      this.rosterId = rosterId;
      this.creatorId = creatorId;
      this.companyId = companyId;
      this.isOvernight = isOvernight;
      this.shiftId = shiftId ?? null;
      this.assigned = assigned;
    }
}

export interface Roster {
    id: number;
    roster_name: string;
    date: string;
    shifts: [];
    assigned: string | null;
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

export enum Role {
    // eslint-disable-next-line no-unused-vars
    TeamLeader = 'team_leader',
    // eslint-disable-next-line no-unused-vars
    TeamMember = 'employee',
}

// Functions Below: 

