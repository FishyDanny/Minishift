// Premium Color palette for modern web app aesthetic
export const colors = {
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',

  light: {
    background: '#F8FAFC', // Slate 50
    surface: '#FFFFFF',
    primary: '#6366F1', // Indigo 500
    primaryHover: '#4F46E5', // Indigo 600
    secondaryText: '#64748B', // Slate 500
    heading: '#0F172A', // Slate 900
    divider: '#E2E8F0', // Slate 200
  },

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
    background: '#312E81', // Indigo 900
    primaryHover: '#4F46E5',
    primaryText: '#F8FAFC',
  },

  shift: {
    unassigned: {
      bg: '#FEF3C7', // Amber 50
      bgHover: '#FDE68A', // Amber 200
      border: '#FCD34D', // Amber 300
      text: '#92400E', // Amber 900
    },
    assigned: {
      bg: '#E0E7FF', // Indigo 50
      bgHover: '#C7D2FE', // Indigo 200
      border: '#A5B4FC', // Indigo 300
      text: '#3730A3', // Indigo 800
    },
  },

  calendar: {
    headerBg: '#6366F1',
    headerText: '#FFFFFF',
    todayBg: '#4F46E5',
    todayText: '#FFFFFF',
    cellBg: '#FFFFFF',
    cellBorder: '#E2E8F0',
    otherMonthOpacity: 0.4,
    shiftCardBg: '#F1F5F9',
    shiftCardHover: '#E2E8F0',
    pastShiftBg: '#CBD5E1',
    futureShiftBg: '#EEF2FF',
  },

  template: {
    bg: '#F8FAFC',
    border: '#CBD5E1',
  },
};

export type ColorScheme = typeof colors;
