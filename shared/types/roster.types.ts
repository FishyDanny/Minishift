export interface Roster {
  id: string;
  company_id: string;
  department_id: string;
  start_date: string;
  end_date: string;
  status: 'draft' | 'active' | 'archived';
  created_at?: string;
}
