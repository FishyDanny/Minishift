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
  Typography,
} from '@mui/material';

import { colors } from '../../theme/colors';
import {
  AvailabilityEntry,
  RepeatOptions,
  DefaultWorkTimes,
  DayOptions,
} from '@shared/types/availability.types';
import {
  endOfDay,
  formatDateForInput,
  parseDateFromInput,
  startOfDay,
  doesOverlap,
  checkPast,
} from 'src/utils/dateUtils';
import {
  buildAvailabilities,
  validateAvailability,
} from 'src/utils/availabilityUtils';

interface AvailabilityModalProps {
  open: boolean;
  onClose: () => void;
  date: Date | null;
  availability?: AvailabilityEntry | null;
  availabilities?: AvailabilityEntry[];
  onSave: (_availability: AvailabilityEntry) => void;
  onDelete?: (_id: string) => void;
}

const AvailabilityModal: React.FC<AvailabilityModalProps> = ({
  open,
  onClose,
  date,
  availability,
  availabilities,
  onSave,
  onDelete,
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
  const [multiDay, setMultiDay] = useState(false);

  // set initial form state when modal opens/when you click on a specific date
  useEffect(() => {
    if (open) {
      if (availability) {
        setStartDate(availability.date_start);
        setEndDate(availability.date_end);
        setStartTime(availability.time_start);
        setEndTime(availability.time_end);
        setFullDay(availability.full_day);
        setRepeat(availability.repeat || RepeatOptions.None);
        setRepeatEnd(availability.repeatEnd || null);
        setMultiDay(
          availability.date_start.toDateString() !==
            availability.date_end.toDateString(),
        );
      } else if (date) {
        setStartDate(date);
        setEndDate(date);
        setRepeat(RepeatOptions.None);
        setRepeatEnd(null);
        setMultiDay(false);
        setStartTime(DefaultWorkTimes.start);
        setEndTime(DefaultWorkTimes.end);
      } else {
        setStartDate(null);
        setEndDate(null);
        setRepeat(RepeatOptions.None);
        setRepeatEnd(null);
        setMultiDay(false);
        setStartTime(DefaultWorkTimes.start);
        setEndTime(DefaultWorkTimes.end);
      }
    }
  }, [open, availability, date]);

  useEffect(() => {
    setError('');
  }, [startDate, endDate, startTime, endTime, fullDay, repeatEnd]);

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

  // ensures that when you select single day, the start and end dates are synced
  useEffect(() => {
    if (!multiDay && startDate) {
      setEndDate(startDate);
    }
  }, [startDate, multiDay]);

  const handleMultiDayChange = (checked: boolean) => {
    setMultiDay(checked);
    if (!checked && startDate) {
      setEndDate(startDate);
    }
  };

  const handleSave = () => {
    const errorMessage = validateAvailability(
      startDate,
      endDate,
      startTime,
      endTime,
      fullDay,
      repeatEnd,
    );

    if (errorMessage) {
      setError(errorMessage);
      setShowError(true);
      return;
    }

    const allAvailabilities = buildAvailabilities(
      startDate!,
      endDate!,
      startTime,
      endTime,
      fullDay,
      repeat,
      repeatEnd,
      new Date(),
      'temp user',
      // change created_by and parent id
      null,
    );

    if (
      availabilities &&
      allAvailabilities.some((entry) =>
        availabilities.some((a) => doesOverlap(a, entry)),
      )
    ) {
      setError(
        'One or more repeated availabilities overlap with existing ones',
      );
      setShowError(true);
      return;
    }

    allAvailabilities.forEach((entry) => onSave(entry));
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle sx={styles.dialog}>
        {availability ? 'Edit Availability' : 'New Availability'}
      </DialogTitle>

      <DialogContent sx={styles.dialog}>
        <Stack spacing={2}>
          <Stack sx={styles.rowStack}>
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
            <FormControlLabel
              control={
                <Switch
                  checked={multiDay}
                  onChange={(e) => handleMultiDayChange(e.target.checked)}
                  sx={styles.switch}
                />
              }
              label={multiDay ? DayOptions.multi : DayOptions.single}
            />
          </Stack>

          {date &&
            availabilities &&
            (() => {
              const dayAvailabilities = availabilities.filter(
                (a) =>
                  startOfDay(a.date_start) <= date &&
                  endOfDay(a.date_end) >= date,
              );

              if (dayAvailabilities.length === 0) return null;

              return (
                <Stack sx={styles.currentAvail}>
                  <Typography>Current Availabilities:</Typography>
                  <Stack sx={styles.currentTimes}>
                    {dayAvailabilities.map((a) => (
                      <Stack key={a.id} sx={styles.rowStack}>
                        <Typography>
                          {a.full_day
                            ? 'Full Day'
                            : `${a.time_start} - ${a.time_end}`}
                        </Typography>
                        {a?.date_end && !checkPast(a.date_end) && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => {
                              if (!onDelete) return;

                              onDelete(a.id);
                            }}
                          >
                            Delete
                          </Button>
                        )}
                      </Stack>
                    ))}
                  </Stack>
                </Stack>
              );
            })()}
          <Stack sx={styles.rowStack}>
            <TextField
              label="Start Date"
              type="date"
              value={formatDateForInput(startDate)}
              onChange={(e) => setStartDate(parseDateFromInput(e.target.value))}
              fullWidth
              sx={styles.input}
              InputLabelProps={{
                shrink: true,
              }}
            />
            <TextField
              label="End Date"
              type="date"
              value={formatDateForInput(endDate)}
              onChange={(e) => setEndDate(parseDateFromInput(e.target.value))}
              fullWidth
              sx={styles.input}
              InputLabelProps={{
                shrink: true,
              }}
              disabled={!multiDay}
            />
          </Stack>

          {!fullDay && (
            <Stack sx={styles.rowStack}>
              <TextField
                label="Start Time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                fullWidth
                sx={styles.input}
                InputLabelProps={{
                  shrink: true,
                }}
              />
              <TextField
                label="End Time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                fullWidth
                sx={styles.input}
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Stack>
          )}

          <FormControl fullWidth sx={styles.formControl}>
            <InputLabel shrink>Repeat</InputLabel>
            <Select
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as RepeatOptions)}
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
              value={formatDateForInput(repeatEnd)}
              onChange={(e) => setRepeatEnd(parseDateFromInput(e.target.value))}
              sx={styles.input}
              InputLabelProps={{
                shrink: true,
              }}
            />
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={styles.dialog}>
        <Button onClick={onClose} sx={{ color: colors.light.primary }}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          sx={{ bgcolor: colors.light.primary }}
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
const baseInput = {
  '& .MuiInputLabel-root': { color: colors.light.secondaryText },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: colors.light.divider },
  '&:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: colors.light.primary,
  },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: colors.light.primary,
  },
};

const styles = {
  dialog: {
    bgcolor: colors.light.surface,
    color: colors.light.heading,
  },
  switch: {
    '& .MuiSwitch-switchBase.Mui-checked': {
      color: colors.light.primary,
    },
    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
      bgcolor: colors.light.primary,
    },
  },
  input: {
    ...baseInput,
    '& .MuiOutlinedInput-input': { color: colors.light.heading },
  },
  formControl: {
    ...baseInput,
    '& .MuiSelect-select': { color: colors.light.heading },
  },
  currentAvail: {
    display: 'flex',
    flexDirection: 'row',
  },
  currentTimes: {
    color: colors.light.primary,
    display: 'flex',
    flexDirection: 'column',
    ml: 3,
  },
  rowStack: {
    display: 'flex',
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
  },
};
