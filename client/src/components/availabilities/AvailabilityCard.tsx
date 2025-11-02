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
import { DefaultWorkTimes } from '@shared/types/availability.types';

interface AvailabilityCardProps {
  availability: AvailabilityEntry;
  overridesCount?: number;
  onEdit?: (_availability: AvailabilityEntry) => void;
  onDelete: (_id: string) => void;
}

const AvailabilityCard: React.FC<AvailabilityCardProps> = ({
  availability,
  overridesCount,
  onEdit,
  onDelete,
}) => {
  const { start, end, full_day } = availability;

  const startDate = new Date(start);
  const endDate = new Date(end);
  const isPast = checkPast(endDate);

  const startTime = startDate.toTimeString().substring(0, 5);
  const endTime = endDate.toTimeString().substring(0, 5);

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
            <Typography sx={{ color: colors.light.heading }}>
              {formatDate(startDate)} - {formatDate(endDate)}
            </Typography>

            <Typography sx={{ color: colors.light.secondaryText }}>
              {full_day ? 'Full Day' : `${startTime} - ${endTime}`}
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
    bgcolor: colors.light.surface,
    border: `1px solid ${colors.light.divider}`,
    '&:hover': {
      borderColor: colors.light.primary,
    },
    mt: 1,
  },
  overrideChip: {
    bgcolor: colors.warning,
    color: colors.light.surface,
    fontWeight: 500,
    width: 'fit-content',
  },
  editButton: {
    color: colors.light.primary,
    border: `1px solid ${colors.light.primary}`,
    '&:hover': {
      bgcolor: colors.light.primary,
      color: colors.light.background,
    },
  },
  deleteButton: {
    border: `1px solid ${colors.error}`,
    color: colors.error,
    '&:hover': {
      bgcolor: colors.error,
      color: colors.light.surface,
    },
  },
  rowStack: {
    flexDirection: 'row',
    gap: 1,
    justifyContent: 'space-between',
  },
};
