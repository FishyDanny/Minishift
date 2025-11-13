import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { colors } from '../../theme/colors';

interface DeleteAvailabilityModalProps {
  open: boolean;
  onClose: () => void;
  onDelete: (_deleteAll: boolean) => void;
  initialDeleteAll?: boolean;
}

const DeleteAvailabilityModal: React.FC<DeleteAvailabilityModalProps> = ({
  open,
  onClose,
  onDelete,
  initialDeleteAll = false,
}) => {
  const [deleteAll, setDeleteAll] = React.useState(initialDeleteAll);

  React.useEffect(() => {
    setDeleteAll(initialDeleteAll);
  }, [initialDeleteAll, open]);

  return (
    <Dialog open={open} onClose={onClose} sx={styles.dialog}>
      <DialogTitle sx={styles.title}>Delete Availability</DialogTitle>
      <DialogContent sx={styles.content}>
        <Typography sx={styles.text}>
          Do you want to delete only this availability or all repeats in the
          series?
        </Typography>
        <Stack direction="row" mt={2}>
          <ToggleButtonGroup
            value={deleteAll ? 'all' : 'single'}
            exclusive
            onChange={(_, newValue) => {
              if (newValue) setDeleteAll(newValue === 'all');
            }}
          >
            <ToggleButton
              value="single"
              sx={styles.toggleButton(deleteAll === false)}
            >
              Only This
            </ToggleButton>
            <ToggleButton
              value="all"
              sx={styles.toggleButton(deleteAll === true)}
            >
              All Repeats
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button sx={styles.cancelButton} onClick={onClose}>
          Cancel
        </Button>
        <Button
          sx={styles.deleteButton}
          onClick={() => {
            onDelete(deleteAll);
            onClose();
          }}
        >
          Confirm Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DeleteAvailabilityModal;

const styles = {
  dialog: {
    '& .MuiDialog-paper': {
      bgcolor: colors.light.surface,
      color: colors.light.heading,
    },
  },
  title: {
    color: colors.light.heading,
  },
  content: {
    pt: 1,
  },
  text: {
    color: colors.light.secondaryText,
  },
  toggleButton: (active: boolean) => ({
    color: active ? colors.light.surface : colors.light.heading,
    bgcolor: active ? colors.light.primary : colors.light.surface,
    border: `1px solid ${colors.light.primary}`,
    '&:hover': {
      bgcolor: active ? colors.light.primaryHover : colors.light.surface,
    },
    textTransform: 'none',
  }),
  cancelButton: {
    color: colors.light.primary,
  },
  deleteButton: {
    color: colors.light.surface,
    bgcolor: colors.error,
    '&:hover': {
      opacity: 0.9,
    },
  },
};
