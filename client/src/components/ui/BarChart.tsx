import { Box, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

export interface BarDatum {
  label: string;
  value: number;
}

const HEIGHT = 140;
const BAR_GAP = 6;

/**
 * A small bar chart in plain SVG, no chart library. It is an image to a
 * screen reader (`role="img"` with the title), and the numbers are also in a
 * visually hidden table, so nothing is available only as a picture.
 */
export default function BarChart({
  title,
  data,
  format = (n: number) => String(n),
  max,
}: {
  title: string;
  data: ReadonlyArray<BarDatum>;
  format?: (_value: number) => string;
  /** The value that fills the height. Defaults to the largest bar. */
  max?: number;
}) {
  if (data.length === 0) {
    return <Typography variant="body2">No data for this period.</Typography>;
  }
  const top = max ?? Math.max(...data.map((d) => d.value), 1);
  const width = data.length * (28 + BAR_GAP);
  return (
    <Box>
      <Box
        component="svg"
        role="img"
        aria-label={title}
        viewBox={`0 0 ${width} ${HEIGHT + 22}`}
        sx={{ width: '100%', height: 'auto', maxHeight: 190, display: 'block' }}
      >
        <title>{title}</title>
        {data.map((d, i) => {
          const h =
            top === 0 ? 0 : Math.round((Math.max(d.value, 0) / top) * HEIGHT);
          const x = i * (28 + BAR_GAP);
          return (
            <g key={`${d.label}-${i}`}>
              <rect
                x={x}
                y={HEIGHT - h}
                width={28}
                height={h}
                rx={3}
                fill={colors.primary}
                data-testid="bar"
                data-value={d.value}
              />
              <text
                x={x + 14}
                y={HEIGHT + 14}
                textAnchor="middle"
                fontSize={8.5}
                fill={colors.tertiary}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </Box>
      <Box
        component="table"
        sx={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
          whiteSpace: 'nowrap',
        }}
      >
        <caption>{title}</caption>
        <tbody>
          {data.map((d, i) => (
            <tr key={`${d.label}-${i}`}>
              <th scope="row">{d.label}</th>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}
