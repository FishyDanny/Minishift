import { type ReactNode } from 'react';
import { Box, type SxProps, type Theme } from '@mui/material';
import { colors } from '../../theme/colors';

// `.kbd` — mono keyboard shortcut chip.
export default function Kbd({
  children,
  sx,
}: {
  children: ReactNode;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      component="kbd"
      sx={{
        fontFamily: colors.fontMono,
        fontSize: '10.5px',
        color: colors.secondary,
        backgroundColor: colors.surface2,
        border: `1px solid ${colors.borderStrong}`,
        borderBottomWidth: 2,
        borderRadius: 4,
        padding: '1px 5px',
        lineHeight: 1.4,
        // No keyboard on a phone, so no shortcut hints either.
        '@media (hover: none), (max-width: 600px)': { display: 'none' },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
