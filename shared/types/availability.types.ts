export enum RepeatOptions {
  None = 'None',
  Daily = 'Daily',
  Weekly = 'Weekly',
  Fortnightly = 'Fortnightly',
  Monthly = 'Monthly',
  Weekday = 'Weekday',
  Weekend = 'Weekend',
}

export interface AvailabilityEntry {
  id: string;
  start: string;
  end: string;
  full_day: boolean;
  repeat: RepeatOptions;
  repeat_end?: string;
  employee_id: string;
  parent_id?: string;
  company_id: string;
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
