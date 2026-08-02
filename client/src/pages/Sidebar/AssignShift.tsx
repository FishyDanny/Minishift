import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Typography,
  Snackbar,
  Alert,
  TextField,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
} from '@mui/material';
import { colors } from '../../theme/colors';
import {
  PageHead,
  SectionCard,
  Callout,
  Badge,
  StatusDot,
  Avatar,
  EmptyState,
  LoadingState,
  ErrorAlert,
  Icon,
  Kbd,
  DataTable,
  Modal,
} from '../../components/ui';
import { getUser } from '../../utils/sessionUtils';
import {
  getRoster,
  getShiftFromId,
  getProfileFromId,
  postShift,
  patchRoster,
} from '../../api/ShiftAssign.api';
import {
  Roster,
  RosterShift,
  RosterApiRow,
  ShiftApiRow,
  ProfileApiRow,
  ViewMode,
  Toast,
  AddShiftValues,
  getMondayStart,
  formatWeekRange,
  weekNumber,
  toInputDate,
  parseInputDate,
  buildTimestamp,
  shiftSegment,
  friendlyRole,
  shiftHours,
} from '../../components/roster/types';
import AddShiftModal from '../../components/roster/AddShiftModal';
import ShiftDetailModal from '../../components/roster/ShiftDetailModal';
import PublishRosterModal from '../../components/roster/PublishRosterModal';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Mockup sample week used when the API returns no data. */
const SAMPLE_WEEK: Roster[] = buildSampleWeek();

