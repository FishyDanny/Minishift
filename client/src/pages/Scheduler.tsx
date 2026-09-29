import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';

import PageHead from '../components/ui/PageHead';
import SectionCard from '../components/ui/SectionCard';
import KpiTile from '../components/ui/KpiTile';
import Callout from '../components/ui/Callout';
import EmptyState from '../components/ui/EmptyState';
import LoadingState from '../components/ui/LoadingState';
import Field from '../components/ui/Field';
import Icon from '../components/ui/Icon';
import WhyUnfilled from '../components/roster/WhyUnfilled';
import { colors } from '../theme/colors';
import { getUser } from '../utils/sessionUtils';
import { generateSchedule } from '../api/scheduler.api';
import { getSettings } from '../api/settings.api';
import { getStaffNames, solveWeek } from '../api/rosterWeek.api';
import { errorMessageFrom } from '../utils/errorMessage';
import { getMondayStart, toInputDate } from '../components/roster/types';
import type { SchedulerResult, StaffName } from '@shared/types/scheduler.types';
import type { RangeSolveResult } from '@shared/types/roster-week.types';
import {
  DEFAULT_COMPLIANCE_LIMITS,
  type ComplianceLimits,
} from '@shared/types/settings.types';

// The hard limits the solver enforces, read from the company's settings so
// this page always states what a run actually guarantees.
const hardConstraints = (limits: ComplianceLimits) => [
  {
    title: 'Only when they are available',
    body: 'Nobody is given a shift outside the availability they entered.',
  },
  {
    title: `${limits.maxDailyHours}h a day at most`,
    body: `No one is scheduled for more than ${limits.maxDailyHours} hours on any day.`,
  },
  {
    title: `${limits.maxMonthlyHours}h a month at most`,
    body: `No one is scheduled for more than ${limits.maxMonthlyHours} hours in a calendar month.`,
  },
  {
    title: `${limits.minRestHours}h rest between days`,
    body: `At least ${limits.minRestHours} hours between finishing one day and starting the next.`,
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
    title: 'Roster filled as far as your limits allow',
    body: 'The solver filled every shift it could without breaking a limit, then shared the hours out as evenly as it could.',
  },
  feasible: {
    tone: 'success',
    title: 'Roster filled within your limits',
    body: 'Every assignment keeps to your limits. The solver stopped at its time limit, so running it again may fill or balance a little more.',
  },
  infeasible: {
    tone: 'warn',
    title: 'Nothing could be assigned',
    body: 'None of these shifts can be filled without breaking one of your limits.',
  },
  no_shifts: {
    tone: 'info',
    title: 'Nothing to fill',
    body: 'There are no open shifts in this period. Add shifts on the roster and leave them unassigned, then run it.',
  },
};

/**
 * The month to solve by default: the one containing next Monday, because
 * the job is rostering next week. On 29 September that is October.
 */
function defaultTarget(now: Date): { month: number; year: number } {
  const nextMonday = getMondayStart(now);
  nextMonday.setDate(nextMonday.getDate() + 7);
  return { month: nextMonday.getMonth() + 1, year: nextMonday.getFullYear() };
}

/** The Monday after `now`, as YYYY-MM-DD: the week an owner rosters next. */
function nextMondayInput(now: Date): string {
  const monday = getMondayStart(now);
  monday.setDate(monday.getDate() + 7);
  return toInputDate(monday);
}

type SolveMode = 'week' | 'month';

/** "20h" or "17.5h" from minutes. */
const hoursLabel = (mins: number): string =>
  `${Math.round((mins / 60) * 10) / 10}h`;

