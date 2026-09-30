import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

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
  Select,
  MenuItem,
  FormControl,
  TextField,
  InputAdornment,
  SelectChangeEvent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  AccessTime,
  LocationOn,
  Work,
  Cancel,
  Search,
  Person,
  Edit,
  SwapHoriz,
} from '@mui/icons-material';

import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import CalendarHeader from './calendar/CalendarHeader';
import {
  ViewMode,
  Shift,
  ShiftUpdateData,
  ShiftStatus,
} from '@shared/types/shift.types';
import EditShiftModal from './EditShiftModal';
import TradeShiftModal from './TradeShiftModal';
import { colors } from '../theme/colors';

import { isCurrentMonth, isToday, formatTime } from '../utils/dateUtils';
import { errorMessageFrom } from '../utils/errorMessage';

type CalendarMode = 'my-shifts' | 'department-shifts' | 'search-shifts';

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

interface ShiftCalendarProps {
  onNotification?: (_message: string, _severity: 'success' | 'error') => void;
}

export default function ShiftCalendar({ onNotification }: ShiftCalendarProps) {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Week);
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('my-shifts');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const user = getUser();

  // useCallback + an honest dependency array rather than a lint suppression:
  // an unstable function identity here is exactly what put the roster page
  // into an infinite fetch loop. `user` is stable because getUser caches its
  // parse.
  const fetchShifts = useCallback(async () => {
    if (!user) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let endpoint = `${BACKEND_URL}/shifts/my-shifts`;

      if (calendarMode === 'department-shifts') {
        endpoint = `${BACKEND_URL}/shifts/department`;
      } else if (calendarMode === 'search-shifts' && searchQuery.trim()) {
        endpoint = `${BACKEND_URL}/shifts/search?name=${encodeURIComponent(
          searchQuery,
        )}`;
      }

      const response = await axios.get(endpoint, {
        headers: {
          'x-employee-id': user.id,
        },
      });
      setShifts(response.data.data || []);
    } catch (err: unknown) {
      const errorMessage = errorMessageFrom(err, 'Failed to fetch shifts');

      setError(errorMessage);
      setShifts([]);
    } finally {
      setLoading(false);
    }
  }, [user, calendarMode, searchQuery]);

  useEffect(() => {
    void fetchShifts();
  }, [fetchShifts]);

  const handleViewChange = (
    _: React.MouseEvent<HTMLElement>,
    newView: ViewMode | null,
  ) => {
    if (newView) setViewMode(newView);
  };

  const handleCalendarModeChange = (event: SelectChangeEvent<CalendarMode>) => {
    const newMode = event.target.value;
    setCalendarMode(newMode);
    setSearchQuery('');
    setSearchInput('');
  };

  const handleSearchInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setSearchInput(event.target.value);
  };

  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);
  };

  const handleSearchKeyPress = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === 'Enter') {
      handleSearchSubmit();
    }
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
      // 1m - get all days in the month view
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);

      // Get the starting Sunday
      const startDate = new Date(firstDay);
      startDate.setDate(firstDay.getDate() - firstDay.getDay());

      // Get ending Saturday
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
    return shifts.filter((shift) => {
      const shiftDate = new Date(shift.time_start);
      return (
        shiftDate.getDate() === date.getDate() &&
        shiftDate.getMonth() === date.getMonth() &&
        shiftDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const handleShiftClick = (shift: Shift) => {
    setSelectedShift(shift);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedShift(null);
  };

  const handleEditShift = () => {
    setModalOpen(false);
    setEditModalOpen(true);
  };

  const handleTradeShift = () => {
    setModalOpen(false);
    setTradeModalOpen(true);
  };

  const handleSaveEditedShift = async (
    shiftId: string,
    updatedData: ShiftUpdateData,
  ) => {
    try {
      await axios.patch(
        `${BACKEND_URL}/shifts/update`,
        {
          shiftId: parseInt(shiftId),
          time_start: updatedData.time_start,
          time_end: updatedData.time_end,
          location: updatedData.location,
          role_tag: updatedData.role_tag,
          status: updatedData.status,
          employee_id: updatedData.employee_id,
        },
        {
          headers: {
            'x-employee-id': user?.id,
          },
        },
      );

      setEditModalOpen(false);
      setSelectedShift(null);
      fetchShifts();
    } catch (err: unknown) {
      const errorMessage = errorMessageFrom(err, 'Failed to update shift');

      setError(errorMessage);
    }
  };

  const handleCancelShift = () => {
    setModalOpen(false);
    setCancelConfirmOpen(true);
  };

  const confirmCancelShift = async () => {
    if (!selectedShift) return;

    try {
      await axios.delete(`${BACKEND_URL}/shifts/delete`, {
        data: {
          shiftId: parseInt(selectedShift.id),
        },
        headers: {
          'x-employee-id': user?.id,
        },
      });

      setCancelConfirmOpen(false);
      setSelectedShift(null);
      fetchShifts();
    } catch (err: unknown) {
      const errorMessage = errorMessageFrom(err, 'Failed to cancel shift');

      setError(errorMessage);
      setCancelConfirmOpen(false);
    }
  };

  const handleTradeSuccess = () => {
    fetchShifts();
    setSelectedShift(null);
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight={400}
      >
        <CircularProgress />
      </Box>
    );
  }

  const dateRange = getDateRange();

  const renderMonthView = () => {
    const weeks: Date[][] = [];
    for (let i = 0; i < dateRange.length; i += 7) {
      weeks.push(dateRange.slice(i, i + 7));
    }

    return (
      <TableContainer
        component={Paper}
        // Scrolls sideways on a phone, so it must be reachable by keyboard.
        tabIndex={0}
        role="region"
        aria-label="Shift calendar"
        sx={{ bgcolor: colors.surface }}
      >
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
                          ? colors.calendar.todayBg
                          : colors.calendar.cellBg,
                        borderRight: '1px solid',
                        borderColor: colors.calendar.cellBorder,
                        verticalAlign: 'top',
                        p: 1,
                        minHeight: 100,
                        opacity: inCurrentMonth
                          ? 1
                          : colors.calendar.otherMonthOpacity,
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={today ? 'bold' : 'normal'}
                        color={
                          today ? colors.calendar.todayText : colors.secondary
                        }
                        sx={{ mb: 0.5 }}
                      >
                        {date.getDate()}
                      </Typography>
                      <Stack spacing={0.1}>
                        {dayShifts.map((shift) => {
                          const isPast = new Date(shift.time_end) < new Date();

                          const getShiftColor = () => {
                            if (shift.status === 'cancelled') {
                              return colors.error;
                            }
                            return isPast
                              ? colors.calendar.pastShiftBg
                              : colors.calendar.futureShiftBg;
                          };

                          return (
                            <Box
                              key={shift.id}
                              onClick={() => handleShiftClick(shift)}
                              sx={{
                                bgcolor: getShiftColor(),
                                color:
                                  isPast || shift.status === 'cancelled'
                                    ? colors.bg
                                    : colors.heading,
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
                          );
                        })}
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
      <TableContainer
        component={Paper}
        // Scrolls sideways on a phone, so it must be reachable by keyboard.
        tabIndex={0}
        role="region"
        aria-label="Shift calendar"
        sx={{ bgcolor: colors.surface }}
      >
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
                        ? colors.calendar.todayBg
                        : colors.calendar.headerBg,
                      color: today
                        ? colors.calendar.todayText
                        : colors.calendar.headerText,
                      fontWeight: 'bold',
                      borderRight: '1px solid',
                      borderColor: colors.calendar.cellBorder,
                      py: 1,
                      minWidth: viewMode === '1d' ? 'auto' : 150,
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight="bold">
                      {date.toLocaleDateString('en-US', { weekday: 'short' })}
                    </Typography>
                    <Typography variant="body2">
                      {date.toLocaleDateString('en-US', {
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
                        ? colors.calendar.todayBg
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
                        No shifts
                      </Typography>
                    ) : (
                      <Stack spacing={1.5}>
                        {dayShifts.map((shift) => (
                          <Card
                            key={shift.id}
                            onClick={() => handleShiftClick(shift)}
                            sx={{
                              bgcolor: colors.calendar.shiftCardBg,
                              p: 1.5,
                              cursor: 'pointer',
                              '&:hover': {
                                bgcolor: colors.calendar.shiftCardHover,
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
                                <Typography
                                  variant="body2"
                                  color={colors.heading}
                                >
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
                                <Typography
                                  variant="body2"
                                  color={colors.heading}
                                >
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
                                    color={colors.heading}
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
    <div>
      <Box sx={{ width: '100%' }}>
        {/* Header Controls */}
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

          {calendarMode === 'search-shifts' && (
            <TextField
              size="small"
              placeholder="Search by first name..."
              value={searchInput}
              onChange={handleSearchInputChange}
              onKeyPress={handleSearchKeyPress}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={handleSearchSubmit}
                      edge="end"
                    >
                      <Search />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 250 }}
            />
          )}

          <FormControl size="small" sx={{ minWidth: 220 }}>
            <Select
              value={calendarMode}
              onChange={handleCalendarModeChange}
              SelectDisplayProps={{ 'aria-label': 'Whose shifts to show' }}
            >
              <MenuItem value="my-shifts">My Shifts</MenuItem>
              {(user?.role === 'manager' || user?.role === 'admin') && (
                <MenuItem value="department-shifts">Department Shifts</MenuItem>
              )}
              {(user?.role === 'manager' || user?.role === 'admin') && (
                <MenuItem value="search-shifts">Search Shifts</MenuItem>
              )}
            </Select>
          </FormControl>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Calendar Views */}
        {viewMode === ViewMode.Month ? renderMonthView() : renderDayViews()}

        {/* Shift Detail Modal */}
        <Modal
          open={modalOpen}
          onClose={handleCloseModal}
          aria-labelledby="shift-detail-modal"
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
              onClick={handleCloseModal}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                color: colors.secondary,
              }}
            >
              ×
            </IconButton>
            {selectedShift && (
              <>
                <Typography
                  variant="h5"
                  component="h2"
                  gutterBottom
                  fontWeight="bold"
                >
                  Shift Details
                </Typography>

                <Divider sx={{ my: 2 }} />

                <Stack spacing={2.5}>
                  {/* Time Range */}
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
                          {formatTime(selectedShift.time_start)} -{' '}
                          {formatTime(selectedShift.time_end)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {new Date(
                            selectedShift.time_start,
                          ).toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                  {/* Location */}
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
                        {selectedShift.location}
                      </Typography>
                    </Stack>
                  </Box>

                  {/* Role */}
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
                        {selectedShift.role_tag}
                      </Typography>
                    </Stack>
                  </Box>

                  {/* Employee Name (if available) */}
                  {selectedShift.employee && (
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
                          Employee
                        </Typography>
                      </Stack>
                      <Typography variant="body1" fontWeight="medium">
                        {selectedShift.employee.first_name}{' '}
                        {selectedShift.employee.last_name}
                      </Typography>
                    </Box>
                  )}

                  {/* Status */}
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
                      label={selectedShift.status}
                      color={statusColors[selectedShift.status]}
                      sx={{ textTransform: 'capitalize' }}
                    />
                  </Box>
                </Stack>

                <Divider sx={{ my: 3 }} />

                {/* Action Buttons */}
                <Stack
                  direction="row"
                  spacing={2}
                  justifyContent="center"
                  flexWrap="wrap"
                >
                  {(user?.role === 'manager' || user?.role === 'admin') && (
                    <>
                      <Button
                        variant="contained"
                        startIcon={<Edit />}
                        onClick={handleEditShift}
                        sx={{
                          bgcolor: colors.primary,
                          color: colors.bg,
                          '&:hover': {
                            bgcolor: colors.primaryHover,
                          },
                        }}
                      >
                        Edit Shift
                      </Button>
                      <Button
                        variant="contained"
                        color="error"
                        startIcon={<Cancel />}
                        onClick={handleCancelShift}
                      >
                        Cancel Shift
                      </Button>
                    </>
                  )}

                  <Button
                    variant="contained"
                    startIcon={<SwapHoriz />}
                    onClick={handleTradeShift}
                    sx={{
                      bgcolor: 'green',
                      '&:hover': {
                        bgcolor: 'darkgreen',
                      },
                    }}
                  >
                    Trade Shift
                  </Button>
                </Stack>
              </>
            )}
          </Box>
        </Modal>

        {/* Edit Shift Modal */}
        <EditShiftModal
          open={editModalOpen}
          shift={selectedShift}
          onClose={() => {
            setEditModalOpen(false);
            setSelectedShift(null);
          }}
          onSave={handleSaveEditedShift}
        />

        {/* Trade Shift Modal */}
        <TradeShiftModal
          open={tradeModalOpen}
          onClose={() => {
            setTradeModalOpen(false);
            setSelectedShift(null);
          }}
          originalShift={selectedShift}
          onTradeSuccess={handleTradeSuccess}
          onNotification={onNotification}
        />

        {/* Cancel Shift Confirmation Dialog */}
        <Dialog
          open={cancelConfirmOpen}
          onClose={() => setCancelConfirmOpen(false)}
        >
          <DialogTitle>Confirm Shift Cancellation</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to cancel this shift? This action cannot be
              undone and the shift will be permanently deleted.
            </Typography>
            {selectedShift?.employee &&
              selectedShift.employee.first_name !== 'Unassigned' && (
                <Typography sx={{ mt: 2, fontWeight: 'medium' }}>
                  The employee ({selectedShift.employee.first_name}{' '}
                  {selectedShift.employee.last_name}) will be unassigned.
                </Typography>
              )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCancelConfirmOpen(false)} color="inherit">
              Decline Cancel
            </Button>
            <Button
              onClick={confirmCancelShift}
              variant="contained"
              color="error"
            >
              Confirm Cancel
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </div>
  );
}
