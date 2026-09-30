import { type ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

// `.page-head` — left titles + right actions, wraps on small screens.
export default function PageHead({
  title,
  subtitle,
  crumb,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  crumb?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        mb: '18px',
        flexWrap: 'wrap',
      }}
    >
      <Stack sx={{ flex: '1 1 220px', minWidth: 220 }}>
        {crumb && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.5 }}>
            {crumb}
          </Typography>
        )}
        <Typography variant="h1" sx={{ fontSize: 24, lineHeight: 1.15 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ color: 'text.secondary', fontSize: 13, mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Stack>
      {actions && (
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
          {actions}
        </Stack>
      )}
    </Box>
  );
}
