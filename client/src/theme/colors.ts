// Color palette for app
export const colors = {
  // Universal colors
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',

  // Light mode
  light: {
    background: '#eef5f1',
    surface: '#eef5f1',
    primary: '#589870',
    primaryHover: '#76ab8a',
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
      bg: '#ffe2bd',
      bgHover: '#fff1de',
      border: '#ccb597',
      text: '#b39e84',
    },
    assigned: {
      bg: '#d7eafe',
      bgHover: '#e5f1ff',
      border: '#bddcfe',
      text: '#849ab2',
    },
  },

  // Calendar colors
  calendar: {
    headerBg: '#589870',
    headerText: '#eef5f1',
    todayBg: '#76ab8a',
    todayText: '#eef5f1',
    cellBg: '#eef5f1',
    cellBorder: '#E5E7EB',
    otherMonthOpacity: 0.4,
    shiftCardBg: '#d4e5dc',
    shiftCardHover: '#c5dbd0',
    pastShiftBg: '#9CA3AF',
    futureShiftBg: '#a8d4bc',
  },

  // Template colors
  template: {
    bg: '#ECECEC',
    border: '#1B5E20',
  },
};

export type ColorScheme = typeof colors;
