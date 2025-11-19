import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Collapse,
  Card,
  CardContent,
  ToggleButtonGroup,
  ToggleButton,
  Chip,
  Typography,
  Container,
  Box,
  Button,
  Dialog,
  Snackbar,
  Alert,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import {
  ChevronLeft,
  ChevronRight,
  CalendarToday,
  ExpandMore,
  ExpandLess,
  AutoAwesome,
  PlaylistAdd,
  BuildCircle,
  EventAvailable,
  DeleteOutline,
} from '@mui/icons-material';
import { BACKEND_URL } from '../../config';
import { getUser } from '../../utils/sessionUtils';
import { colors } from '../../theme/colors';
// import { Shift } from '../../../../shared/types/shift.types';
import {
  ViewMode,
  Roster,
  Option,
  Role,
  TemporaryTemplate,
} from '../../utils/assignShift';

import { Employee } from '../../../../shared/types/user.types';
import { DraftShift, enumStatus } from 'src/utils/createTemplate';

export default function RosterScheduler() {
  const [viewMode, setViewMode] = useState<ViewMode>('7d');
  const [currentDisplayDate, setCurrentDisplayDate] = useState(new Date());
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());
  const [rostersByDate, setRostersByDate] = useState<Map<string, Roster[]>>(
    new Map(),
  );

  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [isShiftOpen, setIsShiftOpen] = useState(false);
  const [isTemplateOpen, setIsTemplateOpen] = useState(false);
  const [isAssignShift, setIsAssignShift] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [templates, setTemplates] = useState<TemporaryTemplate[]>([]);
  const [chosenTemplate, setChosenTemplate] = useState<string>('');

  const [assignShift, setAssignShift] = useState('');
  const [shiftStart, setShiftStart] = useState('');
  const [shiftEnd, setShiftEnd] = useState('');
  const [shiftRoster, setShiftRoster] = useState(-1);
  const [role, setRole] = useState(Role.Employee);
  const [options, setOptions] = useState<Option[]>([]);
  const [bidders, setBidders] = useState<Set<string>>(new Set());
  const [assignWorker, setWorker] = useState('');
  const [msg, setMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [autoScheduleLoading, setAutoScheduleLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(false);

  const user = getUser();

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDisplayDate);
    if (viewMode === '1d') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    } else if (viewMode === '3d') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 3 : -3));
    } else if (viewMode === '7d') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    } else if (viewMode === '1m') {
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    }
    setCurrentDisplayDate(newDate);
  };

  const goToToday = () => {
    setCurrentDisplayDate(new Date());
  };

  const getDateRange = (): Date[] => {
    if (viewMode === '1d') {
      return [currentDisplayDate];
    } else if (viewMode === '3d') {
      const dates: Date[] = [];
      for (let i = 0; i < 3; i++) {
        const date = new Date(currentDisplayDate);
        date.setDate(currentDisplayDate.getDate() + i);
        dates.push(date);
      }
      return dates;
    } else if (viewMode === '7d') {
      const dates: Date[] = [];
      const startOfWeek = new Date(currentDisplayDate);
      startOfWeek.setDate(
        currentDisplayDate.getDate() - currentDisplayDate.getDay(),
      );
      for (let i = 0; i < 7; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        dates.push(date);
      }
      return dates;
    } else {
      const year = currentDisplayDate.getFullYear();
      const month = currentDisplayDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);

      const dates: Date[] = [];
      for (
        let d = new Date(firstDay);
        d <= lastDay;
        d.setDate(d.getDate() + 1)
      ) {
        dates.push(new Date(d));
      }
      return dates;
    }
  };

  const formatDate = (date: Date): string => {
    return date.toDateString();
  };

  const formatDisplayDate = (date: Date): string => {
    if (viewMode === '1m') {
      return date.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    }
    const dates = getDateRange();
    if (dates.length === 1) {
      return formatDate(dates[0]);
    }
    return `${formatDate(dates[0])} - ${formatDate(dates[dates.length - 1])}`;
  };

  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const toggleDateExpanded = (dateStr: string) => {
    const newExpanded = new Set(expandedDates);
    if (newExpanded.has(dateStr)) {
      newExpanded.delete(dateStr);
    } else {
      newExpanded.add(dateStr);
    }
    setExpandedDates(newExpanded);
  };

  const fetchRostersForDate = async (
    date: string,
  ): Promise<Roster[] | undefined> => {
    if (!user) return;

    try {
      const rosterRes = await axios.get(`${BACKEND_URL}/rosters/my-roster`, {
        params: { date, companyId: user.company_id },
        headers: { 'x-employee-id': user.id },
      });

      const rosters = await Promise.all(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rosterRes.data.data.map(async (data: any) => {
          const shifts = await Promise.all(
            data.shifts.map(async (id: number) => {
              const shiftRes = await axios.get(
                `${BACKEND_URL}/shifts/shift-id/${id}`,
                {
                  headers: { 'x-employee-id': user.id },
                },
              );
              const shiftData = shiftRes.data.data;

              const start = new Date(shiftData.time_start);
              const end = new Date(shiftData.time_end);
              const readableStart = start.toTimeString().slice(0, 5);
              const readableEnd = end.toTimeString().slice(0, 5);

              let assignedUser = 'Unassigned';
              if (shiftData.employee_id) {
                const nameRes = await axios.get(
                  `${BACKEND_URL}/auth/profile/${shiftData.employee_id}`,
                  { headers: { 'x-employee-id': user.id } },
                );
                assignedUser = `${nameRes.data.first_name} ${nameRes.data.last_name}`;
              }

              return {
                start_time: readableStart,
                end_time: readableEnd,
                role: shiftData.role_tag,
                assigned: assignedUser,
                rosterId: shiftData.roster_id,
                creatorId: shiftData.created_by,
                companyId: shiftData.company_id,
                isOvernight: shiftData.is_overnight,
                shiftId: id,
              };
            }),
          );

          return {
            id: data.id,
            roster_name: data.roster_name,
            date: data.date,
            shifts,
          };
        }),
      );

      return rosters;
    } catch (error) {
      console.error('Error fetching rosters:', error);
      return [];
    }
  };

  useEffect(() => {
    const fetchAllRosters = async () => {
      setLoading(true);
      const dates = getDateRange();
      const newRostersByDate = new Map<string, Roster[]>();

      await Promise.all(
        dates.map(async (date) => {
          const dateStr = formatDate(date);
          const rosters = await fetchRostersForDate(dateStr);
          newRostersByDate.set(dateStr, rosters ?? []);
        }),
      );

      setRostersByDate(newRostersByDate);
      setLoading(false);
    };

    fetchAllRosters();
  }, [currentDisplayDate, viewMode, reload]);

  useEffect(() => {
    const fetchAllTemplates = async () => {
      setLoading(true);
      const published_template = await axios.get(
        `${BACKEND_URL}/templates/get-from-status`,
        {
          params: {
            companyId: user?.company_id,
            status: enumStatus.Published,
            created_by: user?.id,
          },
          headers: { 'x-employee-id': user?.id },
        },
      );
      const temp_array: TemporaryTemplate[] = [];

      for (const template of published_template.data.data) {
        temp_array.push({ value: template.id, label: template.template_name });
      }

      setTemplates(temp_array);
      setLoading(false);
    };

    fetchAllTemplates();
  }, [reload]);

  const handleRosterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formName = form.elements.namedItem('rostertype') as HTMLInputElement;
    setMsg(null);

    const newRoster = {
      date: selectedDate,
      rosterName: formName.value,
      shifts: [],
      assigned: null,
      companyId: user?.company_id,
      createdBy: user?.id,
    };

    try {
      if (!user) {
        setMsg({ type: 'error', text: 'User not found. Please log in again.' });
        return;
      }

      await axios.post(`${BACKEND_URL}/rosters/my-roster`, newRoster, {
        headers: { 'x-employee-id': user.id },
      });

      const rosters = await fetchRostersForDate(selectedDate);
      const newMap = new Map(rostersByDate);
      newMap.set(selectedDate, rosters ?? []);
      setRostersByDate(newMap);

      setMsg({ type: 'success', text: 'Roster created successfully!' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.error ?? 'Roster creation failed',
      });
    } finally {
      setReload(!reload);
      setIsRosterOpen(false);
    }
  };

  const handleShiftSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      setMsg({ type: 'error', text: 'User not found. Please log in again.' });
      return;
    }

    const localMidnight = new Date(`${selectedDate} 00:00:00`);
    const dateString =
      localMidnight.getFullYear() +
      '-' +
      String(localMidnight.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(localMidnight.getDate()).padStart(2, '0');

    const startTimestamp = new Date(`${dateString}T${shiftStart}:00`);
    const endTimestamp = new Date(`${dateString}T${shiftEnd}:00`);

    const newShift = {
      start_time: startTimestamp,
      end_time: endTimestamp,
      role,
      rosterId: shiftRoster,
      creatorId: user.id,
      companyId: user.company_id ?? '',
    };

    try {
      const res = await axios.post(`${BACKEND_URL}/shifts/create`, newShift, {
        headers: { 'x-employee-id': user.id },
      });

      await axios.patch(
        `${BACKEND_URL}/rosters/my-roster`,
        { shiftId: res.data.data.id, rosterId: res.data.data.roster_id },
        { headers: { 'x-employee-id': user.id } },
      );

      const rosters = await fetchRostersForDate(selectedDate);
      const newMap = new Map(rostersByDate);
      newMap.set(selectedDate, rosters ?? []); //!TODO: fix possible null
      setRostersByDate(newMap);

      setMsg({ type: 'success', text: 'Shift created successfully!' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.error ?? 'Shift creation failed',
      });
    } finally {
      setReload(!reload);
      setIsShiftOpen(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      setMsg({ type: 'error', text: 'User not found. Please log in again.' });
      return;
    }

    try {
      await axios.patch(
        `${BACKEND_URL}/shifts/assignShift`,
        { shiftId: assignShift, employeeId: assignWorker },
        { headers: { 'x-employee-id': user.id } },
      );

      const rosters = await fetchRostersForDate(selectedDate);
      const newMap = new Map(rostersByDate);
      newMap.set(selectedDate, rosters ?? []);
      setRostersByDate(newMap);

      setMsg({ type: 'success', text: 'Shift assigned successfully!' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setMsg({
        type: 'error',
        text: err?.response?.data?.error ?? 'Shift assignment failed',
      });
    } finally {
      setIsAssignShift(false);
    }
  };

  const handleRosterDelete = async (id: number) => {
    const roster = await axios.get(`${BACKEND_URL}/rosters/my-roster-from-id`, {
      params: { id },
      headers: { 'x-employee-id': user?.id },
    });

    await axios.delete(`${BACKEND_URL}/rosters/my-roster`, {
      params: { id },
      headers: { 'x-employee-id': user?.id },
    });

    setReload(!reload);
  };

  const handleShiftDelete = async (
    id: number | null,
    rosterId: number | null,
  ) => {
    await axios.delete(`${BACKEND_URL}/shifts/delete-shift`, {
      params: { shiftId: id, rosterId },
      headers: { 'x-employee-id': user?.id },
    });

    setReload(!reload);
  };

  const handleTemplateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const template = await axios.get(`${BACKEND_URL}/templates/get-template`, {
      params: { id: chosenTemplate },
      headers: { 'x-employee-id': user?.id },
    });
    const templateData = template.data.data[0];

    // GET THE ROSTERS YOU ARE CLONING
    const roster = await Promise.all(
      templateData.rosters.map(async (rosterId: string) => {
        // Now I have a map of every single rosterId - and from this I want to return the rosters. But I would need to return the shifts first.
        const rosterRes = await axios.get(
          `${BACKEND_URL}/templates/get-roster`,
          { params: { id: rosterId }, headers: { 'x-employee-id': user?.id } },
        );
        const rosterArray = rosterRes.data.data;

        return Promise.all(
          // MAP IS OF EVERY SINGLE ROSTER.
          rosterArray.map(
            async (roster: {
              id: number;
              shifts?: string;
              date: string;
              roster_name: string;
            }) => {
              const parsedShifts = JSON.parse(roster.shifts || '[]');
              const shifts = await Promise.all(
                parsedShifts.map(async (id: number) => {
                  const shiftRes = await axios.get(
                    `${BACKEND_URL}/templates/get-shift`,
                    { params: { id }, headers: { 'x-employee-id': user?.id } },
                  );
                  const shift = shiftRes.data.data[0];

                  return {
                    id: shift.id,
                    time_start: shift.time_start,
                    time_end: shift.time_stop,
                    role: shift.role,
                  };
                }),
              );

              return {
                id: roster.id,
                name: roster.roster_name,
                shifts,
              };
            },
          ),
        );
      }),
    );

    const flattenedRosters = roster.flat();

    // Create rosters first and get the rosters.
    await Promise.all(
      flattenedRosters.map(async (rosters) => {
        // For every roster - create shifts and collect the ids, create the roster, then patch the roster id through to all its shifts.
        // Promise.all that takes all the ids created for this roster.
        const shift = await Promise.all(
          rosters.shifts.map(async (tempShifts: DraftShift) => {
            const localMidnight = new Date(`${selectedDate} 00:00:00`);
            const dateString =
              localMidnight.getFullYear() +
              '-' +
              String(localMidnight.getMonth() + 1).padStart(2, '0') +
              '-' +
              String(localMidnight.getDate()).padStart(2, '0');

            const startTimestamp = new Date(
              `${dateString}T${tempShifts.time_start}:00`,
            );
            const endTimestamp = new Date(
              `${dateString}T${tempShifts.time_end}:00`,
            );

            const newShift = {
              start_time: startTimestamp,
              end_time: endTimestamp,
              role: tempShifts.role,
              creatorId: user?.id,
              companyId: user?.company_id ?? '',
            };

            try {
              const shiftTemp = await axios.post(
                `${BACKEND_URL}/shifts/createShiftNoRoster`,
                newShift,
                { headers: { 'x-employee-id': user?.id } },
              );
              return shiftTemp.data.data.id;
            } catch {
              setMsg({ type: 'error', text: 'Shift can not be created' });
              return;
            }
          }),
        );
        // Create roster and put shift ids in it.
        const newRoster = {
          date: selectedDate,
          rosterName: rosters.name,
          shifts: shift,
          assigned: null,
          companyId: user?.company_id,
          createdBy: user?.id,
        };

        const rosterRes = await axios.post(
          `${BACKEND_URL}/rosters/my-roster`,
          newRoster,
          {
            headers: { 'x-employee-id': user?.id },
          },
        );

        shift.map((tempShifts) => {
          axios.patch(
            `${BACKEND_URL}/shifts/patchRosterToShifts`,
            { shiftId: tempShifts, rosterId: rosterRes.data.data.id },
            { headers: { 'x-employee-id': user?.id } },
          );
        });
      }),
    );

    setReload(!reload);
    setIsTemplateOpen(false);
  };

  const getValidUsers = async (
    roleType: string,
    start_time: string,
    end_time: string,
    dateStr: string,
    shiftId?: number,
  ) => {
    if (!user) return;
    try {
      const localMidnight = new Date(`${dateStr} 00:00:00`);
      const dateString =
        localMidnight.getFullYear() +
        '-' +
        String(localMidnight.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(localMidnight.getDate()).padStart(2, '0');

      const startTimestamp = new Date(`${dateString}T${start_time}:00`);
      const endTimestamp = new Date(`${dateString}T${end_time}:00`);

      const users = await axios.get(`${BACKEND_URL}/auth/getAssignableUsers`, {
        params: {
          role: roleType,
          companyId: user.company_id,
          startTime: startTimestamp,
          endTime: endTimestamp,
        },
        headers: { 'x-employee-id': user.id },
      });

      const assignArray: Option[] = users.data.data.map((value: Employee) => ({
        label: `${value.first_name} ${value.last_name}`,
        value: value.id,
      }));

      setOptions(assignArray);

      // Optionally fetch bidders for this shift to annotate dropdown
      if (shiftId) {
        try {
          const resp = await axios.get(
            `${BACKEND_URL}/bids/shift/${shiftId}/bidders`,
            { headers: { 'x-employee-id': user.id } },
          );
          const ids: string[] = resp.data?.data || [];
          setBidders(new Set(ids.map(String)));
        } catch {
          // non-fatal: if bidders fail to load, just don't show badges
          setBidders(new Set());
        }
      } else {
        setBidders(new Set());
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleAutoSchedule = async () => {
    if (!user) {
      setMsg({ type: 'error', text: 'User not found. Please log in again.' });
      return;
    }

    setAutoScheduleLoading(true);
    setMsg(null);

    try {
      const month = currentDisplayDate.getMonth() + 1;
      const year = currentDisplayDate.getFullYear();

      // Fetch unassigned shifts for the month
      const shiftsResponse = await axios.get(
        `${BACKEND_URL}/shifts/unassigned`,
        {
          params: {
            month,
            year,
            company_id: user.company_id,
          },
          headers: { 'x-employee-id': user.id },
        },
      );

      // Fetch employee availabilities for the month
      const availabilitiesResponse = await axios.get(
        `${BACKEND_URL}/availabilities/month`,
        {
          params: {
            month,
            year,
            company_id: user.company_id,
          },
          headers: { 'x-employee-id': user.id },
        },
      );

      const shifts = shiftsResponse.data.data || [];
      const availabilities = availabilitiesResponse.data.data || {};

      // Check if there are shifts to schedule
      if (shifts.length === 0) {
        setMsg({
          type: 'error',
          text: 'No unassigned shifts found for this month.',
        });
        setAutoScheduleLoading(false);
        return;
      }

      // Check if there are availabilities
      if (Object.keys(availabilities).length === 0) {
        setMsg({
          type: 'error',
          text: 'No employee availabilities found for this month.',
        });
        setAutoScheduleLoading(false);
        return;
      }

      // Call the auto-scheduler
      const response = await axios.post(
        `${BACKEND_URL}/scheduler/generate-schedule`,
        {
          company_id: user.company_id,
          month,
          year,
          shifts,
          availabilities,
        },
        { headers: { 'x-employee-id': user.id } },
      );

      if (response.data.success) {
        const result = response.data.data;
        const stats = result.statistics;

        if (stats.total_shifts_scheduled === 0) {
          setMsg({
            type: 'error',
            text: `No shifts could be scheduled. ${stats.unassigned_shifts} shifts remain unassigned. Check employee availabilities.`,
          });
        } else if (stats.unassigned_shifts > 0) {
          setMsg({
            type: 'success',
            text: `Schedule generated! ${stats.total_shifts_scheduled} shifts assigned to ${stats.workers_used} employees. ${stats.unassigned_shifts} shifts could not be assigned.`,
          });
        } else {
          setMsg({
            type: 'success',
            text: `Schedule generated successfully! ${stats.total_shifts_scheduled} shifts assigned to ${stats.workers_used} employees.`,
          });
        }

        // Refresh the rosters to show the newly assigned shifts
        const dates = getDateRange();
        const newRostersByDate = new Map<string, Roster[]>();
        await Promise.all(
          dates.map(async (date) => {
            const dateStr = formatDate(date);
            const rosters = await fetchRostersForDate(dateStr);
            newRostersByDate.set(dateStr, rosters ?? []);
          }),
        );
        setRostersByDate(newRostersByDate);
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      console.error('Auto-scheduling error:', err);
      setMsg({
        type: 'error',
        text:
          err?.response?.data?.error ||
          err?.response?.data?.detail ||
          'Auto-scheduling failed',
      });
    } finally {
      setAutoScheduleLoading(false);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Snackbar
        open={!!msg}
        autoHideDuration={4000}
        onClose={() => setMsg(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        {msg ? (
          <Alert
            onClose={() => setMsg(null)}
            severity={msg.type}
            variant="filled"
          >
            {msg.text}
          </Alert>
        ) : undefined}
      </Snackbar>

      {/* Header Controls */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(_, val) => val && setViewMode(val)}
            size="small"
          >
            <ToggleButton value="1d">1d</ToggleButton>
            <ToggleButton value="3d">3d</ToggleButton>
            <ToggleButton value="7d">7d</ToggleButton>
            <ToggleButton value="1m">1m</ToggleButton>
          </ToggleButtonGroup>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={() => navigateDate('prev')} size="small">
              <ChevronLeft />
            </IconButton>
            <IconButton
              onClick={goToToday}
              size="small"
              sx={{ color: colors.light.primary }}
            >
              <CalendarToday />
            </IconButton>
            <IconButton onClick={() => navigateDate('next')} size="small">
              <ChevronRight />
            </IconButton>
          </Box>

          <Typography
            variant="h5"
            sx={{ fontWeight: 600, color: colors.light.heading }}
          >
            {formatDisplayDate(currentDisplayDate)}
          </Typography>
        </Box>

        {viewMode === '1m' && (
          <Button
            variant="contained"
            startIcon={
              autoScheduleLoading ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <AutoAwesome />
              )
            }
            onClick={handleAutoSchedule}
            disabled={autoScheduleLoading}
            sx={{
              bgcolor: colors.light.primary,
              '&:hover': { bgcolor: colors.light.primaryHover },
              textTransform: 'none',
              fontWeight: 600,
            }}
          >
            {autoScheduleLoading ? 'Generating...' : 'Auto-Schedule'}
          </Button>
        )}
      </Box>

      {/* Date Cards */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {getDateRange().map((date) => {
          const dateStr = formatDate(date);
          const isExpanded = expandedDates.has(dateStr) || viewMode === '1d';
          const rosters = rostersByDate.get(dateStr) || [];
          const today = isToday(date);

          return loading ? (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '40vh',
                width: '100%',
              }}
            >
              <CircularProgress size={60} thickness={5} />
            </Box>
          ) : (
            <Card
              key={dateStr}
              sx={{
                border: today ? '2px solid' : '1px solid',
                borderColor: today
                  ? colors.light.primary
                  : colors.light.background,
                bgcolor: today ? colors.light.divider : colors.light.background,
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: viewMode !== '1d' ? 'pointer' : 'default',
                  }}
                  onClick={() =>
                    viewMode !== '1d' && toggleDateExpanded(dateStr)
                  }
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 600, color: colors.light.heading }}
                    >
                      {date.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </Typography>
                    {today && (
                      <Chip
                        label="Today"
                        size="small"
                        sx={{
                          bgcolor: colors.light.primary,
                          color: colors.light.background,
                        }}
                      />
                    )}
                    <Chip
                      label={`${rosters.length} rosters`}
                      size="small"
                      sx={{
                        bgcolor: colors.light.secondaryText,
                        color: colors.light.background,
                      }}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1 }}>
                    {isExpanded && (
                      <Box>
                        <Tooltip title="Add Roster">
                          <IconButton
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDate(dateStr);
                              setIsRosterOpen(true);
                            }}
                          >
                            <PlaylistAdd fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Use Template">
                          <IconButton
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDate(dateStr);
                              setIsTemplateOpen(true);
                            }}
                          >
                            <BuildCircle fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    )}
                    {viewMode !== '1d' && (
                      <IconButton size="small">
                        {isExpanded ? <ExpandLess /> : <ExpandMore />}
                      </IconButton>
                    )}
                  </Box>
                </Box>

                <Collapse in={isExpanded}>
                  <Box
                    sx={{
                      mt: 2,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    {loading ? (
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          height: '40vh',
                          width: '100%',
                        }}
                      >
                        <CircularProgress size={60} thickness={5} />
                      </Box>
                    ) : (
                      rosters.map((roster) => (
                        <Box
                          key={roster.id}
                          sx={{
                            p: 2,
                            bgcolor: colors.light.surface,
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: colors.light.divider,
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              mb: 2,
                            }}
                          >
                            <Typography
                              variant="h6"
                              sx={{
                                fontWeight: 600,
                                color: colors.light.heading,
                              }}
                            >
                              {roster.roster_name}
                            </Typography>
                            <Box>
                              <Tooltip title="Create Shift">
                                <IconButton
                                  onClick={() => {
                                    setShiftRoster(roster.id);
                                    setSelectedDate(dateStr);
                                    setIsShiftOpen(true);
                                  }}
                                >
                                  <EventAvailable />
                                </IconButton>
                              </Tooltip>

                              <Tooltip title="Delete Roster">
                                <IconButton
                                  onClick={() => {
                                    setSelectedDate(dateStr);
                                    handleRosterDelete(roster.id);
                                  }}
                                >
                                  <DeleteOutline />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </Box>

                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 1,
                            }}
                          >
                            {loading ? (
                              <Box
                                sx={{
                                  display: 'flex',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  height: '40vh',
                                  width: '100%',
                                }}
                              >
                                <CircularProgress size={60} thickness={5} />
                              </Box>
                            ) : roster.shifts.length === 0 ? (
                              <Typography
                                sx={{
                                  color: colors.warning,
                                  fontStyle: 'italic',
                                  py: 2,
                                  textAlign: 'center',
                                }}
                              >
                                No shifts created yet
                              </Typography>
                            ) : (
                              roster.shifts.map((shift) => (
                                <Box
                                  key={shift.shiftId}
                                  onClick={() => {
                                    setAssignShift(String(shift.shiftId));
                                    setSelectedDate(dateStr);
                                    getValidUsers(
                                      shift.role,
                                      shift.start_time,
                                      shift.end_time,
                                      dateStr,
                                      shift.shiftId ?? undefined,
                                    );
                                    setIsAssignShift(true);
                                  }}
                                  sx={{
                                    p: 2,
                                    bgcolor:
                                      shift.assigned === 'Unassigned'
                                        ? colors.shift.unassigned.bg
                                        : colors.shift.assigned.bg,
                                    ...(shift.isOvernight
                                      ? {
                                          backgroundColor:
                                            colors.overnight.background,
                                        }
                                      : {}),

                                    border: `2px solid ${
                                      shift.assigned === 'Unassigned'
                                        ? colors.shift.unassigned.border
                                        : colors.shift.assigned.border
                                    }`,
                                    ...(shift.isOvernight
                                      ? {
                                          border: `2px solid ${colors.overnight.background}`,
                                        }
                                      : {}),
                                    borderRadius: 1,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    '&:hover': {
                                      bgcolor:
                                        shift.assigned === 'Unassigned'
                                          ? colors.shift.unassigned.bgHover
                                          : colors.shift.assigned.bgHover,
                                    },
                                  }}
                                >
                                  <Box
                                    sx={{
                                      display: 'flex',
                                      gap: 3,
                                      alignItems: 'center',
                                    }}
                                  >
                                    <Tooltip title="Delete Shift">
                                      <IconButton
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedDate(dateStr);
                                          handleShiftDelete(
                                            shift.shiftId,
                                            roster.id,
                                          );
                                          setIsAssignShift(false);
                                        }}
                                      >
                                        <DeleteOutline />
                                      </IconButton>
                                    </Tooltip>
                                    <Chip
                                      label={
                                        shift.role === Role.TeamLeader
                                          ? 'TL'
                                          : 'TM'
                                      }
                                      size="small"
                                      sx={{
                                        bgcolor: shift.isOvernight
                                          ? colors.light.background
                                          : colors.light.heading,
                                        color: shift.isOvernight
                                          ? colors.light.heading
                                          : colors.light.background,
                                        fontWeight: 600,
                                      }}
                                    />
                                    <Typography
                                      sx={{
                                        fontWeight: 600,
                                        color: shift.isOvernight
                                          ? colors.overnight.primaryText
                                          : colors.light.heading,
                                      }}
                                    >
                                      {shift.start_time} - {shift.end_time}
                                    </Typography>
                                  </Box>
                                  {shift.isOvernight && (
                                    <Typography
                                      variant="subtitle1"
                                      component="span"
                                      sx={{
                                        fontWeight: 'bold',
                                        color: 'white',
                                      }}
                                    >
                                      Overnight Shift
                                    </Typography>
                                  )}

                                  <Typography
                                    sx={{
                                      fontWeight: 600,
                                      color:
                                        shift.assigned === 'Unassigned'
                                          ? colors.shift.unassigned.text
                                          : colors.shift.assigned.text,
                                    }}
                                  >
                                    {shift.assigned}
                                  </Typography>
                                </Box>
                              ))
                            )}
                          </Box>
                        </Box>
                      ))
                    )}

                    {rosters.length === 0 && (
                      <Typography
                        sx={{
                          color: colors.warning,
                          fontStyle: 'italic',
                          py: 3,
                          textAlign: 'center',
                        }}
                      >
                        No rosters for this date
                      </Typography>
                    )}
                  </Box>
                </Collapse>
              </CardContent>
            </Card>
          );
        })}
      </Box>

      {/* Dialogs */}
      <Dialog open={isRosterOpen} onClose={() => setIsRosterOpen(false)}>
        <DialogTitle sx={{ color: colors.light.heading, fontWeight: 600 }}>
          Create Roster
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            onSubmit={handleRosterSubmit}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}
          >
            <TextField
              id="rostertype"
              name="rostertype"
              label="Roster Name"
              fullWidth
              required
            />
            <Button
              type="submit"
              variant="contained"
              sx={{
                bgcolor: colors.light.primary,
                '&:hover': { bgcolor: colors.light.primaryHover },
              }}
            >
              Submit
            </Button>
          </Box>
        </DialogContent>
      </Dialog>

      <Dialog open={isShiftOpen} onClose={() => setIsShiftOpen(false)}>
        <DialogTitle sx={{ color: colors.light.heading, fontWeight: 600 }}>
          Create Shift
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            onSubmit={handleShiftSubmit}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}
          >
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                fullWidth
                label="Start Time"
                type="time"
                value={shiftStart}
                onChange={(e) => setShiftStart(e.target.value)}
                required
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                fullWidth
                label="End Time"
                type="time"
                value={shiftEnd}
                onChange={(e) => setShiftEnd(e.target.value)}
                required
                InputLabelProps={{ shrink: true }}
              />
            </Box>
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                value={role}
                label="Role"
                onChange={(e) => setRole(e.target.value as Role)}
              >
                <MenuItem value={Role.TeamLeader}>Team Leader</MenuItem>
                <MenuItem value={Role.Employee}>Team Member</MenuItem>
              </Select>
            </FormControl>
            <Button
              type="submit"
              variant="contained"
              sx={{
                bgcolor: colors.light.primary,
                '&:hover': { bgcolor: colors.light.primaryHover },
              }}
            >
              Submit
            </Button>
          </Box>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isAssignShift}
        onClose={() => {
          setIsAssignShift(false);
          setBidders(new Set());
        }}
      >
        <DialogTitle sx={{ color: colors.light.heading, fontWeight: 600 }}>
          Assign Shift
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            onSubmit={handleAssignSubmit}
            sx={{
              display: 'flex',
              minWidth: '200px',
              flexDirection: 'column',
              gap: 2,
              pt: 1,
            }}
          >
            <FormControl fullWidth>
              <InputLabel> Assign Worker</InputLabel>
              <Select
                value={assignWorker}
                label="Assign Worker"
                onChange={(e) => {
                  const selected = options.find(
                    (opt) => opt.value === e.target.value,
                  );
                  if (selected) {
                    setWorker(selected.value.toString());
                  }
                }}
              >
                {options.map((worker) => (
                  <MenuItem key={worker.value} value={worker.value}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <span>{worker.label}</span>
                      {bidders.has(String(worker.value)) && (
                        <Chip label="bid placed" size="small" color="primary" />
                      )}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              type="submit"
              variant="contained"
              sx={{
                bgcolor: colors.light.primary,
                '&:hover': { bgcolor: colors.light.primaryHover },
              }}
            >
              Submit
            </Button>
          </Box>
        </DialogContent>
      </Dialog>

      {/* Dialogs */}
      <Dialog open={isTemplateOpen} onClose={() => setIsTemplateOpen(false)}>
        <DialogTitle sx={{ color: colors.light.heading, fontWeight: 600 }}>
          Set Template
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            onSubmit={handleTemplateSubmit}
            sx={{
              display: 'flex',
              minWidth: '200px',
              flexDirection: 'column',
              gap: 2,
              pt: 1,
            }}
          >
            <FormControl fullWidth>
              <InputLabel> Choose Template </InputLabel>
              <Select
                value={chosenTemplate}
                label="Choose Template"
                onChange={(e) => {
                  const selected = templates.find(
                    (opt) => opt.value.toString() === e.target.value.toString(),
                  );
                  if (selected) {
                    setChosenTemplate(selected.value.toString());
                  }
                }}
              >
                {templates.map((template) => (
                  <MenuItem key={template.value} value={template.value}>
                    {template.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              type="submit"
              variant="contained"
              sx={{
                bgcolor: colors.light.primary,
                '&:hover': { bgcolor: colors.light.primaryHover },
              }}
            >
              Submit
            </Button>
          </Box>
        </DialogContent>
      </Dialog>
    </Container>
  );
}
