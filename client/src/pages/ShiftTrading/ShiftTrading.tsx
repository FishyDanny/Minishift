import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Alert,
  Box,
  ToggleButtonGroup,
  ToggleButton,
  Typography,
} from '@mui/material';
import { getUser } from '../../utils/sessionUtils';
import { Shift, MyPostedShift, TradeRequest } from '@shared/types/shift.types';
import * as shiftService from '../../api/ShiftTradingApi';
import PostedShiftsView from './PostedShiftsView';
import AvailableShiftsView from './AvailableShiftsView';
import OutgoingTradesView from './OutgoingTradesView';
import ManagerView from './ManagerView';
import { colors } from '../../theme/colors';

export default function ShiftTrading() {
  const navigate = useNavigate();
  const u = getUser();
  const mounted = useRef(true);

  const [employeeView, setEmployeeView] = useState<
    'my-shifts' | 'available' | 'outgoing'
  >('my-shifts');

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [myPostedShifts, setMyPostedShifts] = useState<MyPostedShift[]>([]);
  const [myOutgoingTrades, setMyOutgoingTrades] = useState<TradeRequest[]>([]);
  const [availableShifts, setAvailableShifts] = useState<Shift[]>([]);
  const [shiftsForTrade, setShiftsForTrade] = useState<Shift[]>([]);
  const [tradeRequests, setTradeRequests] = useState<TradeRequest[]>([]);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(false);

  useEffect(() => {
    if (!u) navigate('/', { replace: true });
  }, [u, navigate]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadData = async () => {
    if (!u) return;

    setLoadingInitial(true);
    try {
      if (u.role === 'manager' || u.role === 'admin') {
        const requests = await shiftService.fetchTradeRequests(u.id);
        if (mounted.current) setTradeRequests(requests);
      } else {
        const [posted, allShifts, available, outgoing] = await Promise.all([
          shiftService.fetchMyPostedShifts(u.id),
          shiftService.fetchShifts(u.id),
          shiftService.fetchAvailableShifts(u.id),
          shiftService.fetchMyOutgoingTrades(u.id),
        ]);
        if (mounted.current) {
          setMyPostedShifts(posted);
          setMyOutgoingTrades(outgoing);
          setAvailableShifts(available);

          const postedIds = new Set(
            posted.map((p: MyPostedShift) => p.shift_id),
          );
          const filtered = allShifts.filter((s: Shift) => !postedIds.has(s.id));
          setShifts(filtered);
          setShiftsForTrade(allShifts.map(shiftService.convertDates));
        }
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      if (mounted.current) setLoadingInitial(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [u?.id]);

  const handleSuccessMessage = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => {
      if (mounted.current) setSuccessMessage(null);
    }, 3000);
  };

  const handleShiftsUpdate = () => {
    loadData();
  };

  if (!u) return null;

  if (u.role === 'manager' || u.role === 'admin') {
    return (
      <Container sx={{ py: 6 }}>
        {successMessage && (
          <Alert
            severity="success"
            sx={{
              mb: 3,
              bgcolor: `${colors.success}15`,
              color: colors.light.heading,
              '& .MuiAlert-icon': {
                color: colors.success,
              },
            }}
          >
            {successMessage}
          </Alert>
        )}
        <ManagerView
          userId={u.id}
          tradeRequests={tradeRequests}
          onRequestsUpdate={handleShiftsUpdate}
          onSuccessMessage={handleSuccessMessage}
        />
      </Container>
    );
  }

  return (
    <Container sx={{ py: 6 }}>
      <Typography
        variant="h4"
        gutterBottom
        sx={{ color: colors.light.heading, mb: 3 }}
      >
        Shift Trading
      </Typography>

      {successMessage && (
        <Alert
          severity="success"
          sx={{
            mb: 3,
            bgcolor: `${colors.success}15`,
            color: colors.light.heading,
            '& .MuiAlert-icon': {
              color: colors.success,
            },
          }}
        >
          {successMessage}
        </Alert>
      )}

      <Box sx={{ mb: 3 }}>
        <ToggleButtonGroup
          value={employeeView}
          exclusive
          onChange={(e, newView) => newView && setEmployeeView(newView)}
          aria-label="shift view"
          sx={{
            '& .MuiToggleButton-root': {
              color: colors.light.secondaryText,
              borderColor: colors.light.divider,
              '&.Mui-selected': {
                bgcolor: colors.light.primary,
                color: '#FFFFFF',
                '&:hover': {
                  bgcolor: colors.light.primaryHover,
                },
              },
              '&:hover': {
                bgcolor: `${colors.light.primary}10`,
              },
            },
          }}
        >
          <ToggleButton value="my-shifts">My Posted Shifts</ToggleButton>
          <ToggleButton value="available">Available Shifts</ToggleButton>
          <ToggleButton value="outgoing">My Outgoing Trades</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {employeeView === 'my-shifts' && (
        <PostedShiftsView
          userId={u.id}
          shifts={shifts}
          myPostedShifts={myPostedShifts}
          loadingInitial={loadingInitial}
          onShiftsUpdate={handleShiftsUpdate}
          onSuccessMessage={handleSuccessMessage}
        />
      )}

      {employeeView === 'available' && (
        <AvailableShiftsView
          userId={u.id}
          availableShifts={availableShifts}
          shiftsForTrade={shiftsForTrade}
          onShiftsUpdate={handleShiftsUpdate}
          onSuccessMessage={handleSuccessMessage}
        />
      )}

      {employeeView === 'outgoing' && (
        <OutgoingTradesView 
          userId={u.id}
          myOutgoingTrades={myOutgoingTrades}
          onTradesUpdate={handleShiftsUpdate}
          onSuccessMessage={handleSuccessMessage}
        />
      )}
    </Container>
  );
}
