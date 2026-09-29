// Minishift design tokens — ported from mockups/styles.css.
// Warm-neutral base, zinc ink, single indigo accent, hairline borders,
// mono for data. Flat structure (no light/dark split; app is light-only).

export const colors = {
  // Surfaces
  bg: '#fafaf8',
  surface: '#ffffff',
  surface2: '#f4f4f1',
  surface3: '#ecece8',

  // Ink
  heading: '#18181b',
  text: '#3f3f46',
  // #71717a measured 4.38:1 on the warm surface2 (#f4f4f1), just under AA.
  secondary: '#65656d',
  // Was #a1a1aa, 2.56:1 on white and used for real text (sidebar section
  // labels, hints). Now the same ink as secondary, 4.8:1, so it passes AA.
  tertiary: '#65656d',
  border: '#e4e4e7',
  borderStrong: '#d4d4d8',

  // Accent (single indigo, no violet)
  primary: '#4f46e5',
  primaryHover: '#4338ca',
  primarySoft: '#eef0fb',
  primarySoft2: '#dce0f5',

  // Semantic (desaturated)
  success: '#16a34a',
  successSoft: '#ecfdf5',
  successText: '#15803d',
  warning: '#d97706',
  warningSoft: '#fffbeb',
  warningText: '#b45309',
  error: '#dc2626',
  errorSoft: '#fef2f2',
  errorText: '#b91c1c',
  info: '#2563eb',
  infoSoft: '#eff6ff',
  infoText: '#1d4ed8',

  // Shift states (meaningful, not decorative)
  unassigned: { bg: '#fef3c7', border: '#fcd34d', text: '#92400E' },
  assigned: { bg: '#e0e7ff', border: '#a5b4fc', text: '#3730A3' },

  // Radii — shape variance signals intent.
  //
  // These carry their units. A bare number in MUI's `sx` is not a pixel
  // value: `sx={{ borderRadius: 10 }}` means ten times theme.shape.borderRadius,
  // which is 8 here, so every card in the app was rendering an 80px radius
  // instead of the 10px intended -- enough to clip the text out of a card
  // heading. The same tokens read correctly inside theme styleOverrides,
  // which are plain CSS, so the bug only showed up on components styled
  // through `sx` and looked like a design choice rather than a mistake.
  //
  // Strings are used verbatim in both places, and they also fix shorthand
  // like `0 ${radii.sm} ${radii.sm} 0`, which produced invalid CSS while
  // these were numbers.
  radii: {
    sharp: '0',
    sm: '4px',
    r: '8px',
    md: '10px',
    lg: '14px',
    pill: '999px',
  },

  // Layout
  layout: {
    sidebarW: 248,
    topbarH: 56,
  },

  motion: '160ms cubic-bezier(0.22, 1, 0.36, 1)',

  // Elevation — hairlines first, shadows only for floating
  shadowPop:
    '0 8px 24px -8px rgba(24,24,27,0.18), 0 2px 6px rgba(24,24,27,0.06)',
  shadowModal:
    '0 24px 60px -20px rgba(24,24,27,0.32), 0 8px 20px -10px rgba(24,24,27,0.12)',

  // Fonts
  fontMono:
    'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',

  // Calendar surface tokens. Mirrors `.cal` in mockups/styles.css: white cells
  // on hairline borders, and "today" marked by a heading-coloured border
  // rather than a filled cell, so the grid stays quiet and shift chips carry
  // the colour.
  calendar: {
    headerBg: '#f4f4f1',
    headerText: '#65656d',
    todayBg: '#ffffff',
    todayBorder: '#18181b',
    todayText: '#18181b',
    cellBg: '#ffffff',
    cellBorder: '#e4e4e7',
    otherMonthOpacity: 0.4,
    shiftCardBg: '#f4f4f1',
    shiftCardHover: '#ecece8',
    pastShiftBg: '#f4f4f1',
    futureShiftBg: '#eef0fb',
  },
} as const;

export type ColorScheme = typeof colors;
