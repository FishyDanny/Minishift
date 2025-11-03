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
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';

function formatDate(ts?: string | null) {
  if (!ts) return '-';
  const d = new Date(ts);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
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

type MyBidItem = AvailableItem & { derivedStatus: 'pending' | 'accepted' | 'lost' };

function ShiftPill({
  item,
  actionLabel,
  onAction,
  disabled,
  statusChip,
}: {
  item: AvailableItem | MyBidItem;
  actionLabel?: string;
  onAction?: () => void;
  disabled?: boolean;
  statusChip?: React.ReactNode;
}) {
  return (
    <Card elevation={2} sx={{ borderRadius: 3, flex: 1, minWidth: 280 }}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
          <Stack direction="row" spacing={2} alignItems="center">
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
            {actionLabel && (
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

export default function Bids() {
  const [tab, setTab] = useState(0); // 0 available, 1 mine
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [available, setAvailable] = useState<AvailableItem[]>([]);
  const [mine, setMine] = useState<MyBidItem[]>([]);
  const user = getUser();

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
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(tab === 0 ? 'available' : 'mine');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const onBid = async (shiftId: number) => {
    try {
      setLoading(true);
      await axios.post(`${BACKEND_URL}/bids`, { shiftId });
      await Promise.all([load('available'), load('mine')]);
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Failed to bid');
    } finally {
      setLoading(false);
    }
  };

  const onWithdraw = async (shiftId: number) => {
    try {
      setLoading(true);
      await axios.delete(`${BACKEND_URL}/bids/${shiftId}`);
      await Promise.all([load('available'), load('mine')]);
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Failed to withdraw');
    } finally {
      setLoading(false);
    }
  };

  const empty = (msg: string) => (
    <Stack alignItems="center" spacing={1} sx={{ py: 6, color: 'text.secondary' }}>
      <HowToRegIcon fontSize="large" />
      <Typography>{msg}</Typography>
    </Stack>
  );

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Bids
      </Typography>
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        aria-label="Bids tabs"
        variant="fullWidth"
      >
        <Tab label="Available Bids" id="tab-available" aria-controls="panel-available" />
        <Tab label="My Bids" id="tab-mine" aria-controls="panel-mine" />
      </Tabs>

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
        <Box role="tabpanel" id="panel-available" aria-labelledby="tab-available" sx={{ mt: 2 }}>
          {available.length === 0
            ? empty('No available shifts to bid on right now.')
            : (
              <Stack spacing={2}>
                {available.map((item) => (
                  <ShiftPill
                    key={item.id}
                    item={item}
                    actionLabel={item.hasBid ? 'Bid Placed' : 'Bid'}
                    onAction={() => onBid(item.id)}
                    disabled={!!item.hasBid}
                  />
                ))}
              </Stack>
            )}
        </Box>
      )}

      {tab === 1 && !loading && (
        <Box role="tabpanel" id="panel-mine" aria-labelledby="tab-mine" sx={{ mt: 2 }}>
          {mine.length === 0
            ? empty('You haven\'t placed any bids yet.')
            : (
              <Stack spacing={2}>
                {mine.map((item) => (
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
                    actionLabel={'Withdraw'}
                    onAction={() => onWithdraw(item.id)}
                  />
                ))}
              </Stack>
            )}
        </Box>
      )}
    </Box>
  );
}
