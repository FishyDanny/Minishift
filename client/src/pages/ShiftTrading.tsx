import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Button,
  Box,
  Stack,
  Alert,
  TextField,
  MenuItem,
  Paper,
  Chip,
  ToggleButtonGroup,
  ToggleButton,
  Card,
  CardContent,
  CardActions,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import axios, { AxiosError } from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import { Shift, MyPostedShift, TradeRequest } from '@shared/types/shift.types';

export default function ShiftTrading() {
  const navigate = useNavigate();
  const u = getUser();
  const mounted = useRef(true);

  const [employeeView, setEmployeeView] = useState<
    'my-shifts' | 'available' | 'outgoing'
  >('my-shifts');

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [selectedShiftToPost, setSelectedShiftToPost] = useState<string>('');
  const [loadingPost, setLoadingPost] = useState(false);

  const [myPostedShifts, setMyPostedShifts] = useState<MyPostedShift[]>([]);
  const [myOutgoingTrades, setMyOutgoingTrades] = useState<TradeRequest[]>([]);

  const [availableShifts, setAvailableShifts] = useState<Shift[]>([]);
  const [selectedAvailableShift, setSelectedAvailableShift] =
    useState<string>('');
  const [shiftsForTrade, setShiftsForTrade] = useState<Shift[]>([]);
  const [selectedShiftForSwap, setSelectedShiftForSwap] = useState<string>('');
  const [tradeNotes, setTradeNotes] = useState<string>('');
  const [loadingTrade, setLoadingTrade] = useState(false);

  const [tradeRequests, setTradeRequests] = useState<TradeRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<TradeRequest | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<'approve' | 'reject' | null>(
    null,
  );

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

  useEffect(() => {
    if (!u) return;

    const load = async () => {
      setLoadingInitial(true);
      try {
        if (u.role === 'manager' || u.role === 'admin') {
          await fetchTradeRequests();
        } else {
          await Promise.all([
            fetchMyPostedShifts(),
            fetchShifts(),
            fetchAvailableShifts(),
            fetchMyOutgoingTrades(),
          ]);
        }
      } finally {
        if (mounted.current) setLoadingInitial(false);
      }
    };

    load();
  }, [u?.id]);

  const convertDates = (
    shift:
      | Shift
      | (Omit<Shift, 'time_start' | 'time_end' | 'created_at'> & {
          time_start: string | Date;
          time_end: string | Date;
          created_at?: string | Date;
        }),
  ): Shift => ({
    ...shift,
    time_start: new Date(shift.time_start),
    time_end: new Date(shift.time_end),
    created_at: shift.created_at ? new Date(shift.created_at) : new Date(),
  });

  const fetchShifts = async () => {
    if (!u) {
      return;
    }

    setLoadingPost(true);

    try {
      const res = await axios.get(`${BACKEND_URL}/shifts/my-shifts`, {
        headers: {
          'x-employee-id': u.id,
        },
      });
      const shifts: Shift[] = Array.isArray(res.data.data) ? res.data.data : [];

      const postedShiftIds = new Set(
        myPostedShifts.map((posted) => posted.shift_id),
      );
      const filteredShifts = shifts.filter(
        (shift) => !postedShiftIds.has(shift.id),
      );

      setShifts(filteredShifts);
    } catch (err) {
      console.error('Failed to fetch shifts:', err);
      setShifts([]);
    } finally {
      setLoadingPost(false);
    }
  };

  const fetchMyPostedShifts = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/shifts/my-posted-shifts`, {
        headers: {
          'x-employee-id': u!.id,
        },
      });
      const posted: MyPostedShift[] = Array.isArray(res.data.data)
        ? res.data.data
        : [];
      if (mounted.current) {
        setMyPostedShifts(posted);
        try {
          const r2 = await axios.get(`${BACKEND_URL}/shifts/my-shifts`, {
            headers: {
              'x-employee-id': u!.id,
            },
          });
          const shifts: Shift[] = Array.isArray(r2.data.data)
            ? r2.data.data
            : [];
          const postedIds = new Set(posted.map((p) => p.shift_id));
          const filtered = shifts.filter((s) => !postedIds.has(s.id));
          if (mounted.current) {
            setShifts(filtered);
            setShiftsForTrade(shifts.map(convertDates));
          }
        } catch (err) {
          console.error('Failed to fetch shifts for trade:', err);
        }
      }
    } catch (err) {
      console.error('Failed to fetch posted shifts:', err);
    }
  };

  const fetchMyOutgoingTrades = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/shifts/my-outgoing-trades`, {
        headers: {
          'x-employee-id': u!.id,
        },
      });
      const outgoing: TradeRequest[] = Array.isArray(res.data.data)
        ? res.data.data
        : [];
      if (mounted.current) setMyOutgoingTrades(outgoing);
    } catch (err) {
      console.error('Failed to fetch outgoing trades:', err);
    }
  };

  const fetchAvailableShifts = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/shifts/available-shifts`, {
        headers: {
          'x-employee-id': u!.id,
        },
      });
      const available: Shift[] = Array.isArray(res.data.data)
        ? res.data.data
        : [];
      if (mounted.current) setAvailableShifts(available);
    } catch (err) {
      console.error('Failed to fetch available shifts:', err);
    }
  };

  const fetchTradeRequests = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/shifts/trade-requests`, {
        headers: {
          'x-employee-id': u!.id,
        },
      });

      const requests: TradeRequest[] = Array.isArray(res.data.data)
        ? res.data.data
        : [];

      if (mounted.current) setTradeRequests(requests);
    } catch (err) {
      console.error('Failed to fetch trade requests:', err);
    }
  };

  const handlePostShift = async () => {
    if (!selectedShiftToPost) {
      alert('Please select a shift to post.');
      return;
    }
    setLoadingPost(true);
    try {
      await axios.post(
        `${BACKEND_URL}/shifts/post-shift`,
        {
          shiftId: selectedShiftToPost,
        },
        {
          headers: {
            'x-employee-id': u!.id,
          },
        },
      );

      if (mounted.current) {
        const postedShift = shifts.find((s) => s.id === selectedShiftToPost);

        if (postedShift) {
          const newPostedShift: MyPostedShift = {
            shift_id: postedShift.id,
            shift: postedShift,
            offers: [],
            posted_at: new Date(),
            accepted_offer: false,
            manager_reviewed_offer: null,
          };
          setMyPostedShifts((prev) => [...prev, newPostedShift]);

          setShifts((prev) => prev.filter((s) => s.id !== selectedShiftToPost));
        }

        setSuccessMessage('Shift posted for trade successfully!');
        setSelectedShiftToPost('');
      }

      fetchMyPostedShifts();

      setTimeout(() => {
        if (mounted.current) setSuccessMessage(null);
      }, 3000);
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to post shift.');
    } finally {
      if (mounted.current) setLoadingPost(false);
    }
  };

  const handleCancelPost = async (postedShiftId: string) => {
    try {
      await axios.delete(`${BACKEND_URL}/shifts/cancel-post`, {
        data: {
          shiftId: postedShiftId,
        },
        headers: {
          'x-employee-id': u!.id,
        },
      });

      if (mounted.current) {
        const cancelledPost = myPostedShifts.find(
          (p) => p.shift_id === postedShiftId,
        );

        if (cancelledPost) {
          setShifts((prev) =>
            [...prev, cancelledPost.shift].sort(
              (a, b) =>
                new Date(a.time_start).getTime() -
                new Date(b.time_start).getTime(),
            ),
          );

          setMyPostedShifts((prev) =>
            prev.filter((p) => p.shift_id !== postedShiftId),
          );
        }

        setSuccessMessage('Trade post cancelled.');
      }

      await fetchMyPostedShifts();

      setTimeout(() => {
        if (mounted.current) setSuccessMessage(null);
      }, 3000);
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to cancel post.');
    }
  };

  const handleOfferTrade = async () => {
    if (!selectedAvailableShift || !selectedShiftForSwap) {
      alert('Please select both shifts for the trade.');
      return;
    }
    setLoadingTrade(true);
    try {
      const res = await axios.post(
        `${BACKEND_URL}/shifts/offer-trade`,
        {
          postedShiftId: selectedAvailableShift,
          offeredShiftId: selectedShiftForSwap,
          notes: tradeNotes,
        },
        {
          headers: {
            'x-employee-id': u!.id,
          },
        },
      );

      const compliance = res?.data?.compliance_checks;
      if (compliance && compliance.all_passed === false) {
        alert(
          `Trade blocked due to compliance violations:\n${(
            compliance.violations || []
          ).join('\n')}`,
        );
        return;
      }

      if (mounted.current) {
        setSuccessMessage('Trade offer submitted successfully!');
        setSelectedAvailableShift('');
        setSelectedShiftForSwap('');
        setTradeNotes('');
      }
      await Promise.all([fetchAvailableShifts(), fetchMyOutgoingTrades()]);
      setTimeout(() => {
        if (mounted.current) setSuccessMessage(null);
      }, 3000);
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to submit trade offer.');
    } finally {
      if (mounted.current) setLoadingTrade(false);
    }
  };

  const handleRespondToOffer = async (
    tradeRequestId: string,
    action: 'accepted' | 'rejected',
  ) => {
    try {
      await axios.post(
        `${BACKEND_URL}/shifts/owner-respond-offer`,
        {
          tradeRequestId,
          action,
        },
        {
          headers: {
            'x-employee-id': u!.id,
          },
        },
      );
      if (mounted.current) {
        setSuccessMessage(
          action === 'accepted'
            ? 'Trade offer accepted! Awaiting manager approval.'
            : 'Trade offer rejected.',
        );
      }
      await fetchMyPostedShifts();
      setTimeout(() => {
        if (mounted.current) setSuccessMessage(null);
      }, 3000);
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to respond to offer.');
    }
  };

  const openDialog = (request: TradeRequest, type: 'approve' | 'reject') => {
    setSelectedRequest(request);
    setDialogType(type);
    setDialogOpen(true);
  };

  const handleManagerAction = async () => {
    if (!selectedRequest || !dialogType) return;

    try {
      if (dialogType === 'reject' && !rejectReason.trim()) {
        alert('Please provide a reason for rejection.');
        return;
      }

      await axios.post(
        `${BACKEND_URL}/shifts/manager-action`,
        {
          tradeRequestId: selectedRequest.id,
          action: dialogType,
          reason: rejectReason,
        },
        {
          headers: {
            'x-employee-id': u!.id,
          },
        },
      );

      if (mounted.current) {
        setTradeRequests((prev) =>
          prev.filter((req) => req.id !== selectedRequest.id),
        );
        setSuccessMessage(
          `Trade request ${
            dialogType === 'approve' ? 'approved' : 'rejected'
          } successfully!`,
        );
        setDialogOpen(false);
        setRejectReason('');
        setSelectedRequest(null);
        setDialogType(null);
      }
      await fetchTradeRequests();
      setTimeout(() => {
        if (mounted.current) setSuccessMessage(null);
      }, 3000);
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to process request.');
    }
  };

  const formatDate = (date: Date | string) => {
    try {
      const d = typeof date === 'string' ? new Date(date) : date;
      return d.toLocaleDateString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return String(date);
    }
  };

  const formatTime = (date: Date | string) => {
    try {
      const d = typeof date === 'string' ? new Date(date) : date;
      return d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return String(date);
    }
  };

  if (!u) return null;

  if (u.role === 'manager' || u.role === 'admin') {
    return (
      <Container sx={{ py: 6 }}>
        <Typography variant="h4" gutterBottom>
          Shift Trade Requests
        </Typography>

        {successMessage && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {successMessage}
          </Alert>
        )}

        <Grid container spacing={3}>
          {tradeRequests.length === 0 ? (
            <Grid size={{ xs: 12 }}>
              <Alert severity="info">No pending trade requests.</Alert>
            </Grid>
          ) : (
            tradeRequests.map((request) => (
              <Grid size={{ xs: 12, md: 6 }} key={request.id}>
                <Card elevation={2}>
                  <CardContent>
                    <Box sx={{ mb: 2 }}>
                      <Chip
                        label={request.manager_review_status.toUpperCase()}
                        color={
                          request.manager_review_status === 'pending'
                            ? 'warning'
                            : request.manager_review_status === 'approved'
                              ? 'success'
                              : 'error'
                        }
                        size="small"
                      />
                    </Box>

                    <Typography variant="h6" gutterBottom>
                      Trade Request
                    </Typography>

                    <Paper sx={{ p: 2, mb: 2, bgcolor: 'primary.50' }}>
                      <Typography variant="subtitle2" color="primary">
                        Shift A -{' '}
                        {request.requester.first_name +
                          ' ' +
                          request.requester.last_name}
                      </Typography>
                      <Typography variant="body2">
                        {formatDate(request.posted_shift?.time_start)} •{' '}
                        {formatTime(request.posted_shift?.time_start)} -{' '}
                        {formatTime(request.posted_shift?.time_end)}
                      </Typography>
                      <Typography variant="body2">
                        {request.posted_shift?.role_tag} •{' '}
                        {request.posted_shift?.location}
                      </Typography>
                    </Paper>

                    <Box sx={{ textAlign: 'center', my: 1 }}>
                      <Typography variant="h6">⇄</Typography>
                    </Box>

                    <Paper sx={{ p: 2, mb: 2, bgcolor: 'secondary.50' }}>
                      <Typography variant="subtitle2" color="secondary">
                        Shift B -{' '}
                        {request.owner.first_name +
                          ' ' +
                          request.owner.last_name}
                      </Typography>
                      <Typography variant="body2">
                        {formatDate(request.offered_shift?.time_start)} •{' '}
                        {formatTime(request.offered_shift?.time_start)} -{' '}
                        {formatTime(request.offered_shift?.time_end)}
                      </Typography>
                      <Typography variant="body2">
                        {request.offered_shift?.role_tag} •{' '}
                        {request.offered_shift?.location}
                      </Typography>
                    </Paper>

                    {request.notes && (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          Notes: {request.notes}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>

                  <CardActions>
                    {request.manager_review_status === 'pending' && (
                      <>
                        <Button
                          size="small"
                          color="success"
                          onClick={() => openDialog(request, 'approve')}
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => openDialog(request, 'reject')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            ))
          )}
        </Grid>

        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
          <DialogTitle>
            {dialogType === 'approve' ? 'Approve Trade' : 'Reject Trade'}
          </DialogTitle>
          <DialogContent>
            {dialogType === 'reject' && (
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Reason for Rejection"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                sx={{ mt: 2 }}
              />
            )}
            {dialogType === 'approve' && (
              <Typography>
                Are you sure you want to approve this trade? The rosters will be
                automatically updated.
              </Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleManagerAction} variant="contained">
              Confirm
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    );
  }

  return (
    <Container sx={{ py: 6 }}>
      <Typography variant="h4" gutterBottom>
        Shift Trading
      </Typography>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {successMessage}
        </Alert>
      )}

      <Box sx={{ mb: 3 }}>
        <ToggleButtonGroup
          value={employeeView}
          exclusive
          onChange={(e, newView) => newView && setEmployeeView(newView)}
          aria-label="shift view"
        >
          <ToggleButton value="my-shifts">My Posted Shifts</ToggleButton>
          <ToggleButton value="available">Available Shifts</ToggleButton>
          <ToggleButton value="outgoing">My Outgoing Trades</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {employeeView === 'my-shifts' && (
        <>
          <Paper elevation={2} sx={{ p: 3, mb: 4 }}>
            <Typography variant="h6" gutterBottom>
              Post Shift for Trade
            </Typography>
            <Stack spacing={2}>
              <TextField
                select
                label="Select Your Shift"
                value={selectedShiftToPost}
                onChange={(e) => setSelectedShiftToPost(e.target.value)}
                fullWidth
                disabled={loadingInitial}
              >
                <MenuItem value="">
                  <em>Select a shift</em>
                </MenuItem>
                {shifts.map((shift) => (
                  <MenuItem key={shift.id} value={shift.id}>
                    <Box>
                      <Box
                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                      >
                        <Typography variant="body1">
                          {formatDate(shift.time_start)}
                        </Typography>
                        <Chip
                          label={shift.role_tag}
                          size="small"
                          color="primary"
                        />
                      </Box>
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary', mt: 0.5 }}
                      >
                        {formatTime(shift.time_start)} -{' '}
                        {formatTime(shift.time_end)} • {shift.location}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </TextField>
              <Button
                variant="contained"
                onClick={handlePostShift}
                disabled={loadingPost || !selectedShiftToPost}
                sx={{ alignSelf: 'flex-start' }}
              >
                {loadingPost ? 'Posting…' : 'Post for Trade'}
              </Button>
            </Stack>
          </Paper>

          <Typography variant="h6" gutterBottom>
            My Posted Shifts
          </Typography>
          {myPostedShifts.length === 0 ? (
            <Alert severity="info" sx={{ mb: 4 }}>
              You haven't posted any shifts for trade yet.
            </Alert>
          ) : (
            <Grid container spacing={2} sx={{ mb: 4 }}>
              {myPostedShifts.map((posted) => (
                <Grid size={{ xs: 12, md: 6 }} key={posted.shift_id}>
                  <Card>
                    <CardContent>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          mb: 1,
                        }}
                      >
                        <Chip
                          label={posted.shift.role_tag ?? 'Unknown'}
                          size="small"
                          color="primary"
                        />
                        <Chip
                          label={
                            posted.accepted_offer &&
                            posted.manager_reviewed_offer === null
                              ? 'Waiting for manager approval'
                              : posted.accepted_offer &&
                                  posted.manager_reviewed_offer &&
                                  posted.manager_reviewed_offer !== 'pending'
                                ? posted.manager_reviewed_offer
                                    .charAt(0)
                                    .toUpperCase() +
                                  posted.manager_reviewed_offer.slice(1)
                                : posted.accepted_offer &&
                                    posted.manager_reviewed_offer === 'pending'
                                  ? 'Pending manager review'
                                  : `${posted.offers?.length ?? 0} Offers`
                          }
                          size="small"
                          color={
                            posted.accepted_offer &&
                            (posted.manager_reviewed_offer === null ||
                              posted.manager_reviewed_offer === 'pending')
                              ? 'warning'
                              : posted.accepted_offer &&
                                  posted.manager_reviewed_offer === 'approved'
                                ? 'success'
                                : posted.accepted_offer &&
                                    posted.manager_reviewed_offer === 'rejected'
                                  ? 'error'
                                  : posted.offers?.length
                                    ? 'success'
                                    : 'default'
                          }
                        />
                      </Box>
                      <Typography variant="body1" fontWeight="bold">
                        {formatDate(posted.shift?.time_start)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {formatTime(posted.shift?.time_start)} -{' '}
                        {formatTime(posted.shift?.time_end)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {posted.shift?.location}
                      </Typography>

                      {posted.offers && posted.offers.length > 0 && (
                        <Box sx={{ mt: 2 }}>
                          <Typography variant="subtitle2" gutterBottom>
                            Trade Offers:
                          </Typography>
                          {posted.offers.map((offer) => (
                            <Paper
                              key={offer.offer_id}
                              sx={{ p: 1.5, mb: 1, bgcolor: 'grey.50' }}
                            >
                              <Typography variant="body2" fontWeight="bold">
                                From:{' '}
                                {offer.offering_employee.first_name +
                                  ' ' +
                                  offer.offering_employee.last_name}
                              </Typography>
                              <Typography variant="body2">
                                {formatDate(offer.offered_shift?.time_start)} •{' '}
                                {formatTime(offer.offered_shift?.time_start)} -{' '}
                                {formatTime(offer.offered_shift?.time_end)}
                              </Typography>
                              <Typography variant="body2">
                                {offer.offered_shift?.role_tag} •{' '}
                                {offer.offered_shift?.location}
                              </Typography>
                              {offer.notes && (
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  Notes: {offer.notes}
                                </Typography>
                              )}
                              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                                <Button
                                  size="small"
                                  variant="contained"
                                  color="success"
                                  onClick={() =>
                                    handleRespondToOffer(
                                      offer.offer_id,
                                      'accepted',
                                    )
                                  }
                                >
                                  Accept
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  onClick={() =>
                                    handleRespondToOffer(
                                      offer.offer_id,
                                      'rejected',
                                    )
                                  }
                                >
                                  Reject
                                </Button>
                              </Stack>
                            </Paper>
                          ))}
                        </Box>
                      )}
                    </CardContent>
                    <CardActions>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => handleCancelPost(posted.shift_id)}
                      >
                        Cancel Post
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      {employeeView === 'available' && (
        <Paper elevation={2} sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Available Shifts for Trade
          </Typography>

          {availableShifts.length === 0 ? (
            <Alert severity="info">
              No shifts available for trade at the moment.
            </Alert>
          ) : (
            <Stack spacing={2}>
              <TextField
                select
                label="Select Available Shift"
                value={selectedAvailableShift}
                onChange={(e) => setSelectedAvailableShift(e.target.value)}
                fullWidth
              >
                <MenuItem value="">
                  <em>Select a shift</em>
                </MenuItem>
                {availableShifts.map((posted) => (
                  <MenuItem key={posted.id} value={posted.id}>
                    <Box sx={{ width: '100%' }}>
                      <Box
                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                      >
                        <Typography variant="body1">
                          {formatDate(posted.time_start)}
                        </Typography>
                        <Chip
                          label={posted.role_tag ?? 'Unknown'}
                          size="small"
                          color="secondary"
                        />
                      </Box>
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary', mt: 0.5 }}
                      >
                        {formatTime(posted.time_start)} -{' '}
                        {formatTime(posted.time_end)} • {posted.location}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: 'text.disabled' }}
                      >
                        Posted by:{' '}
                        {posted.employee?.first_name +
                          ' ' +
                          posted.employee?.last_name}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Your Shift to Offer"
                value={selectedShiftForSwap}
                onChange={(e) => setSelectedShiftForSwap(e.target.value)}
                fullWidth
                disabled={!selectedAvailableShift}
              >
                <MenuItem value="">
                  <em>Select one of your shifts</em>
                </MenuItem>
                {shiftsForTrade.map((shift) => (
                  <MenuItem key={shift.id} value={shift.id}>
                    <Box>
                      <Box
                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                      >
                        <Typography variant="body1">
                          {formatDate(shift.time_start)}
                        </Typography>
                        <Chip label={shift.role_tag} size="small" />
                      </Box>
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary', mt: 0.5 }}
                      >
                        {formatTime(shift.time_start)} -{' '}
                        {formatTime(shift.time_end)} • {shift.location}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="Notes (Optional)"
                multiline
                rows={2}
                value={tradeNotes}
                onChange={(e) => setTradeNotes(e.target.value)}
                fullWidth
                disabled={!selectedAvailableShift}
                placeholder="Add any notes about this trade..."
              />

              <Button
                variant="contained"
                onClick={handleOfferTrade}
                disabled={
                  loadingTrade ||
                  !selectedAvailableShift ||
                  !selectedShiftForSwap
                }
                sx={{ alignSelf: 'flex-start' }}
              >
                {loadingTrade ? 'Submitting…' : 'Offer Trade'}
              </Button>
            </Stack>
          )}
        </Paper>
      )}

      {employeeView === 'outgoing' && (
        <>
          <Typography variant="h6" gutterBottom>
            My Outgoing Trade Requests
          </Typography>
          {myOutgoingTrades.length === 0 ? (
            <Alert severity="info">
              You haven't made any trade offers yet.
            </Alert>
          ) : (
            <Grid container spacing={2}>
              {myOutgoingTrades.map((trade) => (
                <Grid size={{ xs: 12, md: 6 }} key={trade.id}>
                  <Card>
                    <CardContent>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          mb: 2,
                        }}
                      >
                        <Typography variant="subtitle2" color="text.secondary">
                          Trade Request #{trade.id}
                        </Typography>
                        <Chip
                          label={
                            trade.owner_review_status === 'pending'
                              ? 'Pending Owner Review'
                              : trade.owner_review_status === 'rejected'
                                ? 'Rejected by Owner'
                                : trade.manager_review_status === 'pending'
                                  ? 'Waiting for Manager Approval'
                                  : trade.manager_review_status === 'approved'
                                    ? 'Approved'
                                    : trade.manager_review_status === 'rejected'
                                      ? 'Rejected by Manager'
                                      : trade.manager_review_status ===
                                          'cancelled'
                                        ? 'Cancelled'
                                        : 'Unknown'
                          }
                          size="small"
                          color={
                            trade.owner_review_status === 'pending'
                              ? 'default'
                              : trade.owner_review_status === 'rejected'
                                ? 'error'
                                : trade.manager_review_status === 'pending'
                                  ? 'warning'
                                  : trade.manager_review_status === 'approved'
                                    ? 'success'
                                    : 'error'
                          }
                        />
                      </Box>

                      <Paper sx={{ p: 2, mb: 2, bgcolor: 'primary.50' }}>
                        <Typography
                          variant="subtitle2"
                          color="primary"
                          gutterBottom
                        >
                          You're requesting:
                        </Typography>
                        <Chip
                          label={trade.posted_shift?.role_tag ?? 'Unknown'}
                          size="small"
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="body2">
                          {formatDate(trade.posted_shift?.time_start)} •{' '}
                          {formatTime(trade.posted_shift?.time_start)} -{' '}
                          {formatTime(trade.posted_shift?.time_end)}
                        </Typography>
                        <Typography variant="body2">
                          {trade.posted_shift?.location}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Posted by: {trade.owner?.first_name}{' '}
                          {trade.owner?.last_name}
                        </Typography>
                      </Paper>

                      <Box sx={{ textAlign: 'center', my: 1 }}>
                        <Typography variant="h6">⇄</Typography>
                      </Box>

                      <Paper sx={{ p: 2, mb: 2, bgcolor: 'secondary.50' }}>
                        <Typography
                          variant="subtitle2"
                          color="secondary"
                          gutterBottom
                        >
                          You're offering:
                        </Typography>
                        <Chip
                          label={trade.offered_shift?.role_tag ?? 'Unknown'}
                          size="small"
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="body2">
                          {formatDate(trade.offered_shift?.time_start)} •{' '}
                          {formatTime(trade.offered_shift?.time_start)} -{' '}
                          {formatTime(trade.offered_shift?.time_end)}
                        </Typography>
                        <Typography variant="body2">
                          {trade.offered_shift?.location}
                        </Typography>
                      </Paper>

                      {trade.notes && (
                        <Box sx={{ mt: 2 }}>
                          <Typography variant="caption" color="text.secondary">
                            Your notes: {trade.notes}
                          </Typography>
                        </Box>
                      )}

                      {trade.rejection_reason && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                          <Typography variant="caption">
                            <strong>Rejection reason:</strong>{' '}
                            {trade.rejection_reason}
                          </Typography>
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}
    </Container>
  );
}