export default function Scheduler() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const user = getUser();

  const now = useMemo(() => new Date(), []);
  const initial = useMemo(() => {
    const m = Number(params.get('month'));
    const y = Number(params.get('year'));
    if (m >= 1 && m <= 12 && y >= 2000) return { month: m, year: y };
    return defaultTarget(now);
  }, [params, now]);
  // A week is the default job (#125); ?month= links from elsewhere still open
  // the month view.
  const [mode, setMode] = useState<SolveMode>(
    params.get('month') ? 'month' : 'week',
  );
  const [weekStart, setWeekStart] = useState<string>(
    params.get('week') ?? nextMondayInput(now),
  );
  const [months, setMonths] = useState<RangeSolveResult['months'] | null>(null);
  const [month, setMonth] = useState<number>(initial.month);
  const [year, setYear] = useState<number>(initial.year);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SchedulerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [staff, setStaff] = useState<StaffName[]>([]);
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
    getStaffNames()
      .then((list) => {
        if (mounted) setStaff(list);
      })
      .catch(() => {
        /* names fall back to "A staff member" */
      });
    return () => {
      mounted = false;
    };
  }, []);

  const nameOf = useMemo(() => {
    const map = new Map(
      staff.map((s) => [s.id, `${s.firstName} ${s.lastName}`.trim()]),
    );
    return (id: string) => map.get(id) ?? 'A staff member';
  }, [staff]);

  // Rosters are not built further out than next year.
  const yearOptions = Array.from(
    new Set([now.getFullYear(), now.getFullYear() + 1, year]),
  ).sort();

  const coverage = useMemo(() => {
    if (!result) return null;
    const { total_shifts_requested: total, total_shifts_scheduled: filled } =
      result.statistics;
    if (!total) return null;
    return Math.round((filled / total) * 100);
  }, [result]);

  const perPerson = useMemo(() => {
    const minutes = result?.statistics.worker_minutes;
    if (!minutes) return [];
    return Object.entries(minutes)
      .map(([id, mins]) => ({ id, name: nameOf(id), mins }))
      .sort((a, b) => b.mins - a.mins || a.name.localeCompare(b.name));
  }, [result, nameOf]);

  const totalMinutes = perPerson.reduce((sum, p) => sum + p.mins, 0);
  const maxMinutes = perPerson.reduce((m, p) => Math.max(m, p.mins), 0);

  /** The Monday of the week the first open (or filled) shift falls in. */
  const rosterWeek = useMemo(() => {
    const first =
      result?.unassigned_shifts[0]?.start ?? result?.scheduled_shifts[0]?.start;
    if (!first) return null;
    const [y, m, d] = first.slice(0, 10).split('-').map(Number);
    return toInputDate(getMondayStart(new Date(y, m - 1, d)));
  }, [result]);

  const handleGenerate = async () => {
    if (!user?.company_id) {
      setError('Your account is not linked to a venue yet.');
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);
    setMonths(null);
    try {
      if (mode === 'week') {
        const res = await solveWeek(weekStart, 7);
        setResult(res);
        setMonths(res.months);
      } else {
        setResult(await generateSchedule(user.company_id, month, year));
      }
    } catch (err: unknown) {
      setError(errorMessageFrom(err, 'The scheduler could not be reached.'));
    } finally {
      setRunning(false);
    }
  };

  // A run that fills nothing but leaves shifts open (every open shift is
  // blocked) is not a success, whatever status the solver reports.
  const nothingFilled =
    result !== null &&
    result.statistics.total_shifts_scheduled === 0 &&
    result.unassigned_shifts.length > 0;
  const statusCopy = !result
    ? null
    : nothingFilled
      ? {
          tone: 'warn' as const,
          title: 'Nothing more could be filled',
          body: `Every open shift in this ${mode} would break one of your limits for everyone available. The reasons are below.`,
        }
      : STATUS_COPY[result.status];
  const unfilled = result?.unassigned_shifts ?? [];

  return (
    <>
      <PageHead
        title="Auto-Scheduler"
        subtitle="Fills a week's or a month's open shifts from staff availability, inside the limits you set in Settings, and tells you why any shift stays open."
        actions={
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={running}
            startIcon={<Icon name="zap" size={15} />}
          >
            {running ? 'Solving…' : 'Fill open shifts'}
          </Button>
        }
      />

      <Stack spacing={2}>
        <SectionCard title="What to fill">
          <RadioGroup
            row
            aria-label="What to fill"
            value={mode}
            onChange={(e) => setMode(e.target.value as SolveMode)}
            sx={{ mb: 1.5 }}
          >
            <FormControlLabel value="week" control={<Radio />} label="A week" />
            <FormControlLabel
              value="month"
              control={<Radio />}
              label="A whole month"
            />
          </RadioGroup>
          {mode === 'week' ? (
            <Field
              label="Week starting"
              htmlFor="solve-week"
              hint="The seven days from this date. A week that runs into the next month is filled in one go."
            >
              <TextField
                id="solve-week"
                type="date"
                size="small"
                value={weekStart}
                onChange={(e) => setWeekStart(e.target.value)}
                sx={{ minWidth: 180 }}
              />
            </Field>
          ) : (
            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
              <Field
                label="Month"
                htmlFor="solve-month"
                hint="Open shifts in this month are filled."
              >
                <Select
                  size="small"
                  value={String(month)}
                  labelId="solve-month-label"
                  id="solve-month"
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
              <Field label="Year" htmlFor="solve-year">
                <Select
                  size="small"
                  value={String(year)}
                  labelId="solve-year-label"
                  id="solve-year"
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
          )}
        </SectionCard>

        <SectionCard title="Rules it will not break">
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
              A shift that cannot be filled without breaking one of these is
              left open, and you are shown who was ruled out and why. Once it
              has filled what it can, the scheduler shares the hours out as
              evenly as availability allows. These are your limits, not an award
              interpretation.
            </Typography>
          </Stack>
        </SectionCard>

        {error && (
          <Callout tone="err" title="Could not fill the roster">
            {error}
          </Callout>
        )}

        {running && (
          <SectionCard>
            <LoadingState
              label={
                mode === 'week'
                  ? 'Working through every shift and person in the week.'
                  : 'Working through every shift and person. A full month takes a few seconds.'
              }
            />
          </SectionCard>
        )}

        {result && statusCopy && !running && (
          <>
            <Callout tone={statusCopy.tone} title={statusCopy.title}>
              {statusCopy.body}
            </Callout>

            {months && months.filter((m) => m.openShifts > 0).length > 1 && (
              <Callout tone="info" title="This week runs across two months">
                It was filled in two parts, {MONTH_LABELS[months[0].month - 1]}{' '}
                then {MONTH_LABELS[months[1].month - 1]}, in one run. Each part
                keeps to the monthly limit for its own month, counting hours
                people already have there, and the rest rule carries across the
                change of month.
              </Callout>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr 1fr',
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
                value={totalMinutes ? hoursLabel(totalMinutes) : '—'}
                icon="activity"
              />
            </Box>

            {unfilled.length > 0 && (
              <SectionCard
                title={
                  unfilled.length === 1
                    ? 'Why this shift is still open'
                    : `Why these ${unfilled.length} shifts are still open`
                }
                actions={
                  <Button variant="text" onClick={() => navigate('/bidding')}>
                    Open for bidding →
                  </Button>
                }
              >
                <Typography
                  variant="body2"
                  sx={{ color: colors.secondary, mb: 1.5 }}
                >
                  Everyone who could be considered, and the rule that ruled them
                  out. Widen someone’s availability, move a shift, or open it
                  for bidding.
                </Typography>
                <Stack spacing={1}>
                  {unfilled.map((shift, i) => (
                    <WhyUnfilled
                      key={shift.shift_id}
                      shift={shift}
                      nameOf={nameOf}
                      defaultOpen={i === 0}
                      context="solve"
                    />
                  ))}
                </Stack>
              </SectionCard>
            )}

            {result.status !== 'no_shifts' && unfilled.length === 0 && (
              <SectionCard>
                <EmptyState
                  icon="check"
                  title="Every open shift was filled"
                  body={`No gaps left in this ${mode}.`}
                />
              </SectionCard>
            )}

            {perPerson.length > 0 && (
              <SectionCard
                title="Hours given to each person this run"
                actions={
                  <Button
                    variant="text"
                    onClick={() =>
                      navigate(
                        rosterWeek ? `/roster?week=${rosterWeek}` : '/roster',
                      )
                    }
                  >
                    Open the roster →
                  </Button>
                }
              >
                <Stack spacing={1}>
                  {perPerson.map((p) => (
                    <Box
                      key={p.id}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                          xs: '110px 1fr 48px',
                          sm: '160px 1fr 56px',
                        },
                        alignItems: 'center',
                        gap: 1.5,
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 13,
                          color: colors.heading,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {p.name}
                      </Typography>
                      <Box
                        aria-hidden
                        sx={{
                          height: 8,
                          borderRadius: colors.radii.pill,
                          backgroundColor: colors.surface3,
                          overflow: 'hidden',
                        }}
                      >
                        <Box
                          sx={{
                            height: '100%',
                            width: `${maxMinutes ? (p.mins / maxMinutes) * 100 : 0}%`,
                            backgroundColor: colors.primary,
                          }}
                        />
                      </Box>
                      <Typography
                        sx={{
                          fontSize: 13,
                          fontFamily: colors.fontMono,
                          color: colors.text,
                          textAlign: 'right',
                        }}
                      >
                        {hoursLabel(p.mins)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ color: colors.secondary, mt: 1.5 }}
                >
                  These assignments are saved, and staff can see their shifts
                  when they sign in. Review the week on the roster and publish
                  it to record it.
                </Typography>
              </SectionCard>
            )}
          </>
        )}

        {!result && !running && !error && (
          <SectionCard>
            <EmptyState
              icon="zap"
              title="Nothing filled yet"
              body="Pick a week or a month and run it. The scheduler reads the open shifts on your roster, your staff’s availability and the shifts people already have, then fills what it can without breaking a limit."
              action={
                <Button variant="contained" onClick={handleGenerate}>
                  Fill open shifts
                </Button>
              }
            />
          </SectionCard>
        )}
      </Stack>
    </>
  );
}
