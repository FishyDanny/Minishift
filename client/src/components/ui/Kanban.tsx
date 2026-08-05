import { Box, Typography, Stack } from '@mui/material';
import { colors } from '../../theme/colors';
import Avatar from './Avatar';

export interface KanbanCard {
  id: string;
  name: string;
  meta: string;
  initials?: string;
  progress?: number; // 0-100
}

export interface KanbanColumn {
  id: string;
  title: string;
  count: number;
  cards: KanbanCard[];
}

// `.kanban` — up to 4 columns of surface-2 cards holding surface cards with a
// name, meta line and optional progress bar. Collapses to 2 then 1 column
// on narrow viewports. An optional onSelect handler makes cards clickable.
export default function Kanban({
  columns,
  onSelect,
}: {
  columns: KanbanColumn[];
  onSelect?: (card: KanbanCard) => void;
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          md: `repeat(${Math.min(columns.length, 4)}, 1fr)`,
        },
        gap: '12px',
      }}
    >
      {columns.map((col) => (
        <Box
          key={col.id}
          sx={{
            backgroundColor: colors.surface2,
            border: `1px solid ${colors.border}`,
            borderRadius: colors.radii.r,
            padding: '10px',
            minHeight: '200px',
          }}
        >
          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{ mb: '8px' }}
          >
            <Typography
              component="h4"
              sx={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: colors.tertiary,
                fontWeight: 600,
                margin: 0,
              }}
            >
              {col.title}
            </Typography>
            <Typography
              component="span"
              sx={{
                fontSize: 10,
                fontWeight: 600,
                fontFamily: colors.fontMono,
                backgroundColor: colors.surface3,
                color: colors.secondary,
                borderRadius: 4,
                padding: '1px 6px',
              }}
            >
              {col.count}
            </Typography>
          </Stack>
          {col.cards.map((card) => (
            <Box
              key={card.id}
              onClick={onSelect ? () => onSelect(card) : undefined}
              sx={{
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: colors.radii.sm,
                padding: '9px',
                marginBottom: '6px',
                cursor: onSelect ? 'pointer' : 'default',
                '&:hover': onSelect
                  ? { borderColor: colors.borderStrong }
                  : undefined,
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                {card.initials && <Avatar name={card.name} size={30} />}
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: colors.heading,
                    }}
                  >
                    {card.name}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '11px',
                      color: colors.secondary,
                      mt: '2px',
                    }}
                  >
                    {card.meta}
                  </Typography>
                </Box>
              </Stack>
              {card.progress !== undefined && (
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{ mt: '8px' }}
                >
                  <Box
                    sx={{
                      flex: 1,
                      height: 6,
                      backgroundColor: colors.surface3,
                      borderRadius: colors.radii.pill,
                      overflow: 'hidden',
                    }}
                  >
                    <Box
                      sx={{
                        height: '100%',
                        width: `${Math.max(0, Math.min(100, card.progress))}%`,
                        backgroundColor: colors.primary,
                        borderRadius: colors.radii.pill,
                        transition: `width ${colors.motion}`,
                      }}
                    />
                  </Box>
                  <Typography
                    component="span"
                    sx={{
                      fontSize: '10.5px',
                      color: colors.secondary,
                      fontFamily: colors.fontMono,
                    }}
                  >
                    {card.progress}%
                  </Typography>
                </Stack>
              )}
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );
}
