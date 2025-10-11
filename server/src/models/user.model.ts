// server/src/models/user.model.ts

export interface User {
    id: string;
    first_name: string;
    last_name: string;
    role: 'employee' | 'team_leader' | 'manager' | 'admin';
    employment_type: 'casual' | 'part_time' | 'full_time';
    company_id: string;
    created_at: Date;
}