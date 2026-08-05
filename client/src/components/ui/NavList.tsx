import { Box, Stack, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import Icon from './Icon';

export interface NavItemData {
  label: string;
  icon?: string;
  tag?: string;
  active?: boolean;
  onClick?: () => void;
}

// Row used by the sidebar nav and command-palette results.
export default function NavList({ items }: { items: NavItemData[] }) {
  return (
    <Stack spacing={0.5}>
      {items.map((item) => (
        <Box
          key={item.label}
          onClick={item.onClick}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '7px 10px',
            borderRadius: colors.radii.sm,
            fontSize: 13,
            color: item.active ? colors.heading : colors.text,
            fontWeight: item.active ? 600 : 400,
            backgroundColor: item.active ? colors.surface2 : 'transparent',
            cursor: 'pointer',
            '&:hover': {
              backgroundColor: colors.surface2,
              color: colors.heading,
            },
          }}
        >
          {item.icon && (
            <Icon
              name={item.icon}
              size={16}
              sx={{ color: item.active ? colors.heading : colors.secondary }}
            />
          )}
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.label}
          </Box>
          {item.tag && (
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
              {item.tag}
            </Typography>
          )}
        </Box>
      ))}
    </Stack>
  );
}
