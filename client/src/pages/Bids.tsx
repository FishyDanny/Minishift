import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Tabs,
  Tab,
  Stack,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  CircularProgress,
  Checkbox,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Modal,
  IconButton,
  Divider,
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import LocationOn from '@mui/icons-material/LocationOn';
import Work from '@mui/icons-material/Work';
import Cancel from '@mui/icons-material/Cancel';
import { BACKEND_URL } from '../config';

function formatDate(ts?: string | null) {
  if (!ts) return '-';
  const d = new Date(ts);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

function formatFullDate(ts?: string | null) {
  if (!ts) return '-';
  const d = new Date(ts);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

function formatTimeRange(start?: string | null, end?: string | null) {
  if (!start || !end) return '-';
  const s = new Date(start);
  const e = new Date(end);
  const fmt = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${fmt.format(s)} – ${fmt.format(e)}`;
}

function formatTime(dateString?: string | null): string {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

type AvailableItem = {
  id: number;
  date: string | null;
  time_start: string | null;
  time_end: string | null;
  location: string | null;
  role_tag: string;
  bid_count: number;
  status: string | null;
  hasBid?: boolean;
};

type MyBidItem = AvailableItem & {
  derivedStatus: 'pending' | 'accepted' | 'lost';
};

type BulkBidResult = {
  shiftId: number;
  success: boolean;
  error?: string;
  details?: string[];
};

type BulkBidSummary = {
  total: number;
  successful: number;
  failed: number;
  results: BulkBidResult[];
};

const statusColors: Record<
  string,
  'default' | 'primary' | 'success' | 'error'
> = {
  scheduled: 'primary',
  active: 'default',
  completed: 'success',
  cancelled: 'error',
};

function ShiftPill({
  item,
  actionLabel,
  onAction,
  disabled,
  statusChip,
  showCheckbox,
  isSelected,
  onSelect,
  onDetailsClick,
}: {
  item: AvailableItem | MyBidItem;
  actionLabel?: string;
  onAction?: () => void;
  disabled?: boolean;
  statusChip?: React.ReactNode;
  showCheckbox?: boolean;
  isSelected?: boolean;
  onSelect?: (_id: number, _checked: boolean) => void;
  onDetailsClick?: () => void;
}) {
  return (
    <Card elevation={2} sx={{ borderRadius: 3, flex: 1, minWidth: 280 }}>
      <CardContent>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={2}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            {showCheckbox && (
              <Checkbox
                checked={isSelected}
                onChange={(e) => onSelect?.(item.id, e.target.checked)}
                disabled={!!item.hasBid}
              />
            )}
            <Stack alignItems="center" sx={{ minWidth: 40 }}>
              <Typography variant="subtitle1" fontWeight={700}>
                {item.bid_count}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                bids
              </Typography>
            </Stack>
            <Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <EventIcon fontSize="small" />
                <Typography variant="subtitle1" fontWeight={600}>
                  {formatDate(item.time_start || item.date)}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <AccessTimeIcon fontSize="small" />
                <Typography variant="body2" color="text.secondary">
                  {formatTimeRange(item.time_start, item.time_end)}
                </Typography>
              </Stack>
            </Stack>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            {'role_tag' in item && (
              <Chip size="small" label={item.role_tag} variant="outlined" />
            )}
            {statusChip}
            {onDetailsClick && (
              <IconButton size="small" onClick={onDetailsClick} color="primary">
                <InfoIcon />
              </IconButton>
            )}
            {actionLabel && !showCheckbox && (
              <Button
                size="small"
                variant="contained"
                onClick={onAction}
                disabled={disabled}
              >
                {actionLabel}
              </Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

function ResultsDialog({
  open,
  onClose,
  summary,
  shifts,
  isWithdrawal = false,
}: {
  open: boolean;
  onClose: () => void;
  summary: BulkBidSummary | null;
  shifts: (AvailableItem | MyBidItem)[];
  isWithdrawal?: boolean;
}) {
  if (!summary) return null;

  const getShiftLabel = (shiftId: number) => {
    const shift = shifts.find((s) => s.id === shiftId);
    if (!shift) return `Shift #${shiftId}`;
    return `${formatDate(shift.time_start)} ${formatTimeRange(shift.time_start, shift.time_end)}`;
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {isWithdrawal ? 'Bulk Withdraw Results' : 'Bulk Bid Results'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Alert severity={summary.failed === 0 ? 'success' : 'info'}>
            <Typography variant="body2">
              Successfully {isWithdrawal ? 'withdrew' : 'placed'}{' '}
              <strong>{summary.successful}</strong> of{' '}
              <strong>{summary.total}</strong>{' '}
              {isWithdrawal ? 'withdrawals' : 'bids'}
              {summary.failed > 0 && ` (${summary.failed} failed)`}
            </Typography>
          </Alert>

          <List>
            {summary.results.map((result) => (
              <ListItem key={result.shiftId} sx={{ px: 0 }}>
                <ListItemText
                  primary={
                    <Stack direction="row" spacing={1} alignItems="center">
                      {result.success ? (
                        <CheckCircleIcon color="success" fontSize="small" />
                      ) : (
                        <ErrorIcon color="error" fontSize="small" />
                      )}
                      <Typography variant="body2">
                        {getShiftLabel(result.shiftId)}
                      </Typography>
                    </Stack>
                  }
                  secondary={
                    !result.success && (
                      <Typography variant="caption" color="error">
                        {result.error}
                      </Typography>
                    )
                  }
                />
              </ListItem>
            ))}
          </List>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

function ShiftDetailsModal({
  open,
  onClose,
  shift,
  onWithdraw,
  showWithdraw = false,
}: {
  open: boolean;
  onClose: () => void;
  shift: AvailableItem | MyBidItem | null;
  onWithdraw?: () => void;
  showWithdraw?: boolean;
}) {
  if (!shift) return null;

  return (
    <Modal open={open} onClose={onClose} aria-labelledby="shift-detail-modal">
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '90%', sm: 500 },
          bgcolor: 'background.paper',
          boxShadow: 24,
          borderRadius: 2,
          p: 3,
        }}
      >
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            color: 'grey.500',
          }}
        >
          ×
        </IconButton>

        <Typography variant="h5" component="h2" gutterBottom fontWeight="bold">
          Shift Details
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Stack spacing={2.5}>
          {/* Time Range */}
          <Box>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              mb={0.5}
            >
              <Box display="flex">
                <AccessTimeIcon color="action" />
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                  color="text.secondary"
                  sx={{ pl: 2 }}
                >
                  Time
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'right', width: '100%' }}>
                <Typography variant="body1" fontWeight="medium">
                  {formatTime(shift.time_start)} - {formatTime(shift.time_end)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatFullDate(shift.time_start)}
                </Typography>
              </Box>
            </Stack>
          </Box>

          {/* Location */}
          <Box>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              mb={0.5}
            >
              <Box display="flex" alignItems="center">
                <LocationOn color="action" />
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                  color="text.secondary"
                  sx={{ pl: 2 }}
                >
                  Location
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ fontSize: '14px' }}>
                {shift.location || 'N/A'}
              </Typography>
            </Stack>
          </Box>

          {/* Role */}
          <Box>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              mb={0.5}
            >
              <Box display="flex" alignItems="center">
                <Work color="action" />
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                  color="text.secondary"
                  sx={{ pl: 2 }}
                >
                  Role
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ fontSize: '14px' }}>
                {shift.role_tag}
              </Typography>
            </Stack>
          </Box>

          {/* Status */}
          <Box>
            <Typography
              variant="subtitle2"
              color="text.secondary"
              mb={0.5}
              fontWeight="bold"
            >
              Status
            </Typography>
            <Chip
              label={shift.status || 'scheduled'}
              color={statusColors[shift.status || 'scheduled']}
              sx={{ textTransform: 'capitalize' }}
            />
          </Box>

          {/* Bid Count */}
          <Box>
            <Typography
              variant="subtitle2"
              color="text.secondary"
              mb={0.5}
              fontWeight="bold"
            >
              Total Bids
            </Typography>
            <Typography variant="body1">
              {shift.bid_count} {shift.bid_count === 1 ? 'bid' : 'bids'}
            </Typography>
          </Box>
        </Stack>

        {showWithdraw && onWithdraw && (
          <>
            <Divider sx={{ my: 3 }} />
            <Stack direction="row" spacing={2} justifyContent="center">
              <Button
                variant="contained"
                color="error"
                startIcon={<Cancel />}
                onClick={() => {
                  onWithdraw();
                  onClose();
                }}
              >
                Withdraw Bid
              </Button>
            </Stack>
          </>
        )}
      </Box>
    </Modal>
  );
}

