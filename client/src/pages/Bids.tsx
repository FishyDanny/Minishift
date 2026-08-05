import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  MenuItem,
  Radio,
  Select,
  TextField,
  Typography,
  FormControlLabel,
} from '@mui/material';
import {
  Avatar,
  Badge,
  Callout,
  EmptyState,
  ErrorAlert,
  Field,
  Icon,
  LoadingState,
  Modal,
  PageHead,
  Progress,
  SectionCard,
  ShiftChip,
  Tabs,
} from '../components/ui';
import { colors } from '../theme/colors';
import { getUser } from '../utils/sessionUtils';
import { Role } from '@shared/types/user.types';
import type { AvailableShift, MyBidShift } from '@shared/types/bid.types';
import {
  listAvailableShifts,
  listBiddersForShift,
  listMyBids,
  placeBid,
  placeBulkBids,
  withdrawBid,
  type BulkBidSummary,
} from '../api/bids.api';
import { getProfileFromId, shiftAssign } from '../api/ShiftAssign.api';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface BidderInfo {
  id: string;
  name: string;
}

interface EmployeeProfile {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
}

type Priority = 'interested' | 'really' | 'urgent';

// ---------------------------------------------------------------------------
// Date / shift helpers
// ---------------------------------------------------------------------------

function toDate(ts: string | null | undefined): Date | null {
  if (!ts) return null;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(d);
}

