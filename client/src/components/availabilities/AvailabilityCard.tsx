import React from 'react';

import { Card, CardContent, Typography, Stack, Button } from '@mui/material';

import DeleteAvailabilityButton from './DeleteAvailabilityButton';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '@shared/types/availability.types';
import { colors } from '../../theme/colors';

import { formatDate, checkPast, getDate, getTime } from '../../utils/dateUtils';

interface AvailabilityCardProps {
  availability: AvailabilityEntry;
  availabilities: AvailabilityEntry[];
  onEdit?: (_availability: AvailabilityEntry) => void;
  onDelete?: (_id: string, _deleteAll: boolean) => Promise<void>;
}

const AvailabilityCard: React.FC<AvailabilityCardProps> = ({
  availability,
  availabilities,
  onEdit,
  onDelete,
}) => {
  const { start, end, full_day } = availability;

  const isPast = checkPast(new Date(getDate(end)));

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
            <Typography sx={{ color: colors.heading }}>
              {formatDate(getDate(start))} - {formatDate(getDate(end))}
            </Typography>

            <Typography sx={{ color: colors.secondary }}>
              {full_day ? 'Full Day' : `${getTime(start)} - ${getTime(end)}`}
            </Typography>
          </Stack>

          <Stack sx={styles.rowStack}>
            {!isPast && onEdit && (
              <Button
                variant="outlined"
                size="small"
                sx={styles.editButton}
                onClick={() => {
                  if (!onEdit) return;
                  const parentAvailability = availability.parent_id
                    ? availabilities.find(
                        (a) => a.id === availability.parent_id,
                      )
                    : availability;
                  onEdit(parentAvailability || availability);
                }}
              >
                Edit
              </Button>
            )}

            {!isPast && onDelete && (
              <DeleteAvailabilityButton
                availabilityId={availability.id}
                isParent={
                  availability.repeat !== RepeatOptions.None &&
                  !availability.parent_id
                }
                onDelete={onDelete}
              />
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
    bgcolor: colors.surface,
    border: `1px solid ${colors.border}`,
    '&:hover': {
      borderColor: colors.primary,
    },
    mt: 1,
  },
  editButton: {
    color: colors.primary,
    border: `1px solid ${colors.primary}`,
    '&:hover': {
      bgcolor: colors.primary,
      color: colors.bg,
    },
  },
  deleteButton: {
    border: `1px solid ${colors.error}`,
    color: colors.error,
    '&:hover': {
      bgcolor: colors.error,
      color: colors.surface,
    },
  },
  rowStack: {
    flexDirection: 'row',
    gap: 1,
    justifyContent: 'space-between',
  },
};
