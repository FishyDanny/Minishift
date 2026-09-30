import { useCallback, useEffect, useState } from 'react';
import axios, { AxiosError } from 'axios';
import {
  Box,
  Card,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  IconButton,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Modal,
  Button,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import {
  AccessTime,
  LocationOn,
  Work,
  Person,
  Close,
} from '@mui/icons-material';

import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import CalendarHeader from './calendar/CalendarHeader';
import { ViewMode, Shift, ShiftStatus } from '@shared/types/shift.types';
import { isCurrentMonth, isToday, formatTime } from '../utils/dateUtils';
import { offerTrade } from '../api/ShiftTrading.api';
import { errorMessageFrom } from '../utils/errorMessage';
import { colors } from '../theme/colors';

const statusColors: Record<
  ShiftStatus,
  'default' | 'primary' | 'success' | 'error'
> = {
  scheduled: 'primary',
  active: 'default',
  completed: 'success',
  cancelled: 'error',
};

const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

interface TradeShiftModalProps {
  open: boolean;
  onClose: () => void;
  originalShift: Shift | null;
  onTradeSuccess: () => void;
  onNotification?: (_message: string, _severity: 'success' | 'error') => void;
}

export default function TradeShiftModal({
  open,
  onClose,
  originalShift,
  onTradeSuccess,
  onNotification,
}: TradeShiftModalProps) {
  const [postedShifts, setPostedShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Week);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedPostedShift, setSelectedPostedShift] = useState<Shift | null>(
    null,
  );
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tradeNotes, setTradeNotes] = useState('');
  const user = getUser();

  const fetchPostedShifts = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(
        `${BACKEND_URL}/shifts/available-shifts`,
        {
          headers: {
            'x-employee-id': user.id,
          },
        },
      );
      setPostedShifts(response.data.data || []);
    } catch (err: unknown) {
      const errorMessage = errorMessageFrom(
        err,
        'Failed to fetch posted shifts',
      );

      setError(errorMessage);
      setPostedShifts([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Refetch each time the modal is opened, not on every render.
  useEffect(() => {
    if (!open) return;
    setError(null);
    void fetchPostedShifts();
  }, [open, fetchPostedShifts]);

  const handleViewChange = (
    _: React.MouseEvent<HTMLElement>,
    newView: ViewMode | null,
  ) => {
    if (newView) setViewMode(newView);
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (viewMode === '1d') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    } else if (viewMode === '3d') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 3 : -3));
    } else if (viewMode === '7d') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    } else if (viewMode === '1m') {
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getDateRange = (): Date[] => {
    if (viewMode === '1d') {
      return [currentDate];
    } else if (viewMode === '3d') {
      const dates: Date[] = [];
      for (let i = 0; i < 3; i++) {
        const date = new Date(currentDate);
        date.setDate(currentDate.getDate() + i);
        dates.push(date);
      }
      return dates;
    } else if (viewMode === '7d') {
      const dates: Date[] = [];
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());

      for (let i = 0; i < 7; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        dates.push(date);
      }
      return dates;
    } else {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);

      const startDate = new Date(firstDay);
      startDate.setDate(firstDay.getDate() - firstDay.getDay());

      const endDate = new Date(lastDay);
      endDate.setDate(lastDay.getDate() + (6 - lastDay.getDay()));

      const dates: Date[] = [];
      const current = new Date(startDate);

      while (current <= endDate) {
        dates.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }

      return dates;
    }
  };

  const getShiftsForDate = (date: Date): Shift[] => {
    return postedShifts.filter((shift) => {
      const shiftDate = new Date(shift.time_start);
      return (
        shiftDate.getDate() === date.getDate() &&
        shiftDate.getMonth() === date.getMonth() &&
        shiftDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const handleShiftClick = (shift: Shift) => {
    setSelectedPostedShift(shift);
    setDetailModalOpen(true);
  };

  const handleTradeRequest = () => {
    setDetailModalOpen(false);
    setConfirmModalOpen(true);
  };

  const handleOfferTrade = async () => {
    if (!user || !originalShift || !selectedPostedShift) return;

    setSubmitting(true);
    setError(null);

    try {
      await offerTrade(
        user.id,
        selectedPostedShift.id,
        originalShift.id,
        tradeNotes,
      );

      onNotification?.(
        'Trade request submitted successfully! You can track its status on the outgoing trades tab within the Shift Trading page.',
        'success',
      );

      setConfirmModalOpen(false);
      setTradeNotes('');
      setSelectedPostedShift(null);
      onTradeSuccess();
      onClose();
    } catch (err: unknown) {
      const error = err as AxiosError<{
        error?: string;
        message?: string;
        warnings?: string[];
      }>;

      const warnings = error?.response?.data?.warnings;
      let errorMessage: string;

      if (warnings && warnings.length > 0) {
        errorMessage = `Trade blocked due to compliance violations:\n${warnings.join('\n')}`;
      } else {
        errorMessage = errorMessageFrom(
          error,
          'Failed to submit trade request',
        );
      }

      onNotification?.(errorMessage, 'error');
      setConfirmModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const dateRange = getDateRange();

  const renderMonthView = () => {
    const weeks: Date[][] = [];
    for (let i = 0; i < dateRange.length; i += 7) {
      weeks.push(dateRange.slice(i, i + 7));
    }

    return (
      <TableContainer component={Paper} sx={{ bgcolor: 'grey' }}>
        <Table>
          <TableHead>
            <TableRow>
              {DAYS_OF_WEEK.map((day) => (
                <TableCell
                  key={day}
                  align="center"
                  sx={{
                    bgcolor: colors.calendar.headerBg,
                    color: colors.calendar.headerText,
                    fontWeight: 'bold',
                    borderRight: '1px solid',
                    borderColor: colors.calendar.cellBorder,
                    py: 1,
                  }}
                >
                  {day}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {weeks.map((week, weekIdx) => (
              <TableRow key={weekIdx}>
                {week.map((date, dayIdx) => {
                  const dayShifts = getShiftsForDate(date);
                  const today = isToday(date, currentDate);
                  const inCurrentMonth = isCurrentMonth(date, currentDate);

                  return (
                    <TableCell
                      key={dayIdx}
                      sx={{
                        bgcolor: today
                          ? colors.primarySoft
                          : colors.calendar.cellBg,
                        borderRight: '1px solid',
                        borderColor: colors.calendar.cellBorder,
                        verticalAlign: 'top',
                        p: 1,
                        minHeight: 100,
                        opacity: inCurrentMonth ? 1 : 0.4,
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={today ? 'bold' : 'normal'}
                        color={today ? colors.primary : colors.secondary}
                        sx={{ mb: 0.5 }}
                      >
                        {date.getDate()}
                      </Typography>
                      <Stack spacing={0.1}>
                        {dayShifts.map((shift) => (
                          <Box
                            key={shift.id}
                            onClick={() => handleShiftClick(shift)}
                            sx={{
                              bgcolor:
                                statusColors[shift.status] === 'primary'
                                  ? 'primary.main'
                                  : statusColors[shift.status] === 'success'
                                    ? colors.successText
                                    : statusColors[shift.status] === 'error'
                                      ? 'error.main'
                                      : colors.secondary,
                              color: 'white',
                              p: 0.5,
                              borderRadius: 0.5,
                              fontSize: '0.7rem',
                              cursor: 'pointer',
                              '&:hover': {
                                opacity: 0.8,
                              },
                            }}
                          >
                            <Typography
                              variant="caption"
                              display="block"
                              fontWeight="bold"
                            >
                              {formatTime(shift.time_start)}
                            </Typography>
                            <Typography
                              variant="caption"
                              display="block"
                              noWrap
                            >
                              {shift.role_tag}
                            </Typography>
                            {shift.employee && (
                              <Typography
                                variant="caption"
                                display="block"
                                noWrap
                              >
                                {shift.employee.first_name}{' '}
                                {shift.employee.last_name}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Stack>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  const renderDayViews = () => {
    return (
      <TableContainer component={Paper} sx={{ bgcolor: 'grey' }}>
        <Table>
          <TableHead>
            <TableRow>
              {dateRange.map((date, idx) => {
                const today = isToday(date, currentDate);
                return (
                  <TableCell
                    key={idx}
                    align="center"
                    sx={{
                      bgcolor: today
                        ? colors.primarySoft
                        : colors.calendar.cellBg,
                      color: today ? colors.primary : colors.heading,
                      fontWeight: 'bold',
                      borderRight: '1px solid',
                      borderColor: colors.calendar.cellBorder,
                      py: 1,
                      minWidth: viewMode === '1d' ? 'auto' : 150,
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight="bold">
                      {date.toLocaleDateString('en-AU', { weekday: 'short' })}
                    </Typography>
                    <Typography variant="body2">
                      {date.toLocaleDateString('en-AU', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </Typography>
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              {dateRange.map((date, idx) => {
                const dayShifts = getShiftsForDate(date);
                const today = isToday(date, currentDate);

                return (
                  <TableCell
                    key={idx}
                    sx={{
                      bgcolor: today
                        ? colors.primarySoft
                        : colors.calendar.cellBg,
                      borderRight: '1px solid',
                      borderColor: colors.calendar.cellBorder,
                      verticalAlign: 'top',
                      p: 1.5,
                    }}
                  >
                    {dayShifts.length === 0 ? (
                      <Typography
                        variant="body2"
                        color={colors.secondary}
                        sx={{ py: 2, textAlign: 'center' }}
                      >
                        No posted shifts
                      </Typography>
                    ) : (
                      <Stack spacing={1.5}>
                        {dayShifts.map((shift) => (
                          <Card
                            key={shift.id}
                            onClick={() => handleShiftClick(shift)}
                            sx={{
                              bgcolor: colors.surface2,
                              p: 1.5,
                              cursor: 'pointer',
                              '&:hover': {
                                bgcolor: colors.surface3,
                              },
                            }}
                          >
                            <Stack spacing={0.5}>
                              <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                              >
                                <AccessTime
                                  fontSize="small"
                                  sx={{ color: colors.secondary }}
                                />
                                <Typography
                                  variant="body2"
                                  fontWeight="medium"
                                  color={colors.heading}
                                >
                                  {formatTime(shift.time_start)} -{' '}
                                  {formatTime(shift.time_end)}
                                </Typography>
                              </Stack>

                              <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                              >
                                <LocationOn
                                  fontSize="small"
                                  sx={{ color: colors.secondary }}
                                />
                                <Typography variant="body2" color={colors.text}>
                                  {shift.location}
                                </Typography>
                              </Stack>

                              <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                              >
                                <Work
                                  fontSize="small"
                                  sx={{ color: colors.secondary }}
                                />
                                <Typography variant="body2" color={colors.text}>
                                  {shift.role_tag}
                                </Typography>
                              </Stack>

                              {shift.employee && (
                                <Stack
                                  direction="row"
                                  alignItems="center"
                                  spacing={0.5}
                                >
                                  <Person
                                    fontSize="small"
                                    sx={{ color: colors.secondary }}
                                  />
                                  <Typography
                                    variant="body2"
                                    color={colors.text}
                                  >
                                    {shift.employee.first_name}{' '}
                                    {shift.employee.last_name}
                                  </Typography>
                                </Stack>
                              )}

                              <Box>
                                <Chip
                                  label={shift.status}
                                  size="small"
                                  color={statusColors[shift.status]}
                                  sx={{ textTransform: 'capitalize' }}
                                />
                              </Box>
                            </Stack>
                          </Card>
                        ))}
                      </Stack>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  return (
    <>
      <Modal open={open} onClose={onClose} aria-labelledby="trade-shift-modal">
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '95%', md: '90%', lg: '85%' },
            maxHeight: '90vh',
            bgcolor: 'background.paper',
            boxShadow: 24,
            borderRadius: 2,
            p: 3,
            overflow: 'auto',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h5" fontWeight="bold">
              Select a Posted Shift to Trade
            </Typography>
            <IconButton onClick={onClose}>
              <Close />
            </IconButton>
          </Box>

          {originalShift && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Trading your shift:{' '}
              <strong>
                {formatTime(originalShift.time_start)} -{' '}
                {formatTime(originalShift.time_end)}
              </strong>{' '}
              on{' '}
              <strong>
                {new Date(originalShift.time_start).toLocaleDateString(
                  'en-AU',
                  {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  },
                )}
              </strong>
            </Alert>
          )}

          <Stack
            direction="row"
            spacing={2}
            alignItems="center"
            mb={2}
            flexWrap="wrap"
          >
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={handleViewChange}
              size="small"
            >
              <ToggleButton value={ViewMode.Day}>1d</ToggleButton>
              <ToggleButton value={ViewMode.ThreeDay}>3d</ToggleButton>
              <ToggleButton value={ViewMode.Week}>7d</ToggleButton>
              <ToggleButton value={ViewMode.Month}>1m</ToggleButton>
            </ToggleButtonGroup>

            <Box sx={{ flexGrow: 1 }}>
              <CalendarHeader
                viewMode={viewMode}
                currentDate={currentDate}
                navigateDate={navigateDate}
                goToToday={goToToday}
              />
            </Box>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              minHeight={300}
            >
              <CircularProgress />
            </Box>
          ) : (
            <>
              {viewMode === ViewMode.Month
                ? renderMonthView()
                : renderDayViews()}
            </>
          )}
        </Box>
      </Modal>

      {/* Shift Detail Modal */}
      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        aria-labelledby="posted-shift-detail-modal"
      >
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '90%', sm: 500 },
            bgcolor: 'background.paper',
            boxShadow: 24,
            borderRadius: 2,
            p: 3,
          }}
        >
          <IconButton
            onClick={() => setDetailModalOpen(false)}
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              color: colors.secondary,
            }}
          >
            <Close />
          </IconButton>
          {selectedPostedShift && (
            <>
              <Typography
                variant="h5"
                component="h2"
                gutterBottom
                fontWeight="bold"
              >
                Posted Shift Details
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Stack spacing={2.5}>
                <Box>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                    mb={0.5}
                  >
                    <Box display="flex">
                      <AccessTime color="action" />
                      <Typography
                        variant="subtitle2"
                        fontWeight="bold"
                        color="text.secondary"
                        sx={{ pl: 2 }}
                      >
                        Time
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: 'right', width: '100%' }}>
                      <Typography variant="body1" fontWeight="medium">
                        {formatTime(selectedPostedShift.time_start)} -{' '}
                        {formatTime(selectedPostedShift.time_end)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(
                          selectedPostedShift.time_start,
                        ).toLocaleDateString('en-AU', {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>

                <Box>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                    mb={0.5}
                  >
                    <Box display="flex" alignItems="center">
                      <LocationOn color="action" />
                      <Typography
                        variant="subtitle2"
                        fontWeight="bold"
                        color="text.secondary"
                        sx={{ pl: 2 }}
                      >
                        Location
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontSize: '14px' }}>
                      {selectedPostedShift.location}
                    </Typography>
                  </Stack>
                </Box>

                <Box>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                    mb={0.5}
                  >
                    <Box display="flex" alignItems="center">
                      <Work color="action" />
                      <Typography
                        variant="subtitle2"
                        fontWeight="bold"
                        color="text.secondary"
                        sx={{ pl: 2 }}
                      >
                        Role
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontSize: '14px' }}>
                      {selectedPostedShift.role_tag}
                    </Typography>
                  </Stack>
                </Box>

                {selectedPostedShift.employee && (
                  <Box>
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      mb={0.5}
                    >
                      <Person color="action" />
                      <Typography
                        variant="subtitle2"
                        fontWeight="bold"
                        color="text.secondary"
                      >
                        Posted By
                      </Typography>
                    </Stack>
                    <Typography variant="body1" fontWeight="medium">
                      {selectedPostedShift.employee.first_name}{' '}
                      {selectedPostedShift.employee.last_name}
                    </Typography>
                  </Box>
                )}

                <Box>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    mb={0.5}
                    fontWeight="bold"
                  >
                    Status
                  </Typography>
                  <Chip
                    label={selectedPostedShift.status}
                    color={statusColors[selectedPostedShift.status]}
                    sx={{ textTransform: 'capitalize' }}
                  />
                </Box>
              </Stack>

              <Divider sx={{ my: 3 }} />

              <Stack direction="row" spacing={2} justifyContent="center">
                <Button
                  variant="contained"
                  onClick={handleTradeRequest}
                  sx={{
                    bgcolor: 'purple',
                    '&:hover': {
                      bgcolor: 'darkviolet',
                    },
                  }}
                >
                  Request Trade
                </Button>
              </Stack>
            </>
          )}
        </Box>
      </Modal>

      {/* Trade Confirmation Dialog */}
      <Dialog
        open={confirmModalOpen}
        onClose={() => !submitting && setConfirmModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Confirm Trade Request</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            You are requesting to trade your shift:
          </Typography>

          <Box sx={{ bgcolor: colors.surface2, p: 2, borderRadius: 1, mb: 2 }}>
            <Typography variant="body2" fontWeight="bold">
              Your Shift:
            </Typography>
            <Typography variant="body2">
              {originalShift &&
                `${formatTime(originalShift.time_start)} - ${formatTime(
                  originalShift.time_end,
                )}`}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {originalShift &&
                new Date(originalShift.time_start).toLocaleDateString('en-AU', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
            </Typography>
          </Box>

          <Typography sx={{ mb: 2 }}>For:</Typography>

          <Box sx={{ bgcolor: colors.surface2, p: 2, borderRadius: 1, mb: 2 }}>
            <Typography variant="body2" fontWeight="bold">
              Posted Shift:
            </Typography>
            <Typography variant="body2">
              {selectedPostedShift &&
                `${formatTime(selectedPostedShift.time_start)} - ${formatTime(
                  selectedPostedShift.time_end,
                )}`}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {selectedPostedShift &&
                new Date(selectedPostedShift.time_start).toLocaleDateString(
                  'en-AU',
                  {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  },
                )}
            </Typography>
          </Box>

          <TextField
            fullWidth
            multiline
            rows={3}
            label="Notes (Optional)"
            placeholder="Add any notes about this trade request..."
            value={tradeNotes}
            onChange={(e) => setTradeNotes(e.target.value)}
            sx={{ mb: 2 }}
          />

          <Alert severity="info" sx={{ mt: 2 }}>
            The swap is checked against your venue's hour and rest limits first.
            If it passes, the shift owner reviews it, then a manager approves
            it.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmModalOpen(false)}
            color="inherit"
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleOfferTrade}
            variant="contained"
            color="primary"
            disabled={submitting}
          >
            {submitting ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              'Confirm Trade Request'
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
