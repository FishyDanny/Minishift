export interface Availability {
  id: string;
  employee_id: string;
  start_time: string;
  end_time: string;
  status: 'available' | 'unavailable' | 'preferred';
  created_at?: string;
  notes?: string;
}

export interface Bid {
  id: string;
  employee_id: string;
  shift_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  priority?: number;
}

export interface AvailabilitySubset {
  id: string;
  employee_id: string;
  start: string;
  end: string;
}