export default function RosterScheduler() {
  const user = getUser();
  const [weekStart, setWeekStart] = useState<Date>(() => getMondayStart(new Date()));
  const [view, setView] = useState<ViewMode>('week');
  const [rosters, setRosters] = useState<Roster[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [detailShift, setDetailShift] = useState<RosterShift | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /** All shifts across the loaded rosters, flattened for the list view. */
  const allShifts = useMemo(() => {
    const out: RosterShift[] = [];
    rosters.forEach((r) => r.shifts.forEach((s) => out.push(s)));
    return out;
  }, [rosters]);

  const unassignedCount = useMemo(
    () => allShifts.filter((s) => !s.assignedId).length,
    [allShifts],
  );

  /** Fetch rosters + their shifts + assigned profiles for one date string. */
  const fetchRostersForDate = useCallback(
    async (dateStr: string): Promise<Roster[]> => {
      if (!user) return [];
      try {
        const rosterRes = await getRoster(dateStr, user.company_id);
        const rows = (rosterRes.data?.data ?? []) as RosterApiRow[];
        const rosters: Roster[] = await Promise.all(
          rows.map(async (row): Promise<Roster> => {
            const shifts: RosterShift[] = await Promise.all(
              row.shifts.map(async (id: number): Promise<RosterShift> => {
                const shiftRes = await getShiftFromId(id);
                const sd = shiftRes.data?.data as ShiftApiRow;
                const start = new Date(sd.time_start);
                const end = new Date(sd.time_end);
                const startTime = start.toTimeString().slice(0, 5);
                const endTime = end.toTimeString().slice(0, 5);

                let assignedName = 'Unassigned';
                let assignedId: string | null = null;
                if (sd.employee_id) {
                  try {
                    const nameRes = await getProfileFromId(sd.employee_id);
                    const p = nameRes.data as ProfileApiRow;
                    assignedName = `${p.first_name} ${p.last_name}`;
                    assignedId = sd.employee_id;
                  } catch {
                    assignedName = 'Unknown';
                    assignedId = sd.employee_id;
                  }
                }

                return {
                  shiftId: sd.id ?? id,
                  startTime,
                  endTime,
                  role: sd.role_tag,
                  assignedName,
                  assignedId,
                  rosterId: sd.roster_id ?? row.id,
                  creatorId: sd.created_by,
                  companyId: sd.company_id,
                  isOvernight: Boolean(sd.is_overnight),
                  location: sd.location ?? '',
                  date: dateStr,
                };
              }),
            );
            return {
              id: row.id,
              rosterName: row.roster_name,
              date: row.date,
              shifts,
            };
          }),
        );
        return rosters;
      } catch (err) {
        throw err;
      }
    },
    [user],
  );

  /** Load every day in the current view range. */
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const days = viewDays(weekStart, view);
      const results = await Promise.all(
        days.map((d) => fetchRostersForDate(toInputDate(d))),
      );
      const merged = results.flat();
      setRosters(merged);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load the roster.';
      setError(message);
      setRosters([]);
    } finally {
      setLoading(false);
    }
  }, [user, weekStart, view, fetchRostersForDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const navigateWeek = (direction: 'prev' | 'next') => {
    const d = new Date(weekStart);
    if (view === 'day') d.setDate(d.getDate() + (direction === 'next' ? 1 : -1));
    else if (view === 'month') d.setMonth(d.getMonth() + (direction === 'next' ? 1 : -1));
    else d.setDate(d.getDate() + (direction === 'next' ? 7 : -7));
    setWeekStart(d);
  };

  const goToThisWeek = () => setWeekStart(getMondayStart(new Date()));

  const handleDatePick = (value: string) => {
    if (!value) return;
    setWeekStart(getMondayStart(parseInputDate(value)));
  };

  /** Create a new shift via the backend, then reload. */
  const handleAddShift = async (values: AddShiftValues) => {
    if (!user) return;
    setSubmitting(true);
    try {
      const startTs = buildTimestamp(values.date, values.startTime);
      const endTs = buildTimestamp(values.date, values.endTime);
      const res = await postShift(
        startTs,
        endTs,
        values.role,
        -1,
        user.id,
        user.company_id ?? '',
      );
      const shiftId = res.data?.data?.id;
      const rosterId = res.data?.data?.roster_id;
      if (shiftId != null && rosterId != null) {
        await patchRoster(String(shiftId), rosterId);
      }
      if (values.employeeId) {
        // Assign immediately via a separate import to avoid a cycle.
        const { shiftAssign } = await import('../../api/ShiftAssign.api');
        await shiftAssign(String(shiftId), values.employeeId);
      }
      setToast({ tone: 'success', text: 'Shift created successfully!' });
      setAddOpen(false);
      await load();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Shift creation failed';
      setToast({ tone: 'error', text: message });
    } finally {
      setSubmitting(false);
    }
  };

  const openShiftDetail = (shift: RosterShift) => {
    setDetailShift(shift);
    setDetailOpen(true);
  };

  const showSample = !loading && !error && rosters.length === 0;
  const displayRosters = showSample ? SAMPLE_WEEK : rosters;
  const sampleNote = showSample
    ? 'No published rosters yet — showing a sample week.'
    : null;

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', px: 3, py: 2 }}>
      <Snackbar
        open={!!toast}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        {toast ? (
          <Alert
            onClose={() => setToast(null)}
            severity={toast.tone === 'success' ? 'success' : 'error'}
            variant="filled"
          >
            {toast.text}
          </Alert>
        ) : undefined}
      </Snackbar>

      <PageHead
        title="Roster & Calendar"
        subtitle={
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
            <Box component="span" sx={{ fontFamily: colors.fontMono }}>
              Week {weekNumber(weekStart)}
            </Box>
            {' · '}
            <Box component="span" sx={{ fontFamily: colors.fontMono }}>
              {formatWeekRange(weekStart)}
            </Box>
            {' · '}
            <Box component="span">{user?.company_name ?? 'Your venue'}</Box>
          </Box>
        }
        actions={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            {/* Week navigator */}
            <Box sx={weekNavStyle}>
              <IconButton size="small" onClick={() => navigateWeek('prev')} sx={navBtnStyle} title="Previous week">
                <Icon name="chevron-left" size={18} />
              </IconButton>
              <Box sx={weekLabelStyle}>{formatWeekRange(weekStart)}</Box>
              <IconButton size="small" onClick={() => navigateWeek('next')} sx={navBtnStyle} title="Next week">
                <Icon name="chevron-right" size={18} />
              </IconButton>
            </Box>

            <Button onClick={goToThisWeek} sx={ghostBtnStyle}>
              This week
            </Button>

            <TextField
              type="date"
              size="small"
              value={toInputDate(weekStart)}
              onChange={(e) => handleDatePick(e.target.value)}
              sx={datePickerStyle}
              inputProps={{ 'aria-label': 'Pick a date' }}
            />

            {/* View toggle */}
            <Box sx={viewToggleStyle}>
              {(['day', 'week', 'month'] as ViewMode[]).map((v) => (
                <Box
                  key={v}
                  component="button"
                  onClick={() => setView(v)}
                  sx={view === v ? viewBtnActive : viewBtn}
                >
                  {v === 'day' ? 'Day' : v === 'week' ? 'Week' : 'Month'}
                </Box>
              ))}
            </Box>

            <Button
              onClick={() => setAddOpen(true)}
              sx={primaryBtn}
              startIcon={<Icon name="plus" size={16} />}
            >
              New shift <Kbd sx={{ ml: 0.5 }}>⌘N</Kbd>
            </Button>

            <Button
              onClick={() => setPublishOpen(true)}
              sx={ghostBtnStyle}
              startIcon={<Icon name="upload" size={16} />}
            >
              Publish <Kbd sx={{ ml: 0.5 }}>⌘P</Kbd>
            </Button>
          </Box>
        }
      />

      {error && (
        <ErrorAlert message={error} onRetry={() => void load()} />
      )}

      {!error && (
        <Callout
          tone="warn"
          title={`${unassignedCount || displayRosters.reduce((n, r) => n + r.shifts.filter((s) => !s.assignedId).length, 0)} shifts need cover this week.`}
          action={
            <Button href="/bidding" sx={subtleBtn}>
              Open bidding →
            </Button>
          }
          sx={{ mb: 2 }}
        >
          Unassigned shifts can be opened for bidding so staff can claim them.
        </Callout>
      )}

      {sampleNote && (
        <Typography sx={{ fontSize: 12, color: colors.secondary, mb: 1 }}>
          {sampleNote}
        </Typography>
      )}

      {/* Week grid */}
      <SectionCard
        title="Week view"
        actions={
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
            <LegendDot state="assigned" label="Assigned" />
            <LegendDot state="unassigned" label="Unassigned" />
            <LegendDot state="past" label="Past" />
          </Box>
        }
        pad={0}
        sx={{ mb: 2 }}
      >
        {loading ? (
          <LoadingState label="Loading rosters…" />
        ) : (
          <Box sx={calStyle}>
            {DAY_LABELS.map((label, i) => {
              const dayDate = new Date(weekStart);
              dayDate.setDate(weekStart.getDate() + i);
              const dayShifts = shiftsForDay(displayRosters, dayDate);
              const today = isToday(dayDate);
              const past = isPastDay(dayDate);
              return (
                <Box key={label} sx={dayColStyle}>
                  <Box sx={dayHeadStyle}>
                    <Typography component="span" sx={{ fontSize: 12, color: colors.secondary }}>
                      {label}
                    </Typography>
                    <Box
                      component="span"
                      sx={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: today ? colors.primary : colors.heading,
                      }}
                    >
                      {dayDate.getDate()}
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mt: 1 }}>
                    {dayShifts.length === 0 && (
                      <Typography sx={{ fontSize: 11.5, color: colors.tertiary, py: 0.5 }}>
                        No shifts
                      </Typography>
                    )}
                    {dayShifts.map((s) => (
                      <ShiftCard
                        key={s.shiftId}
                        shift={s}
                        past={past}
                        onClick={() => openShiftDetail(s)}
                      />
                    ))}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
      </SectionCard>

      {/* List view */}
      <SectionCard
        title="All shifts this week"
        actions={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Badge tone="mono">{allShifts.length || displayRosters.reduce((n, r) => n + r.shifts.length, 0)} shifts</Badge>
            <Badge tone="warning">
              {unassignedCount || displayRosters.reduce((n, r) => n + r.shifts.filter((s) => !s.assignedId).length, 0)} unassigned
            </Badge>
          </Box>
        }
        pad={0}
      >
        <DataTable
          columns={listColumns}
          rows={listRows(displayRosters)}
          rowKey={(r) => r.id}
          empty="No shifts this week."
          onRowClick={(r) => {
            const shift = findShiftById(displayRosters, r.id);
            if (shift) openShiftDetail(shift);
          }}
        />
      </SectionCard>

      <AddShiftModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        weekStart={weekStart}
        onSubmit={handleAddShift}
        submitting={submitting}
      />

      <PublishRosterModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        weekStart={weekStart}
        totalShifts={allShifts.length || displayRosters.reduce((n, r) => n + r.shifts.length, 0)}
        unassigned={unassignedCount}
        onPublish={() => {
          setPublishOpen(false);
          setToast({ tone: 'success', text: 'Roster published. Staff notified.' });
        }}
      />

      <ShiftDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        shift={detailShift}
        onAssigned={() => {
          setDetailOpen(false);
          void load();
        }}
        onDeleted={() => {
          setDetailOpen(false);
          void load();
        }}
        onToast={(t) => setToast(t)}
      />

      {/* Empty backend guard — if everything loaded empty, offer a sample hint */}
      {!loading && !error && rosters.length === 0 && !showSample && (
        <EmptyState
          icon="calendar"
          title="No rosters published yet"
          body="Create your first shift to start building this week's roster."
          action={
            <Button onClick={() => setAddOpen(true)} sx={primaryBtn} startIcon={<Icon name="plus" size={16} />}>
              New shift
            </Button>
          }
        />
      )}
    </Box>
  );
}

/* --------------------------- shift chip + row --------------------------- */

function ShiftCard({ shift, past, onClick }: { shift: RosterShift; past: boolean; onClick: () => void }) {
  const isUnassigned = !shift.assignedId;
  const state = past ? 'past' : isUnassigned ? 'unassigned' : 'assigned';
  const bg = past ? colors.surface2 : isUnassigned ? colors.unassigned.bg : colors.assigned.bg;
  const border = past ? colors.borderStrong : isUnassigned ? colors.unassigned.border : colors.assigned.border;
  const text = past ? colors.secondary : isUnassigned ? colors.unassigned.text : colors.assigned.text;

  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        padding: '6px 8px',
        borderRadius: colors.radii.sm,
        border: `1px solid ${border}`,
        backgroundColor: bg,
        color: text,
        cursor: 'pointer',
        opacity: past ? 0.55 : 1,
        transition: `background-color ${colors.motion}`,
        '&:hover': { backgroundColor: past ? colors.surface3 : isUnassigned ? '#fde68a' : '#c7d2fe' },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box component="span" sx={{ fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {shiftSegment(shift.startTime)} · {isUnassigned ? friendlyRole(shift.role) : shift.assignedName}
          </Box>
        </Box>
        <Box component="span" sx={{ display: 'block', fontSize: 10, fontWeight: 500, opacity: 0.8, fontFamily: colors.fontMono }}>
          {shift.startTime}–{shift.endTime}
        </Box>
      </Box>
      {!isUnassigned && !past && <Avatar name={shift.assignedName} size={18} />}
      <ShiftStateDot state={state} />
    </Box>
  );
}

function ShiftStateDot({ state }: { state: 'assigned' | 'unassigned' | 'past' }) {
  const tone = state === 'assigned' ? 'ok' : state === 'unassigned' ? 'warn' : 'neutral';
  return <StatusDot tone={tone} size={6} />;
}

/* ------------------------------- legend --------------------------------- */

function LegendDot({ state, label }: { state: 'assigned' | 'unassigned' | 'past'; label: string }) {
  const map = {
    assigned: { bg: colors.assigned.bg, border: colors.assigned.border },
    unassigned: { bg: colors.unassigned.bg, border: colors.unassigned.border },
    past: { bg: colors.surface2, border: colors.borderStrong },
  } as const;
  const s = map[state];
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 12, color: colors.secondary }}>
      <Box sx={{ width: 10, height: 10, borderRadius: 3, border: `1px solid ${s.border}`, backgroundColor: s.bg }} />
      {label}
    </Box>
  );
}

