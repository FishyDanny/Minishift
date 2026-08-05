import { useNavigate, useLocation } from 'react-router-dom';
import { Box, IconButton, Typography } from '@mui/material';
import { Role } from '@shared/types/user.types';
import { colors } from '../../theme/colors';
import { getUser } from '../../utils/sessionUtils';
import { formatShortcut } from '../../utils/platform';
import Icon from '../ui/Icon';
import Avatar from '../ui/Avatar';
import { titleForPath } from './navConfig';

const ROLE_LABEL: Record<Role, string> = {
  [Role.Admin]: 'Owner / Admin',
  [Role.Manager]: 'Manager',
  [Role.TeamLeader]: 'Team Leader',
  [Role.Employee]: 'Employee',
};

export interface TopbarProps {
  onOpenCommand: () => void;
  /** Opens the mobile nav drawer. Only rendered below the md breakpoint. */
  onOpenNav?: () => void;
}

// `.topbar` — sticky page title + ⌘K search trigger + notifications + user chip.
export default function Topbar({ onOpenCommand, onOpenNav }: TopbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const role = (user?.role ?? Role.Employee) as Role;
  const title = titleForPath(location.pathname);
  const name = user
    ? `${user.first_name} ${user.last_name?.charAt(0) ?? ''}`.trim()
    : 'Account';

  return (
    <Box
      component="header"
      sx={{
        height: `${colors.layout.topbarH}px`,
        backgroundColor: colors.surface,
        borderBottom: `1px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '0 22px',
        position: 'sticky',
        top: 0,
        zIndex: 20,
      }}
    >
      {onOpenNav && (
        <IconButton
          onClick={onOpenNav}
          aria-label="Open navigation"
          size="small"
          sx={{ display: { xs: 'inline-flex', md: 'none' }, ml: '-6px' }}
        >
          <Icon name="menu" size={18} />
        </IconButton>
      )}
      <Typography
        sx={{
          fontSize: 14.5,
          fontWeight: 600,
          color: colors.heading,
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </Typography>
      <Box sx={{ flex: 1 }} />
      <Box
        onClick={onOpenCommand}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: colors.surface2,
          border: '1px solid transparent',
          borderRadius: colors.radii.r,
          padding: '6px 10px',
          width: 240,
          color: colors.secondary,
          cursor: 'pointer',
          transition: `border-color ${colors.motion}, background ${colors.motion}`,
          '&:hover': {
            borderColor: colors.borderStrong,
            backgroundColor: colors.surface,
          },
        }}
      >
        <Icon name="search" size={16} />
        <Typography
          component="span"
          sx={{
            flex: 1,
            fontSize: 12.5,
            color: colors.text,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Search or run a command
        </Typography>
        <Typography
          component="span"
          sx={{
            fontFamily: colors.fontMono,
            fontSize: 10.5,
            backgroundColor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderBottomWidth: '2px',
            borderRadius: '4px',
            padding: '1px 6px',
            color: colors.secondary,
          }}
        >
          {formatShortcut('⌘K')}
        </Typography>
      </Box>
      <Box
        component="button"
        sx={{
          width: 32,
          height: 32,
          borderRadius: colors.radii.sm,
          border: '1px solid transparent',
          background: 'transparent',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
          position: 'relative',
          color: colors.secondary,
          transition: `background ${colors.motion}, color ${colors.motion}`,
          '&:hover': {
            backgroundColor: colors.surface2,
            color: colors.heading,
          },
        }}
      >
        <Icon name="bell" size={16} />
        <Box
          sx={{
            position: 'absolute',
            top: '6px',
            right: '7px',
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: colors.error,
            border: `2px solid ${colors.surface}`,
          }}
        />
      </Box>
      <Box
        onClick={() => navigate('/profile')}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 8px 4px 4px',
          borderRadius: colors.radii.pill,
          border: '1px solid transparent',
          cursor: 'pointer',
          transition: `background ${colors.motion}`,
          '&:hover': { backgroundColor: colors.surface2 },
        }}
      >
        <Avatar name={name} size={26} />
        <Box
          sx={{
            display: { xs: 'none', sm: 'flex' },
            flexDirection: 'column',
            lineHeight: 1.1,
          }}
        >
          <Typography
            component="b"
            sx={{ color: colors.heading, fontSize: 12.5, fontWeight: 600 }}
          >
            {name}
          </Typography>
          <Typography
            component="span"
            sx={{ color: colors.secondary, fontSize: 11 }}
          >
            {ROLE_LABEL[role]}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
