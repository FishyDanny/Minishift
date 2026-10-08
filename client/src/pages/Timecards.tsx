import { useCallback, useEffect, useState } from 'react';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { colors } from '../theme/colors';
import {
  Badge,
  Callout,
  DataTable,
  EmptyState,
  LoadingState,
  PageHead,
  SectionCard,
  type Column,
} from '../components/ui';
import {
  clockIn,
  clockOut,
  decideTimecard,
  getMyTimecards,
  listTimecards,
  payrollCsvUrl,
  type MyTimecards,
} from '../api/timecards.api';
import { getUser } from '../utils/sessionUtils';
import { errorMessageFrom } from '../utils/errorMessage';
import type { Timecard } from '@shared/types/timecard.types';

const FLAG_TEXT: Record<string, string> = {
  unrostered: 'not rostered',
  outside_shift: 'off the roster by 30+ min',
  manual: 'added by a manager',
  edited: 'edited',
  stale_open: 'open for a long time',
  over_daily: 'over the daily limit',
  over_monthly: 'over the monthly limit',
  short_rest: 'short rest',
};

const when = (iso: string | null): string =>
  iso
    ? new Date(iso).toLocaleString('en-AU', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
    : '-';

export const hoursText = (minutes: number | null): string =>
  minutes === null ? '-' : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

/**
 * Clock in and out, and your cards; managers and the owner also approve.
 * Times come from the server. Worked time over a limit is flagged, not refused.
 */
export default function Timecards() {
  const user = getUser();
  const isManager = user?.role === 'manager' || user?.role === 'admin';
  const [mine, setMine] = useState<MyTimecards | null>(null);
  const [pending, setPending] = useState<Timecard[]>([]);
  const [note, setNote] = useState('');
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setMine(await getMyTimecards());
      if (isManager) setPending(await listTimecards('pending'));
    } catch (e: unknown) {
      setError(errorMessageFrom(e, 'Could not load timecards.'));
    }
  }, [isManager]);
  useEffect(() => void load(), [load]);

  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      setNote('');
      await load();
    } catch (e: unknown) {
      setError(errorMessageFrom(e, 'That did not work.'));
    }
  };

  const columns: Column<Timecard>[] = [
    { key: 'in', header: 'In', render: (c) => when(c.clockInAt) },
    { key: 'out', header: 'Out', render: (c) => when(c.clockOutAt) },
    {
      key: 'hours',
      header: 'Worked',
      render: (c) => hoursText(c.workedMinutes),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => (
        <Badge tone={c.status === 'approved' ? 'success' : 'mono'}>
          {c.status}
        </Badge>
      ),
    },
    {
      key: 'flags',
      header: 'Flags',
      render: (c) => c.flags.map((f) => FLAG_TEXT[f] ?? f).join(', ') || '-',
    },
  ];

  return (
    <>
      <PageHead
        title="Timecards"
        subtitle="Clock in and out. Your times come from the server, and a manager approves them before payroll."
      />
      <Stack spacing={2}>
        {error && <Callout tone="err">{error}</Callout>}
        {!mine && !error && <LoadingState label="Loading your timecards..." />}
        {mine && (
          <SectionCard title="Clock">
            {mine.open ? (
              <Stack spacing={1.5} alignItems="flex-start">
                <Typography>
                  You clocked in at {when(mine.open.clockInAt)}.
                </Typography>
                {mine.open.flags.includes('unrostered') && (
                  <Callout tone="warn">
                    You are not on the roster for this time. It is recorded, and
                    your manager will see it.
                  </Callout>
                )}
                <TextField
                  size="small"
                  label="Note (optional)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  inputProps={{ maxLength: 500 }}
                />
                <Button
                  variant="contained"
                  onClick={() => void act(() => clockOut(note))}
                >
                  Clock out
                </Button>
              </Stack>
            ) : (
              <Button
                variant="contained"
                onClick={() => void act(() => clockIn())}
              >
                Clock in
              </Button>
            )}
          </SectionCard>
        )}
        {mine && (
          <SectionCard title="My timecards" pad={0}>
            {mine.recent.length === 0 ? (
              <EmptyState icon="clock" title="No timecards yet" />
            ) : (
              <DataTable
                columns={columns}
                rows={mine.recent}
                rowKey={(c) => c.id}
              />
            )}
          </SectionCard>
        )}
        {isManager && (
          <SectionCard title="Waiting for approval">
            {pending.length === 0 && (
              <Typography variant="body2">Nothing is waiting.</Typography>
            )}
            {pending.map((c) => (
              <Box
                key={c.id}
                sx={{ py: 1, borderBottom: `1px solid ${colors.border}` }}
              >
                <Typography sx={{ fontWeight: 600 }}>
                  {c.employeeName}: {when(c.clockInAt)} to {when(c.clockOutAt)},{' '}
                  {hoursText(c.workedMinutes)}
                </Typography>
                {c.flags.length > 0 && (
                  <Typography variant="body2" sx={{ color: colors.secondary }}>
                    Flags: {c.flags.map((f) => FLAG_TEXT[f] ?? f).join(', ')}. A
                    reason is needed to approve.
                  </Typography>
                )}
                <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                  <TextField
                    size="small"
                    label="Reason"
                    value={reasons[c.id] ?? ''}
                    onChange={(e) =>
                      setReasons({ ...reasons, [c.id]: e.target.value })
                    }
                  />
                  <Button
                    onClick={() =>
                      void act(() =>
                        decideTimecard(c.id, 'approve', reasons[c.id] ?? ''),
                      )
                    }
                  >
                    Approve
                  </Button>
                  <Button
                    color="error"
                    onClick={() =>
                      void act(() =>
                        decideTimecard(c.id, 'reject', reasons[c.id] ?? ''),
                      )
                    }
                  >
                    Reject
                  </Button>
                </Stack>
              </Box>
            ))}
          </SectionCard>
        )}
        {isManager && (
          <SectionCard title="Payroll export">
            <Typography variant="body2" sx={{ mb: 1 }}>
              Approved hours as CSV, with raw and rounded hours side by side. It
              does not price hours or apply awards.
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                size="small"
                type="date"
                label="From"
                InputLabelProps={{ shrink: true }}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <TextField
                size="small"
                type="date"
                label="To"
                InputLabelProps={{ shrink: true }}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
              <Button
                variant="outlined"
                disabled={!from || !to}
                href={from && to ? payrollCsvUrl(from, to) : undefined}
              >
                Download preview
              </Button>
            </Stack>
          </SectionCard>
        )}
      </Stack>
    </>
  );
}
