import React from 'react';
import { Button } from '@mui/material';
import { colors } from '../../theme/colors';
import DeleteAvailabilityModal from './DeleteAvailabilityModal';

interface DeleteAvailabilityButtonProps {
  availabilityId: string;
  isParent: boolean;
  onDelete: (_id: string, _deleteAll: boolean) => Promise<void>;
}

const DeleteAvailabilityButton: React.FC<DeleteAvailabilityButtonProps> = ({
  availabilityId,
  isParent,
  onDelete,
}) => {
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const handleDeleteClick = async () => {
    if (isParent) {
      setConfirmOpen(true);
    } else {
      await onDelete(availabilityId, false);
    }
  };

  const handleConfirmDelete = async (deleteAll: boolean) => {
    await onDelete(availabilityId, deleteAll);
    setConfirmOpen(false);
  };

  return (
    <>
      <Button
        variant="outlined"
        size="small"
        sx={styles.deleteButton}
        onClick={handleDeleteClick}
      >
        Delete
      </Button>

      {isParent && (
        <DeleteAvailabilityModal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onDelete={handleConfirmDelete}
          initialDeleteAll={false}
        />
      )}
    </>
  );
};

export default DeleteAvailabilityButton;

const styles = {
  deleteButton: {
    border: `1px solid ${colors.error}`,
    color: colors.error,
    '&:hover': {
      bgcolor: colors.error,
      color: colors.light.surface,
    },
  },
};
