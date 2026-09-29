import { type ReactNode } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Box,
} from '@mui/material';
import { colors } from '../../theme/colors';
import Icon from './Icon';

// `.modal/.modal-head/.modal-body/.modal-foot/.close-x` — standard dialog.
export default function Modal({
  open,
  onClose,
  title,
  children,
  foot,
  size = 'md',
  closeOnBackdrop = true,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children?: ReactNode;
  foot?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  closeOnBackdrop?: boolean;
}) {
  const maxWidth = size === 'lg' ? 760 : size === 'sm' ? 440 : 520;
  return (
    <Dialog
      open={open}
      onClose={closeOnBackdrop ? onClose : undefined}
      maxWidth={false}
      PaperProps={{ sx: { width: '100%', maxWidth, margin: '20px' } }}
    >
      {title && (
        <DialogTitle
          sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: 1 }}
        >
          <Box sx={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{title}</Box>
          <IconButton
            onClick={onClose}
            size="small"
            aria-label="Close"
            sx={{ color: colors.secondary }}
          >
            <Icon name="x" size={18} />
          </IconButton>
        </DialogTitle>
      )}
      <DialogContent sx={{ color: colors.text }}>{children}</DialogContent>
      {foot && <DialogActions>{foot}</DialogActions>}
    </Dialog>
  );
}