export default function Bids() {
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [available, setAvailable] = useState<AvailableItem[]>([]);
  const [mine, setMine] = useState<MyBidItem[]>([]);
  const [selectedShifts, setSelectedShifts] = useState<Set<number>>(new Set());
  const [selectedMyBids, setSelectedMyBids] = useState<Set<number>>(new Set());
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkWithdrawMode, setBulkWithdrawMode] = useState(false);
  const [bulkSummary, setBulkSummary] = useState<BulkBidSummary | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [selectedShift, setSelectedShift] = useState<
    AvailableItem | MyBidItem | null
  >(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const load = async (which: 'available' | 'mine') => {
    try {
      setError(null);
      setLoading(true);
      if (which === 'available') {
        const res = await axios.get(`${BACKEND_URL}/bids/available`);
        setAvailable(res.data?.data || []);
      } else {
        const res = await axios.get(`${BACKEND_URL}/bids/mine`);
        setMine(res.data?.data || []);
      }
    } catch (e: unknown) {
      const err = e as {
        response?: { data?: { error?: string } };
        message?: string;
      };
      setError(err?.response?.data?.error || err?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(tab === 0 ? 'available' : 'mine');
    setSelectedShifts(new Set());
    setSelectedMyBids(new Set());
    setBulkMode(false);
    setBulkWithdrawMode(false);
  }, [tab]);

  const onBid = async (shiftId: number) => {
    try {
      setLoading(true);
      await axios.post(`${BACKEND_URL}/bids`, { shiftId });
      await Promise.all([load('available'), load('mine')]);
    } catch (e: unknown) {
      const err = e as {
        response?: { data?: { error?: string } };
        message?: string;
      };
      setError(err?.response?.data?.error || err?.message || 'Failed to bid');
    } finally {
      setLoading(false);
    }
  };

  const onBulkBid = async () => {
    try {
      setLoading(true);
      const shiftIds = Array.from(selectedShifts);
      const res = await axios.post(`${BACKEND_URL}/bids/bulk`, { shiftIds });

      setBulkSummary({
        total: res.data.summary.total,
        successful: res.data.summary.successful,
        failed: res.data.summary.failed,
        results: res.data.results,
      });
      setShowResults(true);

      await Promise.all([load('available'), load('mine')]);
      setSelectedShifts(new Set());
      setBulkMode(false);
    } catch (e: unknown) {
      const err = e as {
        response?: { data?: { error?: string } };
        message?: string;
      };
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Failed to place bulk bids',
      );
    } finally {
      setLoading(false);
    }
  };

  const onWithdraw = async (shiftId: number) => {
    try {
      setLoading(true);
      await axios.delete(`${BACKEND_URL}/bids/${shiftId}`);
      await Promise.all([load('available'), load('mine')]);
    } catch (e: unknown) {
      const err = e as {
        response?: { data?: { error?: string } };
        message?: string;
      };
      setError(
        err?.response?.data?.error || err?.message || 'Failed to withdraw',
      );
    } finally {
      setLoading(false);
    }
  };

  const onBulkWithdraw = async () => {
    try {
      setLoading(true);
      const shiftIds = Array.from(selectedMyBids);

      // Withdraw each bid individually
      const results = await Promise.allSettled(
        shiftIds.map((shiftId) =>
          axios.delete(`${BACKEND_URL}/bids/${shiftId}`),
        ),
      );

      // Count successes and failures
      const successful = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      // Create summary for display
      const summary: BulkBidSummary = {
        total: shiftIds.length,
        successful,
        failed,
        results: shiftIds.map((shiftId, idx) => ({
          shiftId,
          success: results[idx].status === 'fulfilled',
          error:
            results[idx].status === 'rejected'
              ? (results[idx] as PromiseRejectedResult).reason?.response?.data
                  ?.error || 'Failed to withdraw'
              : undefined,
        })),
      };

      setBulkSummary(summary);
      setShowResults(true);

      await Promise.all([load('available'), load('mine')]);
      setSelectedMyBids(new Set());
      setBulkWithdrawMode(false);
    } catch (e: unknown) {
      const err = e as {
        response?: { data?: { error?: string } };
        message?: string;
      };
      setError(
        err?.response?.data?.error || err?.message || 'Failed to withdraw bids',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (id: number, checked: boolean) => {
    const newSelected = new Set(selectedShifts);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedShifts(newSelected);
  };

  const handleSelectMyBid = (id: number, checked: boolean) => {
    const newSelected = new Set(selectedMyBids);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedMyBids(newSelected);
  };

  const toggleBulkMode = () => {
    setBulkMode(!bulkMode);
    setSelectedShifts(new Set());
  };

  const toggleBulkWithdrawMode = () => {
    setBulkWithdrawMode(!bulkWithdrawMode);
    setSelectedMyBids(new Set());
  };

  const handleDetailsClick = (shift: AvailableItem | MyBidItem) => {
    setSelectedShift(shift);
    setDetailsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setDetailsModalOpen(false);
    setSelectedShift(null);
  };

  const eligibleForBulk = available.filter((item) => !item.hasBid);
  const eligibleForWithdraw = mine.filter(
    (item) => item.derivedStatus === 'pending',
  );
  const canBulkBid = selectedShifts.size > 0;
  const canBulkWithdraw = selectedMyBids.size > 0;

  const empty = (msg: string) => (
    <Stack
      alignItems="center"
      spacing={1}
      sx={{ py: 6, color: 'text.secondary' }}
    >
      <HowToRegIcon fontSize="large" />
      <Typography>{msg}</Typography>
    </Stack>
  );

  return (
    <Box sx={{ p: 3 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography variant="h5">Bids</Typography>
        {tab === 0 && eligibleForBulk.length > 0 && (
          <Button
            variant={bulkMode ? 'contained' : 'outlined'}
            onClick={toggleBulkMode}
            size="small"
          >
            {bulkMode ? 'Cancel Bulk Select' : 'Bulk Select'}
          </Button>
        )}
        {tab === 1 && eligibleForWithdraw.length > 0 && (
          <Button
            variant={bulkWithdrawMode ? 'contained' : 'outlined'}
            onClick={toggleBulkWithdrawMode}
            size="small"
            color="error"
          >
            {bulkWithdrawMode ? 'Cancel Bulk Withdraw' : 'Bulk Withdraw'}
          </Button>
        )}
      </Stack>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        aria-label="Bids tabs"
        variant="fullWidth"
      >
        <Tab
          label="Available Bids"
          id="tab-available"
          aria-controls="panel-available"
        />
        <Tab label="My Bids" id="tab-mine" aria-controls="panel-mine" />
      </Tabs>

      {bulkMode && (
        <Alert severity="info" sx={{ mt: 2 }}>
          Select multiple shifts to bid on at once. {selectedShifts.size}{' '}
          selected.
        </Alert>
      )}

      {bulkWithdrawMode && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Select multiple bids to withdraw at once. {selectedMyBids.size}{' '}
          selected.
        </Alert>
      )}

      {loading && (
        <Stack alignItems="center" sx={{ py: 4 }}>
          <CircularProgress />
        </Stack>
      )}
      {error && (
        <Typography color="error" sx={{ my: 2 }} role="alert">
          {error}
        </Typography>
      )}

      {tab === 0 && !loading && (
        <Box
          role="tabpanel"
          id="panel-available"
          aria-labelledby="tab-available"
          sx={{ mt: 2 }}
        >
          {available.length === 0 ? (
            empty('No available shifts to bid on right now.')
          ) : (
            <>
              <Stack spacing={2}>
                {available.map((item) => (
                  <ShiftPill
                    key={item.id}
                    item={item}
                    actionLabel={item.hasBid ? 'Bid Placed' : 'Bid'}
                    onAction={() => onBid(item.id)}
                    disabled={!!item.hasBid}
                    showCheckbox={bulkMode}
                    isSelected={selectedShifts.has(item.id)}
                    onSelect={handleSelect}
                    onDetailsClick={() => handleDetailsClick(item)}
                  />
                ))}
              </Stack>
              {bulkMode && (
                <Box
                  sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}
                >
                  <Button
                    variant="contained"
                    onClick={onBulkBid}
                    disabled={!canBulkBid || loading}
                    size="large"
                  >
                    Place {selectedShifts.size} Bid
                    {selectedShifts.size !== 1 ? 's' : ''}
                  </Button>
                </Box>
              )}
            </>
          )}
        </Box>
      )}

      {tab === 1 && !loading && (
        <Box
          role="tabpanel"
          id="panel-mine"
          aria-labelledby="tab-mine"
          sx={{ mt: 2 }}
        >
          {mine.length === 0 ? (
            empty("You haven't placed any bids yet.")
          ) : (
            <>
              <Stack spacing={2}>
                {mine.map((item) => {
                  const isPending = item.derivedStatus === 'pending';
                  return (
                    <ShiftPill
                      key={item.id}
                      item={item}
                      statusChip={
                        <Chip
                          size="small"
                          label={item.derivedStatus}
                          color={
                            item.derivedStatus === 'accepted'
                              ? 'success'
                              : item.derivedStatus === 'lost'
                                ? 'default'
                                : 'warning'
                          }
                        />
                      }
                      actionLabel={isPending ? 'Withdraw' : undefined}
                      onAction={
                        isPending ? () => onWithdraw(item.id) : undefined
                      }
                      showCheckbox={bulkWithdrawMode && isPending}
                      isSelected={selectedMyBids.has(item.id)}
                      onSelect={handleSelectMyBid}
                      onDetailsClick={() => handleDetailsClick(item)}
                    />
                  );
                })}
              </Stack>
              {bulkWithdrawMode && (
                <Box
                  sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}
                >
                  <Button
                    variant="contained"
                    color="error"
                    onClick={onBulkWithdraw}
                    disabled={!canBulkWithdraw || loading}
                    size="large"
                  >
                    Withdraw {selectedMyBids.size} Bid
                    {selectedMyBids.size !== 1 ? 's' : ''}
                  </Button>
                </Box>
              )}
            </>
          )}
        </Box>
      )}

      <ResultsDialog
        open={showResults}
        onClose={() => setShowResults(false)}
        summary={bulkSummary}
        shifts={tab === 0 ? available : mine}
        isWithdrawal={tab === 1}
      />

      <ShiftDetailsModal
        open={detailsModalOpen}
        onClose={handleCloseDetails}
        shift={selectedShift}
        onWithdraw={
          selectedShift ? () => onWithdraw(selectedShift.id) : undefined
        }
        showWithdraw={tab === 1 && selectedShift !== null}
      />
    </Box>
  );
}
