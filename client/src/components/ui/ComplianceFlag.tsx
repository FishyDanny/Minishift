import { type ReactNode } from 'react';
import { Box, Stack } from '@mui/material';
import { colors } from '../../theme/colors';

// `.compliance-flag` — left-bordered callout for a compliance breach or consent state.
export default function ComplianceFlag({
  children,
  consented = false,
}: {
  children: ReactNode;
  consented?: boolean;
}) {
  const accent = consented ? colors.success : colors.error;
  const bg = consented ? colors.successSoft : colors.errorSoft;
  const text = consented ? colors.successText : colors.errorText;
  return (
    <Box
      sx={{
        borderLeft: `2px solid ${accent}`,
        backgroundColor: bg,
        color: text,
        padding: '9px 11px',
        borderRadius: `0 ${colors.radii.sm} ${colors.radii.sm} 0`,
        fontSize: 12,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="flex-start">
        {children}
      </Stack>
    </Box>
  );
}
