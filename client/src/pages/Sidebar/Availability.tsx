import { useEffect, useState } from 'react';

import {
  Box,
  Typography,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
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
  formatTime,
  getShiftTimestamps,
  isToday,
  startOfDay,
} from 'src/utils/dateUtils';
import { colors } from '../../theme/colors';
import { sortAvailabilities } from 'src/utils/availabilityUtils';
import { getAvailabilitiesForMonth } from 'src/api/availability.api';
import { getUser } from 'src/utils/sessionUtils';

const Availability = () => {
  const [viewMode] = useState<ViewMode>(ViewMode.Month);
  const [listView, setListView] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedAvailability, setSelectedAvailability] =
    useState<AvailabilityEntry | null>(null);
  const [availabilities, setAvailabilities] = useState<AvailabilityEntry[]>([]);

  const user = getUser();
  if (!user) throw new Error('User not found');

  useEffect(() => {
    const fetchAvailabilities = async () => {
      try {
        const month = currentDate.getMonth() + 1;
        const year = currentDate.getFullYear();
        const company_id = user.company_id;
        if (!company_id) throw new Error('Company not found');

        const data = await getAvailabilitiesForMonth(month, year, company_id);
        console.log(data);
        const flattened: AvailabilityEntry[] = Object.values(data)
          .flat()
          .map((a: any) => ({
            id: a.id,
            start: a.start,
            end: a.end,
            full_day: a.full_day ?? false,
            repeat: a.repeat ?? 'None',
            employee_id: a.employee_id,
            parent_id: a.parent_id ?? null,
            repeatEnd: a.repeat_end ?? null,
            company_id: a.company_id,
          }));

        setAvailabilities(flattened);
      } catch (err) {
        console.error('Failed to fetch availabilities:', err);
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

    if (endOfDay(date) < now) return;

    const { startString, endString } = getShiftTimestamps(
      date,
      DefaultWorkTimes.start,
      DefaultWorkTimes.end,
    );

    const modalDate = new Date(startString);
    setSelectedDate(modalDate);
    setModalOpen(true);
  };
  const handleDeleteAvailability = (id: string) => {
    setAvailabilities((prev) => prev.filter((a) => a.id !== id));
  };

  const renderCellContent = (date: Date) => {
    const dayAvailabilities = availabilities
      .filter(
        (a) =>
          startOfDay(new Date(a.start)) <= date &&
          endOfDay(new Date(a.end)) >= date,
      )
      .sort((a, b) => a.start.localeCompare(b.start));

    return dayAvailabilities.map((a) => {
      let displayStart = a.full_day
        ? DefaultWorkTimes.dayStart
        : formatTime(a.start);
      let displayEnd = a.full_day ? DefaultWorkTimes.dayEnd : formatTime(a.end);

      if (!isToday(date, new Date(a.start)))
        displayStart = DefaultWorkTimes.dayStart;
      if (!isToday(date, new Date(a.end))) displayEnd = DefaultWorkTimes.dayEnd;

      const now = new Date();
      const isPast = endOfDay(date) < now;
      const isTodayDate = isToday(date, now);

      let textColor = colors.light.primary;
      if (isPast) textColor = colors.light.secondaryText;
      else if (isTodayDate) textColor = colors.light.heading;

      return (
        <div key={a.id} style={{ fontSize: 12, color: textColor }}>
          {a.full_day ? 'Full Day' : `${displayStart} - ${displayEnd}`}
        </div>
      );
    });
  };

  const handleSaveAvailability = (availability: AvailabilityEntry) => {
    setAvailabilities((prev) => {
      const existingIndex = prev.findIndex((a) => a.id === availability.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = availability;
        return updated;
      } else {
        return [...prev, availability];
      }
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
          availabilities={availabilities.filter(
            (a) =>
              selectedDate &&
              startOfDay(new Date(a.start)) <= selectedDate &&
              endOfDay(new Date(a.end)) >= selectedDate,
          )}
          onSave={handleSaveAvailability}
          onDelete={handleDeleteAvailability}
        />
      </Paper>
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
};
