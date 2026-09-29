import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import { colors } from '../theme/colors';
import LoadingState from '../components/ui/LoadingState';

// Layout for unauthenticated marketing/auth pages (landing, login, register).
// No shell — just a full-bleed warm-neutral surface.
export default function PublicLayout() {
  return (
    <Box sx={{ backgroundColor: colors.bg, minHeight: '100vh' }}>
      <Suspense fallback={<LoadingState label="Loading…" />}>
        <Outlet />
      </Suspense>
    </Box>
  );
}
