import { useEffect, useState } from 'react';

import {
  Box,
  Typography,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Snackbar,
  Alert,
} from '@mui/material';

import CalendarView from 'src/components/calendar/CalendarView';
import CalendarHeader from 'src/components/calendar/CalendarHeader';
import AvailabilityModal from 'src/components/availabilities/AvailabilityModal';
import AvailabilityCard from 'src/components/availabilities/AvailabilityCard';

import {
  AvailabilityEntry,
  DefaultWorkTimes,
} from '@shared/types/availability.types';
import { ViewMode } from '@shared/types/shift.types';

import {
  endOfDay,
  getDate,
  getShiftTimestamps,
  getTime,
} from 'src/utils/dateUtils';
import { colors } from '../../theme/colors';
import { sortAvailabilities } from 'src/utils/availabilityUtils';
import { getUser } from 'src/utils/sessionUtils';

import {
  getAvailabilities,
  deleteAvailability,
} from 'src/api/availability.api';

const Availability = () => {
  const [viewMode] = useState<ViewMode>(ViewMode.Month);
  const [listView, setListView] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedAvailability, setSelectedAvailability] =
    useState<AvailabilityEntry | null>(null);
  const [availabilities, setAvailabilities] = useState<AvailabilityEntry[]>([]);
  useState<AvailabilityEntry | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const user = getUser();
  if (!user) throw new Error('User not found');

  useEffect(() => {
    const fetchAvailabilities = async () => {
      try {
        const month = currentDate.getMonth() + 1;
        const year = currentDate.getFullYear();
        const data = await getAvailabilities(month, year);
        setAvailabilities(data[user.id] || []);
      } catch (err) {
        console.error('Failed to fetch availabilities:', err);
        const message = err instanceof Error ? err.message : 'Unknown error';
        setErrorMessage(message);
      }
    };

    fetchAvailabilities();
  }, [currentDate]);

  const navigateDate = (direction: 'prev' | 'next') => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + (direction === 'prev' ? -1 : 1);

    const newDate = new Date(year, month, 1);
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleDateClick = (date: Date) => {
    const now = new Date();

    // prevent user from adding avail to past dates
    if (endOfDay(date) < now) return;

    const { startString } = getShiftTimestamps(
      date,
      DefaultWorkTimes.start,
      DefaultWorkTimes.end,
    );

    const modalDate = new Date(startString);
    setSelectedDate(modalDate);
    setModalOpen(true);
  };

  const handleDeleteAvailability = async (id: string, deleteAll: boolean) => {
    try {
      await deleteAvailability(id, deleteAll);

      setAvailabilities((prev) => {
        if (deleteAll) {
          // Remove parent + all children
          return prev.filter((a) => a.id !== id && a.parent_id !== id);
        } else {
          // Remove parent AND all children temporarily
          const remaining = prev.filter(
            (a) => a.id !== id && a.parent_id !== id,
          );

          // Find children of the deleted parent
          const children = prev.filter((a) => a.parent_id === id);

          if (children.length > 0) {
            const newParent = { ...children[0], parent_id: null };
            const reassignedChildren = children
              .slice(1)
              .map((c) => ({ ...c, parent_id: newParent.id }));

            return [...remaining, newParent, ...reassignedChildren];
          }

          return remaining;
        }
      });

      // Reset modal if deleted availability was selected
      if (selectedAvailability?.id === id) {
        setSelectedAvailability(null);
        setSelectedDate(null);
        setModalOpen(false);
      }
    } catch (err) {
      console.error('Failed to delete availability:', err);
      const message = err instanceof Error ? err.message : 'Unknown error';
      setErrorMessage(message);
    }
  };

  const handleEdit = (availability: AvailabilityEntry) => {
    // If this is a child entry, find its parent in the list
    const parent = availability.parent_id
      ? availabilities.find((a) => a.id === availability.parent_id)
      : null;

    // Use the parent if it exists, otherwise the clicked availability
    const toEdit = parent || availability;

    setSelectedAvailability({ ...toEdit });
    setSelectedDate(new Date(getDate(toEdit.start)));
    setModalOpen(true);
  };

  const renderCellContent = (cellDate: Date) => {
    const shiftedDate = new Date(cellDate);
    shiftedDate.setDate(shiftedDate.getDate() + 1);
    const cellDateStr = shiftedDate.toISOString().slice(0, 10);

    const now = new Date();

    return availabilities
      .filter(
        (a) => getDate(a.start) <= cellDateStr && getDate(a.end) >= cellDateStr,
      )
      .map((a) => {
        const isPast = endOfDay(shiftedDate) < now;

        let displayStart: string;
        let displayEnd: string;

        if (getDate(a.start) === cellDateStr) {
          displayStart = getTime(a.start);
        } else {
          displayStart = '00:00';
        }

        if (getDate(a.end) === cellDateStr) {
          displayEnd = getTime(a.end);
        } else {
          displayEnd = '23:59';
        }

        return (
          <Box
            key={a.id}
            sx={{
              ...styles.currAvailPil,
              bgcolor: isPast ? colors.light.divider : colors.success,
              color: isPast ? colors.light.heading : colors.light.surface,
            }}
          >
            {a.full_day ? 'Full Day' : `${displayStart} - ${displayEnd}`}
          </Box>
        );
      });
  };
  const handleSaveAvailability = (
    avail: AvailabilityEntry | AvailabilityEntry[],
  ) => {
    const newAvailabilities = Array.isArray(avail) ? avail : [avail];

    setAvailabilities((prev) => {
      const parentIds = newAvailabilities
        .map((a) => a.parent_id || a.id)
        .filter(Boolean);

      const filtered = prev.filter(
        (a) =>
          !parentIds.includes(a.id) && !parentIds.includes(a.parent_id || ''),
      );

      return [...filtered, ...newAvailabilities.map((a) => ({ ...a }))];
    });
  };

  return (
    <Box sx={styles.pageContainer}>
      <Box sx={styles.titleContainer}>
        <Typography variant="h4" sx={styles.pageTitle}>
          Availabilities
        </Typography>
        <ToggleButtonGroup
          value={listView ? 'list' : 'calendar'}
          exclusive
          onChange={(_, newView) => {
            if (newView !== null) setListView(newView === 'list');
          }}
          sx={styles.toggleGroup}
        >
          <ToggleButton value="list">List View</ToggleButton>
          <ToggleButton value="calendar">Calendar View</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Paper sx={styles.paperContainer}>
        <CalendarHeader
          viewMode={viewMode}
          currentDate={currentDate}
          navigateDate={navigateDate}
          goToToday={goToToday}
          onNewRequest={() => {
            setSelectedDate(null);
            setSelectedAvailability(null);
            setModalOpen(true);
          }}
        />

        {listView ? (
          <Stack>
            {sortAvailabilities(availabilities, currentDate).map((a) => (
              <AvailabilityCard
                key={a.id}
                availability={a}
                availabilities={availabilities}
                onEdit={(availability) => {
                  setSelectedAvailability(availability);
                  setSelectedDate(new Date(availability.start));
                  setModalOpen(true);
                }}
                onDelete={handleDeleteAvailability}
              />
            ))}
          </Stack>
        ) : (
          <CalendarView
            viewMode={viewMode}
            currentDate={currentDate}
            onDateClick={handleDateClick}
            renderCellContent={renderCellContent}
          />
        )}
        <AvailabilityModal
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setSelectedDate(null);
            setSelectedAvailability(null);
          }}
          date={selectedDate}
          availability={selectedAvailability}
          availabilities={availabilities}
          onSave={handleSaveAvailability}
          onDelete={handleDeleteAvailability}
          onEdit={handleEdit}
        />
      </Paper>
      <Snackbar
        open={!!errorMessage}
        autoHideDuration={5000}
        onClose={() => setErrorMessage(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="error" onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Availability;

// stylesheet
const styles = {
  pageContainer: {
    bgcolor: colors.light.background,
    minHeight: '100vh',
    p: 4,
  },
  pageTitle: {
    color: colors.light.heading,
  },
  paperContainer: {
    p: 2,
    mb: 4,
    bgcolor: colors.light.surface,
    border: `1px solid ${colors.light.divider}`,
  },
  titleContainer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    mb: 2,
  },
  toggleGroup: {
    '& .MuiToggleButton-root': {
      color: colors.light.heading,
      borderColor: colors.light.divider,
      fontSize: 12,
      padding: '4px 8px',
      '&.Mui-selected': {
        color: colors.light.background,
        bgcolor: colors.light.primary,
        '&:hover': {
          bgcolor: colors.light.primaryHover,
        },
      },
      '&:hover': {
        bgcolor: colors.light.surface,
      },
    },
  },
  currAvailPil: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    px: 1.5,
    py: 0.5,
    borderRadius: '9999px',
    fontSize: { xs: '0.75rem', sm: '0.875rem' },
    fontWeight: 400,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '100%',
  },
};
