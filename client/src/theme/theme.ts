import { createTheme } from '@mui/material/styles';
import { colors } from './colors';

// The design system adds variants beyond MUI's defaults. Module augmentation
// is what makes `<Button variant="accent">` and `<Chip variant="pro">` type-check
// at every call site, not just inside this file.
declare module '@mui/material/Button' {
  interface ButtonPropsVariantOverrides {
    danger: true;
    accent: true;
    subtle: true;
  }
}

declare module '@mui/material/Chip' {
  interface ChipPropsVariantOverrides {
    pro: true;
    premium: true;
    mono: true;
    outline: true;
  }
}

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: colors.primary,
      dark: colors.primaryHover,
      contrastText: '#FFFFFF',
    },
    secondary: { main: colors.secondary },
    error: { main: colors.error },
    warning: { main: colors.warning },
    success: { main: colors.success },
    info: { main: colors.info },
    background: { default: colors.bg, paper: colors.surface },
    text: { primary: colors.text, secondary: colors.secondary },
    divider: colors.border,
  },
  typography: {
    fontFamily:
      '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    fontSize: 13.5,
    htmlFontSize: 16,
    h1: {
      fontFamily: colors.fontDisplay,
      color: colors.heading,
      fontWeight: 700,
      fontSize: '26px',
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h2: {
      fontFamily: colors.fontDisplay,
      color: colors.heading,
      fontWeight: 650,
      fontSize: '19px',
      lineHeight: 1.2,
    },
    h3: {
      color: colors.heading,
      fontWeight: 600,
      fontSize: '15px',
      lineHeight: 1.2,
    },
    h4: {
      color: colors.heading,
      fontWeight: 600,
      fontSize: '13.5px',
      lineHeight: 1.2,
    },
    h5: { color: colors.heading, fontWeight: 600, fontSize: '15px' },
    h6: { color: colors.heading, fontWeight: 600, fontSize: '14px' },
    body1: { fontSize: '13.5px', lineHeight: 1.5, color: colors.text },
    body2: { fontSize: '12.5px', lineHeight: 1.5, color: colors.text },
    caption: { fontSize: '11.5px', color: colors.secondary },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '13px' },
  },
  // Must stay a plain number. MUI multiplies it by any *numeric* `sx`
  // borderRadius (`sx={{ borderRadius: 2 }}` => 16px), and if this is a string
  // that multiplication yields undefined and those rules silently vanish.
  // colors.radii carries units for verbatim use; this is the unitless base.
  shape: { borderRadius: 8 },
  components: {
    // MUI's default toggle ink is 54% black, which falls just under 4.5:1 on
    // the warm page background. Use the secondary ink instead.
    MuiToggleButton: {
      styleOverrides: {
        root: {
          color: colors.secondary,
          borderColor: colors.border,
          '&.Mui-selected': {
            color: colors.primary,
            backgroundColor: colors.primarySoft,
            '&:hover': { backgroundColor: colors.primarySoft2 },
          },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: colors.radii.r,
          boxShadow: 'none',
          fontWeight: 600,
          textTransform: 'none',
          padding: '7px 12px',
          '&:hover': { boxShadow: 'none' },
        },
        sizeSmall: { padding: '5px 9px', fontSize: '11.5px' },
        sizeLarge: { padding: '11px 18px', fontSize: '14px' },
        contained: {
          backgroundColor: colors.heading,
          color: '#fff',
          border: `1px solid ${colors.heading}`,
          '&:hover': { backgroundColor: '#292524', borderColor: '#292524' },
        },
        containedPrimary: {
          backgroundColor: colors.primary,
          color: '#fff',
          border: `1px solid ${colors.primary}`,
          '&:hover': {
            backgroundColor: colors.primaryHover,
            borderColor: colors.primaryHover,
          },
        },
        outlined: {
          backgroundColor: 'transparent',
          color: colors.text,
          border: `1px solid ${colors.borderStrong}`,
          '&:hover': {
            backgroundColor: colors.surface2,
            color: colors.heading,
            borderColor: colors.borderStrong,
          },
        },
        text: {
          backgroundColor: 'transparent',
          color: colors.text,
          '&:hover': {
            backgroundColor: colors.surface2,
            color: colors.heading,
          },
        },
      },
      variants: [
        {
          props: { variant: 'danger' },
          style: {
            color: colors.error,
            borderColor: '#f4c4c4',
            '&:hover': {
              backgroundColor: colors.errorSoft,
              borderColor: colors.error,
            },
          },
        },
        {
          props: { variant: 'accent' },
          style: {
            backgroundColor: colors.primarySoft,
            color: colors.primary,
            border: `1px solid ${colors.primarySoft2}`,
            '&:hover': { backgroundColor: colors.primarySoft2 },
          },
        },
        {
          props: { variant: 'subtle' },
          style: {
            backgroundColor: colors.surface2,
            border: '1px solid transparent',
            color: colors.text,
            '&:hover': {
              backgroundColor: colors.surface3,
              color: colors.heading,
            },
          },
        },
      ],
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: {
          borderRadius: colors.radii.md,
          border: `1px solid ${colors.border}`,
          boxShadow: 'none',
          backgroundColor: colors.surface,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: {
          borderRadius: colors.radii.md,
          border: `1px solid ${colors.border}`,
          boxShadow: 'none',
        },
        root: { backgroundImage: 'none' },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: colors.radii.sm,
          fontSize: '11.5px',
          fontWeight: 600,
          height: 22,
          padding: '0 4px',
        },
        sizeSmall: { height: 18, fontSize: '10.5px' },
        colorSuccess: {
          backgroundColor: colors.successSoft,
          color: colors.successText,
        },
        colorWarning: {
          backgroundColor: colors.warningSoft,
          color: colors.warningText,
        },
        colorError: {
          backgroundColor: colors.errorSoft,
          color: colors.errorText,
        },
        colorInfo: { backgroundColor: colors.infoSoft, color: colors.infoText },
        colorPrimary: {
          backgroundColor: colors.primarySoft,
          color: colors.primaryHover,
        },
        colorSecondary: {
          backgroundColor: colors.surface2,
          color: colors.secondary,
        },
        outlined: {
          backgroundColor: 'transparent',
          border: `1px solid ${colors.borderStrong}`,
          color: colors.text,
        },
      },
      variants: [
        {
          props: { variant: 'pro' },
          style: { backgroundColor: '#f3f0ff', color: '#6d28d9' },
        },
        {
          props: { variant: 'premium' },
          style: { backgroundColor: '#f3f0ff', color: '#6d28d9' },
        },
        {
          props: { variant: 'mono' },
          style: {
            fontFamily: colors.fontMono,
            backgroundColor: colors.surface2,
            color: colors.secondary,
          },
        },
        {
          props: { variant: 'outline' },
          style: {
            backgroundColor: 'transparent',
            border: `1px solid ${colors.borderStrong}`,
            color: colors.text,
          },
        },
      ],
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${colors.border}`,
          padding: '10px 12px',
          fontSize: '13px',
          color: colors.text,
        },
        head: {
          fontWeight: 600,
          color: colors.secondary,
          fontSize: '11px',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          padding: '8px 12px',
        },
        body: { color: colors.text },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          border: `1px solid ${colors.border}`,
          borderRadius: colors.radii.md,
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 40, borderBottom: `1px solid ${colors.border}` },
        indicator: { backgroundColor: colors.primary, height: 2 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '13px',
          minHeight: 40,
          color: colors.secondary,
          '&.Mui-selected': { color: colors.heading },
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: { width: 36, height: 20, padding: 0 },
        switchBase: {
          padding: 2,
          '&.Mui-checked': {
            transform: 'translateX(16px)',
            color: '#fff',
            '& + .MuiSwitch-track': {
              backgroundColor: colors.primary,
              opacity: 1,
            },
          },
        },
        thumb: { width: 14, height: 14, boxShadow: 'none' },
        track: {
          backgroundColor: colors.surface3,
          opacity: 1,
          borderRadius: colors.radii.pill,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: colors.radii.r,
          fontSize: '13.5px',
          backgroundColor: colors.surface,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.borderStrong,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.tertiary,
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.primary,
            borderWidth: 1,
          },
        },
        input: { padding: '9px 11px' },
      },
    },
    MuiInputLabel: {
      styleOverrides: { root: { fontSize: '12.5px', color: colors.heading } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: colors.heading,
          color: '#fff',
          fontSize: '11.5px',
          borderRadius: colors.radii.sm,
          padding: '4px 8px',
        },
        arrow: { color: colors.heading },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: colors.radii.lg,
          boxShadow: colors.shadowModal,
          border: `1px solid ${colors.border}`,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontSize: '15px',
          fontWeight: 600,
          padding: '16px 20px',
          borderBottom: `1px solid ${colors.border}`,
        },
      },
    },
    MuiDialogContent: { styleOverrides: { root: { padding: '20px' } } },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '12px 20px',
          borderTop: `1px solid ${colors.border}`,
          gap: 8,
          backgroundColor: colors.surface2,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          borderBottom: `1px solid ${colors.border}`,
          backgroundColor: colors.surface,
          color: colors.text,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: colors.radii.sm,
          padding: '7px 10px',
          fontSize: '13px',
          color: colors.text,
          '&:hover': { backgroundColor: colors.surface2 },
          '&.Mui-selected': {
            backgroundColor: colors.surface2,
            color: colors.heading,
            fontWeight: 600,
          },
          '&.Mui-selected .MuiSvgIcon-root': { color: colors.heading },
        },
      },
    },
    MuiCircularProgress: { defaultProps: { size: 20 } },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: colors.radii.r,
          border: '1px solid',
          boxShadow: 'none',
        },
        standardInfo: {
          backgroundColor: colors.infoSoft,
          borderColor: '#bfdbfe',
          color: colors.infoText,
        },
        standardSuccess: {
          backgroundColor: colors.successSoft,
          borderColor: '#bbf7d0',
          color: colors.successText,
        },
        standardWarning: {
          backgroundColor: colors.warningSoft,
          borderColor: '#fde68a',
          color: colors.warningText,
        },
        standardError: {
          backgroundColor: colors.errorSoft,
          borderColor: '#f4c4c4',
          color: colors.errorText,
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          backgroundColor: colors.primarySoft,
          color: colors.primaryHover,
          fontWeight: 600,
        },
      },
    },
    MuiBackdrop: {
      styleOverrides: { root: { backgroundColor: 'rgba(24,24,27,0.45)' } },
    },
  },
});
