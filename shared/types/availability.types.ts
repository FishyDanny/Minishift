export enum RepeatOptions {
  None = 'None',
  Daily = 'Daily',
  Weekly = 'Weekly',
  Fortnightly = 'Fortnightly',
  Monthly = 'Monthly',
}

export interface AvailabilityEntry {
  id: string;
  date_start: Date;
  date_end: Date;
  time_start: string;
  time_end: string;
  full_day: boolean;
  repeat: RepeatOptions;
  repeatEnd?: Date;
  created_at: Date;
  employee_id: string;
  parent_id?: string;
}

export interface AvailabilityEntryOverride {
  id: string;
  date: Date;
  time_start: string;
  time_end: string;
  parent_id: string;
}

export enum DefaultWorkTimes {
  start = '09:00',
  end = '17:00',
  dayStart = '00:00',
  dayEnd = '23:59',
}

export enum DayOptions {
  full = 'Full Day',
  custom = 'Custom Day',
  multi = 'Multi Day',
  single = 'Single Day',
}
