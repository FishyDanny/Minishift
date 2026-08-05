import { Box } from '@mui/material';
import { colors } from '../../theme/colors';

// `.progress` — 6px pill track with a coloured fill.
export default function Progress({
  value,
  tone = 'primary',
}: {
  value: number; // 0-100
  tone?: 'primary' | 'success' | 'warn';
}) {
  const fill =
    tone === 'success'
      ? colors.success
      : tone === 'warn'
        ? colors.warning
        : colors.primary;
  return (
    <Box
      sx={{
        height: 6,
        width: '100%',
        backgroundColor: colors.surface3,
        borderRadius: colors.radii.pill,
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          height: '100%',
          width: `${Math.max(0, Math.min(100, value))}%`,
          backgroundColor: fill,
          borderRadius: colors.radii.pill,
          transition: `width ${colors.motion}`,
        }}
      />
    </Box>
  );
}
