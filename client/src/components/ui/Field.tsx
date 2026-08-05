import { type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

// `.field` — label + control + optional hint, stacked.
export default function Field({
  label,
  hint,
  required,
  children,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: '5px', mb: '12px' }}
    >
      {label && (
        <Typography
          component="label"
          sx={{ fontSize: 12, fontWeight: 500, color: colors.heading }}
        >
          {label}
          {required && <span style={{ color: colors.error }}> *</span>}
        </Typography>
      )}
      {children}
      {hint && (
        <Typography sx={{ fontSize: 11, color: colors.secondary }}>
          {hint}
        </Typography>
      )}
    </Box>
  );
}
