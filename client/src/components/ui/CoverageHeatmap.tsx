import { Box, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

export type CoverageLevel = 0 | 1 | 2 | 3 | 4;

const LEVEL_BG: Record<CoverageLevel, string> = {
  0: colors.surface3,
  1: '#dcece9',
  2: '#9cc9c1',
  3: '#2f7f7f',
  4: '#155e63',
};

export interface CoverageRow {
  /** Hour bucket label rendered in the leading column, e.g. "06". */
  hour: string;
  /** One level per day (Mon–Sun). 0 = no coverage. */
  days: CoverageLevel[];
}

export interface CoverageHeatmapProps {
  rows: CoverageRow[];
  /** Optional leading title / range badge is rendered by the caller. */
  dayLabels?: string[];
}

// `.coverage` — 40px label column + 7 day columns of hairline cells coloured
// by staffing intensity (l1 light -> l4 peak). Cells at level 0 are dimmed.
export default function CoverageHeatmap({
  rows,
  dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
}: CoverageHeatmapProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '40px repeat(7, 1fr)',
        gap: '2px',
      }}
    >
      <Box />
      {dayLabels.map((d, i) => (
        <Typography
          key={i}
          component="span"
          sx={{
            fontSize: '9.5px',
            color: colors.tertiary,
            fontFamily: colors.fontMono,
            textAlign: 'center',
            paddingBottom: '3px',
          }}
        >
          {d}
        </Typography>
      ))}
      {rows.map((row, r) => (
        <Box key={r} sx={{ display: 'contents' }}>
          <Typography
            component="span"
            sx={{
              fontSize: '9px',
              color: colors.tertiary,
              fontFamily: colors.fontMono,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {row.hour}
          </Typography>
          {row.days.map((lvl, d) => (
            <Box
              key={d}
              sx={{
                height: '14px',
                borderRadius: '2px',
                backgroundColor: LEVEL_BG[lvl],
                opacity: lvl === 0 ? 0.5 : 1,
              }}
            />
          ))}
        </Box>
      ))}
    </Box>
  );
}
