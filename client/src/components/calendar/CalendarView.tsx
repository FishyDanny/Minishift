import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Stack,
} from '@mui/material';

import { DAYS_OF_WEEK, ViewMode } from '@shared/types/shift.types';
import {
  getDateRange,
  isToday,
  isCurrentMonth,
  getShiftTimestamps,
} from '../../utils/dateUtils';
import { colors } from '../../theme/colors';

interface CalendarViewProps<T = any> {
  viewMode: ViewMode;
  currentDate: Date;
  onDateClick?: (date: Date) => void;
  renderCellContent?: (date: Date) => React.ReactNode;
}
const CalendarView: React.FC<CalendarViewProps> = ({
  viewMode,
  currentDate,
  onDateClick,
  renderCellContent,
}) => {
  const dateRange = getDateRange(viewMode, currentDate);

  //month view
  if (viewMode === '1m') {
    const weeks: Date[][] = [];
    for (let i = 0; i < dateRange.length; i += 7) {
      weeks.push(dateRange.slice(i, i + 7));
    }

    return (
      <TableContainer
        component={Paper}
        sx={{ bgcolor: colors.dark.background }}
      >
        <Table>
          <TableHead>
            <TableRow>
              {DAYS_OF_WEEK.map((day) => (
                <TableCell key={day} align="center" sx={styles.daysHeader}>
                  {day}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {weeks.map((week, i) => (
              <TableRow key={i}>
                {week.map((date, j) => {
                  const today = isToday(date, currentDate);
                  const inMonth = isCurrentMonth(date, currentDate);
                  return (
                    <TableCell
                      key={j}
                      onClick={() => onDateClick?.(date)}
                      sx={{
                        ...styles.monthCell,
                        bgcolor: today
                          ? colors.dark.primary
                          : colors.dark.surface,
                        opacity: inMonth ? 1 : 0.4,
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={today ? 'bold' : 'normal'}
                        color={
                          today
                            ? colors.dark.background
                            : colors.dark.secondaryText
                        }
                        sx={{ mb: 0.5 }}
                      >
                        {date.getDate()}
                      </Typography>
                      <Stack spacing={0.5}>{renderCellContent?.(date)}</Stack>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  //days view
  return (
    <TableContainer component={Paper} sx={{ bgcolor: colors.dark.background }}>
      <Table>
        <TableHead>
          <TableRow>
            {dateRange.map((date, i) => {
              const today = isToday(date, currentDate);
              return (
                <TableCell
                  key={i}
                  align="center"
                  sx={{
                    ...styles.daysHeader,
                    bgcolor: today ? colors.dark.primary : colors.dark.surface,
                    color: today ? colors.dark.background : colors.dark.heading,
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
            {dateRange.map((date, i) => (
              <TableCell
                key={i}
                onClick={() => onDateClick?.(date)}
                sx={{
                  ...styles.dayCell,
                  bgcolor: isToday(date, currentDate)
                    ? colors.dark.primary
                    : colors.dark.surface,
                }}
              >
                <Stack spacing={0.5}>{renderCellContent?.(date)}</Stack>
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default CalendarView;

// stylesheet
const styles = {
  daysHeader: {
    fontWeight: 'bold',
    borderRight: '1px solid',
    borderColor: colors.dark.divider,
    py: 1,
    color: colors.dark.heading,
    minWidth: 120,
    width: 120,
    minHeight: 120,
  },
  monthCell: {
    cursor: 'pointer',
    verticalAlign: 'top',
    p: 2,
    borderRight: '1px solid',
    borderColor: colors.dark.divider,
    '&:hover': {
      bgcolor: colors.dark.primaryHover,
    },
  },
  dayCell: {
    cursor: 'pointer',
    verticalAlign: 'top',
    p: 1,
    borderRight: '1px solid',
    borderColor: colors.dark.divider,
    '&:hover': {
      bgcolor: colors.dark.primaryHover,
    },
  },
};
