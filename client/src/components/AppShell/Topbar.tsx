import { useNavigate, useLocation } from 'react-router-dom';
import { Box, ButtonBase, IconButton, Typography } from '@mui/material';
import { Role } from '@shared/types/user.types';
import { colors } from '../../theme/colors';
import { getUser } from '../../utils/sessionUtils';
import { formatShortcut } from '../../utils/platform';
import Icon from '../ui/Icon';
import Avatar from '../ui/Avatar';
import { titleForPath } from './navConfig';
import NotificationBell from './NotificationBell';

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

// `.topbar` — sticky page title + ⌘K search trigger + notification bell + user
// chip. The bell shows the signed-in person's own notifications (#2).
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
        gap: { xs: '6px', sm: '12px' },
        padding: { xs: '0 10px', sm: '0 22px' },
        position: 'sticky',
        top: 0,
        zIndex: 20,
        minWidth: 0,
      }}
    >
      {onOpenNav && (
        <IconButton
          onClick={onOpenNav}
          aria-label="Open navigation"
          size="small"
          sx={{ display: { xs: 'inline-flex', md: 'none' } }}
        >
          <Icon name="menu" size={18} />
        </IconButton>
      )}
      <Typography
        component="p"
        sx={{
          fontSize: 14.5,
          fontWeight: 600,
          color: colors.heading,
          letterSpacing: '-0.01em',
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </Typography>
      <Box sx={{ flex: 1 }} />
      {/* Full search pill from sm up; a plain icon button on a phone, where
          the pill alone was wider than the space left beside the title. */}
      <Box
        component="button"
        type="button"
        onClick={onOpenCommand}
        aria-label="Search or run a command"
        sx={{
          display: { xs: 'none', sm: 'flex' },
          alignItems: 'center',
          gap: '8px',
          backgroundColor: colors.surface2,
          border: '1px solid transparent',
          borderRadius: colors.radii.r,
          padding: '6px 10px',
          width: 240,
          color: colors.secondary,
          cursor: 'pointer',
          font: 'inherit',
          textAlign: 'left',
          transition: `border-color ${colors.motion}, background ${colors.motion}`,
          '&:hover': {
            borderColor: colors.borderStrong,
            backgroundColor: colors.surface,
          },
          '&:focus-visible': {
            outline: `2px solid ${colors.primary}`,
            outlineOffset: 1,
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
          aria-hidden
          sx={{
            fontFamily: colors.fontMono,
            fontSize: 10.5,
            backgroundColor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderBottomWidth: '2px',
            borderRadius: '4px',
            padding: '1px 6px',
            color: colors.secondary,
            '@media (hover: none)': { display: 'none' },
          }}
        >
          {formatShortcut('⌘K')}
        </Typography>
      </Box>
      <IconButton
        onClick={onOpenCommand}
        aria-label="Search or run a command"
        size="small"
        sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
      >
        <Icon name="search" size={18} />
      </IconButton>
      <NotificationBell />
      <ButtonBase
        onClick={() => navigate('/profile')}
        aria-label={`Your profile: ${name}, ${ROLE_LABEL[role]}`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 8px 4px 4px',
          borderRadius: colors.radii.pill,
          flex: 'none',
          transition: `background ${colors.motion}`,
          '&:hover': { backgroundColor: colors.surface2 },
          '&.Mui-focusVisible': {
            outline: `2px solid ${colors.primary}`,
            outlineOffset: 1,
          },
        }}
      >
        <Avatar name={name} size={26} />
        <Box
          sx={{
            display: { xs: 'none', sm: 'flex' },
            flexDirection: 'column',
            alignItems: 'flex-start',
            lineHeight: 1.1,
          }}
        >
          <Typography
            component="span"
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
      </ButtonBase>
    </Box>
  );
}
