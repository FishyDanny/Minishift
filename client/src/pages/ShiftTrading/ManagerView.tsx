import { useState } from 'react';
import {
  Typography,
  Button,
  Box,
  Alert,
  Paper,
  Chip,
  Card,
  CardContent,
  CardActions,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import { AxiosError } from 'axios';
import { TradeRequest } from '@shared/types/shift.types';
import * as shiftService from '../../api/ShiftTrading.api';
import { colors } from '../../theme/colors';

interface ManagerViewProps {
  userId: string;
  tradeRequests: TradeRequest[];
  onRequestsUpdate: () => void;
  onSuccessMessage: (_message: string) => void;
}

export default function ManagerView({
  userId,
  tradeRequests,
  onRequestsUpdate,
  onSuccessMessage,
}: ManagerViewProps) {
  const [selectedRequest, setSelectedRequest] = useState<TradeRequest | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<'approve' | 'reject' | null>(
    null,
  );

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

      await shiftService.managerAction(
        userId,
        selectedRequest.id,
        dialogType,
        rejectReason,
      );

      onSuccessMessage(
        `Trade request ${dialogType === 'approve' ? 'approved' : 'rejected'} successfully!`,
      );
      setDialogOpen(false);
      setRejectReason('');
      setSelectedRequest(null);
      setDialogType(null);
      onRequestsUpdate();
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to process request.');
    }
  };

  const getStatusColor = (status: string | null) => {
    if (status === 'pending' || status === null) return colors.warning;
    if (status === 'approved') return colors.success;
    return colors.error;
  };

  return (
    <>
      <Typography
        variant="h4"
        gutterBottom
        sx={{ color: colors.light.heading }}
      >
        Shift Trade Requests
      </Typography>

      <Grid container spacing={3}>
        {tradeRequests.length === 0 ? (
          <Grid size={{ xs: 12 }}>
            <Alert severity="info">No pending trade requests.</Alert>
          </Grid>
        ) : (
          tradeRequests.map((request) => (
            <Grid size={{ xs: 12, md: 6 }} key={request.id}>
              <Card elevation={2} sx={{ bgcolor: colors.light.surface }}>
                <CardContent>
                  <Box sx={{ mb: 2 }}>
                    <Chip
                      label={request.manager_review_status?.toUpperCase()}
                      sx={{
                        bgcolor: getStatusColor(request.manager_review_status),
                        color: '#FFFFFF',
                        fontWeight: 600,
                      }}
                      size="small"
                    />
                  </Box>

                  <Typography
                    variant="h6"
                    gutterBottom
                    sx={{ color: colors.light.heading }}
                  >
                    Trade Request
                  </Typography>

                  <Paper
                    sx={{
                      p: 2,
                      mb: 2,
                      bgcolor: `${colors.light.primary}15`,
                      border: `1px solid ${colors.light.primary}`,
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{ color: colors.light.primary, fontWeight: 600 }}
                    >
                      Shift A -{' '}
                      {request.requester.first_name +
                        ' ' +
                        request.requester.last_name}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.heading }}
                    >
                      {shiftService.formatDate(
                        request.posted_shift?.time_start,
                      )}{' '}
                      •{' '}
                      {shiftService.formatTime(
                        request.posted_shift?.time_start,
                      )}{' '}
                      -{' '}
                      {shiftService.formatTime(request.posted_shift?.time_end)}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      {request.posted_shift?.role_tag} •{' '}
                      {request.posted_shift?.location}
                    </Typography>
                  </Paper>

                  <Box sx={{ textAlign: 'center', my: 1 }}>
                    <Typography
                      variant="h6"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      ⇄
                    </Typography>
                  </Box>

                  <Paper
                    sx={{
                      p: 2,
                      mb: 2,
                      bgcolor: colors.light.background,
                      border: `1px solid ${colors.light.divider}`,
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{
                        color: colors.light.secondaryText,
                        fontWeight: 600,
                      }}
                    >
                      Shift B -{' '}
                      {request.owner.first_name + ' ' + request.owner.last_name}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.heading }}
                    >
                      {shiftService.formatDate(
                        request.offered_shift?.time_start,
                      )}{' '}
                      •{' '}
                      {shiftService.formatTime(
                        request.offered_shift?.time_start,
                      )}{' '}
                      -{' '}
                      {shiftService.formatTime(request.offered_shift?.time_end)}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      {request.offered_shift?.role_tag} •{' '}
                      {request.offered_shift?.location}
                    </Typography>
                  </Paper>

                  {request.notes && (
                    <Box sx={{ mt: 2 }}>
                      <Typography
                        variant="caption"
                        sx={{ color: colors.light.secondaryText }}
                      >
                        Notes: {request.notes}
                      </Typography>
                    </Box>
                  )}
                </CardContent>

                <CardActions sx={{ px: 2, pb: 2 }}>
                  {request.manager_review_status === 'pending' && (
                    <>
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => openDialog(request, 'approve')}
                        sx={{
                          bgcolor: colors.success,
                          '&:hover': {
                            bgcolor: '#059669',
                          },
                        }}
                      >
                        Approve
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => openDialog(request, 'reject')}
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
                    </>
                  )}
                </CardActions>
              </Card>
            </Grid>
          ))
        )}
      </Grid>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        PaperProps={{
          sx: {
            bgcolor: colors.light.surface,
          },
        }}
      >
        <DialogTitle sx={{ color: colors.light.heading }}>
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
              sx={{
                mt: 2,
                '& .MuiOutlinedInput-root': {
                  '&:hover fieldset': {
                    borderColor: colors.light.primary,
                  },
                },
              }}
            />
          )}
          {dialogType === 'approve' && (
            <Typography sx={{ color: colors.light.heading }}>
              Are you sure you want to approve this trade? The rosters will be
              automatically updated.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDialogOpen(false)}
            sx={{ color: colors.light.secondaryText }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleManagerAction}
            variant="contained"
            sx={{
              bgcolor: colors.light.primary,
              '&:hover': {
                bgcolor: colors.light.primaryHover,
              },
            }}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
