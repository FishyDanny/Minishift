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
      bgcolor: colors.surface,
      color: colors.heading,
    },
  },
  title: {
    color: colors.heading,
  },
  content: {
    pt: 1,
  },
  text: {
    color: colors.secondary,
  },
  toggleButton: (active: boolean) => ({
    color: active ? colors.surface : colors.heading,
    bgcolor: active ? colors.primary : colors.surface,
    border: `1px solid ${colors.primary}`,
    '&:hover': {
      bgcolor: active ? colors.primaryHover : colors.surface,
    },
    textTransform: 'none',
  }),
  cancelButton: {
    color: colors.primary,
  },
  deleteButton: {
    color: colors.surface,
    bgcolor: colors.error,
    '&:hover': {
      opacity: 0.9,
    },
  },
};
