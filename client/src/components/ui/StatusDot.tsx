import { type ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

export type StatusTone = 'ok' | 'warn' | 'err' | 'neutral';

const DOT_COLOR: Record<StatusTone, string> = {
  ok: colors.success,
  warn: colors.warning,
  err: colors.error,
  neutral: colors.tertiary,
};

// `.status` — coloured dot + optional label.
export default function StatusDot({
  tone,
  label,
  size = 7,
}: {
  tone: StatusTone;
  label?: ReactNode;
  size?: number;
}) {
  return (
    <Stack
      direction="row"
      spacing={0.75}
      alignItems="center"
      sx={{ fontSize: 12, color: colors.text }}
    >
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: '50%',
          backgroundColor: DOT_COLOR[tone],
          flexShrink: 0,
        }}
      />
      {label != null && (
        <Typography component="span" sx={{ fontSize: 12 }}>
          {label}
        </Typography>
      )}
    </Stack>
  );
}
