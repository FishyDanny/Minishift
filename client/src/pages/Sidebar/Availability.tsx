import { useState } from 'react';

import { Box, Typography, Paper, Stack, Button } from '@mui/material';

import CalendarView from 'src/components/calendar/CalendarView';
import CalendarHeader from 'src/components/calendar/CalendarHeader';
import AvailabilityModal from 'src/components/availabilities/AvailabilityModal';
import {
  AvailabilityEntry,
  DefaultWorkTimes,
} from '@shared/types/availability.types';
import { ViewMode } from '@shared/types/shift.types';
import { colors } from '../../theme/colors';
import {
  endOfDay,
  getShiftTimestamps,
  isToday,
  startOfDay,
} from 'src/utils/dateUtils';

const Availability = () => {
  const [viewMode] = useState<ViewMode>(ViewMode.Month); // now using enum
  const [currentDate, setCurrentDate] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedAvailability, setSelectedAvailability] =
    useState<AvailabilityEntry | null>(null);
  const [availabilities, setAvailabilities] = useState<AvailabilityEntry[]>([]);

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setMonth(currentDate.getMonth() - 1);
    } else {
      newDate.setMonth(currentDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleDateClick = (date: Date) => {
    const { dateString } = getShiftTimestamps(
      date,
      DefaultWorkTimes.start,
      DefaultWorkTimes.end,
    );

    const modalDate = new Date(dateString);

    setSelectedDate(modalDate);

    const existing = availabilities.find(
      (a) => modalDate >= a.date_start && modalDate <= a.date_end,
    );

    setSelectedAvailability(existing || null);
    setModalOpen(true);
  };

  const renderCellContent = (date: Date) => {
    const dayAvailabilities = availabilities.filter(
      (a) => startOfDay(a.date_start) <= date && endOfDay(a.date_end) >= date,
    );

    return dayAvailabilities.map((a) => {
      let displayStart = a.time_start;
      let displayEnd = a.time_end;

      if (!isToday(date, a.date_start))
        displayStart = DefaultWorkTimes.dayStart;
      if (!isToday(date, a.date_end)) displayEnd = DefaultWorkTimes.dayEnd;

      return (
        <div key={a.id} style={{ fontSize: 12, color: colors.dark.primary }}>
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
      <Typography variant="h4" sx={styles.pageTitle}>
        Availabilities
      </Typography>

      <Paper sx={styles.paperContainer}>
        <CalendarHeader
          viewMode={viewMode}
          currentDate={currentDate}
          navigateDate={navigateDate}
          goToToday={goToToday}
          onNewRequest={() => setModalOpen(true)}
        />

        <CalendarView
          viewMode={viewMode}
          currentDate={currentDate}
          onDateClick={handleDateClick}
          renderCellContent={renderCellContent}
        />
        <AvailabilityModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          date={selectedDate}
          availability={selectedAvailability}
          onSave={handleSaveAvailability}
        />
      </Paper>
    </Box>
  );
};

export default Availability;

// stylesheet
const styles = {
  pageContainer: {
    bgcolor: colors.dark.background,
    minHeight: '100vh',
    p: 4,
  },
  pageTitle: {
    color: colors.dark.heading,
    mb: 3,
  },
  paperContainer: {
    p: 2,
    mb: 4,
    bgcolor: colors.dark.surface,
    border: `1px solid ${colors.dark.divider}`,
  },
};
