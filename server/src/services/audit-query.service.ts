import {
  AUDIT_EVENT_TYPES,
  type AuditEventFilter,
  type AuditEventPage,
  type AuditEventType,
} from '../../../shared/types/audit.types';
import {
  AUDIT_EVENT_LABELS,
  describeAuditEvent,
} from '../../../shared/types/audit.text';
import {
  listAuditEvents,
  type AuditCursor,
} from '../data-access/audit.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import { badRequest } from '../utils/errors';
import { toCsv } from '../utils/csv';
import {
  addLocalDays,
  parseLocalDate,
  venueInstant,
  venueStamp,
} from '../utils/venue-time';

/** Rows on one page of the audit page. */
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;
/** Most rows in one CSV, a guard on memory and file size. */
export const MAX_EXPORT_ROWS = 5000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What the query string of the audit routes may carry. */
export interface AuditQuery {
  from?: unknown;
  to?: unknown;
  type?: unknown;
  employeeId?: unknown;
  shiftId?: unknown;
  limit?: unknown;
  cursor?: unknown;
}

export const encodeCursor = (c: AuditCursor): string =>
  Buffer.from(JSON.stringify({ t: c.occurredAt, i: c.id })).toString(
    'base64url',
  );

function decodeCursor(value: string): AuditCursor {
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    if (
      typeof parsed.t === 'string' &&
      !Number.isNaN(Date.parse(parsed.t)) &&
      Number.isInteger(parsed.i)
    ) {
      return { occurredAt: parsed.t, id: parsed.i };
    }
  } catch {
    // fall through
  }
  throw badRequest('That page marker is not valid');
}

/**
 * The start of a venue-local day as an instant. `to` is exclusive, so it is
 * the start of the day after the date the person chose.
 */
function dayBound(value: unknown, timeZone: string, endOfDay: boolean): string {
  const parts = typeof value === 'string' ? parseLocalDate(value) : null;
  if (!parts) throw badRequest('Dates must look like 2026-10-05');
  const day = endOfDay ? addLocalDays(parts, 1) : parts;
  return venueInstant(timeZone, day).toISOString();
}

/** The filter, limit and cursor from a query string, or a 400. Pure. */
export function parseAuditQuery(
  query: AuditQuery,
  timeZone: string,
): { filter: AuditEventFilter; limit: number; cursor: AuditCursor | null } {
  const filter: AuditEventFilter = {};
  if (query.from !== undefined && query.from !== '') {
    filter.from = dayBound(query.from, timeZone, false);
  }
  if (query.to !== undefined && query.to !== '') {
    filter.to = dayBound(query.to, timeZone, true);
  }
  if (typeof query.type === 'string' && query.type !== '') {
    const types = query.type.split(',').map((t) => t.trim());
    const unknown = types.filter(
      (t) => !(AUDIT_EVENT_TYPES as readonly string[]).includes(t),
    );
    if (unknown.length > 0)
      throw badRequest(`Unknown event type: ${unknown[0]}`);
    filter.types = types as AuditEventType[];
  }
  // Read once: CodeQL's js/sensitive-get-query flags every read of a query
  // parameter whose name looks like personal data. It is an opaque profile
  // UUID used as a filter, accepted in .github/codeql/accepted-findings.json.
  const employeeId = query.employeeId;
  if (typeof employeeId === 'string' && employeeId !== '') {
    if (!UUID.test(employeeId)) throw badRequest('employeeId is not valid');
    filter.employeeId = employeeId;
  }
  if (query.shiftId !== undefined && query.shiftId !== '') {
    const id = Number(query.shiftId);
    if (!Number.isInteger(id) || id <= 0)
      throw badRequest('shiftId is not valid');
    filter.shiftId = id;
  }
  let limit = DEFAULT_PAGE_SIZE;
  if (query.limit !== undefined && query.limit !== '') {
    limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
      throw badRequest(`limit must be 1 to ${MAX_PAGE_SIZE}`);
    }
  }
  const cursor =
    typeof query.cursor === 'string' && query.cursor !== ''
      ? decodeCursor(query.cursor)
      : null;
  return { filter, limit, cursor };
}

export class AuditQueryService {
  /** One page of events, newest first, and the marker for the next. */
  static async list(
    companyId: string,
    query: AuditQuery,
  ): Promise<AuditEventPage> {
    const { timezone } = await getCompanySettings(companyId);
    const { filter, limit, cursor } = parseAuditQuery(query, timezone);
    const rows = await listAuditEvents(companyId, filter, cursor, limit + 1);
    const events = rows.slice(0, limit);
    const last = events[events.length - 1];
    return {
      events,
      nextCursor:
        rows.length > limit && last
          ? encodeCursor({ occurredAt: last.occurredAt, id: last.id })
          : null,
    };
  }

  /**
   * Every event matching the filters as CSV, with venue-local times and the
   * same wording as the page. Refuses to build more than MAX_EXPORT_ROWS.
   */
  static async exportCsv(
    companyId: string,
    query: AuditQuery,
  ): Promise<{ csv: string; rowCount: number }> {
    const { timezone } = await getCompanySettings(companyId);
    const { filter } = parseAuditQuery(query, timezone);
    const rows = await listAuditEvents(
      companyId,
      filter,
      null,
      MAX_EXPORT_ROWS + 1,
    );
    if (rows.length > MAX_EXPORT_ROWS) {
      throw badRequest(
        `More than ${MAX_EXPORT_ROWS} events match; narrow the dates or the filters.`,
      );
    }
    const csv = toCsv(
      [
        'Event ID',
        'When',
        'Event',
        'Done by',
        'Done by (kind)',
        'Staff member',
        'Shift ID',
        'What happened',
      ],
      rows.map((e) => [
        e.id,
        venueStamp(e.occurredAt, timezone),
        AUDIT_EVENT_LABELS[e.type],
        e.actorLabel,
        e.actorKind,
        e.subjectLabel,
        e.shiftId,
        describeAuditEvent(e, timezone),
      ]),
    );
    return { csv, rowCount: rows.length };
  }
}