/* ----------------------------- list columns ----------------------------- */

interface ListRow {
  id: string;
  day: string;
  time: string;
  role: string;
  employee: string;
  status: 'assigned' | 'unassigned';
}

const listColumns = [
  { key: 'day', header: 'Day' },
  { key: 'time', header: 'Time', mono: true },
  { key: 'role', header: 'Role' },
  { key: 'employee', header: 'Employee', render: (r: ListRow) => <ListEmployee row={r} /> },
  {
    key: 'status',
    header: 'Status',
    render: (r: ListRow) =>
      r.status === 'assigned' ? (
        <StatusDot tone="ok" label="Assigned" />
      ) : (
        <StatusDot tone="warn" label="Unassigned" />
      ),
  },
  {
    key: 'actions',
    header: '',
    align: 'right' as const,
    render: (r: ListRow) =>
      r.status === 'assigned' ? (
        <Button size="small" sx={ghostSmBtn}>Edit</Button>
      ) : (
        <Button size="small" sx={assignSmBtn}>Assign</Button>
      ),
  },
];

function ListEmployee({ row }: { row: ListRow }) {
  if (row.status === 'unassigned') return <Typography sx={{ color: colors.tertiary }}>—</Typography>;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <Avatar name={row.employee} size={22} />
      <Typography sx={{ fontSize: 13, color: colors.heading }}>{row.employee}</Typography>
    </Box>
  );
}

