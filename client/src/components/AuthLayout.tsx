import { type ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { colors } from '../theme/colors';
import Icon from './ui/Icon';

// Shared frame for the signed-out forms. Login and register previously
// rendered as bare full-width fields on the page background, which read as an
// unfinished scaffold next to the marketing site.
export default function AuthLayout({
  title,
  subtitle,
  children,
  foot,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: colors.bg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 400 }}>
        <Stack
          direction="row"
          spacing={1.25}
          alignItems="center"
          justifyContent="center"
          component={RouterLink}
          to="/"
          sx={{ textDecoration: 'none', mb: 3 }}
        >
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: colors.radii.r,
              backgroundColor: colors.accent,
              color: colors.surface,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="brand" size={16} />
          </Box>
          <Typography
            sx={{
              fontFamily: colors.fontDisplay,
              fontSize: 18,
              fontWeight: 700,
              color: colors.heading,
            }}
          >
            Minishift
          </Typography>
        </Stack>

        <Box
          sx={{
            backgroundColor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: colors.radii.lg,
            padding: '26px 24px',
            boxShadow: colors.shadowPop,
          }}
        >
          <Typography
            sx={{
              fontFamily: colors.fontDisplay,
              fontSize: 20,
              fontWeight: 700,
              color: colors.heading,
              letterSpacing: '-0.01em',
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography
              variant="body2"
              sx={{ color: colors.secondary, mt: 0.5, mb: 2.5 }}
            >
              {subtitle}
            </Typography>
          )}
          <Box sx={{ mt: subtitle ? 0 : 2.5 }}>{children}</Box>
        </Box>

        {foot && (
          <Typography
            variant="body2"
            sx={{ color: colors.secondary, textAlign: 'center', mt: 2.5 }}
          >
            {foot}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
