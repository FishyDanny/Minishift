// Minishift design tokens (#127).
//
// The look is a small Australian venue's back office, not a generic SaaS
// dashboard: warm paper surfaces and stone ink, a deep eucalypt green-teal as
// the one working colour (buttons, links, the week you are looking at), and a
// burnt-clay accent used sparingly for the brand mark and the thing that needs
// you now. Headings are set in Bricolage Grotesque, body text in Inter, data in
// mono. Every text/background pair below was measured at WCAG AA or better.
// Flat structure (no light/dark split; app is light-only).

export const colors = {
  // Surfaces
  bg: '#f7f5f0',
  surface: '#ffffff',
  surface2: '#f1eee7',
  surface3: '#e8e4da',

  // Ink
  heading: '#1c1917',
  text: '#3d3833',
  // 6.0:1 on surface2 and 5.5:1 on surface3, so hints and labels pass AA on
  // every surface they sit on.
  secondary: '#5f5851',
  tertiary: '#5f5851',
  border: '#e5e0d6',
  borderStrong: '#d6cfc2',

  // Working colour: eucalypt. White text on it is 7.5:1.
  primary: '#155e63',
  primaryHover: '#0f4a4e',
  primarySoft: '#e4f0ee',
  primarySoft2: '#cbe3df',
  // Burnt clay: the brand mark and "needs you now". White on it is 5.8:1.
  accent: '#a8481f',
  accentSoft: '#f7e7df',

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
  assigned: { bg: '#dcece9', border: '#9cc9c1', text: '#134e4a' },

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
    '0 8px 24px -8px rgba(28,25,23,0.18), 0 2px 6px rgba(28,25,23,0.06)',
  shadowModal:
    '0 24px 60px -20px rgba(28,25,23,0.32), 0 8px 20px -10px rgba(28,25,23,0.12)',

  // Fonts
  fontDisplay:
    '"Bricolage Grotesque", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  fontMono:
    'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',

  // Calendar surface tokens. Mirrors `.cal` in mockups/styles.css: white cells
  // on hairline borders, and "today" marked by a heading-coloured border
  // rather than a filled cell, so the grid stays quiet and shift chips carry
  // the colour.
  calendar: {
    headerBg: '#f1eee7',
    headerText: '#5f5851',
    todayBg: '#ffffff',
    todayBorder: '#155e63',
    todayText: '#155e63',
    cellBg: '#ffffff',
    cellBorder: '#e5e0d6',
    otherMonthOpacity: 0.4,
    shiftCardBg: '#f1eee7',
    shiftCardHover: '#e8e4da',
    pastShiftBg: '#f1eee7',
    futureShiftBg: '#e4f0ee',
  },
} as const;

export type ColorScheme = typeof colors;
