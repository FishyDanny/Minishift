import { createTheme } from '@mui/material/styles';
import { colors } from './colors';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: colors.light.primary,
      dark: colors.light.primaryHover,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: colors.light.secondaryText,
    },
    error: {
      main: colors.error,
    },
    warning: {
      main: colors.warning,
    },
    success: {
      main: colors.success,
    },
    background: {
      default: colors.light.background,
      paper: colors.light.surface,
    },
    text: {
      primary: colors.light.heading,
      secondary: colors.light.secondaryText,
    },
    divider: colors.light.divider,
  },
  typography: {
    h1: { color: colors.light.heading },
    h2: { color: colors.light.heading },
    h3: { color: colors.light.heading },
    h4: { color: colors.light.heading },
    h5: { color: colors.light.heading },
    h6: { color: colors.light.heading },
  },
});
