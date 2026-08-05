import { type ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import Icon from './Icon';

// `.empty` — centred muted empty state with an icon, title and optional action.
export default function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: string;
  title?: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Box
      sx={{
        textAlign: 'center',
        padding: '36px 20px',
        color: colors.secondary,
      }}
    >
      <Stack spacing={1} alignItems="center">
        {icon && <Icon name={icon} size={28} sx={{ color: colors.tertiary }} />}
        {title && (
          <Typography
            sx={{ color: colors.heading, fontSize: 14, fontWeight: 600 }}
          >
            {title}
          </Typography>
        )}
        {body && <Typography variant="body2">{body}</Typography>}
        {action && <Box sx={{ mt: 1 }}>{action}</Box>}
      </Stack>
    </Box>
  );
}
