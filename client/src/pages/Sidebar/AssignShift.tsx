import type { SxProps, Theme } from '@mui/material/styles';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Typography,
  Snackbar,
  Alert,
  TextField,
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
} from '../../components/ui';
import { getUser } from '../../utils/sessionUtils';
import { errorMessageFrom } from '../../utils/errorMessage';
import { getRosterRange, createRosterShift } from '../../api/rosterWeek.api';
import { shiftAssign } from '../../api/ShiftAssign.api';
import type { RosterWeek } from '@shared/types/roster-week.types';
import {
  Roster,
  RosterShift,
  ViewMode,
  Toast,
  AddShiftValues,
  getMondayStart,
  formatWeekRange,
  weekNumber,
  toInputDate,
  parseInputDate,
  shiftSegment,
  friendlyRole,
} from '../../components/roster/types';
import AddShiftModal from '../../components/roster/AddShiftModal';
import ShiftDetailModal from '../../components/roster/ShiftDetailModal';
import PublishRosterModal from '../../components/roster/PublishRosterModal';
import { publishNoticeText } from '../../components/roster/publishNotice';
import WhyUnfilled from '../../components/roster/WhyUnfilled';
import ReceiptDialog from '../../components/roster/ReceiptDialog';
import ReceiptExportDialog from '../../components/roster/ReceiptExportDialog';
import { getWhyUnfilled, listPublishReceipts } from '../../api/rosterWeek.api';
import type { PublishReceiptSummary } from '@shared/types/receipt.types';
import type { UnassignedShift } from '@shared/types/scheduler.types';
import { useSearchParams } from 'react-router-dom';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function RosterScheduler() {
  const user = getUser();
  // Team leaders can read the roster; every roster write is manager-only on
  // the server, so they are not shown buttons that would answer 403.
  const canEdit = user?.role === 'manager' || user?.role === 'admin';
  const [params] = useSearchParams();
  // ?week=2026-10-05 opens that week, which is where the Auto-Scheduler and
  // the getting-started checklist send you.
  const [weekStart, setWeekStart] = useState<Date>(() => {
    const week = params.get('week');
    return getMondayStart(
      week && /^\d{4}-\d{2}-\d{2}$/.test(week)
        ? parseInputDate(week)
        : new Date(),
    );
  });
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
  const [why, setWhy] = useState<UnassignedShift[]>([]);
  const [whyNames, setWhyNames] = useState<Record<string, string>>({});
  const [receipts, setReceipts] = useState<PublishReceiptSummary[]>([]);
  const [exportOpen, setExportOpen] = useState(false);
  const [receiptId, setReceiptId] = useState<number | null>(null);
  const [whyError, setWhyError] = useState<string | null>(null);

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

  /**
   * Shifts still needing cover in the weeks on screen. The callout used to
   * take `unassignedCount || <a second, differently-derived count>`, so a
   * fully-covered week fell through the `||` to the fallback and rendered
   * "0 shifts need cover this week." above a live "Open bidding" button.
   */
  const uncoveredCount = useMemo(
    () =>
      unassignedCount ||
      rosters.reduce(
        (n, r) => n + r.shifts.filter((s) => !s.assignedId).length,
        0,
      ),
    [unassignedCount, rosters],
  );

  /**
   * Load every shift in the view range in one request. The server reads
   * shifts by date rather than through roster rows, so a shift the
   * auto-scheduler filled shows here whichever roster it hangs off, and
   * times come back on the venue's clock.
   */
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const days = view === 'day' ? 1 : view === 'month' ? 31 : 7;
      const week = await getRosterRange(toInputDate(weekStart), days);
      setRosters(groupByDate(week, user.company_id ?? ''));
    } catch (err: unknown) {
      setError(errorMessageFrom(err, 'Could not load the roster.'));
      setRosters([]);
    } finally {
      setLoading(false);
    }
    // user is read from the session on every render; its id is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, weekStart, view]);

  useEffect(() => {
    void load();
  }, [load]);

  // The latest publish receipt for the week on screen, if any.
  const weekKey = toInputDate(weekStart);
  const loadReceipts = useCallback(() => {
    listPublishReceipts(weekKey, weekKey)
      .then(setReceipts)
      .catch(() => setReceipts([]));
  }, [weekKey]);
  useEffect(() => {
    loadReceipts();
  }, [loadReceipts]);
  const latestReceipt = receipts[0] ?? null;

  // An open shift someone could still take is fillable, not blocked: it is
  // open because nobody has run the scheduler or assigned it yet. Only the
  // blocked ones get the "why" panel.
  const blocked = useMemo(
    () => why.filter((s) => (s.unexplained ?? []).length === 0),
    [why],
  );
  const fillableCount = why.length - blocked.length;
  const solveLink = `/scheduler?month=${weekStart.getMonth() + 1}&year=${weekStart.getFullYear()}`;

  // Once the shifts are in, ask why any open ones are open. Separate from
  // `load` so a scheduler outage costs the explanation, not the roster.
  const openIds = useMemo(
    () =>
      allShifts
        .filter((s) => !s.assignedId)
        .map((s) => s.shiftId)
        .join(','),
    [allShifts],
  );
  useEffect(() => {
    if (!openIds) {
      setWhy([]);
      setWhyError(null);
      return;
    }
    let live = true;
    const days = view === 'day' ? 1 : view === 'month' ? 31 : 7;
    getWhyUnfilled(toInputDate(weekStart), days)
      .then((res) => {
        if (!live) return;
        setWhy(res.shifts);
        setWhyNames(res.names ?? {});
        setWhyError(null);
      })
      .catch((err: unknown) => {
        if (!live) return;
        setWhy([]);
        setWhyError(
          errorMessageFrom(err, 'The reasons could not be worked out.'),
        );
      });
    return () => {
      live = false;
    };
  }, [openIds, weekStart, view]);

  const navigateWeek = (direction: 'prev' | 'next') => {
    const d = new Date(weekStart);
    if (view === 'day')
      d.setDate(d.getDate() + (direction === 'next' ? 1 : -1));
    else if (view === 'month')
      d.setMonth(d.getMonth() + (direction === 'next' ? 1 : -1));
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
      // The server files the shift under the roster for its date, creating
      // that roster if needed. The client used to send rosterId -1, which
      // broke the foreign key and failed every "New shift" on a new venue.
      const created = await createRosterShift({
        date: values.date,
        startTime: values.startTime,
        endTime: values.endTime,
        roleTag: values.role === 'team_leader' ? 'team_leader' : 'employee',
      });
      if (values.employeeId) {
        try {
          await shiftAssign(String(created.id), values.employeeId);
        } catch (assignErr: unknown) {
          setAddOpen(false);
          await load();
          setToast({
            tone: 'error',
            text: `Shift added, but not assigned: ${errorMessageFrom(assignErr, 'the assignment was refused.')}`,
          });
          return;
        }
      }
      setToast({
        tone: 'success',
        text: values.employeeId ? 'Shift added and assigned.' : 'Shift added.',
      });
      setAddOpen(false);
      await load();
    } catch (err: unknown) {
      setToast({
        tone: 'error',
        text: errorMessageFrom(err, 'The shift could not be added.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openShiftDetail = (shift: RosterShift) => {
    setDetailShift(shift);
    setDetailOpen(true);
  };

  // An empty week renders as an empty week. Filling the grid with invented
  // shifts made a roster tool show times nobody is actually working.
  const displayRosters = rosters;

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 0, md: 3 }, py: 2 }}>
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
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              flexWrap: 'wrap',
            }}
          >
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
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
            }}
          >
            {/* Week navigator */}
            <Box sx={weekNavStyle}>
              <IconButton
                size="small"
                onClick={() => navigateWeek('prev')}
                sx={navBtnStyle}
                title="Previous week"
                aria-label="Previous week"
              >
                <Icon name="chevron-left" size={18} />
              </IconButton>
              <Box sx={weekLabelStyle}>{formatWeekRange(weekStart)}</Box>
              <IconButton
                size="small"
                onClick={() => navigateWeek('next')}
                sx={navBtnStyle}
                title="Next week"
                aria-label="Next week"
              >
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

            {canEdit && (
              <Button
                onClick={() => setAddOpen(true)}
                sx={primaryBtn}
                startIcon={<Icon name="plus" size={16} />}
              >
                New shift <Kbd sx={{ ml: 0.5 }}>⌘N</Kbd>
              </Button>
            )}

            {canEdit && (
              <Button
                onClick={() => setPublishOpen(true)}
                sx={ghostBtnStyle}
                startIcon={<Icon name="upload" size={16} />}
              >
                Publish <Kbd sx={{ ml: 0.5 }}>⌘P</Kbd>
              </Button>
            )}

            {canEdit && (
              <Button
                onClick={() => setExportOpen(true)}
                sx={ghostBtnStyle}
                startIcon={<Icon name="download" size={16} />}
              >
                Export receipts
              </Button>
            )}
          </Box>
        }
      />

      {error && <ErrorAlert message={error} onRetry={() => void load()} />}

      {!error && latestReceipt && (
        <Callout
          tone="success"
          title={`Published by ${latestReceipt.publishedByName}, ${new Date(
            latestReceipt.publishedAt,
          ).toLocaleString('en-AU', {
            timeZone: latestReceipt.timezone,
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: '2-digit',
          })}`}
          action={
            <Button
              onClick={() => setReceiptId(latestReceipt.id)}
              sx={subtleBtn}
            >
              View receipt
            </Button>
          }
          sx={{ mb: 2 }}
        >
          {latestReceipt.violations.length === 0
            ? 'Every check against your limits passed when it was published.'
            : `Published with ${latestReceipt.violations.length} known ${latestReceipt.violations.length === 1 ? 'breach' : 'breaches'}.`}
        </Callout>
      )}

      {!error && uncoveredCount > 0 && (
        <Callout
          tone="warn"
          title={`${uncoveredCount} shift${uncoveredCount === 1 ? '' : 's'} need${uncoveredCount === 1 ? 's' : ''} cover this week.`}
          action={
            <Button href="/bidding" sx={subtleBtn}>
              Open bidding →
            </Button>
          }
          sx={{ mb: 2 }}
        >
          {blocked.length > 0
            ? 'Some cannot be filled without breaking a limit; the reasons are below. Open a shift for bidding so staff can claim it, or change someone’s availability and run the scheduler again.'
            : 'Fill them with the Auto-Scheduler, assign them yourself, or open them for bidding so staff can claim them.'}
        </Callout>
      )}

      {!error && canEdit && fillableCount > 0 && (
        <Callout
          tone="info"
          title={`${fillableCount} open ${fillableCount === 1 ? 'shift has' : 'shifts have'} someone available who could take ${fillableCount === 1 ? 'it' : 'them'}.`}
          action={
            <Button href={solveLink} sx={subtleBtn}>
              Fill with the Auto-Scheduler →
            </Button>
          }
          sx={{ mb: 2 }}
        >
          Run the Auto-Scheduler to fill them inside your limits, or assign them
          yourself.
        </Callout>
      )}

      {!error && blocked.length > 0 && (
        <SectionCard
          title={
            blocked.length === 1
              ? 'Why this shift is still open'
              : `Why these ${blocked.length} shifts are still open`
          }
          sx={{ mb: 2 }}
        >
          <Box sx={{ display: 'grid', gap: 1 }}>
            {blocked.map((shift, i) => (
              <WhyUnfilled
                key={shift.shift_id}
                shift={shift}
                nameOf={(id) => whyNames[id] ?? 'A staff member'}
                defaultOpen={i === 0}
                context="roster"
              />
            ))}
          </Box>
        </SectionCard>
      )}
      {!error && whyError && uncoveredCount > 0 && (
        <Callout tone="info" title="Reasons not available" sx={{ mb: 2 }}>
          {whyError}
        </Callout>
      )}

      {/* Week grid */}
      <SectionCard
        title="Week view"
        actions={
          <Box
            sx={{
              display: 'flex',
              gap: 1.5,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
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
                    <Typography
                      component="span"
                      sx={{ fontSize: 12, color: colors.secondary }}
                    >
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
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.75,
                      mt: 1,
                    }}
                  >
                    {dayShifts.length === 0 && (
                      <Typography
                        sx={{ fontSize: 11.5, color: colors.tertiary, py: 0.5 }}
                      >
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
            <Badge tone="mono">
              {allShifts.length ||
                displayRosters.reduce((n, r) => n + r.shifts.length, 0)}{' '}
              shifts
            </Badge>
            <Badge tone="warning">
              {unassignedCount ||
                displayRosters.reduce(
                  (n, r) => n + r.shifts.filter((s) => !s.assignedId).length,
                  0,
                )}{' '}
              unassigned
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
        onPublished={(preview, result) => {
          setPublishOpen(false);
          setToast({
            tone: 'success',
            text: `Week published: ${preview.assignedShifts} of ${preview.totalShifts} shifts assigned. Receipt saved.${publishNoticeText(result)}`,
          });
          setReceiptId(result.receiptId);
          void load();
          loadReceipts();
        }}
        onError={(text) => {
          setPublishOpen(false);
          setToast({ tone: 'error', text });
        }}
      />

      <ReceiptDialog receiptId={receiptId} onClose={() => setReceiptId(null)} />

      <ReceiptExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        weekKey={weekKey}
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

      {!loading && !error && rosters.length === 0 && (
        <EmptyState
          icon="calendar"
          title="No shifts in this week yet"
          body="Add the shifts you need covered, leave them unassigned, then run the auto-scheduler to fill them."
          action={
            canEdit ? (
              <Button
                onClick={() => setAddOpen(true)}
                sx={primaryBtn}
                startIcon={<Icon name="plus" size={16} />}
              >
                New shift
              </Button>
            ) : undefined
          }
        />
      )}
    </Box>
  );
}

/* --------------------------- shift chip + row --------------------------- */

function ShiftCard({
  shift,
  past,
  onClick,
}: {
  shift: RosterShift;
  past: boolean;
  onClick: () => void;
}) {
  const isUnassigned = !shift.assignedId;
  const state = past ? 'past' : isUnassigned ? 'unassigned' : 'assigned';
  const bg = past
    ? colors.surface2
    : isUnassigned
      ? colors.unassigned.bg
      : colors.assigned.bg;
  const border = past
    ? colors.borderStrong
    : isUnassigned
      ? colors.unassigned.border
      : colors.assigned.border;
  const text = past
    ? colors.secondary
    : isUnassigned
      ? colors.unassigned.text
      : colors.assigned.text;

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
        '&:hover': {
          backgroundColor: past
            ? colors.surface3
            : isUnassigned
              ? '#fde68a'
              : colors.primarySoft2,
        },
      }}
    >
      {/* Segment, then who, then when, each on its own line so a name is
          not cut to "S..." in a seven-column week. */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          component="span"
          sx={{
            display: 'block',
            fontSize: 10.5,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            opacity: 0.85,
          }}
        >
          {shiftSegment(shift.startTime)}
        </Box>
        <Box
          component="span"
          sx={{
            display: 'block',
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {isUnassigned ? 'Unassigned' : shortName(shift.assignedName)}
        </Box>
        <Box
          component="span"
          sx={{
            display: 'block',
            fontSize: 10.5,
            fontWeight: 500,
            fontFamily: colors.fontMono,
            whiteSpace: 'nowrap',
          }}
        >
          {shift.startTime}–{shift.endTime}
        </Box>
      </Box>
      <ShiftStateDot state={state} />
    </Box>
  );
}

/** "Sara K." from "Sara Kaur". */
function shortName(full: string): string {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return full;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function ShiftStateDot({
  state,
}: {
  state: 'assigned' | 'unassigned' | 'past';
}) {
  const tone =
    state === 'assigned' ? 'ok' : state === 'unassigned' ? 'warn' : 'neutral';
  return <StatusDot tone={tone} size={6} />;
}

/* ------------------------------- legend --------------------------------- */

function LegendDot({
  state,
  label,
}: {
  state: 'assigned' | 'unassigned' | 'past';
  label: string;
}) {
  const map = {
    assigned: { bg: colors.assigned.bg, border: colors.assigned.border },
    unassigned: { bg: colors.unassigned.bg, border: colors.unassigned.border },
    past: { bg: colors.surface2, border: colors.borderStrong },
  } as const;
  const s = map[state];
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        fontSize: 12,
        color: colors.secondary,
      }}
    >
      <Box
        sx={{
          width: 10,
          height: 10,
          borderRadius: 3,
          border: `1px solid ${s.border}`,
          backgroundColor: s.bg,
        }}
      />
      {label}
    </Box>
  );
}

