import { type ReactNode } from 'react';
import { Stack, Typography, Box } from '@mui/material';
import { colors } from '../../theme/colors';
import Icon from './Icon';

// `.kpi` — label + mono value + optional delta + optional trailing icon.
export default function KpiTile({
  label,
  value,
  delta,
  deltaDir,
  icon,
}: {
  label: ReactNode;
  value: ReactNode;
  delta?: ReactNode;
  deltaDir?: 'up' | 'down';
  icon?: string;
}) {
  return (
    <Stack spacing={0.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography
          sx={{ fontSize: 11.5, fontWeight: 500, color: colors.secondary }}
        >
          {label}
        </Typography>
        {icon && <Icon name={icon} size={16} sx={{ color: colors.tertiary }} />}
      </Stack>
      <Typography
        sx={{
          fontSize: 24,
          fontWeight: 600,
          color: colors.heading,
          fontFamily: colors.fontMono,
          letterSpacing: '-0.02em',
        }}
      >
        {value}
      </Typography>
      {delta != null && (
        <Box
          component="span"
          sx={{
            fontSize: 11.5,
            fontFamily: colors.fontMono,
            color:
              deltaDir === 'down'
                ? colors.errorText
                : deltaDir === 'up'
                  ? colors.successText
                  : colors.secondary,
          }}
        >
          {delta}
        </Box>
      )}
    </Stack>
  );
}
