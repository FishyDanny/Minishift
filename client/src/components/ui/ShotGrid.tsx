import { Box, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import Icon from './Icon';

export interface ShotTile {
  id: string;
  ts: string;
  flagged?: boolean;
}

// `.shot-grid` — auto-filling tiles of 16:10 thumbnails. Each tile is a
// placeholder gradient with a mono timestamp label; flagged tiles get a rose
// border and an alert icon in the top-right corner.
export default function ShotGrid({
  tiles,
  onSelect,
}: {
  tiles: ShotTile[];
  onSelect?: (tile: ShotTile) => void;
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: '10px',
      }}
    >
      {tiles.map((tile) => (
        <Box
          key={tile.id}
          onClick={onSelect ? () => onSelect(tile) : undefined}
          sx={{
            aspectRatio: '16 / 10',
            borderRadius: colors.radii.sm,
            border: `1px solid ${tile.flagged ? '#f4c4c4' : colors.border}`,
            background: 'linear-gradient(135deg, #ecece8, #f4f4f1)',
            display: 'grid',
            placeItems: 'center',
            color: colors.tertiary,
            fontSize: '10.5px',
            cursor: 'pointer',
            position: 'relative',
            fontFamily: colors.fontMono,
            transition: `box-shadow ${colors.motion}`,
            '&:hover': { boxShadow: colors.shadowPop },
          }}
        >
          {tile.flagged && (
            <Box
              sx={{
                position: 'absolute',
                top: '6px',
                right: '6px',
                backgroundColor: colors.surface,
                padding: '2px',
                borderRadius: '4px',
              }}
            >
              <Icon name="alert" size={14} sx={{ color: colors.error }} />
            </Box>
          )}
          <Typography
            component="span"
            sx={{
              position: 'absolute',
              bottom: '4px',
              left: '4px',
              backgroundColor: 'rgba(255,255,255,0.9)',
              padding: '1px 5px',
              borderRadius: '3px',
              fontSize: '9px',
            }}
          >
            {tile.ts}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
