// Color palette for app
export const colors = {
  // Universal colors
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',

  // Light mode
  light: {
    background: '#F9FAFB',
    surface: '#FFFFFF',
    primary: '#57a6fa',
    primaryHover: '#4993e3',
    secondaryText: '#6B7280',
    heading: '#1E293B',
    divider: '#E5E7EB',
  },

  // Dark mode
  dark: {
    background: '#0F172A',
    surface: '#1E293B',
    primary: '#8B5CF6',
    primaryHover: '#7C3AED',
    secondaryText: '#94A3B8',
    heading: '#F8FAFC',
    divider: '#334155',
  },

  overnight: {
    background: '#1c1c94ff',
    primaryHover: '#4993e3',
    primaryText: '#F8FAFC',
  },

  // Shift status colors
  shift: {
    unassigned: {
      bg: '#FEF3C7',
      bgHover: '#FDE68A',
      border: '#F59E0B',
      text: '#EF4444',
    },
    assigned: {
      bg: '#D1FAE5',
      bgHover: '#A7F3D0',
      border: '#10B981',
      text: '#10B981',
    },
  },
};

export type ColorScheme = typeof colors;
