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
  Box,
  Tooltip,
} from '@mui/material';
import { InfoOutlined } from '@mui/icons-material';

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
  checkPast,
  getTime,
  getDate,
  combineDateAndTime,
  shiftDateForRepeat,
} from 'src/utils/dateUtils';
import { getUser } from '../../utils/sessionUtils';

import {
  createAvailability,
  NewAvailability,
  updateAvailability,
} from 'src/api/availability.api';
import {
  getInitialAvailabilityState,
  handleFullDayToggle,
  handleMultiDayToggle,
} from 'src/utils/availabilityUtils';
import DeleteAvailabilityButton from './DeleteAvailabilityButton';

interface AvailabilityModalProps {
  open: boolean;
  onClose: () => void;
  date: Date | null;
  availability?: AvailabilityEntry | null;
  availabilities?: AvailabilityEntry[];
  onSave: (_availability: AvailabilityEntry | AvailabilityEntry[]) => void;
  onDelete?: (_id: string, deleteAll: boolean) => Promise<void>;
  onEdit?: (_availability: AvailabilityEntry) => void;
}

const AvailabilityModal: React.FC<AvailabilityModalProps> = ({
  open,
  onClose,
  date,
  availability,
  availabilities,
  onSave,
  onDelete,
  onEdit,
}) => {
  const [fullDay, setFullDay] = useState(false);
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  const [startDate, setStartDate] = useState<Date | null>(date);
  const [endDate, setEndDate] = useState<Date | null>(date);
  const [repeat, setRepeat] = useState<RepeatOptions>(RepeatOptions.None);
  const [repeatEnd, setRepeatEnd] = useState<Date | null>(null);
  const [error, setError] = useState('');
  const [showError, setShowError] = useState(false);
  const [multiDay, setMultiDay] = useState(false);
  const [startDateStr, setStartDateStr] = useState(
    startDate ? formatDateForInput(startDate) : '',
  );
  const [endDateStr, setEndDateStr] = useState(
    endDate ? formatDateForInput(endDate) : '',
  );
  const [repeatEndString, setRepeatEndString] = useState(
    repeatEnd ? formatDateForInput(repeatEnd) : '',
  );
  const [showShiftToast, setShowShiftToast] = useState(false);
  const [shiftMessage, setShiftMessage] = useState('');

  const user = getUser();
  if (!user) throw new Error('User not found');
  const isEditMode = !!availability?.id;

  // set initial state
  useEffect(() => {
    if (!open) return;
    const state = getInitialAvailabilityState(date, availability);

    setStartDate(state.startDate);
    setEndDate(state.endDate);
    setStartTime(state.startTime);
    setEndTime(state.endTime);
    setFullDay(state.fullDay);
    setRepeat(state.repeat);
    setRepeatEnd(state.repeatEnd);
    setMultiDay(state.multiDay);
  }, [open, availability, date]);

  useEffect(() => {
    setError('');
  }, [startDate, endDate, startTime, endTime, fullDay, repeatEnd]);

  useEffect(() => {
    setStartDateStr(startDate ? formatDateForInput(startDate) : '');
  }, [startDate]);

  useEffect(() => {
    setEndDateStr(endDate ? formatDateForInput(endDate) : '');
  }, [endDate]);

  useEffect(() => {
    setRepeatEndString(repeatEnd ? formatDateForInput(repeatEnd) : '');
  }, [repeatEnd]);

  useEffect(() => {
    if (!multiDay && startDate) {
      setEndDate(startDate);
    }
  }, [startDate, multiDay]);

  useEffect(() => {
    if (!startDate) return;
    const { newDate, message } = shiftDateForRepeat(startDate, repeat);
    if (newDate.getTime() !== startDate.getTime()) {
      setStartDate(newDate);
      setShiftMessage(message!);
      setShowShiftToast(true);
    }
  }, [repeat, startDate]);

  const handleFullDayChange = (checked: boolean) => {
    setFullDay(checked);
    handleFullDayToggle(checked, setStartTime, setEndTime);
  };

  const handleMultiDayChange = (checked: boolean) => {
    setMultiDay(checked);
    handleMultiDayToggle(checked, startDate, setEndDate);
  };

  const handleSave = async () => {
    if (!startDate || !endDate) {
      setError('Please select start and end dates');
      setShowError(true);
      return;
    }
    if (!user?.id) {
      setError('No user found');
      setShowError(true);
      return;
    }

    if (!user?.company_id) {
      setError('No company found for user');
      setShowError(true);
      return;
    }

    const payload: NewAvailability = {
      start: combineDateAndTime(formatDateForInput(startDate), startTime),
      end: combineDateAndTime(formatDateForInput(endDate), endTime),
      full_day: fullDay,
      repeat,
      repeat_end:
        repeat !== RepeatOptions.None && repeatEnd
          ? combineDateAndTime(
              formatDateForInput(repeatEnd),
              DefaultWorkTimes.dayEnd,
            )
          : undefined,
      parent_id: availability?.parent_id,
    };

    try {
      let saved: AvailabilityEntry | AvailabilityEntry[];

      if (isEditMode) {
        saved = await updateAvailability({ ...payload, id: availability!.id });
        onSave(saved);
      } else {
        saved = await createAvailability(payload);
        onSave(saved);
      }

      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred');
      }
      setShowError(true);
    }
  };

  return (
    <div>
      <Dialog open={open} onClose={onClose}>
        <DialogTitle sx={styles.dialog}>
          {isEditMode ? 'Edit Availability' : 'New Availability'}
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
                const dayAvailabilities = availabilities.filter((a) => {
                  if (!date) return false;

                  const start = new Date(getDate(a.start));
                  const end = new Date(getDate(a.end));

                  return startOfDay(start) <= date && endOfDay(end) >= date;
                });

                if (dayAvailabilities.length === 0) return null;

                return (
                  <Stack sx={styles.currentAvail}>
                    <Typography>Current Availabilities:</Typography>
                    <Stack sx={styles.currentTimes}>
                      {dayAvailabilities.map((a) => {
                        return (
                          <Stack key={a.id} sx={styles.rowStack}>
                            <Box sx={styles.currAvailPill}>
                              {a.full_day
                                ? 'Full Day'
                                : `${new Date(
                                    getDate(a.start),
                                  ).toLocaleDateString('en-AU', {
                                    day: '2-digit',
                                    month: 'short',
                                  })} ${getTime(a.start)} - ${new Date(
                                    getDate(a.end),
                                  ).toLocaleDateString('en-AU', {
                                    day: '2-digit',
                                    month: 'short',
                                  })} ${getTime(a.end)}`}
                            </Box>

                            {!checkPast(new Date(a.end)) && (
                              <>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() => {
                                    if (!onEdit) return;
                                    onEdit(a);
                                  }}
                                >
                                  Edit
                                </Button>

                                {onDelete && (
                                  <DeleteAvailabilityButton
                                    availabilityId={a.id}
                                    isParent={
                                      a.repeat !== RepeatOptions.None &&
                                      !a.parent_id
                                    }
                                    onDelete={async (id, deleteAll) => {
                                      if (!onDelete) return;
                                      await onDelete(id, deleteAll);
                                    }}
                                  />
                                )}
                              </>
                            )}
                          </Stack>
                        );
                      })}
                    </Stack>
                  </Stack>
                );
              })()}
            <Stack sx={styles.rowStack}>
              <TextField
                label="Start Date"
                type="date"
                value={startDateStr}
                onChange={(e) => setStartDateStr(e.target.value)}
                onBlur={() => {
                  const parsed = parseDateFromInput(startDateStr);
                  setStartDate(parsed);
                }}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                label="End Date"
                type="date"
                value={endDateStr}
                onChange={(e) => setEndDateStr(e.target.value)}
                onBlur={() => {
                  const parsed = parseDateFromInput(endDateStr);
                  setEndDate(parsed);
                }}
                fullWidth
                sx={styles.input}
                InputLabelProps={{ shrink: true }}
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
                {Object.values(RepeatOptions).map((option) => {
                  return (
                    <MenuItem key={option} value={option}>
                      {option}
                      {(option === RepeatOptions.Weekday ||
                        option === RepeatOptions.Weekend) && (
                        <Tooltip
                          title={
                            option === RepeatOptions.Weekday
                              ? 'Repeats on weekdays only'
                              : 'Repeats on weekends only'
                          }
                          placement="right"
                        >
                          <InfoOutlined fontSize="small" sx={{ ml: 0.5 }} />
                        </Tooltip>
                      )}
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>

            {repeat !== RepeatOptions.None && (
              <TextField
                label="Repeat End Date"
                type="date"
                value={repeatEndString}
                onChange={(e) => setRepeatEndString(e.target.value)}
                onBlur={() => {
                  const parsed = parseDateFromInput(repeatEndString);
                  setRepeatEnd(parsed);
                }}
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
        <Snackbar
          open={showShiftToast}
          autoHideDuration={4000}
          onClose={() => setShowShiftToast(false)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            severity="info"
            onClose={() => setShowShiftToast(false)}
            sx={{ width: '100%' }}
          >
            {shiftMessage}
          </Alert>
        </Snackbar>
      </Dialog>
    </div>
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
    flexDirection: 'col',
    gap: 1,
  },
  currentTimes: {
    color: colors.light.primary,
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
  },
  rowStack: {
    display: 'flex',
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
  },
  currAvailPill: {
    bgcolor: colors.success,
    color: colors.light.surface,
    px: 1.5,
    py: 0.5,
    borderRadius: '9999px',
    fontSize: '0.875rem',
    fontWeight: 550,
  },
};