/* ----------------------------- list columns ----------------------------- */

interface ListRow {
  id: string;
  /** "2026-10-05", for sorting; `day` is the label. */
  date: string;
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
  {
    key: 'employee',
    header: 'Employee',
    render: (r: ListRow) => <ListEmployee row={r} />,
  },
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
        <Button size="small" sx={ghostSmBtn}>
          Edit
        </Button>
      ) : (
        <Button size="small" sx={assignSmBtn}>
          Assign
        </Button>
      ),
  },
];

function ListEmployee({ row }: { row: ListRow }) {
  if (row.status === 'unassigned')
    return <Typography sx={{ color: colors.tertiary }}>—</Typography>;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <Avatar name={row.employee} size={22} />
      <Typography sx={{ fontSize: 13, color: colors.heading }}>
        {row.employee}
      </Typography>
    </Box>
  );
}

/* ------------------------------ helpers --------------------------------- */

/** One Roster per venue-local date, which is how the grid and list read. */
function groupByDate(week: RosterWeek, companyId: string): Roster[] {
  const byDate = new Map<string, Roster>();
  for (const s of week.shifts) {
    const roster = byDate.get(s.date) ?? {
      id: s.rosterId ?? 0,
      rosterName: '',
      date: s.date,
      shifts: [],
    };
    roster.shifts.push({
      shiftId: s.id,
      startTime: s.startTime,
      endTime: s.endTime,
      role: s.roleTag,
      assignedName: s.employeeName ?? 'Unassigned',
      assignedId: s.employeeId,
      rosterId: s.rosterId ?? 0,
      creatorId: s.createdBy ?? '',
      companyId,
      isOvernight: s.isOvernight,
      location: s.location ?? '',
      date: s.date,
    });
    byDate.set(s.date, roster);
  }
  return Array.from(byDate.values()).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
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
        date: s.date,
        day: shortDayLabel(s.date),
        time: `${s.startTime}–${s.endTime}`,
        role: friendlyRole(s.role),
        employee: s.assignedId ? s.assignedName : '—',
        status: s.assignedId ? 'assigned' : 'unassigned',
      });
    }),
  );
  // By date, then time. Sorting by the label put "Fri 9 Oct" before
  // "Mon 5 Oct".
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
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

