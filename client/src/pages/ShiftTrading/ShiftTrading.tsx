import { useEffect, useState, useRef, useMemo } from 'react';
import { Box, Stack, Button, Select, MenuItem, TextField } from '@mui/material';
import type { ButtonProps } from '@mui/material';
import { getUser } from '../../utils/sessionUtils';
import { Role } from '@shared/types/user.types';
import type {
  Shift,
  MyPostedShift,
  TradeRequest,
  TradeOffer,
  OwnerReviewStatus,
  ManagerReviewStatus,
} from '@shared/types/shift.types';
import * as shiftService from '../../api/ShiftTrading.api';
import { colors } from '../../theme/colors';
import { errorMessageFrom } from '../../utils/errorMessage';
import {
  PageHead,
  Tabs,
  SectionCard,
  Badge,
  Avatar,
  ShiftChip,
  Modal,
  Field,
  EmptyState,
  LoadingState,
  ErrorAlert,
  Callout,
  ComplianceFlag,
  StatusDot,
  Icon,
  Kbd,
} from '../../components/ui';
import OfferTradeModal, {
  dayLabel,
  timeRange,
  timeOfDay,
  fullName,
} from '../../components/trading/OfferTradeModal';

// ---------------------------------------------------------------------------
// Shared types for inline action/error handling (no explicit any).
// ---------------------------------------------------------------------------

interface ApiErrorShape {
  response?: {
    data?: { error?: string; message?: string; warnings?: string[] };
  };
  message?: string;
}

type BtnTone = 'primary' | 'subtle' | 'ghost' | 'success' | 'danger';

interface BtnProps extends Omit<ButtonProps, 'size'> {
  tone?: BtnTone;
  size?: 'sm' | 'md';
}

function Btn({ tone = 'primary', size = 'md', sx, ...rest }: BtnProps) {
  const tones: Record<BtnTone, Record<string, unknown>> = {
    primary: {
      bgcolor: colors.primary,
      color: '#fff',
      '&:hover': { bgcolor: colors.primaryHover },
    },
    subtle: {
      bgcolor: colors.surface2,
      color: colors.heading,
      '&:hover': { bgcolor: colors.surface3 },
    },
    ghost: {
      bgcolor: 'transparent',
      color: colors.secondary,
      border: `1px solid ${colors.border}`,
      '&:hover': { bgcolor: colors.surface2 },
    },
    success: {
      bgcolor: colors.success,
      color: '#fff',
      '&:hover': { bgcolor: colors.successText },
    },
    danger: {
      color: colors.error,
      border: `1px solid ${colors.error}`,
      '&:hover': { bgcolor: colors.errorSoft },
    },
  };
  const pad =
    size === 'sm'
      ? { px: '10px', py: '5px', fontSize: 12 }
      : { px: '14px', py: '7px', fontSize: 13 };
  return (
    <Button
      sx={{
        borderRadius: colors.radii.sm,
        textTransform: 'none',
        fontWeight: 600,
        boxShadow: 'none',
        ...pad,
        ...tones[tone],
        ...sx,
      }}
      {...rest}
    />
  );
}

// ---------------------------------------------------------------------------
// Status helpers
// ---------------------------------------------------------------------------

const chipStateFor = (s: Shift): 'assigned' | 'past' =>
  s.status === 'completed' ? 'past' : 'assigned';

const ownerReviewTone = (
  st: OwnerReviewStatus,
): 'warning' | 'success' | 'error' =>
  st === 'pending' ? 'warning' : st === 'accepted' ? 'success' : 'error';

const managerReviewLabel = (st: ManagerReviewStatus): string => {
  if (st === 'pending') return 'Awaiting manager';
  if (st === 'approved') return 'Approved';
  if (st === 'rejected') return 'Rejected by manager';
  if (st === 'cancelled') return 'Cancelled';
  if (st === 'withdrawn') return 'Withdrawn';
  return 'Awaiting manager';
};

const managerReviewTone = (
  st: ManagerReviewStatus,
): 'neutral' | 'warning' | 'success' | 'error' => {
  if (st === 'approved') return 'success';
  if (st === 'rejected') return 'error';
  if (st === 'cancelled' || st === 'withdrawn') return 'neutral';
  return 'warning';
};

const tradeStatusLabel = (t: TradeRequest): string => {
  if (t.owner_review_status === 'rejected') return 'Rejected by owner';
  if (t.owner_review_status === 'pending') return 'Pending owner review';
  if (t.manager_review_status === 'approved') return 'Approved';
  if (t.manager_review_status === 'rejected') return 'Rejected by manager';
  if (t.manager_review_status === 'cancelled') return 'Cancelled';
  if (t.manager_review_status === 'withdrawn') return 'Withdrawn';
  return 'Awaiting manager';
};