/* ------------------------------ helpers --------------------------------- */

function viewDays(weekStart: Date, view: ViewMode): Date[] {
  if (view === 'day') return [weekStart];
  if (view === 'month') {
    const d = new Date(weekStart);
    const out: Date[] = [];
    for (let i = 0; i < 31; i++) {
      out.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return out;
  }
  const out: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    out.push(d);
  }
  return out;
}

function shiftsForDay(rosters: Roster[], day: Date): RosterShift[] {
  const key = toInputDate(day);
  const out: RosterShift[] = [];
  rosters.forEach((r) => {
    r.shifts.forEach((s) => {
      if (s.date === key || r.date === key) out.push(s);
    });
  });
  // Also match sample-week shifts whose date field equals the key.
  return out.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function isToday(d: Date): boolean {
  const t = new Date();
  return (
    d.getDate() === t.getDate() &&
    d.getMonth() === t.getMonth() &&
    d.getFullYear() === t.getFullYear()
  );
}

function isPastDay(d: Date): boolean {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);
  return day.getTime() < t.getTime();
}

function listRows(rosters: Roster[]): ListRow[] {
  const out: ListRow[] = [];
  rosters.forEach((r) =>
    r.shifts.forEach((s) => {
      out.push({
        id: String(s.shiftId),
        day: shortDayLabel(s.date),
        time: `${s.startTime}–${s.endTime}`,
        role: friendlyRole(s.role),
        employee: s.assignedId ? s.assignedName : '—',
        status: s.assignedId ? 'assigned' : 'unassigned',
      });
    }),
  );
  return out.sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
}

function shortDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return `${dt.toLocaleDateString('en-AU', { weekday: 'short' })} ${dt.getDate()} ${dt.toLocaleDateString('en-AU', { month: 'short' })}`;
}

function findShiftById(rosters: Roster[], id: string): RosterShift | null {
  for (const r of rosters) {
    const found = r.shifts.find((s) => String(s.shiftId) === id);
    if (found) return found;
  }
  return null;
}

/* ----------------------------- sample week ------------------------------ */

function buildSampleWeek(): Roster[] {
  const today = getMondayStart(new Date());
  const mk = (offset: number): string => {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    return toInputDate(d);
  };
  const shifts: RosterShift[] = [
    // Mon
    s('Open', '06:00', '11:00', 'employee', 'Sara K.', 'a1'),
    s('Open', '06:00', '11:00', 'employee', 'Jordan T.', 'a2'),
    s('Mid', '11:00', '16:00', 'employee', '', null),
    s('Close', '16:00', '21:00', 'employee', 'Mia R.', 'a3'),
    // Tue
    s('Open', '06:00', '11:00', 'employee', 'Sara K.', 'a1', 1),
    s('Mid', '11:00', '16:00', 'employee', 'Alex B.', 'a4', 1),
    s('Close', '16:00', '21:00', 'employee', '', null, 1),
    // Wed
    s('Open', '06:00', '11:00', 'employee', 'Lisa P.', 'a5', 2),
    s('Mid', '11:00', '16:00', 'employee', 'Sam W.', 'a6', 2),
    s('Close', '16:00', '21:00', 'employee', 'Mia R.', 'a3', 2),
    // Thu
    s('Open', '06:00', '11:00', 'employee', 'Sara K.', 'a1', 3),
    s('Mid', '11:00', '16:00', 'employee', '', null, 3),
    s('Close', '16:00', '21:00', 'employee', 'Dani C.', 'a7', 3),
    // Fri
    s('Open', '06:00', '11:00', 'employee', 'Lisa P.', 'a5', 4),
    s('Mid', '11:00', '16:00', 'employee', 'Alex B.', 'a4', 4),
    s('Close', '16:00', '21:00', 'employee', '', null, 4),
    s('Close', '16:00', '21:00', 'employee', '', null, 4),
    // Sat
    s('Open', '06:00', '11:00', 'employee', 'Sara K.', 'a1', 5),
    s('Mid', '11:00', '16:00', 'employee', 'Jordan T.', 'a2', 5),
    s('Close', '16:00', '21:00', 'employee', 'Mia R.', 'a3', 5),
    // Sun
    s('Open', '06:00', '11:00', 'employee', '', null, 6),
    s('Mid', '11:00', '16:00', 'employee', 'Sam W.', 'a6', 6),
    s('Close', '16:00', '21:00', 'employee', 'Lisa P.', 'a5', 6),
  ];

  function s(
    _seg: string,
    start: string,
    end: string,
    role: string,
    name: string,
    id: string | null,
    dayOffset = 0,
  ): RosterShift {
    return {
      shiftId: Math.floor(Math.random() * 100000),
      startTime: start,
      endTime: end,
      role,
      assignedName: name || 'Unassigned',
      assignedId: id,
      rosterId: 1,
      creatorId: 'sample',
      companyId: 'sample',
      isOvernight: false,
      location: 'Brew & Co — Surry Hills',
      date: mk(dayOffset),
    };
  }

  return [
    {
      id: 1,
      rosterName: 'Surry Hills',
      date: mk(0),
      shifts,
    },
  ];
}

