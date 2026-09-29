export interface Roster {
  id: string;
  company_id: string;
  department_id: string;
  start_date: string;
  end_date: string;
  status: 'draft' | 'active' | 'archived';
  created_at?: string;
}

/** Which limit a rostered week breaches, in the solver's own vocabulary. */
export type ComplianceRule = 'daily' | 'monthly' | 'rest';

/**
 * One breach found in a week that has already been rostered.
 *
 * The auto-scheduler refuses to *propose* a breach, but shifts assigned by
 * hand on the roster grid bypass it entirely — so a published week still has
 * to be audited rather than assumed clean.
 */
export interface RosterViolation {
  employeeId: string;
  employeeName: string;
  rule: ComplianceRule;
  detail: string;
}

/**
 * What the publish confirmation reports about a week. Every field is computed
 * from the shifts actually in the range; there are no estimates here, and
 * deliberately no labour cost — the schema holds no pay rates, so any dollar
 * figure would be invented.
 */
export interface RosterPublishPreview {
  weekStart: string;
  weekEnd: string;
  rosterIds: number[];
  totalShifts: number;
  assignedShifts: number;
  unassignedShifts: number;
  totalHours: number;
  staffCount: number;
  violations: RosterViolation[];
  alreadyPublished: boolean;
  /**
   * Whether publishing will actually email staff. False until an email
   * provider is configured (#73): notices are prepared but only logged.
   */
  emailEnabled: boolean;
}

/** What happened to the staff notices a publish prepares (#122). */
export interface RosterNoticeSummary {
  /** Rostered people a notice was prepared for (sample staff excluded). */
  staffNotified: number;
  /** False while email only logs locally, so nobody actually received it. */
  emailEnabled: boolean;
}

/** The outcome of committing a week. */
export interface RosterPublishResult {
  publishedAt: string;
  rosterIds: number[];
  shiftsPublished: number;
  /** The saved receipt for this publish (see receipt.types.ts). */
  receiptId: number;
  notices: RosterNoticeSummary;
}
