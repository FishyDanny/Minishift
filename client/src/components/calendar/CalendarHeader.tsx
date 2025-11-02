import React from 'react';

import { Typography, Stack, IconButton, Button } from '@mui/material';
import { ChevronLeft, ChevronRight, CalendarToday } from '@mui/icons-material';

import { formatDate, getDateRange } from '../../utils/dateUtils';
import { ViewMode } from '@shared/types/shift.types';
import { colors } from '../../theme/colors';

interface CalendarHeaderProps {
  viewMode: ViewMode;
  currentDate: Date;
  navigateDate: (_direction: 'prev' | 'next') => void;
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
    <Stack sx={styles.headerContainer}>
      <Stack direction="row" alignItems="center">
        <IconButton onClick={() => navigateDate('prev')} sx={styles.iconButton}>
          <ChevronLeft sx={styles.icon} />
        </IconButton>

        <IconButton onClick={goToToday} size="medium" sx={styles.todayButton}>
          <CalendarToday sx={styles.icon} />
        </IconButton>

        <IconButton onClick={() => navigateDate('next')} sx={styles.iconButton}>
          <ChevronRight sx={styles.icon} />
        </IconButton>

        <Typography variant="h5" sx={styles.title}>
          {title}
        </Typography>
      </Stack>
      {window.location.pathname === '/availability' && (
        <Button sx={styles.newReqButton} onClick={onNewRequest}>
          New Request
        </Button>
      )}
    </Stack>
  );
};

export default CalendarHeader;

//stylesheet
const styles = {
  headerContainer: {
    p: 1,
    border: `1px solid ${colors.light.divider}`,
    borderRadius: 1,
    display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'row',
  },
  iconButton: {
    color: colors.light.heading,
    '&:hover': { bgcolor: colors.light.divider },
  },
  todayButton: {
    color: colors.light.primary,
    '&:hover': { bgcolor: colors.light.divider },
  },
  icon: {
    fontSize: 20,
  },
  title: {
    ml: 1,
    color: colors.light.heading,
  },
  newReqButton: {
    color: colors.light.primary,
    '&:hover': { bgcolor: colors.light.divider },
  },
};
