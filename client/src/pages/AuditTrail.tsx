import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { colors } from '../theme/colors';
import {
  Callout,
  DataTable,
  EmptyState,
  Field,
  LoadingState,
  PageHead,
  SectionCard,
  type Column,
} from '../components/ui';
import Icon from '../components/ui/Icon';
import { auditCsvUrl, getAuditPage } from '../api/audit.api';
import { getSettings } from '../api/settings.api';
import { getStaffNames } from '../api/rosterWeek.api';
import { errorMessageFrom } from '../utils/errorMessage';
import {
  AUDIT_EVENT_TYPES,
  type AuditEvent,
  type AuditEventFilter,
  type AuditEventType,
} from '@shared/types/audit.types';
import {
  AUDIT_EVENT_LABELS,
  describeAuditEvent,
} from '@shared/types/audit.text';
import type { StaffName } from '@shared/types/scheduler.types';

interface Filters {
  from: string;
  to: string;
  type: AuditEventType | '';
  employeeId: string;
  shiftId: string;
}

const EMPTY: Filters = {
  from: '',
  to: '',
  type: '',
  employeeId: '',
  shiftId: '',
};

/** Filters as the API takes them. Empty fields are left out. */
export function toFilter(f: Filters): AuditEventFilter {
  const filter: AuditEventFilter = {};
  if (f.from) filter.from = f.from;
  if (f.to) filter.to = f.to;
  if (f.type) filter.types = [f.type];
  if (f.employeeId) filter.employeeId = f.employeeId;
  const shiftId = Number(f.shiftId);
  if (f.shiftId && Number.isInteger(shiftId) && shiftId > 0) {
    filter.shiftId = shiftId;
  }
  return filter;
}

/**
 * Who did what to which shift, and when (#4). Read-only: the trail cannot be
 * edited from here or anywhere. Times are on the venue's clock.
 */
export default function AuditTrail() {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timezone, setTimezone] = useState('Australia/Sydney');
  const [staff, setStaff] = useState<StaffName[]>([]);

  useEffect(() => {
    getSettings()
      .then((s) => setTimezone(s.timezone))
      .catch(() => undefined);
    getStaffNames()
      .then(setStaff)
      .catch(() => undefined);
  }, []);

  const load = useCallback(async (f: Filters, after: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const page = await getAuditPage(toFilter(f), after);
      setEvents((prev) => (after ? [...prev, ...page.events] : page.events));
      setCursor(page.nextCursor);
    } catch (e: unknown) {
      setError(errorMessageFrom(e, 'Could not load the audit trail.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(applied, null);
  }, [applied, load]);

  const columns: Column<AuditEvent>[] = [
    {
      key: 'when',
      header: 'When',
      render: (e) =>
        new Date(e.occurredAt).toLocaleString('en-AU', {
          timeZone: timezone,
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }),
    },
    { key: 'type', header: 'Event', render: (e) => AUDIT_EVENT_LABELS[e.type] },
    { key: 'actorLabel', header: 'Done by' },
    {
      key: 'what',
      header: 'What happened',
      render: (e) => describeAuditEvent(e, timezone),
    },
  ];

  return (
    <>
      <PageHead
        title="Audit trail"
        subtitle="Who created, changed, assigned or removed a shift, who decided a trade, and who published each week. It cannot be edited."
        actions={
          <Button
            variant="outlined"
            href={auditCsvUrl(toFilter(applied))}
            startIcon={<Icon name="download" size={16} />}
          >
            Export CSV
          </Button>
        }
      />
      <Stack spacing={2}>
        <SectionCard title="Filter">
          <Box
            sx={{
              display: 'flex',
              gap: 1.5,
              flexWrap: 'wrap',
              alignItems: 'flex-end',
            }}
          >
            <Field label="From" htmlFor="audit-from">
              <TextField
                id="audit-from"
                type="date"
                size="small"
                value={filters.from}
                onChange={(e) =>
                  setFilters({ ...filters, from: e.target.value })
                }
              />
            </Field>
            <Field label="To" htmlFor="audit-to">
              <TextField
                id="audit-to"
                type="date"
                size="small"
                value={filters.to}
                onChange={(e) => setFilters({ ...filters, to: e.target.value })}
              />
            </Field>
            <Field label="Event" htmlFor="audit-type">
              <Select
                id="audit-type"
                labelId="audit-type-label"
                size="small"
                displayEmpty
                value={filters.type}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    type: e.target.value as AuditEventType | '',
                  })
                }
                sx={{ minWidth: 200 }}
              >
                <MenuItem value="">All events</MenuItem>
                {AUDIT_EVENT_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {AUDIT_EVENT_LABELS[t]}
                  </MenuItem>
                ))}
              </Select>
            </Field>
            <Field label="Staff member" htmlFor="audit-staff">
              <Select
                id="audit-staff"
                labelId="audit-staff-label"
                size="small"
                displayEmpty
                value={filters.employeeId}
                onChange={(e) =>
                  setFilters({ ...filters, employeeId: e.target.value })
                }
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">Anyone</MenuItem>
                {staff.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {`${s.firstName} ${s.lastName}`.trim()}
                  </MenuItem>
                ))}
              </Select>
            </Field>
            <Field label="Shift number" htmlFor="audit-shift">
              <TextField
                id="audit-shift"
                size="small"
                value={filters.shiftId}
                onChange={(e) =>
                  setFilters({ ...filters, shiftId: e.target.value })
                }
                sx={{ width: 120 }}
              />
            </Field>
            <Box sx={{ display: 'flex', gap: 1, mb: '12px' }}>
              <Button variant="contained" onClick={() => setApplied(filters)}>
                Apply
              </Button>
              <Button
                onClick={() => {
                  setFilters(EMPTY);
                  setApplied(EMPTY);
                }}
              >
                Clear
              </Button>
            </Box>
          </Box>
        </SectionCard>

        {error && <Callout tone="err">{error}</Callout>}

        <SectionCard pad={0}>
          {loading && events.length === 0 ? (
            <LoadingState label="Loading the audit trail…" />
          ) : events.length === 0 ? (
            <EmptyState
              icon="shield-check"
              title="No events match"
              body="Shift changes, trades, bids and published weeks appear here as they happen."
            />
          ) : (
            <DataTable
              columns={columns}
              rows={events}
              rowKey={(e) => String(e.id)}
            />
          )}
        </SectionCard>

        {cursor && (
          <Box>
            <Button
              variant="outlined"
              onClick={() => void load(applied, cursor)}
              disabled={loading}
            >
              {loading ? 'Loading…' : 'Show older events'}
            </Button>
          </Box>
        )}
        <Typography variant="caption" sx={{ color: colors.tertiary }}>
          Events are kept for the retention period set on the server, then
          deleted. Times are on the venue's clock ({timezone}).
        </Typography>
      </Stack>
    </>
  );
}
