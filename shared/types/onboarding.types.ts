/**
 * The getting-started checklist an owner sees on their first sessions.
 *
 * docs/GTM.md §6 calls the empty first session the leak that loses trials:
 * signup drops the owner into a calendar with nothing in it and no stated
 * next step. These are the four steps between signing up and the activation
 * event, in the order they have to happen.
 */
export type OnboardingStepId =
  | 'venue'
  | 'staff'
  | 'availability'
  | 'shifts'
  | 'schedule'
  | 'publish';

/**
 * Progress is derived from the data itself on every read rather than stored
 * as flags. A venue that adds staff by invite code, imports availability, or
 * builds a roster before ever opening the checklist sees those steps already
 * ticked, and nothing can drift out of sync with reality.
 */
export interface OnboardingStatus {
  steps: Record<OnboardingStepId, boolean>;
  /** Counts behind the ticks, shown next to each step. */
  staffCount: number;
  availabilityCount: number;
  shiftCount: number;
  assignedShiftCount: number;
  publishedRosterCount: number;
  /** True once the company holds any row created by the sample week. */
  hasSampleData: boolean;
  /** All steps done — the checklist stops taking up the dashboard. */
  complete: boolean;
}

/** What loading or clearing the sample week did. */
export interface SampleDataResult {
  staffCreated: number;
  availabilityCreated: number;
  shiftsCreated: number;
  rostersCreated: number;
  weekStart: string;
}
