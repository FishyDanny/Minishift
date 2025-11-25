import { useState } from 'react';
import {
  Typography,
  Button,
  Box,
  Stack,
  Alert,
  TextField,
  MenuItem,
  Paper,
  Chip,
  Card,
  CardContent,
  CardActions,
  Grid,
} from '@mui/material';
import { AxiosError } from 'axios';
import { Shift, MyPostedShift } from '@shared/types/shift.types';
import * as shiftService from '../../api/ShiftTrading.api';
import { colors } from '../../theme/colors';

interface PostedShiftsViewProps {
  userId: string;
  shifts: Shift[];
  myPostedShifts: MyPostedShift[];
  loadingInitial: boolean;
  onShiftsUpdate: () => void;
  onSuccessMessage: (_message: string) => void;
}

export default function PostedShiftsView({
  userId,
  shifts,
  myPostedShifts,
  loadingInitial,
  onShiftsUpdate,
  onSuccessMessage,
}: PostedShiftsViewProps) {
  const [selectedShiftToPost, setSelectedShiftToPost] = useState<string>('');
  const [loadingPost, setLoadingPost] = useState(false);

  const handlePostShift = async () => {
    if (!selectedShiftToPost) {
      alert('Please select a shift to post.');
      return;
    }
    setLoadingPost(true);
    try {
      await shiftService.postShift(userId, selectedShiftToPost);
      onSuccessMessage('Shift posted for trade successfully!');
      setSelectedShiftToPost('');
      onShiftsUpdate();
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to post shift.');
    } finally {
      setLoadingPost(false);
    }
  };

  const handleCancelPost = async (postedShiftId: string) => {
    try {
      await shiftService.cancelPost(userId, postedShiftId);
      onSuccessMessage('Trade post cancelled.');
      onShiftsUpdate();
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to cancel post.');
    }
  };

  const handleRespondToOffer = async (
    tradeRequestId: string,
    action: 'accepted' | 'rejected',
  ) => {
    try {
      await shiftService.respondToOffer(userId, tradeRequestId, action);
      onSuccessMessage(
        action === 'accepted'
          ? 'Trade offer accepted! Awaiting manager approval.'
          : 'Trade offer rejected.',
      );
      onShiftsUpdate();
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to respond to offer.');
    }
  };

  const getAcceptedOffer = (posted: MyPostedShift) => {
    return posted.offers?.find(
      (offer) => offer.owner_review_status === 'accepted',
    );
  };

  return (
    <>
      <Paper
        elevation={2}
        sx={{
          p: 3,
          mb: 4,
          bgcolor: colors.light.surface,
          borderRadius: 2,
        }}
      >
        <Typography
          variant="h6"
          gutterBottom
          sx={{ color: colors.light.heading }}
        >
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
            sx={{
              '& .MuiOutlinedInput-root': {
                '&:hover fieldset': {
                  borderColor: colors.light.primary,
                },
              },
            }}
          >
            <MenuItem value="">
              <em>Select a shift</em>
            </MenuItem>
            {shifts.map((shift) => (
              <MenuItem key={shift.id} value={shift.id}>
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography
                      variant="body1"
                      sx={{ color: colors.light.heading }}
                    >
                      {shiftService.formatDate(shift.time_start)}
                    </Typography>
                    <Chip
                      label={shift.role_tag}
                      size="small"
                      sx={{
                        bgcolor: colors.light.primary,
                        color: '#FFFFFF',
                      }}
                    />
                  </Box>
                  <Typography
                    variant="body2"
                    sx={{ color: colors.light.secondaryText, mt: 0.5 }}
                  >
                    {shiftService.formatTime(shift.time_start)} -{' '}
                    {shiftService.formatTime(shift.time_end)} • {shift.location}
                  </Typography>
                </Box>
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="contained"
            onClick={handlePostShift}
            disabled={loadingPost || !selectedShiftToPost}
            sx={{
              alignSelf: 'flex-start',
              bgcolor: colors.light.primary,
              '&:hover': {
                bgcolor: colors.light.primaryHover,
              },
            }}
          >
            {loadingPost ? 'Posting…' : 'Post for Trade'}
          </Button>
        </Stack>
      </Paper>

      <Typography
        variant="h6"
        gutterBottom
        sx={{ color: colors.light.heading }}
      >
        My Posted Shifts
      </Typography>
      {myPostedShifts.length === 0 ? (
        <Alert severity="info" sx={{ mb: 4 }}>
          You haven't posted any shifts for trade yet.
        </Alert>
      ) : (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {myPostedShifts.map((posted) => {
            const acceptedOffer = getAcceptedOffer(posted);

            return (
              <Grid size={{ xs: 12, md: 6 }} key={posted.shift_id}>
                <Card sx={{ bgcolor: colors.light.surface }}>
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
                        sx={{
                          bgcolor: colors.light.primary,
                          color: '#FFFFFF',
                        }}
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
                        sx={{
                          bgcolor:
                            posted.accepted_offer &&
                            (posted.manager_reviewed_offer === null ||
                              posted.manager_reviewed_offer === 'pending')
                              ? colors.warning
                              : posted.accepted_offer &&
                                  posted.manager_reviewed_offer === 'approved'
                                ? colors.success
                                : posted.accepted_offer &&
                                    posted.manager_reviewed_offer === 'rejected'
                                  ? colors.error
                                  : posted.offers?.length
                                    ? colors.success
                                    : colors.light.divider,
                          color:
                            posted.offers?.length || posted.accepted_offer
                              ? '#FFFFFF'
                              : colors.light.secondaryText,
                        }}
                      />
                    </Box>
                    <Typography
                      variant="body1"
                      fontWeight="bold"
                      sx={{ color: colors.light.heading }}
                    >
                      {shiftService.formatDate(posted.shift?.time_start)}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      {shiftService.formatTime(posted.shift?.time_start)} -{' '}
                      {shiftService.formatTime(posted.shift?.time_end)}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      {posted.shift?.location}
                    </Typography>

                    {/* Show accepted offer prominently */}
                    {acceptedOffer && (
                      <Paper
                        sx={{
                          p: 2,
                          mt: 2,
                          bgcolor:
                            acceptedOffer.manager_review_status === 'rejected'
                              ? `${colors.error}15`
                              : `${colors.success}15`,
                          border:
                            acceptedOffer.manager_review_status === 'rejected'
                              ? `2px solid ${colors.error}`
                              : `2px solid ${colors.success}`,
                        }}
                      >
                        <Typography
                          variant="subtitle2"
                          gutterBottom
                          sx={{
                            color:
                              acceptedOffer.manager_review_status === 'rejected'
                                ? colors.error
                                : colors.success,
                            fontWeight: 600,
                          }}
                        >
                          {acceptedOffer.manager_review_status === 'rejected'
                            ? '✗ Trade Offer Rejected by Manager'
                            : '✓ Accepted Trade Offer'}
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight="bold"
                          sx={{ color: colors.light.heading }}
                        >
                          From:{' '}
                          {acceptedOffer.offering_employee.first_name +
                            ' ' +
                            acceptedOffer.offering_employee.last_name}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ color: colors.light.secondaryText }}
                        >
                          {shiftService.formatDate(
                            acceptedOffer.offered_shift?.time_start,
                          )}{' '}
                          •{' '}
                          {shiftService.formatTime(
                            acceptedOffer.offered_shift?.time_start,
                          )}{' '}
                          -{' '}
                          {shiftService.formatTime(
                            acceptedOffer.offered_shift?.time_end,
                          )}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ color: colors.light.secondaryText }}
                        >
                          {acceptedOffer.offered_shift?.role_tag} •{' '}
                          {acceptedOffer.offered_shift?.location}
                        </Typography>
                        {acceptedOffer.notes && (
                          <Typography
                            variant="caption"
                            sx={{
                              color: colors.light.secondaryText,
                              mt: 1,
                              display: 'block',
                            }}
                          >
                            Notes: {acceptedOffer.notes}
                          </Typography>
                        )}

                        {/* Show rejection reason if offer was rejected */}
                        {acceptedOffer.manager_review_status === 'rejected' &&
                          acceptedOffer.rejection_reason && (
                            <Alert
                              severity="error"
                              sx={{
                                mt: 2,
                                bgcolor: `${colors.error}10`,
                                '& .MuiAlert-icon': {
                                  color: colors.error,
                                },
                              }}
                            >
                              <Typography
                                variant="caption"
                                sx={{ color: colors.light.heading }}
                              >
                                <strong>Rejection reason:</strong>{' '}
                                {acceptedOffer.rejection_reason}
                              </Typography>
                            </Alert>
                          )}
                      </Paper>
                    )}

                    {/* Show pending offers only if no offer has been accepted */}
                    {posted.offers &&
                      posted.offers.length > 0 &&
                      acceptedOffer?.manager_review_status !== 'approved' &&
                      posted.offers.filter(
                        (offer) => offer.manager_review_status === null,
                      ).length > 0 && (
                        <Box sx={{ mt: 2 }}>
                          <Typography
                            variant="subtitle2"
                            gutterBottom
                            sx={{ color: colors.light.heading }}
                          >
                            Trade Offers:
                          </Typography>
                          {posted.offers
                            .filter(
                              (offer) => offer.manager_review_status === null,
                            )
                            .map((offer) => (
                              <Paper
                                key={offer.offer_id}
                                sx={{
                                  p: 1.5,
                                  mb: 1,
                                  bgcolor: colors.light.background,
                                  border: `1px solid ${colors.light.divider}`,
                                }}
                              >
                                <Typography
                                  variant="body2"
                                  fontWeight="bold"
                                  sx={{ color: colors.light.heading }}
                                >
                                  From:{' '}
                                  {offer.offering_employee.first_name +
                                    ' ' +
                                    offer.offering_employee.last_name}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  sx={{ color: colors.light.secondaryText }}
                                >
                                  {shiftService.formatDate(
                                    offer.offered_shift?.time_start,
                                  )}{' '}
                                  •{' '}
                                  {shiftService.formatTime(
                                    offer.offered_shift?.time_start,
                                  )}{' '}
                                  -{' '}
                                  {shiftService.formatTime(
                                    offer.offered_shift?.time_end,
                                  )}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  sx={{ color: colors.light.secondaryText }}
                                >
                                  {offer.offered_shift?.role_tag} •{' '}
                                  {offer.offered_shift?.location}
                                </Typography>
                                {offer.notes && (
                                  <Typography
                                    variant="caption"
                                    sx={{ color: colors.light.secondaryText }}
                                  >
                                    Notes: {offer.notes}
                                  </Typography>
                                )}
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  sx={{ mt: 1 }}
                                >
                                  <Button
                                    size="small"
                                    variant="contained"
                                    onClick={() =>
                                      handleRespondToOffer(
                                        offer.offer_id,
                                        'accepted',
                                      )
                                    }
                                    sx={{
                                      bgcolor: colors.success,
                                      '&:hover': {
                                        bgcolor: '#059669',
                                      },
                                    }}
                                  >
                                    Accept
                                  </Button>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() =>
                                      handleRespondToOffer(
                                        offer.offer_id,
                                        'rejected',
                                      )
                                    }
                                    sx={{
                                      borderColor: colors.error,
                                      color: colors.error,
                                      '&:hover': {
                                        borderColor: colors.error,
                                        bgcolor: 'rgba(239, 68, 68, 0.04)',
                                      },
                                    }}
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
                      onClick={() => handleCancelPost(posted.shift_id)}
                      sx={{
                        color: colors.error,
                        '&:hover': {
                          bgcolor: 'rgba(239, 68, 68, 0.04)',
                        },
                      }}
                    >
                      Cancel Post
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </>
  );
}
