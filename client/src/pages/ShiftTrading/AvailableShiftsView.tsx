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
} from '@mui/material';
import { AxiosError } from 'axios';
import { Shift } from '@shared/types/shift.types';
import * as shiftService from '../../api/ShiftTrading.api';
import { colors } from '../../theme/colors';

interface AvailableShiftsViewProps {
  userId: string;
  availableShifts: Shift[];
  shiftsForTrade: Shift[];
  onShiftsUpdate: () => void;
  onSuccessMessage: (_message: string) => void;
}

export default function AvailableShiftsView({
  userId,
  availableShifts,
  shiftsForTrade,
  onShiftsUpdate,
  onSuccessMessage,
}: AvailableShiftsViewProps) {
  const [selectedAvailableShift, setSelectedAvailableShift] =
    useState<string>('');
  const [selectedShiftForSwap, setSelectedShiftForSwap] = useState<string>('');
  const [tradeNotes, setTradeNotes] = useState<string>('');
  const [loadingTrade, setLoadingTrade] = useState(false);

  const handleOfferTrade = async () => {
    if (!selectedAvailableShift || !selectedShiftForSwap) {
      alert('Please select both shifts for the trade.');
      return;
    }
    setLoadingTrade(true);
    try {
      const data = await shiftService.offerTrade(
        userId,
        selectedAvailableShift,
        selectedShiftForSwap,
        tradeNotes,
      );

      onSuccessMessage('Trade offer submitted successfully!');
      setSelectedAvailableShift('');
      setSelectedShiftForSwap('');
      setTradeNotes('');
      onShiftsUpdate();
    } catch (err) {
      const error = err as AxiosError<{
        error?: string;
        message?: string;
        warnings?: string[];
      }>;

      const warnings = error?.response?.data?.warnings;
      if (warnings && warnings.length > 0) {
        alert(
          `Trade blocked due to compliance violations:\n${warnings.join('\n')}`,
        );
      } else {
        alert(
          error?.response?.data?.message ??
            error?.response?.data?.error ??
            'Failed to submit trade offer.',
        );
      }
    } finally {
      setLoadingTrade(false);
    }
  };

  return (
    <Paper
      elevation={2}
      sx={{
        p: 3,
        bgcolor: colors.light.surface,
        borderRadius: 2,
      }}
    >
      <Typography
        variant="h6"
        gutterBottom
        sx={{ color: colors.light.heading }}
      >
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
            {availableShifts.map((posted) => (
              <MenuItem key={posted.id} value={posted.id}>
                <Box sx={{ width: '100%' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography
                      variant="body1"
                      sx={{ color: colors.light.heading }}
                    >
                      {shiftService.formatDate(posted.time_start)}
                    </Typography>
                    <Chip
                      label={posted.role_tag ?? 'Unknown'}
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
                    {shiftService.formatTime(posted.time_start)} -{' '}
                    {shiftService.formatTime(posted.time_end)} •{' '}
                    {posted.location}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: colors.light.secondaryText }}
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
            sx={{
              '& .MuiOutlinedInput-root': {
                '&:hover fieldset': {
                  borderColor: colors.light.primary,
                },
              },
            }}
          >
            <MenuItem value="">
              <em>Select one of your shifts</em>
            </MenuItem>
            {shiftsForTrade.map((shift) => (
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

          <TextField
            label="Notes (Optional)"
            multiline
            rows={2}
            value={tradeNotes}
            onChange={(e) => setTradeNotes(e.target.value)}
            fullWidth
            disabled={!selectedAvailableShift}
            placeholder="Add any notes about this trade..."
            sx={{
              '& .MuiOutlinedInput-root': {
                '&:hover fieldset': {
                  borderColor: colors.light.primary,
                },
              },
            }}
          />

          <Button
            variant="contained"
            onClick={handleOfferTrade}
            disabled={
              loadingTrade || !selectedAvailableShift || !selectedShiftForSwap
            }
            sx={{
              alignSelf: 'flex-start',
              bgcolor: colors.light.primary,
              '&:hover': {
                bgcolor: colors.light.primaryHover,
              },
            }}
          >
            {loadingTrade ? 'Submitting…' : 'Offer Trade'}
          </Button>
        </Stack>
      )}
    </Paper>
  );
}
