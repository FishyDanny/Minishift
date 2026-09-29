import { type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

// `.field` — label + control + optional hint, stacked.
//
// Pass `htmlFor` to tie the label to its control. The label then also gets the
// id `${htmlFor}-label`, which is what an MUI Select wants as its `labelId`
// (a Select is a button-like combobox, not a native input, so `htmlFor` alone
// does not name it).
export default function Field({
  label,
  hint,
  required,
  htmlFor,
  children,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: '5px', mb: '12px' }}
    >
      {label && (
        <Typography
          component="label"
          htmlFor={htmlFor}
          id={htmlFor ? `${htmlFor}-label` : undefined}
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
