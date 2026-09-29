import { Box } from '@mui/material';
import { colors } from '../../theme/colors';

// `.progress` — 6px pill track with a coloured fill.
export default function Progress({
  value,
  tone = 'primary',
  label,
}: {
  value: number; // 0-100
  tone?: 'primary' | 'success' | 'warn';
  /** Accessible name, e.g. "Onboarding progress". */
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill =
    tone === 'success'
      ? colors.success
      : tone === 'warn'
        ? colors.warning
        : colors.primary;
  return (
    <Box
      role="progressbar"
      aria-label={label ?? 'Progress'}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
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
          width: `${clamped}%`,
          backgroundColor: fill,
          borderRadius: colors.radii.pill,
          transition: `width ${colors.motion}`,
        }}
      />
    </Box>
  );
}
