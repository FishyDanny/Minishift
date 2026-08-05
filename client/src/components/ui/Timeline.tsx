import { type ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import Icon from './Icon';

export interface TimelineEvent {
  ts: string;
  title: ReactNode;
  meta?: ReactNode;
  tone?: 'neutral' | 'warn' | 'err';
}

const BORDER: Record<NonNullable<TimelineEvent['tone']>, string> = {
  neutral: colors.primary,
  warn: colors.warning,
  err: colors.error,
};

// `.timeline` — vertical line with a dot per event.
export default function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <Box sx={{ position: 'relative', paddingLeft: '20px' }}>
      <Box
        sx={{
          position: 'absolute',
          left: '5px',
          top: '4px',
          bottom: '4px',
          width: '1px',
          backgroundColor: colors.borderStrong,
        }}
      />
      <Stack spacing={2}>
        {events.map((e, i) => {
          const tone = e.tone ?? 'neutral';
          return (
            <Box key={i} sx={{ position: 'relative' }}>
              <Box
                sx={{
                  position: 'absolute',
                  left: '-17px',
                  top: '4px',
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: colors.surface,
                  border: `1.5px solid ${BORDER[tone]}`,
                }}
              />
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Typography
                  component="span"
                  sx={{
                    fontSize: '10.5px',
                    color: colors.tertiary,
                    fontFamily: colors.fontMono,
                  }}
                >
                  {e.ts}
                </Typography>
                {tone !== 'neutral' && (
                  <Icon name="alert" size={12} sx={{ color: BORDER[tone] }} />
                )}
              </Stack>
              <Typography
                sx={{
                  fontSize: '12.5px',
                  fontWeight: 500,
                  color: colors.heading,
                }}
              >
                {e.title}
              </Typography>
              {e.meta && (
                <Typography sx={{ fontSize: 11.5, color: colors.secondary }}>
                  {e.meta}
                </Typography>
              )}
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
