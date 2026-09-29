// Per-company compliance thresholds. These are the hard limits the
// auto-scheduler solves against and the HR violation feed reports on, so they
// are the same numbers quoted on the marketing site.

export interface ComplianceLimits {
  /** Maximum hours an employee may be scheduled in one local day. */
  maxDailyHours: number;
  /** Maximum hours an employee may be scheduled in one calendar month. */
  maxMonthlyHours: number;
  /** Minimum rest between the end of one shift and the start of the next. */
  minRestHours: number;
}

export interface CompanySettings extends ComplianceLimits {
  companyId: string;
  companyName: string;
  /**
   * IANA timezone for the venue. Compliance limits are rules about the
   * venue's day, so this decides where a "day" starts for the daily cap and
   * what counts as consecutive days for the rest period.
   */
  timezone: string;
  updatedAt: string;
  /**
   * False until the venue has saved its settings once, even unchanged. The
   * getting-started checklist asks an owner to confirm their limits, and the
   * defaults are often right, so saving them as they are has to count.
   */
  confirmed?: boolean;
}

/** Timezone used when a company has not chosen one. */
export const DEFAULT_TIMEZONE = 'Australia/Sydney';

/** Offered in Settings. Australian venues are the market the product targets. */
export const SUPPORTED_TIMEZONES = [
  'Australia/Sydney',
  'Australia/Melbourne',
  'Australia/Brisbane',
  'Australia/Adelaide',
  'Australia/Perth',
  'Australia/Hobart',
  'Australia/Darwin',
  'Pacific/Auckland',
  'UTC',
] as const;

/** Statutory defaults applied when a company has never saved its own. */
export const DEFAULT_COMPLIANCE_LIMITS: ComplianceLimits = {
  maxDailyHours: 12,
  maxMonthlyHours: 152,
  minRestHours: 10,
};

/** Bounds enforced by both the API and the settings form. */
export const COMPLIANCE_LIMIT_BOUNDS = {
  maxDailyHours: { min: 1, max: 24 },
  maxMonthlyHours: { min: 1, max: 744 },
  minRestHours: { min: 0, max: 24 },
} as const;
