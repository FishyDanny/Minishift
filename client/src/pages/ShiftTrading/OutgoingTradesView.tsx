import {
  Typography,
  Box,
  Alert,
  Paper,
  Chip,
  Card,
  CardContent,
  CardActions,
  Button,
  Grid,
} from '@mui/material';
import { AxiosError } from 'axios';
import { TradeRequest } from '@shared/types/shift.types';
import * as shiftService from '../../api/ShiftTrading.api';
import { colors } from '../../theme/colors';

interface OutgoingTradesViewProps {
  userId: string;
  myOutgoingTrades: TradeRequest[];
  onTradesUpdate: () => void;
  onSuccessMessage: (_message: string) => void;
}

export default function OutgoingTradesView({
  userId,
  myOutgoingTrades,
  onTradesUpdate,
  onSuccessMessage,
}: OutgoingTradesViewProps) {
  const getStatusColor = (trade: TradeRequest) => {
    if (trade.owner_review_status === 'pending') return colors.light.divider;
    if (trade.owner_review_status === 'rejected') return colors.error;
    if (trade.manager_review_status === 'pending') return colors.warning;
    if (trade.manager_review_status === 'approved') return colors.success;
    return colors.error;
  };

  const getStatusTextColor = (trade: TradeRequest) => {
    if (trade.owner_review_status === 'pending')
      return colors.light.secondaryText;
    return '#FFFFFF';
  };

  const handleCancelTrade = async (tradeRequestId: string) => {
    try {
      await shiftService.cancelTradeRequest(userId, tradeRequestId);
      onSuccessMessage('Trade request cancelled.');
      onTradesUpdate();
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      alert(error?.response?.data?.error ?? 'Failed to cancel trade request.');
    }
  };

  return (
    <>
      <Typography
        variant="h6"
        gutterBottom
        sx={{ color: colors.light.heading }}
      >
        My Outgoing Trade Requests
      </Typography>
      {myOutgoingTrades.length === 0 ? (
        <Alert severity="info">You haven't made any trade offers yet.</Alert>
      ) : (
        <Grid container spacing={2}>
          {myOutgoingTrades.map((trade) => (
            <Grid size={{ xs: 12, md: 6 }} key={trade.id}>
              <Card sx={{ bgcolor: colors.light.surface }}>
                <CardContent>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      mb: 2,
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{ color: colors.light.secondaryText }}
                    >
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
                                  : trade.manager_review_status === 'cancelled'
                                    ? 'Cancelled'
                                    : 'Unknown'
                      }
                      size="small"
                      sx={{
                        bgcolor: getStatusColor(trade),
                        color: getStatusTextColor(trade),
                      }}
                    />
                  </Box>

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
                      gutterBottom
                      sx={{ color: colors.light.primary, fontWeight: 600 }}
                    >
                      You're requesting:
                    </Typography>
                    <Chip
                      label={trade.posted_shift?.role_tag ?? 'Unknown'}
                      size="small"
                      sx={{
                        mb: 1,
                        bgcolor: colors.light.primary,
                        color: '#FFFFFF',
                      }}
                    />
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.heading }}
                    >
                      {shiftService.formatDate(trade.posted_shift?.time_start)}{' '}
                      •{' '}
                      {shiftService.formatTime(trade.posted_shift?.time_start)}{' '}
                      - {shiftService.formatTime(trade.posted_shift?.time_end)}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      {trade.posted_shift?.location}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      Posted by: {trade.owner?.first_name}{' '}
                      {trade.owner?.last_name}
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
                      gutterBottom
                      sx={{
                        color: colors.light.secondaryText,
                        fontWeight: 600,
                      }}
                    >
                      You're offering:
                    </Typography>
                    <Chip
                      label={trade.offered_shift?.role_tag ?? 'Unknown'}
                      size="small"
                      sx={{
                        mb: 1,
                        bgcolor: colors.light.secondaryText,
                        color: '#FFFFFF',
                      }}
                    />
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.heading }}
                    >
                      {shiftService.formatDate(trade.offered_shift?.time_start)}{' '}
                      •{' '}
                      {shiftService.formatTime(trade.offered_shift?.time_start)}{' '}
                      - {shiftService.formatTime(trade.offered_shift?.time_end)}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: colors.light.secondaryText }}
                    >
                      {trade.offered_shift?.location}
                    </Typography>
                  </Paper>

                  {trade.notes && (
                    <Box sx={{ mt: 2 }}>
                      <Typography
                        variant="caption"
                        sx={{ color: colors.light.secondaryText }}
                      >
                        Your notes: {trade.notes}
                      </Typography>
                    </Box>
                  )}

                  {trade.rejection_reason && (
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
                        {trade.rejection_reason}
                      </Typography>
                    </Alert>
                  )}
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    onClick={() => handleCancelTrade(trade.id)}
                    sx={{
                      color: colors.error,
                      '&:hover': {
                        bgcolor: 'rgba(239, 68, 68, 0.04)',
                      },
                    }}
                  >
                    {trade.manager_review_status === 'approved' ||
                    trade.manager_review_status === 'rejected' ||
                    trade.owner_review_status === 'rejected'
                      ? 'Close Trade Request'
                      : 'Cancel Trade Request'}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </>
  );
}
