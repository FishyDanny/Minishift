import type { SxProps, Theme } from '@mui/material/styles';
import { type ReactNode } from 'react';
import { Box, Card, Stack, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

// `.card/.card-head/.card-body/.card-foot` — the base surface used everywhere.
export default function SectionCard({
  title,
  actions,
  foot,
  pad,
  variant = 'default',
  children,
  sx,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  foot?: ReactNode;
  /** Body padding override; defaults to 14px. */
  pad?: number | string;
  /** 'sharp' => radius 0 (data tables). */
  variant?: 'default' | 'sharp';
  children?: ReactNode;
  sx?: SxProps<Theme>;
}) {
  return (
    <Card
      variant="outlined"
      sx={[
        { borderRadius: variant === 'sharp' ? 0 : colors.radii.md },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {(title || actions) && (
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{
            padding: '12px 14px',
            borderBottom: `1px solid ${colors.border}`,
          }}
        >
          {title && (
            <Typography
              sx={{ fontSize: 13.5, fontWeight: 600, color: colors.heading }}
            >
              {title}
            </Typography>
          )}
          <Box sx={{ flex: 1 }} />
          {actions}
        </Stack>
      )}
      <Box sx={{ padding: pad ?? '14px' }}>{children}</Box>
      {foot && (
        <Box
          sx={{
            padding: '10px 14px',
            borderTop: `1px solid ${colors.border}`,
            backgroundColor: colors.surface2,
          }}
        >
          {foot}
        </Box>
      )}
    </Card>
  );
}
