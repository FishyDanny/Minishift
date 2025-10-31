import React from 'react';

import { Typography, Stack, IconButton, Button } from '@mui/material';
import { ChevronLeft, ChevronRight, CalendarToday } from '@mui/icons-material';

import { formatDate, getDateRange } from '../../utils/dateUtils';
import { ViewMode } from '@shared/types/shift.types';
import { colors } from '../../theme/colors';

interface CalendarHeaderProps {
  viewMode: ViewMode;
  currentDate: Date;
  navigateDate: (direction: 'prev' | 'next') => void;
  goToToday: () => void;
  onNewRequest?: () => void;
}

const CalendarHeader: React.FC<CalendarHeaderProps> = ({
  viewMode,
  currentDate,
  navigateDate,
  goToToday,
  onNewRequest,
}) => {
  const dateRange = getDateRange(viewMode, currentDate);

  const title =
    viewMode === '1d'
      ? formatDate(currentDate)
      : viewMode === '1m'
        ? currentDate.toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
          })
        : `${formatDate(dateRange[0])} - ${formatDate(dateRange[dateRange.length - 1])}`;

  return (
    <Stack direction="row" sx={styles.headerContainer}>
      <Stack direction="row" spacing={1} alignItems="center">
        <IconButton
          onClick={() => navigateDate('prev')}
          size="small"
          sx={styles.iconButton}
        >
          <ChevronLeft sx={styles.icon} />
        </IconButton>

        <IconButton onClick={goToToday} size="medium" sx={styles.todayButton}>
          <CalendarToday sx={styles.icon} />
        </IconButton>

        <IconButton
          onClick={() => navigateDate('next')}
          size="small"
          sx={styles.iconButton}
        >
          <ChevronRight sx={styles.icon} />
        </IconButton>

        <Typography variant="h5" sx={styles.title}>
          {title}
        </Typography>
      </Stack>
      <Button sx={styles.newReqButton} onClick={onNewRequest}>
        New Request
      </Button>
    </Stack>
  );
};

export default CalendarHeader;

//stylesheet
const styles = {
  headerContainer: {
    bgcolor: colors.dark.surface,
    p: 1,
    border: `1px solid ${colors.dark.divider}`,
    borderRadius: 1,
    mb: 2,
    display: 'flex', // make it a flex container
    alignItems: 'center', // vertical alignment of items
    justifyContent: 'space-between',
  },
  iconButton: {
    color: colors.dark.heading,
    '&:hover': { bgcolor: colors.dark.divider },
  },
  todayButton: {
    color: colors.dark.primary,
    '&:hover': { bgcolor: colors.dark.divider },
  },
  icon: {
    fontSize: 20,
  },
  title: {
    ml: 1,
    color: colors.dark.heading,
  },
  newReqButton: {
    color: colors.dark.primary,
    '&:hover': { bgcolor: colors.dark.divider },
  },
};
