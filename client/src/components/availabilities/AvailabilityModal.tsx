import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  TextField,
  FormControlLabel,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  Switch,
  Snackbar,
  Alert,
} from '@mui/material';
import { colors } from '../../theme/colors';
import {
  AvailabilityEntry,
  RepeatOptions,
  DefaultWorkTimes,
  DayOptions,
} from '@shared/types/availability.types';

interface AvailabilityModalProps {
  open: boolean;
  onClose: () => void;
  date: Date | null;
  availability?: AvailabilityEntry | null;
  onSave: (availability: AvailabilityEntry) => void;
}

const AvailabilityModal: React.FC<AvailabilityModalProps> = ({
  open,
  onClose,
  date,
  availability,
  onSave,
}) => {
  const [fullDay, setFullDay] = useState(false);
  const [startTime, setStartTime] = useState<string>(DefaultWorkTimes.start);
  const [endTime, setEndTime] = useState<string>(DefaultWorkTimes.end);
  const [startDate, setStartDate] = useState<Date | null>(date);
  const [endDate, setEndDate] = useState<Date | null>(date);
  const [repeat, setRepeat] = useState<RepeatOptions>(RepeatOptions.None);
  const [repeatEnd, setRepeatEnd] = useState<Date | null>(null);
  const [error, setError] = useState('');
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (availability) {
      setFullDay(availability.full_day);
      setStartDate(availability.date_start);
      setEndDate(availability.date_end);
      setStartTime(availability.time_start);
      setEndTime(availability.time_end);
      setRepeat(availability.repeat);
      setRepeatEnd(
        availability.repeatEnd ? new Date(availability.repeatEnd) : null,
      );
    } else if (date) {
      setFullDay(false);
      setStartDate(date);
      setEndDate(date);
      setStartTime(DefaultWorkTimes.start);
      setEndTime(DefaultWorkTimes.end);
      setRepeat(RepeatOptions.None);
      setRepeatEnd(null);
    }
  }, [availability, date]);

  useEffect(() => {
    if (!open) {
      setFullDay(false);
      setStartTime(DefaultWorkTimes.start);
      setEndTime(DefaultWorkTimes.end);
      setStartDate(null);
      setEndDate(null);
      setRepeat(RepeatOptions.None);
      setRepeatEnd(null);
      setError('');
    }
  }, [open]);

  useEffect(() => {
    setError('');
  }, [startDate, endDate, startTime, endTime, fullDay]);

  const handleFullDayChange = (checked: boolean) => {
    setFullDay(checked);
    if (checked) {
      setStartTime(DefaultWorkTimes.dayStart);
      setEndTime(DefaultWorkTimes.dayEnd);
    } else {
      setStartTime(DefaultWorkTimes.start);
      setEndTime(DefaultWorkTimes.end);
    }
  };

  const handleSave = () => {
    if (!startDate || !endDate) {
      setError('Start date and end date are required');
      setShowError(true);
      return;
    }

    if (startDate > endDate) {
      setError('Start date must be before or equal to end date');
      setShowError(true);
      return;
    }

    if (
      !fullDay &&
      startDate.toDateString() === endDate.toDateString() &&
      startTime > endTime
    ) {
      setError('Start time must be before end time for the same day');
      setShowError(true);
      return;
    }

    setError('');
    setShowError(false);

    const newAvailability: AvailabilityEntry = {
      id: availability?.id || crypto.randomUUID(),
      date_start: startDate,
      date_end: endDate,
      time_start: startTime,
      time_end: endTime,
      full_day: fullDay,
      repeat,
      repeatEnd: repeatEnd || undefined,
    };

    onSave(newAvailability);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={styles.dialogTitle}>
        {availability ? 'Edit Availability' : 'New Availability'}
      </DialogTitle>

      <DialogContent sx={styles.dialogContent}>
        <Stack spacing={2} mt={1}>
          <FormControlLabel
            control={
              <Switch
                checked={fullDay}
                onChange={(e) => handleFullDayChange(e.target.checked)}
                sx={styles.switch}
              />
            }
            label={fullDay ? DayOptions.full : DayOptions.custom}
          />

          <Stack direction="row" spacing={1}>
            <TextField
              label="Start Date"
              type="date"
              value={startDate ? startDate.toISOString().substring(0, 10) : ''}
              onChange={(e) => setStartDate(new Date(e.target.value))}
              fullWidth
              sx={styles.Input}
              InputLabelProps={{
                shrink: true,
              }}
            />
            <TextField
              label="End Date"
              type="date"
              value={endDate ? endDate.toISOString().substring(0, 10) : ''}
              onChange={(e) => setEndDate(new Date(e.target.value))}
              fullWidth
              sx={styles.Input}
              InputLabelProps={{
                shrink: true,
              }}
            />
          </Stack>

          {!fullDay && (
            <Stack direction="row" spacing={1}>
              <TextField
                label="Start Time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                fullWidth
                sx={styles.Input}
              />
              <TextField
                label="End Time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                fullWidth
                sx={styles.Input}
              />
            </Stack>
          )}

          <FormControl fullWidth>
            <InputLabel sx={{ color: colors.dark.secondaryText }}>
              Repeat
            </InputLabel>
            <Select
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as RepeatOptions)}
              sx={{ color: colors.dark.heading }}
            >
              {Object.values(RepeatOptions).map((option) => (
                <MenuItem value={option}>{option}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {repeat !== RepeatOptions.None && (
            <TextField
              label="Repeat End Date"
              type="date"
              value={repeatEnd ? repeatEnd.toISOString().substring(0, 10) : ''}
              onChange={(e) => setRepeatEnd(new Date(e.target.value))}
              fullWidth
              sx={styles.Input}
            />
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={styles.dialogActions}>
        <Button onClick={onClose} sx={{ color: colors.dark.primary }}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          sx={{ bgcolor: colors.dark.primary }}
        >
          Save
        </Button>
      </DialogActions>
      <Snackbar
        open={showError}
        autoHideDuration={4000}
        onClose={() => setShowError(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="error" onClose={() => setShowError(false)}>
          {error}
        </Alert>
      </Snackbar>
    </Dialog>
  );
};

export default AvailabilityModal;

// stylesheet
const styles = {
  dialogTitle: {
    bgcolor: colors.dark.surface,
    color: colors.dark.heading,
  },
  dialogContent: {
    bgcolor: colors.dark.surface,
    color: colors.dark.heading,
  },
  dialogActions: {
    bgcolor: colors.dark.surface,
  },
  switch: {
    '& .MuiSwitch-switchBase.Mui-checked': {
      color: colors.dark.primary,
    },
    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
      bgcolor: colors.dark.primary,
    },
  },
  Input: {
    input: { color: colors.dark.heading },
  },
};
