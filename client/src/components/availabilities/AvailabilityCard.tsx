import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Chip,
  Button,
} from '@mui/material';

import { AvailabilityEntry } from '@shared/types/availability.types';
import { colors } from '../../theme/colors';
import { formatDate, checkPast } from 'src/utils/dateUtils';

interface AvailabilityCardProps {
  availability: AvailabilityEntry;
  overridesCount?: number;
  onEdit?: (availability: AvailabilityEntry) => void;
  onDelete: (id: string) => void;
}

const AvailabilityCard: React.FC<AvailabilityCardProps> = ({
  availability,
  overridesCount,
  onEdit,
  onDelete,
}) => {
  const { date_start, date_end, time_start, time_end, full_day } = availability;

  const isPast = checkPast(date_end);

  return (
    <Card
      sx={{
        ...styles.card,
        opacity: isPast ? 0.5 : 1,
      }}
    >
      <CardContent>
        <Stack spacing={1} sx={styles.rowStack}>
          <Stack>
            <Typography sx={{ color: colors.dark.heading }}>
              {formatDate(date_start)} - {formatDate(date_end)}
            </Typography>

            <Typography sx={{ color: colors.dark.secondaryText }}>
              {full_day ? 'Full Day' : `${time_start} - ${time_end}`}
            </Typography>

            {overridesCount && overridesCount > 0 && (
              <Chip
                label={`${overridesCount} override${overridesCount > 1 ? 's' : ''}`}
                size="small"
                sx={styles.overrideChip}
              />
            )}
          </Stack>

          <Stack sx={styles.rowStack}>
            {!isPast && onEdit && (
              <Button
                variant="outlined"
                size="small"
                sx={styles.editButton}
                onClick={() => onEdit(availability)}
              >
                Edit
              </Button>
            )}

            {!isPast && (
              <Button
                variant="outlined"
                size="small"
                sx={styles.deleteButton}
                onClick={() => onDelete(availability.id)}
              >
                Delete
              </Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
};

export default AvailabilityCard;

const styles = {
  card: {
    bgcolor: colors.dark.surface,
    border: `1px solid ${colors.dark.divider}`,
    '&:hover': {
      borderColor: colors.dark.primary,
    },
    mt: 1,
  },
  overrideChip: {
    bgcolor: colors.warning,
    color: colors.dark.surface,
    fontWeight: 500,
    width: 'fit-content',
  },
  editButton: {
    color: colors.dark.primary,
    border: `1px solid ${colors.dark.primary}`,
    '&:hover': {
      bgcolor: colors.dark.primary,
      color: colors.dark.background,
    },
  },
  deleteButton: {
    border: `1px solid ${colors.error}`,
    color: colors.error,
    '&:hover': {
      bgcolor: colors.error,
      color: colors.dark.surface,
    },
  },
  rowStack: {
    flexDirection: 'row',
    gap: 1,
    justifyContent: 'space-between',
  },
};
