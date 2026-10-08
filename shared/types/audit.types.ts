/**
 * The shift audit trail (#4): an append-only record of what happened to
 * shifts, trades, bids and published weeks, and who did it.
 */

export const AUDIT_EVENT_TYPES = [
  'shift.created',
  'shift.updated',
  'shift.assigned',
  'shift.unassigned',
  'shift.cancelled',
  'shift.deleted',
  'roster.published',
  'trade.posted',
  'trade.post_cancelled',
  'trade.offered',
  'trade.owner_accepted',
  'trade.owner_rejected',
  'trade.approved',
  'trade.rejected',
  'trade.offer_cancelled',
  'bid.placed',
  'bid.withdrawn',
] as const;

export type AuditEventType = (typeof AUDIT_EVENT_TYPES)[number];

/** Who did it: a person, an API key, the auto-scheduler, or the system. */
export type AuditActorKind = 'user' | 'api_key' | 'solver' | 'system';

export interface AuditActor {
  kind: AuditActorKind;
  /** Set for `user`. */
  profileId: string | null;
  /** Set for `api_key`. */
  apiKeyId: string | null;
}

/** JSON the detail column can hold. Never a secret, and no free-text notes. */
export type AuditDetailValue =
  | string
  | number
  | boolean
  | null
  | AuditDetailValue[]
  | { [key: string]: AuditDetailValue };

export type AuditDetail = { [key: string]: AuditDetailValue };

/** What a service hands to AuditService.record. */
export interface AuditEventInput {
  companyId: string;
  type: AuditEventType;
  /** Null is recorded as the system, so no write is ever unattributed. */
  actor: AuditActor | null;
  shiftId?: number | string | null;
  rosterId?: number | string | null;
  tradeId?: string | null;
  /** The person the event is about, such as the new assignee. */
  subjectEmployeeId?: string | null;
  detail?: AuditDetail;
}

/** A stored event, as the audit page and the CSV read it. */
export interface AuditEvent {
  id: number;
  occurredAt: string;
  type: AuditEventType;
  actorKind: AuditActorKind;
  actorId: string | null;
  actorLabel: string;
  subjectEmployeeId: string | null;
  subjectLabel: string | null;
  shiftId: number | null;
  rosterId: number | null;
  tradeId: string | null;
  detail: AuditDetail;
}

/** Filters for the audit page. Dates are ISO instants; the range is [from, to). */
export interface AuditEventFilter {
  from?: string;
  to?: string;
  types?: AuditEventType[];
  /** Events about this person, or done by them. */
  employeeId?: string;
  shiftId?: number;
}

export interface AuditEventPage {
  events: AuditEvent[];
  /** Pass back as `cursor` for the next page; null when there is no more. */
  nextCursor: string | null;
}
