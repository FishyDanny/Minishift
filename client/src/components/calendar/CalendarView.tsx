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
  endOfDay,
  checkPast,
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
        sx={{ bgcolor: colors.light.background }}
      >
        <Table>
          <TableHead>
            <TableRow>
              {DAYS_OF_WEEK.map((day) => (
                <TableCell key={day} sx={styles.daysHeader}>
                  {day}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {weeks.map((week, i) => (
              <TableRow key={i}>
                {week.map((date, j) => {
                  const today = isToday(date, new Date());
                  const inMonth = isCurrentMonth(date, currentDate);
                  return (
                    <TableCell
                      key={j}
                      className={checkPast(date) ? 'past' : 'future'}
                      onClick={() => {
                        if (checkPast(date)) return;
                        onDateClick?.(date);
                      }}
                      sx={{
                        ...styles.monthCell,
                        bgcolor: today
                          ? colors.light.primary
                          : colors.light.surface,
                        opacity: inMonth ? 1 : 0.4,
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={today ? 'bold' : 'normal'}
                        color={
                          today
                            ? colors.light.background
                            : colors.light.secondaryText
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
    <TableContainer component={Paper} sx={{ bgcolor: colors.light.background }}>
      <Table>
        <TableHead>
          <TableRow>
            {dateRange.map((date, i) => {
              return (
                <TableCell
                  key={i}
                  className={endOfDay(date) < new Date() ? 'past' : 'future'}
                  onClick={() => {
                    if (endOfDay(date) < new Date()) return;
                    onDateClick?.(date);
                  }}
                  sx={{
                    ...styles.dayCell,
                    bgcolor: isToday(date, new Date())
                      ? colors.light.primary
                      : colors.light.surface,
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
                  bgcolor: isToday(date, new Date())
                    ? colors.light.primary
                    : colors.light.surface,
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
    borderColor: colors.light.divider,
    py: 1,
    color: colors.light.heading,
    minWidth: 120,
    width: 120,
    minHeight: 120,
    textAlign: 'center',
  },
  monthCell: {
    verticalAlign: 'top',
    p: 2,
    borderRight: '1px solid',
    borderColor: colors.light.divider,
    '&.past': {
      cursor: 'not-allowed',
      '&:hover': {
        bgcolor: colors.light.divider,
      },
    },
    '&.future': {
      cursor: 'pointer',
      '&:hover': {
        bgcolor: colors.light.primaryHover,
      },
    },
  },
  dayCell: {
    verticalAlign: 'top',
    p: 1,
    borderRight: '1px solid',
    borderColor: colors.light.divider,
    '&.past': {
      cursor: 'not-allowed',
      '&:hover': {
        bgcolor: colors.light.divider,
      },
    },
    '&.future': {
      cursor: 'pointer',
      '&:hover': {
        bgcolor: colors.light.primaryHover,
      },
    },
  },
};
