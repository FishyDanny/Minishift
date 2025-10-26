import { Role, EmploymentType } from '../../../shared/types/user.types';

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  role: Role;
  employment_type: EmploymentType;
  company_id: string;
  created_at: Date;
}
