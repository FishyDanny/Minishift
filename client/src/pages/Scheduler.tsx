import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';

import PageHead from '../components/ui/PageHead';
import SectionCard from '../components/ui/SectionCard';
import KpiTile from '../components/ui/KpiTile';
import Callout from '../components/ui/Callout';
import EmptyState from '../components/ui/EmptyState';
import LoadingState from '../components/ui/LoadingState';
import DataTable, { type Column } from '../components/ui/DataTable';
import Field from '../components/ui/Field';
import Icon from '../components/ui/Icon';
import Badge from '../components/ui/Badge';
import { colors } from '../theme/colors';
import { getUser } from '../utils/sessionUtils';
import { generateSchedule } from '../api/scheduler.api';
import { getSettings } from '../api/settings.api';
import type {
  SchedulerResult,
  UnassignedShift,
} from '@shared/types/scheduler.types';
import {
  DEFAULT_COMPLIANCE_LIMITS,
  type ComplianceLimits,
} from '@shared/types/settings.types';

// The hard limits the solver enforces, read from the company's settings so
// this page always states what a run actually guarantees rather than the
// statutory defaults.
const hardConstraints = (limits: ComplianceLimits) => [
  {
    title: 'Respect availability',
    body: 'Staff are only assigned to windows they marked available.',
  },
  {
    title: `${limits.maxDailyHours}h daily maximum`,
    body: `No employee is scheduled for more than ${limits.maxDailyHours} hours in a day.`,
  },
  {
    title: `${limits.maxMonthlyHours}h monthly cap`,
    body: 'Full-time equivalent hour ceiling per calendar month.',
  },
  {
    title: `${limits.minRestHours}h rest period`,
    body: `Minimum ${limits.minRestHours} hours of rest between consecutive shifts.`,
  },
];

const MONTH_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Human summary of each solver status. */
const STATUS_COPY: Record<
  SchedulerResult['status'],
  { tone: 'success' | 'warn' | 'info'; title: string; body: string }
> = {
  optimal: {
    tone: 'success',
    title: 'Optimal roster found',
    body: 'Every hard constraint is satisfied and the solver proved no better assignment exists.',
  },
  feasible: {
    tone: 'success',
    title: 'Compliant roster found',
    body: 'Every hard constraint is satisfied. The solver stopped before proving optimality.',
  },
  infeasible: {
    tone: 'warn',
    title: 'No compliant roster possible',
    body: 'These shifts cannot all be filled without breaching a hard limit, so nothing was assigned. Widen availability, add staff, or open the gaps for bidding.',
  },
  no_shifts: {
    tone: 'info',
    title: 'Nothing to schedule',
    body: 'There are no unassigned shifts in this month. Create shifts on the roster first, then generate.',
  },
};

const formatShiftTime = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const errorMessage = (err: unknown): string => {
  if (typeof err === 'object' && err !== null) {
    const maybe = err as {
      response?: { data?: { error?: string; details?: string } };
      message?: string;
    };
    return (
      maybe.response?.data?.error ??
      maybe.response?.data?.details ??
      maybe.message ??
      'The scheduler could not be reached.'
    );
  }
  return 'The scheduler could not be reached.';
};