/* ------------------------------- styles --------------------------------- */

const weekNavStyle: SxProps<Theme> = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
};

const navBtnStyle: SxProps<Theme> = {
  width: 30,
  height: 30,
  borderRadius: colors.radii.sm,
  border: `1px solid ${colors.border}`,
  backgroundColor: colors.surface,
  color: colors.secondary,
};

const weekLabelStyle: SxProps<Theme> = {
  fontWeight: 600,
  color: colors.heading,
  fontSize: 13,
  minWidth: 150,
  textAlign: 'center',
  fontFamily: colors.fontMono,
};

const viewToggleStyle: SxProps<Theme> = {
  display: 'inline-flex',
  border: `1px solid ${colors.border}`,
  borderRadius: colors.radii.sm,
  overflow: 'hidden',
};

const viewBtn: SxProps<Theme> = {
  border: 0,
  background: colors.surface,
  color: colors.secondary,
  padding: '7px 13px',
  fontSize: 12.5,
  fontWeight: 500,
  cursor: 'pointer',
  fontFamily: 'inherit',
};

const viewBtnActive: SxProps<Theme> = {
  ...viewBtn,
  background: colors.primarySoft,
  color: colors.primaryHover,
};

const datePickerStyle: SxProps<Theme> = {
  width: 150,
  '& .MuiOutlinedInput-root': { fontSize: 12.5 },
};

const primaryBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  backgroundColor: colors.primary,
  color: colors.surface,
  '&:hover': { backgroundColor: colors.primaryHover },
};

const ghostBtnStyle: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  color: colors.text,
  borderColor: colors.borderStrong,
};

const subtleBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  color: colors.primaryHover,
  backgroundColor: colors.primarySoft,
  fontSize: 12,
};

const ghostSmBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontSize: 12,
  color: colors.text,
};

const assignSmBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontSize: 12,
  fontWeight: 600,
  color: colors.surface,
  backgroundColor: colors.primary,
};

// minmax(0, 1fr) lets the seven columns shrink to fit; plain 1fr would not
// go below the widest chip and pushed Saturday and Sunday out of the card.
// On a phone the days stack.
const calStyle: SxProps<Theme> = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(7, minmax(0, 1fr))' },
  gap: 0,
};

const dayColStyle: SxProps<Theme> = {
  padding: '10px 8px',
  borderRight: { xs: 'none', md: `1px solid ${colors.border}` },
  borderBottom: { xs: `1px solid ${colors.border}`, md: 'none' },
  minHeight: { xs: 0, md: 220 },
  minWidth: 0,
};

const dayHeadStyle: SxProps<Theme> = {
  display: 'flex',
  flexDirection: 'column',
  gap: 0,
};