/* ------------------------------- styles --------------------------------- */

const weekNavStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
};

const navBtnStyle: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: colors.radii.sm,
  border: `1px solid ${colors.border}`,
  backgroundColor: colors.surface,
  color: colors.secondary,
};

const weekLabelStyle: React.CSSProperties = {
  fontWeight: 600,
  color: colors.heading,
  fontSize: 13,
  minWidth: 150,
  textAlign: 'center',
  fontFamily: colors.fontMono,
};

const viewToggleStyle: React.CSSProperties = {
  display: 'inline-flex',
  border: `1px solid ${colors.border}`,
  borderRadius: colors.radii.sm,
  overflow: 'hidden',
};

const viewBtn: React.CSSProperties = {
  border: 0,
  background: colors.surface,
  color: colors.secondary,
  padding: '7px 13px',
  fontSize: 12.5,
  fontWeight: 500,
  cursor: 'pointer',
  fontFamily: 'inherit',
};

const viewBtnActive: React.CSSProperties = {
  ...viewBtn,
  background: colors.primarySoft,
  color: colors.primaryHover,
};

const datePickerStyle: React.CSSProperties = {
  width: 150,
  '& .MuiOutlinedInput-root': { fontSize: 12.5 },
};

const primaryBtn: React.CSSProperties = {
  textTransform: 'none',
  fontWeight: 600,
  backgroundColor: colors.primary,
  color: colors.surface,
  '&:hover': { backgroundColor: colors.primaryHover },
};

const ghostBtnStyle: React.CSSProperties = {
  textTransform: 'none',
  fontWeight: 600,
  color: colors.text,
  borderColor: colors.borderStrong,
};

const subtleBtn: React.CSSProperties = {
  textTransform: 'none',
  fontWeight: 600,
  color: colors.primaryHover,
  backgroundColor: colors.primarySoft,
  fontSize: 12,
};

const ghostSmBtn: React.CSSProperties = {
  textTransform: 'none',
  fontSize: 12,
  color: colors.text,
};

const assignSmBtn: React.CSSProperties = {
  textTransform: 'none',
  fontSize: 12,
  fontWeight: 600,
  color: colors.surface,
  backgroundColor: colors.primary,
};

const calStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(7, 1fr)',
  gap: 0,
};

const dayColStyle: React.CSSProperties = {
  padding: '10px 8px',
  borderRight: `1px solid ${colors.border}`,
  minHeight: 220,
};

const dayHeadStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 0,
};