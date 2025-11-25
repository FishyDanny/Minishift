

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
}

export interface TemplateShift {
  id: string;
  time_start: string;
  time_stop: string;
  role: string;
}

export const enumStatus = {
  Draft: 'Draft',
  Published: 'Published',
  Archived: 'Archived',
  Create: 'Create',
};