export default function Scheduler() {
  const navigate = useNavigate();
  const user = getUser();

  const now = useMemo(() => new Date(), []);
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [year, setYear] = useState<number>(now.getFullYear());
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SchedulerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Falls back to the statutory defaults if settings cannot be read, which is
  // also what the solver does.
  const [limits, setLimits] = useState<ComplianceLimits>(
    DEFAULT_COMPLIANCE_LIMITS,
  );

  useEffect(() => {
    let mounted = true;
    getSettings()
      .then((s) => {
        if (mounted) {
          setLimits({
            maxDailyHours: s.maxDailyHours,
            maxMonthlyHours: s.maxMonthlyHours,
            minRestHours: s.minRestHours,
          });
        }
      })
      .catch(() => {
        /* keep the defaults */
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Rosters are not built further out than next year.
  const yearOptions = [now.getFullYear(), now.getFullYear() + 1];

  const coverage = useMemo(() => {
    if (!result) return null;
    const { total_shifts_requested: total, total_shifts_scheduled: filled } =
      result.statistics;
    if (!total) return null;
    return Math.round((filled / total) * 100);
  }, [result]);

  const totalHours = useMemo(() => {
    if (!result?.statistics.worker_hours) return null;
    return Object.values(result.statistics.worker_hours).reduce(
      (sum, h) => sum + h,
      0,
    );
  }, [result]);

  const handleGenerate = async () => {
    if (!user?.company_id) {
      setError('Your account is not linked to a company yet.');
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await generateSchedule(user.company_id, month, year);
      setResult(res);
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const unassignedColumns: Column<UnassignedShift>[] = [
    {
      key: 'start',
      header: 'Starts',
      mono: true,
      render: (row) => formatShiftTime(row.start),
    },
    {
      key: 'end',
      header: 'Ends',
      mono: true,
      render: (row) => formatShiftTime(row.end),
    },
    {
      key: 'role_tag',
      header: 'Role',
      render: (row) => <Badge tone="outline">{row.role_tag}</Badge>,
    },
  ];

  const statusCopy = result ? STATUS_COPY[result.status] : null;

  return (
    <>
      <PageHead
        title="Auto-Scheduler"
        subtitle="Fill a month of open shifts with an OR-Tools CP-SAT solve that will not breach Australian labour limits."
        actions={
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={running}
            startIcon={<Icon name="zap" size={15} />}
          >
            {running ? 'Solving…' : 'Generate roster'}
          </Button>
        }
      />

      <Stack spacing={2}>
        <SectionCard title="Configuration">
          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            <Field
              label="Month"
              hint="Unassigned shifts in this month are solved."
            >
              <Select
                size="small"
                value={String(month)}
                onChange={(e: SelectChangeEvent) =>
                  setMonth(Number(e.target.value))
                }
                sx={{ minWidth: 160 }}
              >
                {MONTH_LABELS.map((label, i) => (
                  <MenuItem key={label} value={String(i + 1)}>
                    {label}
                  </MenuItem>
                ))}
              </Select>
            </Field>
            <Field label="Year">
              <Select
                size="small"
                value={String(year)}
                onChange={(e: SelectChangeEvent) =>
                  setYear(Number(e.target.value))
                }
                sx={{ minWidth: 120 }}
              >
                {yearOptions.map((y) => (
                  <MenuItem key={y} value={String(y)}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
            </Field>
          </Stack>
        </SectionCard>

        <SectionCard title="Constraints enforced on every run">
          <Stack spacing={1.25}>
            {hardConstraints(limits).map((c) => (
              <Stack
                key={c.title}
                direction="row"
                spacing={1.25}
                alignItems="flex-start"
              >
                <Box sx={{ color: colors.success, mt: '2px' }}>
                  <Icon name="check" size={15} />
                </Box>
                <Box>
                  <Typography
                    sx={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: colors.heading,
                    }}
                  >
                    {c.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: colors.secondary }}>
                    {c.body}
                  </Typography>
                </Box>
              </Stack>
            ))}
            <Typography
              variant="body2"
              sx={{ color: colors.secondary, pt: 0.5 }}
            >
              These are hard constraints: if they cannot all be met the solver
              returns no roster rather than publishing a breach.
            </Typography>
          </Stack>
        </SectionCard>

        {error && (
          <Callout tone="err" title="Could not generate a roster">
            {error}
          </Callout>
        )}

        {running && (
          <SectionCard>
            <LoadingState label="Solving the CP-SAT model — a full month can take a few seconds." />
          </SectionCard>
        )}

        {result && statusCopy && !running && (
          <>
            <Callout tone={statusCopy.tone} title={statusCopy.title}>
              {statusCopy.body}
            </Callout>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, 1fr)',
                  md: 'repeat(4, 1fr)',
                },
                gap: '12px',
              }}
            >
              <KpiTile
                label="Shifts filled"
                value={`${result.statistics.total_shifts_scheduled}/${result.statistics.total_shifts_requested}`}
                icon="calendar"
              />
              <KpiTile
                label="Coverage"
                value={coverage === null ? '—' : `${coverage}%`}
                icon="target"
              />
              <KpiTile
                label="Staff rostered"
                value={result.statistics.workers_used ?? 0}
                icon="users"
              />
              <KpiTile
                label="Hours assigned"
                value={totalHours === null ? '—' : `${totalHours}h`}
                icon="activity"
              />
            </Box>

            {result.statistics.total_shifts_scheduled > 0 && (
              <SectionCard
                title="Assignments applied"
                actions={
                  <Button variant="text" onClick={() => navigate('/roster')}>
                    Open in roster →
                  </Button>
                }
              >
                <Typography variant="body2" sx={{ color: colors.secondary }}>
                  {result.statistics.total_shifts_scheduled} shift
                  {result.statistics.total_shifts_scheduled === 1
                    ? ' has'
                    : 's have'}{' '}
                  been assigned and saved to the roster. Review the week and
                  publish when you are ready — staff see the shifts once the
                  roster is published.
                </Typography>
              </SectionCard>
            )}

            <SectionCard
              title={`Could not be filled (${result.unassigned_shifts.length})`}
              actions={
                result.unassigned_shifts.length > 0 ? (
                  <Button variant="text" onClick={() => navigate('/bidding')}>
                    Open for bidding →
                  </Button>
                ) : undefined
              }
            >
              {result.unassigned_shifts.length === 0 ? (
                <EmptyState
                  icon="check"
                  title="Every shift was covered"
                  body="No gaps left for this month."
                />
              ) : (
                <>
                  <Typography
                    variant="body2"
                    sx={{ color: colors.secondary, mb: 1.5 }}
                  >
                    No eligible staff member could take these without breaching
                    a limit. Open them for bidding, widen availability, or add
                    casual staff.
                  </Typography>
                  <DataTable<UnassignedShift>
                    columns={unassignedColumns}
                    rows={result.unassigned_shifts}
                    rowKey={(row) => String(row.shift_id)}
                  />
                </>
              )}
            </SectionCard>
          </>
        )}

        {!result && !running && !error && (
          <SectionCard>
            <EmptyState
              icon="zap"
              title="No roster generated yet"
              body="Pick a month and generate. The solver reads your shift templates, staff availability and existing assignments, then fills what it can without breaching a limit."
              action={
                <Button variant="contained" onClick={handleGenerate}>
                  Generate roster
                </Button>
              }
            />
          </SectionCard>
        )}
      </Stack>
    </>
  );
}
