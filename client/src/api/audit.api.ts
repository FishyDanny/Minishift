import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  AuditEventFilter,
  AuditEventPage,
} from '@shared/types/audit.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** The query string for a filter, with empty values left out. */
export function auditQueryParams(
  filter: AuditEventFilter & { from?: string; to?: string },
  cursor?: string | null,
): Record<string, string> {
  const params: Record<string, string> = {};
  if (filter.from) params.from = filter.from;
  if (filter.to) params.to = filter.to;
  if (filter.types && filter.types.length > 0) {
    params.type = filter.types.join(',');
  }
  if (filter.employeeId) params.employeeId = filter.employeeId;
  if (filter.shiftId !== undefined) params.shiftId = String(filter.shiftId);
  if (cursor) params.cursor = cursor;
  return params;
}

/** GET /audit/shift-events: one page, newest first. Dates are venue days. */
export const getAuditPage = async (
  filter: AuditEventFilter,
  cursor?: string | null,
): Promise<AuditEventPage> => {
  const { data } = await axios.get<{ success: boolean; data: AuditEventPage }>(
    `${BACKEND_URL}/audit/shift-events`,
    { params: auditQueryParams(filter, cursor), headers: authHeaders() },
  );
  return data.data;
};

/** The CSV of everything the filter matches. A plain link, like the receipts. */
export const auditCsvUrl = (filter: AuditEventFilter): string => {
  const query = new URLSearchParams(auditQueryParams(filter)).toString();
  return `${BACKEND_URL}/audit/shift-events/export${query ? `?${query}` : ''}`;
};