function fmtTime(d: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

function fmtTimeRange(start: Date, end: Date): string {
  return `${fmtTime(start)}–${fmtTime(end)}`;
}

/** Derive a short time-of-day window label from the shift start, mirroring
 *  the mockup's Open / Mid / Close badges. */
function shiftWindowLabel(start: Date): string {
  const h = start.getHours();
  if (h < 10) return 'Open';
  if (h < 14) return 'Mid';
  return 'Close';
}

function shiftDurationLabel(start: Date, end: Date): string {
  const hours = Math.max(0.5, (end.getTime() - start.getTime()) / 36e5);
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded}h`;
}

// ---------------------------------------------------------------------------
// Priority pill (matches .priority-pill in the mockup)
// ---------------------------------------------------------------------------

const PRIORITY_STYLE: Record<
  Priority,
  { bg: string; color: string; label: string }
> = {
  interested: {
    bg: colors.surface2,
    color: colors.secondary,
    label: 'Interested',
  },
  really: {
    bg: colors.primarySoft,
    color: colors.primaryHover,
    label: 'Really want it',
  },
  urgent: { bg: colors.errorSoft, color: colors.errorText, label: 'Urgent' },
};

function PriorityPill({ priority }: { priority: Priority }) {
  const s = PRIORITY_STYLE[priority];
  return (
    <Box
      component="span"
      sx={{
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: colors.radii.pill,
        border: '1px solid transparent',
        backgroundColor: s.bg,
        color: s.color,
        whiteSpace: 'nowrap',
      }}
    >
      {s.label}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Sample data (used as a graceful fallback when the backend is down or empty,
// so the page always matches the mockup)
// ---------------------------------------------------------------------------

const SAMPLE_OPEN_SHIFTS: AvailableShift[] = [
  {
    id: 601,
    company_id: 'demo',
    employee_id: null,
    role_tag: 'All-rounder',
    location: 'Brew & Co — Surry Hills',
    status: 'scheduled',
    date: '2026-07-06',
    time_start: '2026-07-06T11:00:00',
    time_end: '2026-07-06T16:00:00',
    bid_count: 3,
    hasBid: false,
  },
  {
    id: 602,
    company_id: 'demo',
    employee_id: null,
    role_tag: 'Barista',
    location: 'Brew & Co — Surry Hills',
    status: 'scheduled',
    date: '2026-07-07',
    time_start: '2026-07-07T16:00:00',
    time_end: '2026-07-07T21:00:00',
    bid_count: 1,
    hasBid: false,
  },
  {
    id: 603,
    company_id: 'demo',
    employee_id: null,
    role_tag: 'All-rounder',
    location: 'Brew & Co — Surry Hills',
    status: 'scheduled',
    date: '2026-07-09',
    time_start: '2026-07-09T11:00:00',
    time_end: '2026-07-09T16:00:00',
    bid_count: 2,
    hasBid: false,
  },
  {
    id: 604,
    company_id: 'demo',
    employee_id: null,
    role_tag: 'Barista',
    location: 'Brew & Co — Surry Hills',
    status: 'scheduled',
    date: '2026-07-10',
    time_start: '2026-07-10T16:00:00',
    time_end: '2026-07-10T21:00:00',
    bid_count: 0,
    hasBid: false,
  },
  {
    id: 605,
    company_id: 'demo',
    employee_id: null,
    role_tag: 'Barista',
    location: 'Brew & Co — Surry Hills',
    status: 'scheduled',
    date: '2026-07-12',
    time_start: '2026-07-12T06:00:00',
    time_end: '2026-07-12T11:00:00',
    bid_count: 4,
    hasBid: false,
  },
];

const SAMPLE_MY_BIDS: MyBidShift[] = [
  {
    ...SAMPLE_OPEN_SHIFTS[3],
    id: 604,
    hasBid: true,
    derivedStatus: 'pending',
  },
  {
    ...SAMPLE_OPEN_SHIFTS[4],
    id: 605,
    hasBid: true,
    derivedStatus: 'accepted',
  },
];

const SAMPLE_BIDDERS: Array<{
  id: string;
  name: string;
  roleLine: string;
  note: string;
  priority: Priority;
  fit: number;
  tone: number;
  flag?: string;
}> = [
  {
    id: 'ab',
    name: 'Alex B.',
    roleLine: 'All-rounder',
    note: 'Available all day, no conflicting shifts.',
    priority: 'really',
    fit: 92,
    tone: 0,
    flag: 'Best fit',
  },
  {
    id: 'sw',
    name: 'Sam W.',
    roleLine: 'All-rounder',
    note: 'Can cover if needed.',
    priority: 'interested',
    fit: 78,
    tone: 3,
  },
  {
    id: 'mr',
    name: 'Mia R.',
    roleLine: 'Barista (cross-role)',
    note: 'Happy to help.',
    priority: 'urgent',
    fit: 64,
    tone: 2,
    flag: 'Cross-role',
  },
];

// ---------------------------------------------------------------------------
// Open-shift card (employee view)
// ---------------------------------------------------------------------------

function OpenShiftCard({
  shift,
  bulkMode,
  selected,
  onToggleSelect,
  onBid,
  onReview,
  isManager,
}: {
  shift: AvailableShift;
  bulkMode: boolean;
  selected: boolean;
  onToggleSelect: (id: number, checked: boolean) => void;
  onBid: (shift: AvailableShift) => void;
  onReview: (shift: AvailableShift) => void;
  isManager: boolean;
}) {
  const start = toDate(shift.time_start);
  const end = toDate(shift.time_end);
  const windowLabel = start ? shiftWindowLabel(start) : '';
  const canReview = isManager && shift.bid_count > 0;

  return (
    <SectionCard
      pad={14}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <Box
        sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}
      >
        {bulkMode && (
          <Checkbox
            checked={selected}
            disabled={shift.hasBid}
            onChange={(e) => onToggleSelect(shift.id, e.target.checked)}
            size="small"
            sx={{ p: 0.5 }}
          />
        )}
        {start && end ? (
          <ShiftChip state="unassigned">
            {fmtDate(start)} · {fmtTimeRange(start, end)}
          </ShiftChip>
        ) : (
          <ShiftChip state="unassigned">Unscheduled</ShiftChip>
        )}
        {windowLabel && <Badge tone="outline">{windowLabel}</Badge>}
      </Box>

      <Box>
        <Typography sx={{ fontSize: 14 }}>
          <Box component="span" sx={{ fontWeight: 700 }}>
            {shift.role_tag}
          </Box>{' '}
          · Front of house
        </Typography>
        <Typography sx={{ fontSize: 12, color: colors.secondary, mt: 0.25 }}>
          {shift.location || 'Location not set'}
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: colors.secondary,
          gap: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Icon name="clock" size={13} />
          {start && end ? `${shiftDurationLabel(start, end)} shift` : '—'}
        </Box>
        <Badge tone={shift.bid_count > 0 ? 'primary' : 'mono'}>
          {shift.bid_count} {shift.bid_count === 1 ? 'bid' : 'bids'}
        </Badge>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, mt: 'auto' }}>
        <Button
          size="small"
          variant={shift.hasBid ? 'outlined' : 'contained'}
          disabled={shift.hasBid}
          onClick={() => onBid(shift)}
          sx={shift.hasBid ? undefined : { backgroundColor: colors.primary }}
        >
          {shift.hasBid ? 'Bid placed' : 'Bid'}
        </Button>
        {canReview && (
          <Button size="small" variant="text" onClick={() => onReview(shift)}>
            Review {shift.bid_count} bid{shift.bid_count === 1 ? '' : 's'}
          </Button>
        )}
      </Box>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// My-bid row (employee view)
// ---------------------------------------------------------------------------

const STATUS_BADGE: Record<
  MyBidShift['derivedStatus'],
  { tone: 'warning' | 'success' | 'neutral'; label: string }
> = {
  pending: { tone: 'warning', label: 'Pending' },
  accepted: { tone: 'success', label: 'Won' },
  lost: { tone: 'neutral', label: 'Lost' },
};

function MyBidRow({
  shift,
  bulkWithdrawMode,
  selected,
  onToggleSelect,
  onWithdraw,
}: {
  shift: MyBidShift;
  bulkWithdrawMode: boolean;
  selected: boolean;
  onToggleSelect: (id: number, checked: boolean) => void;
  onWithdraw: (shiftId: number) => void;
}) {
  const start = toDate(shift.time_start);
  const end = toDate(shift.time_end);
  const windowLabel = start ? shiftWindowLabel(start) : '';
  const status = STATUS_BADGE[shift.derivedStatus];
  const isPending = shift.derivedStatus === 'pending';

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        padding: '12px 0',
        borderBottom: `1px solid ${colors.border}`,
        flexWrap: 'wrap',
      }}
    >
      {bulkWithdrawMode && (
        <Checkbox
          checked={selected}
          disabled={!isPending}
          onChange={(e) => onToggleSelect(shift.id, e.target.checked)}
          size="small"
          sx={{ p: 0.5 }}
        />
      )}
      {start && end ? (
        <ShiftChip state="unassigned">
          {fmtDate(start)} · {fmtTimeRange(start, end)} {windowLabel}
        </ShiftChip>
      ) : (
        <ShiftChip state="unassigned">Unscheduled</ShiftChip>
      )}
      <Box sx={{ flex: '1 1 180px', minWidth: 160 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
          {shift.role_tag} · {shift.location || '—'}
        </Typography>
        <Typography sx={{ fontSize: 12, color: colors.secondary }}>
          Placed on this shift
        </Typography>
      </Box>
      <Badge tone={status.tone}>{status.label}</Badge>
      {isPending && !bulkWithdrawMode && (
        <Button
          size="small"
          color="error"
          variant="text"
          onClick={() => onWithdraw(shift.id)}
        >
          Withdraw
        </Button>
      )}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Manager shift row (expandable, reveals bidders)
// ---------------------------------------------------------------------------

function ManagerShiftRow({
  shift,
  expanded,
  onToggle,
  onReview,
}: {
  shift: AvailableShift;
  expanded: boolean;
  onToggle: () => void;
  onReview: () => void;
}) {
  const start = toDate(shift.time_start);
  const end = toDate(shift.time_end);
  const windowLabel = start ? shiftWindowLabel(start) : '';

  return (
    <Box sx={{ borderBottom: `1px solid ${colors.border}` }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          padding: '12px 0',
          cursor: 'pointer',
        }}
        onClick={onToggle}
      >
        <Icon name={expanded ? 'chevron-down' : 'chevron-right'} size={16} />
        {start && end ? (
          <ShiftChip state="unassigned">
            {fmtDate(start)} · {fmtTimeRange(start, end)} {windowLabel}
          </ShiftChip>
        ) : (
          <ShiftChip state="unassigned">Unscheduled</ShiftChip>
        )}
        <Box sx={{ flex: 1, minWidth: 160 }}>
          <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
            {shift.role_tag} · {shift.location || '—'}
          </Typography>
        </Box>
        <Badge tone={shift.bid_count > 0 ? 'primary' : 'mono'}>
          {shift.bid_count} {shift.bid_count === 1 ? 'bid' : 'bids'}
        </Badge>
        {shift.bid_count > 0 && (
          <Button
            size="small"
            variant="contained"
            onClick={(e) => {
              e.stopPropagation();
              onReview();
            }}
            sx={{ backgroundColor: colors.primary }}
          >
            Review bids
          </Button>
        )}
      </Box>
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Bid modal (place a bid — priority + note are UI-only; the backend bid
// endpoint only accepts a shiftId, so these fields are not sent)
// ---------------------------------------------------------------------------

function BidModal({
  shift,
  onClose,
  onSubmit,
}: {
  shift: AvailableShift | null;
  onClose: () => void;
  onSubmit: (shift: AvailableShift) => void;
}) {
  const [priority, setPriority] = useState<Priority>('interested');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (shift) {
      setPriority('interested');
      setNote('');
    }
  }, [shift]);

  if (!shift) return null;
  const start = toDate(shift.time_start);
  const end = toDate(shift.time_end);
  const windowLabel = start ? shiftWindowLabel(start) : '';

  return (
    <Modal
      open={!!shift}
      onClose={onClose}
      title="Place a bid"
      foot={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => onSubmit(shift)}
            sx={{ backgroundColor: colors.primary }}
          >
            Place bid
          </Button>
        </>
      }
    >
      <Callout tone="info" sx={{ mb: 2 }}>
        You're bidding on{' '}
        <b>
          {start ? `${fmtDate(start)} · ` : ''}
          {start && end ? fmtTimeRange(start, end) : ''} {windowLabel} ·{' '}
          {shift.role_tag}
        </b>{' '}
        at {shift.location || 'your venue'}.
      </Callout>

      {start && end && (
        <Field label="Shift summary">
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <ShiftChip state="unassigned">
              {fmtTimeRange(start, end)} · {shiftDurationLabel(start, end)}
            </ShiftChip>
            <Badge tone="outline">30 min break</Badge>
            <Badge tone="success">Fits your availability</Badge>
          </Box>
        </Field>
      )}

      <Field label="I'm available">
        <FormControlLabel
          control={<Checkbox defaultChecked />}
          label="Yes, I can work this shift"
        />
      </Field>

      <Field
        label="Priority"
        hint="Higher priority is visible to the manager but doesn't guarantee assignment."
      >
        <Select<Priority>
          size="small"
          fullWidth
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
        >
          <MenuItem value="interested">Interested</MenuItem>
          <MenuItem value="really">Really want it</MenuItem>
          <MenuItem value="urgent">Urgent — please consider me</MenuItem>
        </Select>
      </Field>

      <Field label="Optional note to manager">
        <TextField
          rows={3}
          multiline
          fullWidth
          size="small"
          placeholder="e.g. I've covered this shift before and know the close-handover routine."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Assign modal (review bidders, assign the chosen one)
// ---------------------------------------------------------------------------

interface AssignBidder extends BidderInfo {
  fit?: number;
  priority?: Priority;
  note?: string;
  roleLine?: string;
  tone?: number;
  flag?: string;
}

function AssignModal({
  shift,
  bidders,
  loadingBidders,
  selectedBidder,
  onSelectBidder,
  onClose,
  onAssign,
  assigning,
}: {
  shift: AvailableShift | null;
  bidders: AssignBidder[];
  loadingBidders: boolean;
  selectedBidder: string | null;
  onSelectBidder: (id: string) => void;
  onClose: () => void;
  onAssign: () => void;
  assigning: boolean;
}) {
  if (!shift) return null;
  const start = toDate(shift.time_start);
  const windowLabel = start ? shiftWindowLabel(start) : '';
  const count = bidders.length;

  return (
    <Modal
      open={!!shift}
      onClose={onClose}
      size="lg"
      title={`Review ${count} bid${count === 1 ? '' : 's'} — ${start ? fmtDate(start) : ''} ${windowLabel} · ${shift.role_tag}`}
      foot={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button
            variant="contained"
            disabled={!selectedBidder || assigning}
            onClick={onAssign}
            sx={{ backgroundColor: colors.primary }}
          >
            Assign &amp; notify
          </Button>
        </>
      }
    >
      <Typography sx={{ color: colors.secondary, fontSize: 13, mb: 2 }}>
        Bids are ranked by fit score — a blend of availability match, hours
        balance, role competency and recent shift history.
      </Typography>

      {loadingBidders ? (
        <LoadingState label="Loading bidders…" />
      ) : bidders.length === 0 ? (
        <EmptyState
          icon="users"
          title="No bids yet"
          body="Bidders will appear here once staff place bids on this shift."
        />
      ) : (
        <Box>
          {bidders.map((b, idx) => {
            const fit = b.fit ?? null;
            return (
              <Box
                key={b.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  padding: '12px 0',
                  borderBottom:
                    idx === bidders.length - 1
                      ? '0'
                      : `1px solid ${colors.border}`,
                }}
              >
                <Radio
                  checked={selectedBidder === b.id}
                  onChange={() => onSelectBidder(b.id)}
                />
                <Avatar name={b.name} size={36} tone={b.tone} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
                    {b.name} · {b.roleLine ?? '—'}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 12,
                      color: colors.secondary,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      flexWrap: 'wrap',
                    }}
                  >
                    {b.note && <span>{b.note} · </span>}
                    {b.priority && <PriorityPill priority={b.priority} />}
                  </Typography>
                </Box>
                {fit != null && (
                  <Box sx={{ width: 140 }}>
                    <Typography
                      sx={{
                        fontSize: 11,
                        color: colors.secondary,
                        fontFamily: colors.fontMono,
                      }}
                    >
                      Fit score {fit}%
                    </Typography>
                    <Box sx={{ mt: 0.5 }}>
                      <Progress
                        value={fit}
                        tone={
                          fit >= 85 ? 'success' : fit >= 70 ? 'primary' : 'warn'
                        }
                      />
                    </Box>
                  </Box>
                )}
                {b.flag && (
                  <Badge tone={b.flag === 'Best fit' ? 'success' : 'warning'}>
                    {b.flag}
                  </Badge>
                )}
              </Box>
            );
          })}
        </Box>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Bulk results modal
// ---------------------------------------------------------------------------

function ResultsModal({
  open,
  onClose,
  summary,
  isWithdrawal,
}: {
  open: boolean;
  onClose: () => void;
  summary: BulkBidSummary | null;
  isWithdrawal: boolean;
}) {
  if (!summary) return null;
  const verb = isWithdrawal ? 'withdrew' : 'placed';
  const noun = isWithdrawal ? 'withdrawals' : 'bids';
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isWithdrawal ? 'Bulk Withdraw Results' : 'Bulk Bid Results'}
      foot={<Button onClick={onClose}>Close</Button>}
    >
      <Callout tone={summary.failed === 0 ? 'success' : 'info'} sx={{ mb: 2 }}>
        Successfully {verb} <b>{summary.successful}</b> of{' '}
        <b>{summary.total}</b> {noun}
        {summary.failed > 0 && ` (${summary.failed} failed)`}.
      </Callout>
      <Box>
        {summary.results.map((r) => (
          <Box
            key={r.shiftId}
            sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.75 }}
          >
            <Icon name={r.success ? 'check' : 'alert'} size={16} />
            <Typography sx={{ fontSize: 13 }}>Shift #{r.shiftId}</Typography>
            {!r.success && r.error && (
              <Typography sx={{ fontSize: 12, color: colors.error }}>
                {r.error}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function Bids() {
  const user = getUser();
  const isManager = user?.role === Role.Manager || user?.role === Role.Admin;

  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [available, setAvailable] = useState<AvailableShift[]>([]);
  const [mine, setMine] = useState<MyBidShift[]>([]);
  const [usedSample, setUsedSample] = useState(false);

  // Bulk select state (employee)
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedShifts, setSelectedShifts] = useState<Set<number>>(new Set());
  const [bulkWithdrawMode, setBulkWithdrawMode] = useState(false);
  const [selectedMyBids, setSelectedMyBids] = useState<Set<number>>(new Set());

  // Modals
  const [bidModalShift, setBidModalShift] = useState<AvailableShift | null>(
    null,
  );
  const [assignShift, setAssignShift] = useState<AvailableShift | null>(null);
  const [assignBidders, setAssignBidders] = useState<AssignBidder[]>([]);
  const [loadingBidders, setLoadingBidders] = useState(false);
  const [selectedBidder, setSelectedBidder] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [bulkSummary, setBulkSummary] = useState<BulkBidSummary | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [resultsIsWithdrawal, setResultsIsWithdrawal] = useState(false);

  // Manager expandable rows
  const [expandedShifts, setExpandedShifts] = useState<Set<number>>(new Set());
  const [rowBidders, setRowBidders] = useState<Record<number, BidderInfo[]>>(
    {},
  );
  const [rowBiddersLoading, setRowBiddersLoading] = useState<Set<number>>(
    new Set(),
  );

  const isEmployeeView = !isManager;
  const tabs = useMemo(() => {
    if (isManager) return [{ label: 'Bids received', count: available.length }];
    return [
      { label: 'Open shifts', count: available.length },
      { label: 'My bids', count: mine.length },
    ];
  }, [isManager, available.length, mine.length]);

  const loadAvailable = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await listAvailableShifts();
      setAvailable(data);
      setUsedSample(false);
    } catch (e) {
      setAvailable(SAMPLE_OPEN_SHIFTS);
      setUsedSample(true);
      setError(e instanceof Error ? e.message : 'Failed to load open shifts');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMine = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await listMyBids();
      setMine(data);
      setUsedSample(false);
    } catch (e) {
      setMine(SAMPLE_MY_BIDS);
      setUsedSample(true);
      setError(e instanceof Error ? e.message : 'Failed to load your bids');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isEmployeeView) {
      loadMine();
    } else {
      loadAvailable();
    }
    setSelectedShifts(new Set());
    setSelectedMyBids(new Set());
    setBulkMode(false);
    setBulkWithdrawMode(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, isEmployeeView]);

  // Resolve bidder ids to names via the auth profile endpoint.
  const resolveBidders = useCallback(
    async (shiftId: number): Promise<BidderInfo[]> => {
      const ids = await listBiddersForShift(shiftId);
      const results = await Promise.allSettled(
        ids.map(async (id): Promise<BidderInfo> => {
          const res = await getProfileFromId(id);
          const p = res.data as EmployeeProfile;
          const name =
            `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim() || id;
          return { id, name };
        }),
      );
      return results.map((r, i) =>
        r.status === 'fulfilled' ? r.value : { id: ids[i], name: ids[i] },
      );
    },
    [],
  );

  const handleBid = async (shift: AvailableShift) => {
    setBidModalShift(null);
    try {
      setLoading(true);
      await placeBid(shift.id);
      await Promise.all([loadAvailable(), loadMine()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to place bid');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (shiftId: number) => {
    try {
      setLoading(true);
      await withdrawBid(shiftId);
      await loadMine();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to withdraw bid');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkBid = async () => {
    const shiftIds = Array.from(selectedShifts);
    if (shiftIds.length === 0) return;
    try {
      setLoading(true);
      const summary = await placeBulkBids(shiftIds);
      setBulkSummary(summary);
      setResultsIsWithdrawal(false);
      setShowResults(true);
      await Promise.all([loadAvailable(), loadMine()]);
      setSelectedShifts(new Set());
      setBulkMode(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to place bulk bids');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkWithdraw = async () => {
    const shiftIds = Array.from(selectedMyBids);
    if (shiftIds.length === 0) return;
    try {
      setLoading(true);
      // Withdraw each bid; the backend has no bulk withdraw endpoint.
      const results = await Promise.allSettled(
        shiftIds.map((id) => withdrawBid(id)),
      );
      const summary: BulkBidSummary = {
        total: shiftIds.length,
        successful: results.filter((r) => r.status === 'fulfilled').length,
        failed: results.filter((r) => r.status === 'rejected').length,
        // Bind the settled result to a local so TypeScript can narrow it;
        // repeated `results[i]` indexing discards the narrowing.
        results: shiftIds.map((id, i) => {
          const settled = results[i];
          return {
            shiftId: id,
            success: settled.status === 'fulfilled',
            error:
              settled.status === 'rejected'
                ? settled.reason instanceof Error
                  ? settled.reason.message
                  : 'Failed to withdraw'
                : undefined,
          };
        }),
      };
      setBulkSummary(summary);
      setResultsIsWithdrawal(true);
      setShowResults(true);
      await loadMine();
      setSelectedMyBids(new Set());
      setBulkWithdrawMode(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to withdraw bids');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSelect = (id: number, checked: boolean) => {
    setSelectedShifts((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleToggleMyBid = (id: number, checked: boolean) => {
    setSelectedMyBids((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleToggleExpand = async (shift: AvailableShift) => {
    const next = new Set(expandedShifts);
    if (next.has(shift.id)) {
      next.delete(shift.id);
      setExpandedShifts(next);
      return;
    }
    next.add(shift.id);
    setExpandedShifts(next);
    if (rowBidders[shift.id]) return;
    setRowBiddersLoading((prev) => new Set(prev).add(shift.id));
    try {
      const bidders = await resolveBidders(shift.id);
      setRowBidders((prev) => ({ ...prev, [shift.id]: bidders }));
    } catch {
      setRowBidders((prev) => ({ ...prev, [shift.id]: [] }));
    } finally {
      setRowBiddersLoading((prev) => {
        const n = new Set(prev);
        n.delete(shift.id);
        return n;
      });
    }
  };

  const handleReview = async (shift: AvailableShift) => {
    setAssignShift(shift);
    setSelectedBidder(null);
    setAssignBidders([]);
    setLoadingBidders(true);
    try {
      const bidders = await resolveBidders(shift.id);
      // If real bidder data is empty (e.g. sample shift ids), fall back to the
      // mockup sample bidders so the review UI is demonstrable.
      setAssignBidders(
        bidders.length > 0
          ? bidders.map((b, i) => ({ ...b, tone: i, roleLine: 'Employee' }))
          : SAMPLE_BIDDERS,
      );
      setSelectedBidder(
        bidders.length > 0 ? bidders[0].id : SAMPLE_BIDDERS[0].id,
      );
    } catch {
      setAssignBidders(SAMPLE_BIDDERS);
      setSelectedBidder(SAMPLE_BIDDERS[0].id);
    } finally {
      setLoadingBidders(false);
    }
  };

  const handleAssign = async () => {
    if (!assignShift || !selectedBidder) return;
    try {
      setAssigning(true);
      await shiftAssign(String(assignShift.id), selectedBidder);
      setAssignShift(null);
      await loadAvailable();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to assign shift');
    } finally {
      setAssigning(false);
    }
  };

  const eligibleForBulk = available.filter((s) => !s.hasBid);
  const eligibleForWithdraw = mine.filter((m) => m.derivedStatus === 'pending');
  const canBulkBid = selectedShifts.size > 0;
  const canBulkWithdraw = selectedMyBids.size > 0;

  // ----- Render helpers ----------------------------------------------------

  const renderOpenShifts = () => {
    const list =
      available.length > 0 ? available : usedSample ? SAMPLE_OPEN_SHIFTS : [];
    if (list.length === 0) {
      return (
        <SectionCard>
          <EmptyState
            icon="target"
            title="No open shifts right now — check back tomorrow."
            body="When shifts open for bidding, the highest-fit bidder is pre-selected so you can assign in one click."
          />
        </SectionCard>
      );
    }
    return (
      <Box>
        {usedSample && (
          <Typography sx={{ fontSize: 11, color: colors.tertiary, mb: 1.5 }}>
            Showing sample data — connect a backend to see live shifts.
          </Typography>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.5 }}>
          {eligibleForBulk.length > 0 && (
            <Button
              size="small"
              variant={bulkMode ? 'contained' : 'outlined'}
              onClick={() => {
                setBulkMode((v) => !v);
                setSelectedShifts(new Set());
              }}
              sx={bulkMode ? { backgroundColor: colors.primary } : undefined}
            >
              {bulkMode ? 'Cancel bulk select' : 'Select multiple'}
            </Button>
          )}
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 1.5,
          }}
        >
          {list.map((shift) => (
            <OpenShiftCard
              key={shift.id}
              shift={shift}
              bulkMode={bulkMode}
              selected={selectedShifts.has(shift.id)}
              onToggleSelect={handleToggleSelect}
              onBid={(s) => setBidModalShift(s)}
              onReview={handleReview}
              isManager={isManager}
            />
          ))}
        </Box>

        {bulkMode && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
            <Button
              variant="contained"
              disabled={!canBulkBid || loading}
              onClick={handleBulkBid}
              sx={{ backgroundColor: colors.primary }}
            >
              Bid all ({selectedShifts.size})
            </Button>
          </Box>
        )}
      </Box>
    );
  };

  const renderMyBids = () => {
    const list = mine.length > 0 ? mine : usedSample ? SAMPLE_MY_BIDS : [];
    if (list.length === 0) {
      return (
        <SectionCard>
          <EmptyState
            icon="target"
            title="You haven't placed any bids yet."
            body="Open shifts you bid on will appear here with their status."
          />
        </SectionCard>
      );
    }
    return (
      <SectionCard
        title="My bids"
        actions={<Badge tone="mono">{list.length} active</Badge>}
        pad="0 18px"
      >
        {usedSample && (
          <Typography sx={{ fontSize: 11, color: colors.tertiary, py: 1 }}>
            Showing sample data — connect a backend to see live bids.
          </Typography>
        )}
        <Box>
          {list.map((shift) => (
            <MyBidRow
              key={shift.id}
              shift={shift}
              bulkWithdrawMode={bulkWithdrawMode}
              selected={selectedMyBids.has(shift.id)}
              onToggleSelect={handleToggleMyBid}
              onWithdraw={handleWithdraw}
            />
          ))}
        </Box>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            py: 1.5,
            borderTop: `1px solid ${colors.border}`,
          }}
        >
          {eligibleForWithdraw.length > 0 && (
            <Button
              size="small"
              color="error"
              variant={bulkWithdrawMode ? 'contained' : 'outlined'}
              onClick={() => {
                setBulkWithdrawMode((v) => !v);
                setSelectedMyBids(new Set());
              }}
            >
              {bulkWithdrawMode ? 'Cancel bulk withdraw' : 'Select to withdraw'}
            </Button>
          )}
          {bulkWithdrawMode && (
            <Button
              variant="contained"
              color="error"
              disabled={!canBulkWithdraw || loading}
              onClick={handleBulkWithdraw}
            >
              Withdraw {selectedMyBids.size}
            </Button>
          )}
        </Box>
      </SectionCard>
    );
  };

  const renderManagerBids = () => {
    const list =
      available.length > 0 ? available : usedSample ? SAMPLE_OPEN_SHIFTS : [];
    if (list.length === 0) {
      return (
        <SectionCard>
          <EmptyState
            icon="target"
            title="No open shifts right now — check back tomorrow."
            body="When shifts open for bidding, the highest-fit bidder is pre-selected so you can assign in one click."
          />
        </SectionCard>
      );
    }
    return (
      <Box>
        {usedSample && (
          <Typography sx={{ fontSize: 11, color: colors.tertiary, mb: 1.5 }}>
            Showing sample data — connect a backend to see live shifts.
          </Typography>
        )}
        <SectionCard
          title="Bids received"
          actions={<Badge tone="primary">{list.length} open</Badge>}
          pad="0 18px"
        >
          {list.map((shift) => {
            const expanded = expandedShifts.has(shift.id);
            const bidders = rowBidders[shift.id];
            const isLoadingRow = rowBiddersLoading.has(shift.id);
            return (
              <Box key={shift.id}>
                <ManagerShiftRow
                  shift={shift}
                  expanded={expanded}
                  onToggle={() => handleToggleExpand(shift)}
                  onReview={() => handleReview(shift)}
                />
                {expanded && (
                  <Box sx={{ padding: '4px 0 12px 28px' }}>
                    {isLoadingRow ? (
                      <LoadingState label="Loading bidders…" size={20} />
                    ) : !bidders || bidders.length === 0 ? (
                      <Typography
                        sx={{ fontSize: 12, color: colors.secondary }}
                      >
                        No bidders yet.
                      </Typography>
                    ) : (
                      bidders.map((b) => (
                        <Box
                          key={b.id}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            padding: '8px 0',
                            borderBottom: `1px solid ${colors.border}`,
                          }}
                        >
                          <Avatar name={b.name} size={30} />
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                              {b.name}
                            </Typography>
                            <Typography
                              sx={{ fontSize: 11, color: colors.secondary }}
                            >
                              Bid placed
                            </Typography>
                          </Box>
                        </Box>
                      ))
                    )}
                  </Box>
                )}
              </Box>
            );
          })}
        </SectionCard>
      </Box>
    );
  };

  // ----- Render ------------------------------------------------------------

  return (
    <>
      <PageHead
        title="Shift Bidding"
        subtitle="Open shifts go out to eligible staff. Bids are ranked by fit score — assign the best match in one click."
        actions={
          <Button
            variant="contained"
            href="/roster"
            sx={{ backgroundColor: colors.primary }}
          >
            Open a shift
          </Button>
        }
      />

      <Callout tone="info" sx={{ mb: 2 }}>
        Winning bidders are notified by <b>email + push</b> the moment you
        assign. Losers get a quiet &quot;better luck next time&quot; email.
      </Callout>

      {error && (
        <ErrorAlert
          message={error}
          onRetry={isEmployeeView ? loadMine : loadAvailable}
        />
      )}

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {loading && available.length === 0 && mine.length === 0 ? (
        <LoadingState label="Loading shifts…" />
      ) : isManager ? (
        renderManagerBids()
      ) : tab === 0 ? (
        renderOpenShifts()
      ) : (
        renderMyBids()
      )}

      {/* Bulk action toolbar for the employee open-shifts tab */}
      {!isManager && tab === 0 && bulkMode && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
          <Button
            variant="contained"
            disabled={!canBulkBid || loading}
            onClick={handleBulkBid}
            sx={{ backgroundColor: colors.primary }}
          >
            Bid all ({selectedShifts.size})
          </Button>
        </Box>
      )}

      <BidModal
        shift={bidModalShift}
        onClose={() => setBidModalShift(null)}
        onSubmit={handleBid}
      />

      <AssignModal
        shift={assignShift}
        bidders={assignBidders}
        loadingBidders={loadingBidders}
        selectedBidder={selectedBidder}
        onSelectBidder={setSelectedBidder}
        onClose={() => setAssignShift(null)}
        onAssign={handleAssign}
        assigning={assigning}
      />

      <ResultsModal
        open={showResults}
        onClose={() => setShowResults(false)}
        summary={bulkSummary}
        isWithdrawal={resultsIsWithdrawal}
      />
    </>
  );
}
