export interface Template {
  id: string;
  company_id: string;
  template_name: string;
  template_status: string;
  rosters: string[];
  created_by: string;
}

export interface TemplateRoster {
  id: string;
  roster_name: string;
  shifts: string[];
  /** Null only for a pre-010 row no template reached (see migration 010). */
  company_id?: string | null;
}

export interface TemplateShift {
  id: string;
  time_start: string;
  time_stop: string;
  role: string;
  /** Null only for a pre-010 row no template reached (see migration 010). */
  company_id?: string | null;
}

export const enumStatus = {
  Draft: 'Draft',
  Published: 'Published',
  Archived: 'Archived',
  Create: 'Create',
};