const tradeStatusTone = (
  t: TradeRequest,
): 'warning' | 'success' | 'error' | 'neutral' => {
  if (
    t.owner_review_status === 'rejected' ||
    t.manager_review_status === 'rejected'
  )
    return 'error';
  if (t.manager_review_status === 'approved') return 'success';
  if (
    t.manager_review_status === 'cancelled' ||
    t.manager_review_status === 'withdrawn'
  )
    return 'neutral';
  return 'warning';
};

const isManager = (role?: string): boolean =>
  role === Role.Manager || role === Role.Admin;

// ---------------------------------------------------------------------------
// Small reusable shift-line used across cards
// ---------------------------------------------------------------------------

function ShiftLine({ shift, role }: { shift: Shift; role?: string }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
      <ShiftChip state={chipStateFor(shift)}>
        {dayLabel(shift.time_start)} ·{' '}
        {timeRange(shift.time_start, shift.time_end)}{' '}
        {timeOfDay(shift.time_start)}
      </ShiftChip>
      {role && <Badge tone="outline">{role}</Badge>}
    </Stack>
  );
}

// ---------------------------------------------------------------------------
// Post-shift modal: pick one of your own shifts and post it to the board.
// ---------------------------------------------------------------------------

function PostShiftModal({
  open,
  onClose,
  myShifts,
  employeeId,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  myShifts: Shift[];
  employeeId: string;
  onDone: (_message: string) => void;
}) {
  const [selected, setSelected] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelected('');
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const submit = async () => {
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      await shiftService.postShift(employeeId, selected);
      onDone('Shift posted to the trading board.');
      onClose();
    } catch (e: unknown) {
      const err = e as ApiErrorShape;
      setError(errorMessageFrom(err, 'Failed to post shift.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Post a shift"
      foot={
        <>
          <Btn tone="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            tone="primary"
            onClick={submit}
            disabled={submitting || !selected}
          >
            {submitting ? 'Posting…' : 'Post shift'}
          </Btn>
        </>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Callout tone="info">
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Icon
              name="repeat"
              size={18}
              sx={{ color: colors.info, mt: '2px' }}
            />
            <Box>
              Posting a shift makes it available to your team. A teammate can
              then offer one of their shifts in exchange — you choose whether to
              accept.
            </Box>
          </Stack>
        </Callout>
        <Field
          label="Select one of your shifts"
          hint="Only upcoming shifts you own appear here."
        >
          <Select
            value={selected}
            onChange={(e) => setSelected(e.target.value as string)}
            fullWidth
            size="small"
            displayEmpty
            sx={{ fontSize: 13 }}
          >
            <MenuItem value="">
              <em>Pick a shift to post…</em>
            </MenuItem>
            {myShifts.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {dayLabel(s.time_start)} · {timeRange(s.time_start, s.time_end)}{' '}
                {timeOfDay(s.time_start)} · {s.role_tag}
              </MenuItem>
            ))}
          </Select>
        </Field>
        {error && (
          <Box
            sx={{
              fontSize: 12.5,
              color: colors.error,
              bgcolor: colors.errorSoft,
              border: `1px solid ${colors.error}`,
              borderRadius: colors.radii.sm,
              px: 1.5,
              py: 1,
            }}
          >
            {error}
          </Box>
        )}
      </Stack>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Review-offers modal: owner accepts/rejects incoming offers on a posted shift.
// ---------------------------------------------------------------------------

function ReviewOffersModal({
  posted,
  employeeId,
  onClose,
  onAction,
}: {
  posted: MyPostedShift | null;
  employeeId: string;
  onClose: () => void;
  onAction: (_message: string) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const respond = async (
    offer: TradeOffer,
    action: 'accepted' | 'rejected',
  ) => {
    setBusyId(offer.offer_id);
    try {
      await shiftService.respondToOffer(employeeId, offer.offer_id, action);
      onAction(
        action === 'accepted'
          ? 'Offer accepted. Awaiting manager approval.'
          : 'Offer rejected.',
      );
    } catch (e: unknown) {
      const err = e as ApiErrorShape;
      onAction(errorMessageFrom(err, 'Failed to respond to offer.'));
    } finally {
      setBusyId(null);
    }
  };

  if (!posted) return null;
  const shift = posted.shift;
  const offers = posted.offers ?? [];
  const pending = offers.filter((o) => o.owner_review_status === 'pending');

  return (
    <Modal
      open={Boolean(posted)}
      onClose={onClose}
      title={`Review offers — ${dayLabel(shift.time_start)} ${timeOfDay(shift.time_start)} · ${shift.role_tag}`}
      size="lg"
      foot={
        <Btn tone="ghost" onClick={onClose}>
          Close
        </Btn>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Box sx={{ fontSize: 13, color: colors.secondary }}>
          {offers.length} offer{offers.length === 1 ? '' : 's'} received for
          this shift. Accept the one that works — the swap then goes to a
          manager for approval.
        </Box>

        {pending.length === 0 && offers.length > 0 && (
          <Callout tone="info">All offers have been reviewed.</Callout>
        )}

        {offers.map((offer) => {
          const decided = offer.owner_review_status !== 'pending';
          const offShift = offer.offered_shift;
          return (
            <Box
              key={offer.offer_id}
              sx={{
                border: `1px solid ${decided ? colors.border : colors.borderStrong}`,
                borderRadius: colors.radii.md,
                p: 2,
                bgcolor: decided ? colors.surface2 : colors.surface,
              }}
            >
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                sx={{ mb: 1.5 }}
              >
                <Avatar name={fullName(offer.offering_employee)} size={32} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box
                    sx={{
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: colors.heading,
                    }}
                  >
                    {fullName(offer.offering_employee)}
                  </Box>
                  <Box sx={{ fontSize: 12, color: colors.secondary }}>
                    Offers: {dayLabel(offShift.time_start)} ·{' '}
                    {timeRange(offShift.time_start, offShift.time_end)}{' '}
                    {timeOfDay(offShift.time_start)} · {offShift.role_tag}
                  </Box>
                </Box>
                {decided ? (
                  <Badge tone={ownerReviewTone(offer.owner_review_status)}>
                    {offer.owner_review_status === 'accepted'
                      ? 'Accepted'
                      : 'Rejected'}
                  </Badge>
                ) : (
                  <Badge tone="primary">
                    {offer.manager_review_status === null ? 'New' : 'Pending'}
                  </Badge>
                )}
              </Stack>

              {offer.notes && (
                <Box
                  sx={{
                    fontSize: 12.5,
                    color: colors.secondary,
                    fontStyle: 'italic',
                    mb: 1.5,
                    pl: 0.5,
                  }}
                >
                  “{offer.notes}”
                </Box>
              )}

              {!decided && (
                <Stack direction="row" spacing={1}>
                  <Btn
                    tone="success"
                    size="sm"
                    disabled={busyId === offer.offer_id}
                    onClick={() => respond(offer, 'accepted')}
                  >
                    Accept
                  </Btn>
                  <Btn
                    tone="ghost"
                    size="sm"
                    disabled={busyId === offer.offer_id}
                    onClick={() => respond(offer, 'rejected')}
                  >
                    Reject
                  </Btn>
                </Stack>
              )}

              {offer.manager_review_status === 'rejected' &&
                offer.rejection_reason && (
                  <Box sx={{ mt: 1.5 }}>
                    <ComplianceFlag>
                      <Icon
                        name="alert"
                        size={16}
                        sx={{ color: colors.error, mt: '2px' }}
                      />
                      <Box>
                        <b>Manager rejected:</b> {offer.rejection_reason}
                      </Box>
                    </ComplianceFlag>
                  </Box>
                )}
            </Box>
          );
        })}
      </Stack>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Manager action modal: approve / reject an accepted trade (with reason).
// ---------------------------------------------------------------------------

function ManagerActionModal({
  request,
  employeeId,
  onClose,
  onAction,
}: {
  request: TradeRequest | null;
  employeeId: string;
  onClose: () => void;
  onAction: (_message: string) => void;
}) {
  const [type, setType] = useState<'approve' | 'reject' | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (request) {
      setType(null);
      setReason('');
      setError(null);
      setSubmitting(false);
    }
  }, [request]);

  if (!request) return null;

  const open = (t: 'approve' | 'reject') => setType(t);

  const submit = async () => {
    if (!type) return;
    if (type === 'reject' && !reason.trim()) {
      setError('Please provide a reason for rejection.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await shiftService.managerAction(
        employeeId,
        request.id,
        type,
        reason.trim(),
      );
      onAction(`Trade ${type === 'approve' ? 'approved' : 'rejected'}.`);
      onClose();
    } catch (e: unknown) {
      const err = e as ApiErrorShape;
      setError(errorMessageFrom(err, 'Failed to process request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(request)}
      onClose={onClose}
      title="Review trade request"
      size="lg"
      foot={
        <>
          <Btn tone="ghost" onClick={onClose}>
            Close
          </Btn>
          {type && (
            <Btn
              tone={type === 'approve' ? 'success' : 'primary'}
              onClick={submit}
              disabled={submitting}
            >
              {submitting
                ? 'Processing…'
                : type === 'approve'
                  ? 'Confirm approval'
                  : 'Confirm rejection'}
            </Btn>
          )}
        </>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Box sx={{ fontSize: 13, color: colors.secondary, mb: 0.5 }}>
          {fullName(request.requester)} wants to take {fullName(request.owner)}
          &apos;s shift. Approving updates the roster automatically.
        </Box>

        <Box
          sx={{
            border: `1px solid ${colors.primarySoft2}`,
            bgcolor: colors.primarySoft,
            borderRadius: colors.radii.md,
            p: 1.5,
          }}
        >
          <Box
            sx={{
              fontSize: 12,
              fontWeight: 600,
              color: colors.primaryHover,
              mb: 0.5,
            }}
          >
            Shift being claimed
          </Box>
          <ShiftLine
            shift={request.posted_shift}
            role={request.posted_shift.role_tag}
          />
          <Box sx={{ fontSize: 12, color: colors.secondary, mt: 0.5 }}>
            {request.posted_shift.location} · posted by{' '}
            {fullName(request.owner)}
          </Box>
        </Box>

        <Box
          sx={{
            border: `1px solid ${colors.border}`,
            borderRadius: colors.radii.md,
            p: 1.5,
          }}
        >
          <Box
            sx={{
              fontSize: 12,
              fontWeight: 600,
              color: colors.secondary,
              mb: 0.5,
            }}
          >
            Offered in exchange
          </Box>
          <ShiftLine
            shift={request.offered_shift}
            role={request.offered_shift.role_tag}
          />
          <Box sx={{ fontSize: 12, color: colors.secondary, mt: 0.5 }}>
            {request.offered_shift.location} · from{' '}
            {fullName(request.requester)}
          </Box>
        </Box>

        {request.notes && (
          <Box
            sx={{
              fontSize: 12.5,
              color: colors.secondary,
              fontStyle: 'italic',
            }}
          >
            “{request.notes}”
          </Box>
        )}

        {!type && (
          <Stack direction="row" spacing={1}>
            <Btn tone="success" size="sm" onClick={() => open('approve')}>
              Approve swap <Kbd>↵</Kbd>
            </Btn>
            <Btn tone="ghost" size="sm" onClick={() => open('reject')}>
              Reject
            </Btn>
          </Stack>
        )}

        {type === 'reject' && (
          <Field label="Reason for rejection" required>
            <TextField
              multiline
              rows={3}
              fullWidth
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. 10h rest breach — closing Mon then opening Tue."
              sx={{ fontSize: 13 }}
            />
          </Field>
        )}

        {type === 'approve' && (
          <Callout tone="success">
            <Stack direction="row" spacing={1} alignItems="flex-start">
              <Icon
                name="check"
                size={18}
                sx={{ color: colors.success, mt: '2px' }}
              />
              <Box>
                This will swap both shifts on the roster. Confirm to proceed.
              </Box>
            </Stack>
          </Callout>
        )}

        {error && (
          <Box
            sx={{
              fontSize: 12.5,
              color: colors.error,
              bgcolor: colors.errorSoft,
              border: `1px solid ${colors.error}`,
              borderRadius: colors.radii.sm,
              px: 1.5,
              py: 1,
            }}
          >
            {error}
          </Box>
        )}
      </Stack>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Sample rows for the Available shifts tab, shown when the backend is down.
// Sourced verbatim from the mockup so the layout is never empty during outages.
// ---------------------------------------------------------------------------

interface SampleRow {
  initials: string;
  tone: number;
  poster: string;
  when: string;
  time: string;
  tod: string;
  role: string;
  note: string;
  offers: number;
}

const SAMPLE_AVAILABLE: SampleRow[] = [
  {
    initials: 'LP',
    tone: 3,
    poster: 'Lisa P.',
    when: 'Tue 7 Jul',
    time: '16:00–21:00',
    tod: 'Close',
    role: 'Barista',
    note: 'School pickup conflict',
    offers: 2,
  },
  {
    initials: 'SK',
    tone: 0,
    poster: 'Sara K.',
    when: 'Wed 8 Jul',
    time: '06:00–11:00',
    tod: 'Open',
    role: 'Barista',
    note: "Doctor's appointment",
    offers: 1,
  },
  {
    initials: 'JT',
    tone: 1,
    poster: 'Jordan T.',
    when: 'Sat 11 Jul',
    time: '11:00–16:00',
    tod: 'Mid',
    role: 'Chef',
    note: 'Family event',
    offers: 0,
  },
];

function SampleRowCard({ row }: { row: SampleRow }) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      alignItems="center"
      sx={{
        py: 1.5,
        borderTop: `1px solid ${colors.border}`,
        opacity: 0.7,
      }}
    >
      <Avatar name={row.poster} size={38} tone={row.tone} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <ShiftChip state="assigned">
            {row.when} · {row.time} {row.tod}
          </ShiftChip>
          <Box sx={{ fontSize: 13.5, fontWeight: 600, color: colors.heading }}>
            {row.role}
          </Box>
        </Stack>
        <Box sx={{ fontSize: 12, color: colors.secondary, mt: 0.5 }}>
          Posted by <b>{row.poster}</b> · “{row.note}” · {row.offers} offer
          {row.offers === 1 ? '' : 's'}
        </Box>
      </Box>
      <Badge tone={row.offers ? 'primary' : 'mono'}>
        {row.offers} offer{row.offers === 1 ? '' : 's'}
      </Badge>
    </Stack>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function ShiftTrading() {
  const u = getUser();
  const mounted = useRef(true);

  const [tab, setTab] = useState(0);

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [myPostedShifts, setMyPostedShifts] = useState<MyPostedShift[]>([]);
  const [availableShifts, setAvailableShifts] = useState<Shift[]>([]);
  const [myOutgoingTrades, setMyOutgoingTrades] = useState<TradeRequest[]>([]);
  const [tradeRequests, setTradeRequests] = useState<TradeRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [postOpen, setPostOpen] = useState(false);
  const [reviewPosted, setReviewPosted] = useState<MyPostedShift | null>(null);
  const [offerTarget, setOfferTarget] = useState<Shift | null>(null);
  const [managerRequest, setManagerRequest] = useState<TradeRequest | null>(
    null,
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      if (mounted.current) setToast(null);
    }, 3200);
  };

  const loadData = async () => {
    if (!u) return;
    setLoading(true);
    setError(null);
    try {
      const manager = isManager(u.role);
      const [posted, mine, available, outgoing] = await Promise.all([
        shiftService.fetchMyPostedShifts(u.id),
        shiftService.fetchShifts(u.id),
        shiftService.fetchAvailableShifts(u.id),
        shiftService.fetchMyOutgoingTrades(u.id),
      ]);
      const reqs = manager ? await shiftService.fetchTradeRequests(u.id) : [];

      if (!mounted.current) return;

      const postedIds = new Set(
        (posted as MyPostedShift[]).map((p) => p.shift_id),
      );
      const myTradeable = (mine as Shift[])
        .map(shiftService.convertDates)
        .filter((s) => !postedIds.has(s.id));

      setMyPostedShifts(posted as MyPostedShift[]);
      setShifts(myTradeable);
      setAvailableShifts((available as Shift[]).map(shiftService.convertDates));
      setMyOutgoingTrades(outgoing as TradeRequest[]);
      setTradeRequests(reqs as TradeRequest[]);
    } catch (e: unknown) {
      const err = e as ApiErrorShape;
      if (mounted.current) {
        setError(err?.message ?? 'Could not load shift trading data.');
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [u?.id]);

  // ---- mutation handlers --------------------------------------------------

  const onWithdraw = async (posted: MyPostedShift) => {
    try {
      await shiftService.cancelPost(u!.id, posted.shift_id);
      showToast('Shift withdrawn from the trading board.');
      loadData();
    } catch (e: unknown) {
      const err = e as ApiErrorShape;
      showToast(errorMessageFrom(err, 'Failed to withdraw shift.'));
    }
  };

  const onCancelTrade = async (trade: TradeRequest) => {
    try {
      await shiftService.cancelTradeRequest(u!.id, trade.id);
      showToast('Trade request cancelled.');
      loadData();
    } catch (e: unknown) {
      const err = e as ApiErrorShape;
      showToast(errorMessageFrom(err, 'Failed to cancel trade request.'));
    }
  };

  // ---- derived counts -----------------------------------------------------

  const manager = isManager(u?.role);
  const pendingApprovals = useMemo(
    () =>
      tradeRequests.filter((r) => r.manager_review_status === 'pending').length,
    [tradeRequests],
  );

  const tabs = useMemo(() => {
    const base = [
      { label: 'My posted shifts', count: myPostedShifts.length },
      { label: 'Available shifts', count: availableShifts.length },
      { label: 'My trades', count: myOutgoingTrades.length },
    ];
    return manager
      ? [...base, { label: 'Approvals', count: pendingApprovals }]
      : base;
  }, [
    myPostedShifts.length,
    availableShifts.length,
    myOutgoingTrades.length,
    pendingApprovals,
    manager,
  ]);

  if (!u) return null;

  return (
    <Box>
      <PageHead
        title="Shift Trading"
        subtitle="Staff can post shifts they can't work and swap with teammates. Manager approval required for every swap."
        actions={
          <Btn tone="primary" onClick={() => setPostOpen(true)}>
            <Icon name="plus" size={16} sx={{ mr: 0.5 }} /> Post a shift
          </Btn>
        }
      />

      {toast && (
        <Box
          sx={{
            mb: 2,
            px: 2,
            py: 1.25,
            borderRadius: colors.radii.sm,
            bgcolor: colors.successSoft,
            border: `1px solid ${colors.success}`,
            color: colors.successText,
            fontSize: 13,
          }}
        >
          {toast}
        </Box>
      )}

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {/* ---- My posted shifts ---- */}
      {tab === 0 && (
        <Box>
          {loading ? (
            <LoadingState label="Loading your posted shifts…" />
          ) : error ? (
            <ErrorAlert message={error} onRetry={loadData} />
          ) : myPostedShifts.length === 0 ? (
            <EmptyState
              icon="repeat"
              title="No shifts posted yet"
              body="Post a shift you can't work to let teammates offer a swap."
            />
          ) : (
            <SectionCard
              title="Your posted shifts"
              actions={
                <Badge tone="warning">
                  {myPostedShifts.length} awaiting offers
                </Badge>
              }
              pad={0}
            >
              {myPostedShifts.map((posted, idx) => {
                const shift = posted.shift;
                const offers = posted.offers ?? [];
                const offerCount = offers.length;
                const acceptedOffer = offers.find(
                  (o) => o.owner_review_status === 'accepted',
                );
                const managerStatus =
                  acceptedOffer?.manager_review_status ?? null;
                return (
                  <Stack
                    key={posted.shift_id}
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    sx={{
                      py: 1.5,
                      px: 2,
                      borderTop:
                        idx === 0 ? 'none' : `1px solid ${colors.border}`,
                    }}
                  >
                    <Avatar name={`${u.first_name} ${u.last_name}`} size={38} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                      >
                        <ShiftChip state={chipStateFor(shift)}>
                          {dayLabel(shift.time_start)} ·{' '}
                          {timeRange(shift.time_start, shift.time_end)}{' '}
                          {timeOfDay(shift.time_start)}
                        </ShiftChip>
                        <Box
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: colors.heading,
                          }}
                        >
                          {shift.role_tag}
                        </Box>
                      </Stack>
                      <Box
                        sx={{ fontSize: 12, color: colors.secondary, mt: 0.5 }}
                      >
                        Posted by you · {shift.location} ·{' '}
                        {offerCount === 0
                          ? 'no offers yet'
                          : `${offerCount} offer${offerCount === 1 ? '' : 's'}`}
                        {acceptedOffer && (
                          <>
                            {' · '}
                            <StatusDot
                              tone={
                                managerReviewTone(managerStatus) === 'success'
                                  ? 'ok'
                                  : managerReviewTone(managerStatus) === 'error'
                                    ? 'err'
                                    : 'warn'
                              }
                              label={managerReviewLabel(managerStatus)}
                            />
                          </>
                        )}
                      </Box>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Badge
                        tone={
                          acceptedOffer
                            ? managerReviewTone(managerStatus) === 'success'
                              ? 'success'
                              : managerReviewTone(managerStatus) === 'error'
                                ? 'error'
                                : 'warning'
                            : offerCount
                              ? 'primary'
                              : 'mono'
                        }
                      >
                        {offerCount} offer{offerCount === 1 ? '' : 's'}
                      </Badge>
                      <Btn
                        tone="subtle"
                        size="sm"
                        onClick={() => setReviewPosted(posted)}
                      >
                        Review offers
                      </Btn>
                      <Btn
                        tone="ghost"
                        size="sm"
                        onClick={() => onWithdraw(posted)}
                      >
                        Withdraw
                      </Btn>
                    </Stack>
                  </Stack>
                );
              })}
            </SectionCard>
          )}
        </Box>
      )}

      {/* ---- Available shifts ---- */}
      {tab === 1 && (
        <Box>
          {loading ? (
            <LoadingState label="Loading available shifts…" />
          ) : error && availableShifts.length === 0 ? (
            <>
              <ErrorAlert message={error} onRetry={loadData} />
              <SectionCard
                title="Open shifts — posted by your team"
                actions={
                  <Badge tone="warning">
                    {SAMPLE_AVAILABLE.length} awaiting offers
                  </Badge>
                }
                pad={0}
              >
                {SAMPLE_AVAILABLE.map((row) => (
                  <SampleRowCard key={row.initials} row={row} />
                ))}
              </SectionCard>
            </>
          ) : availableShifts.length === 0 ? (
            <EmptyState
              icon="repeat"
              title="No shifts available to swap"
              body="When a teammate posts a shift they can't work, it'll show up here for you to offer a swap."
            />
          ) : (
            <SectionCard
              title="Open shifts — posted by your team"
              actions={
                <Badge tone="warning">
                  {availableShifts.length} awaiting offers
                </Badge>
              }
              pad={0}
            >
              {availableShifts.map((shift, idx) => {
                const offerCount = 0; // available shifts don't expose offer counts to other users
                return (
                  <Stack
                    key={shift.id}
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    sx={{
                      py: 1.5,
                      px: 2,
                      borderTop:
                        idx === 0 ? 'none' : `1px solid ${colors.border}`,
                    }}
                  >
                    <Avatar name={fullName(shift.employee)} size={38} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                      >
                        <ShiftChip state={chipStateFor(shift)}>
                          {dayLabel(shift.time_start)} ·{' '}
                          {timeRange(shift.time_start, shift.time_end)}{' '}
                          {timeOfDay(shift.time_start)}
                        </ShiftChip>
                        <Box
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: colors.heading,
                          }}
                        >
                          {shift.role_tag}
                        </Box>
                      </Stack>
                      <Box
                        sx={{ fontSize: 12, color: colors.secondary, mt: 0.5 }}
                      >
                        Posted by <b>{fullName(shift.employee)}</b> ·{' '}
                        {shift.location}
                      </Box>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Badge tone="mono">{offerCount} offers</Badge>
                      <Btn
                        tone="subtle"
                        size="sm"
                        onClick={() => setOfferTarget(shift)}
                      >
                        Make an offer
                      </Btn>
                    </Stack>
                  </Stack>
                );
              })}
            </SectionCard>
          )}
        </Box>
      )}

      {/* ---- My trades ---- */}
      {tab === 2 && (
        <Box>
          {loading ? (
            <LoadingState label="Loading your trades…" />
          ) : error ? (
            <ErrorAlert message={error} onRetry={loadData} />
          ) : myOutgoingTrades.length === 0 ? (
            <EmptyState
              icon="repeat"
              title="No trade offers made yet"
              body="Find a teammate's posted shift under Available shifts and make an offer to swap."
            />
          ) : (
            <Stack spacing={1.5}>
              {myOutgoingTrades.map((trade) => {
                const done =
                  trade.manager_review_status === 'approved' ||
                  trade.manager_review_status === 'rejected' ||
                  trade.owner_review_status === 'rejected';
                return (
                  <SectionCard key={trade.id} pad={0}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      alignItems={{ sm: 'center' }}
                      sx={{ p: 2 }}
                    >
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          sx={{ mb: 0.5 }}
                        >
                          <Badge tone={tradeStatusTone(trade)}>
                            {tradeStatusLabel(trade)}
                          </Badge>
                          <Box sx={{ fontSize: 12, color: colors.secondary }}>
                            Request #{trade.id.slice(0, 6)}
                          </Box>
                        </Stack>
                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={1}
                          alignItems={{ sm: 'center' }}
                        >
                          <Box>
                            <Box
                              sx={{
                                fontSize: 11,
                                color: colors.secondary,
                                mb: 0.25,
                              }}
                            >
                              You want
                            </Box>
                            <ShiftLine
                              shift={trade.posted_shift}
                              role={trade.posted_shift.role_tag}
                            />
                          </Box>
                          <Box sx={{ color: colors.tertiary, fontSize: 18 }}>
                            ⇄
                          </Box>
                          <Box>
                            <Box
                              sx={{
                                fontSize: 11,
                                color: colors.secondary,
                                mb: 0.25,
                              }}
                            >
                              You offer
                            </Box>
                            <ShiftLine
                              shift={trade.offered_shift}
                              role={trade.offered_shift.role_tag}
                            />
                          </Box>
                        </Stack>
                        {trade.notes && (
                          <Box
                            sx={{
                              fontSize: 12,
                              color: colors.secondary,
                              fontStyle: 'italic',
                              mt: 1,
                            }}
                          >
                            “{trade.notes}”
                          </Box>
                        )}
                        {trade.rejection_reason && (
                          <Box sx={{ mt: 1 }}>
                            <ComplianceFlag>
                              <Icon
                                name="alert"
                                size={16}
                                sx={{ color: colors.error, mt: '2px' }}
                              />
                              <Box>
                                <b>Rejection reason:</b>{' '}
                                {trade.rejection_reason}
                              </Box>
                            </ComplianceFlag>
                          </Box>
                        )}
                      </Box>
                      <Btn
                        tone="ghost"
                        size="sm"
                        onClick={() => onCancelTrade(trade)}
                      >
                        {done ? 'Close request' : 'Cancel'}
                      </Btn>
                    </Stack>
                  </SectionCard>
                );
              })}
            </Stack>
          )}
        </Box>
      )}

      {/* ---- Approvals (manager only) ---- */}
      {manager && tab === 3 && (
        <Box>
          {loading ? (
            <LoadingState label="Loading approval queue…" />
          ) : error ? (
            <ErrorAlert message={error} onRetry={loadData} />
          ) : tradeRequests.length === 0 ? (
            <EmptyState
              icon="check"
              title="No trade requests to review"
              body="Accepted swap offers from your team will appear here for approval."
            />
          ) : (
            <Stack spacing={1.5}>
              {tradeRequests.map((req) => {
                const pending = req.manager_review_status === 'pending';
                return (
                  <SectionCard key={req.id} pad={0}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      alignItems={{ sm: 'center' }}
                      sx={{ p: 2 }}
                    >
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          sx={{ mb: 0.5 }}
                        >
                          <Badge
                            tone={managerReviewTone(req.manager_review_status)}
                          >
                            {managerReviewLabel(req.manager_review_status)}
                          </Badge>
                          <Box sx={{ fontSize: 12, color: colors.secondary }}>
                            {fullName(req.requester)} → {fullName(req.owner)}
                          </Box>
                        </Stack>
                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={1}
                          alignItems={{ sm: 'center' }}
                        >
                          <Box>
                            <Box
                              sx={{
                                fontSize: 11,
                                color: colors.secondary,
                                mb: 0.25,
                              }}
                            >
                              Claiming
                            </Box>
                            <ShiftLine
                              shift={req.posted_shift}
                              role={req.posted_shift.role_tag}
                            />
                          </Box>
                          <Box sx={{ color: colors.tertiary, fontSize: 18 }}>
                            ⇄
                          </Box>
                          <Box>
                            <Box
                              sx={{
                                fontSize: 11,
                                color: colors.secondary,
                                mb: 0.25,
                              }}
                            >
                              Offering
                            </Box>
                            <ShiftLine
                              shift={req.offered_shift}
                              role={req.offered_shift.role_tag}
                            />
                          </Box>
                        </Stack>
                        {req.notes && (
                          <Box
                            sx={{
                              fontSize: 12,
                              color: colors.secondary,
                              fontStyle: 'italic',
                              mt: 1,
                            }}
                          >
                            “{req.notes}”
                          </Box>
                        )}
                      </Box>
                      {pending && (
                        <Btn
                          tone="subtle"
                          size="sm"
                          onClick={() => setManagerRequest(req)}
                        >
                          Review &amp; decide
                        </Btn>
                      )}
                    </Stack>
                  </SectionCard>
                );
              })}
            </Stack>
          )}
        </Box>
      )}

      {/* ---- Modals ---- */}
      <PostShiftModal
        open={postOpen}
        onClose={() => setPostOpen(false)}
        myShifts={shifts}
        employeeId={u.id}
        onDone={showToast}
      />

      <OfferTradeModal
        open={Boolean(offerTarget)}
        onClose={() => setOfferTarget(null)}
        target={offerTarget}
        myShifts={shifts}
        employeeId={u.id}
        onDone={showToast}
      />

      <ReviewOffersModal
        posted={reviewPosted}
        employeeId={u.id}
        onClose={() => setReviewPosted(null)}
        onAction={(msg) => {
          showToast(msg);
          loadData();
          if (reviewPosted) setReviewPosted(null);
        }}
      />

      <ManagerActionModal
        request={managerRequest}
        employeeId={u.id}
        onClose={() => setManagerRequest(null)}
        onAction={(msg) => {
          showToast(msg);
          loadData();
        }}
      />
    </Box>
  );
}
