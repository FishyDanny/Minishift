import type React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Box, Stack, Typography } from '@mui/material';
import { Role } from '@shared/types/user.types';
import { colors } from '../../theme/colors';
import { getUser } from '../../utils/sessionUtils';
import { formatShortcut } from '../../utils/platform';
import Icon from '../ui/Icon';
import { NAV_GROUPS, type NavItem, type NavTag } from './navConfig';
import LegalLinks from '../LegalLinks';
import { EARLY_ACCESS } from '@shared/types/plans';

const TAG_STYLE: Record<NavTag, { bg: string; color: string }> = {
  pro: { bg: colors.accentSoft, color: colors.accent },
  premium: { bg: colors.accentSoft, color: colors.accent },
};

function itemAllowed(item: NavItem, role: Role): boolean {
  return !item.roles || item.roles.includes(role);
}

export interface SidebarProps {
  /** Days remaining in the trial, or null when not on trial / unknown. */
  trialDaysRemaining: number | null;
  /** Called after any navigation, so the mobile drawer can close itself. */
  onNavigate?: () => void;
}

// `.sidebar` — sticky brand + grouped nav + trial foot. Active item is
// derived from the current location. Items outside the user's role are
// hidden so employees never see manager/admin surfaces.
export default function Sidebar({
  trialDaysRemaining,
  onNavigate,
}: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const role = (user?.role ?? Role.Employee) as Role;

  return (
    <Box
      component="aside"
      sx={{
        backgroundColor: colors.surface,
        borderRight: `1px solid ${colors.border}`,
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        height: '100vh',
        width: `${colors.layout.sidebarW}px`,
      }}
    >
      {/* Brand */}
      <Box
        sx={{
          padding: '14px 16px',
          borderBottom: `1px solid ${colors.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <Box
          sx={{
            width: 26,
            height: 26,
            borderRadius: '7px',
            backgroundColor: colors.accent,
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            flex: 'none',
          }}
        >
          <Icon name="brand" size={16} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          {/* No trademark symbol: the name is not registered. */}
          <Typography
            sx={{
              fontFamily: colors.fontDisplay,
              fontWeight: 700,
              color: colors.heading,
              fontSize: 16,
              letterSpacing: '-0.01em',
              lineHeight: 1.2,
            }}
          >
            Minishift
          </Typography>
          <Typography
            sx={{
              fontSize: 11.5,
              color: colors.secondary,
              fontFamily: colors.fontMono,
            }}
          >
            {user?.company_name ?? 'Your workspace'}
          </Typography>
        </Box>
      </Box>

      {/* Nav */}
      <Box
        component="nav"
        sx={{ flex: 1, overflowY: 'auto', padding: '10px 10px 24px' }}
      >
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((it) => itemAllowed(it, role));
          if (items.length === 0) return null;
          return (
            <Box key={group.label} sx={{ marginTop: '12px' }}>
              <Typography
                sx={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: colors.tertiary,
                  padding: '6px 10px',
                }}
              >
                {group.label}
              </Typography>
              <Stack spacing={0}>
                {items.map((item) => {
                  const active =
                    location.pathname === item.path ||
                    location.pathname.startsWith(item.path + '/');
                  const go = () => {
                    navigate(item.path);
                    onNavigate?.();
                  };
                  return (
                    <Box
                      key={item.path}
                      // A click-only div left the whole sidebar unreachable by
                      // keyboard. Announce it as a link and act on Enter/Space
                      // the way a real one does.
                      role="link"
                      tabIndex={0}
                      aria-current={active ? 'page' : undefined}
                      data-testid={`nav-${item.path.replace(/^\//, '')}`}
                      onClick={go}
                      onKeyDown={(e: React.KeyboardEvent) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          go();
                        }
                      }}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '9px',
                        padding: '7px 10px',
                        borderRadius: colors.radii.sm,
                        color: active ? colors.primary : colors.text,
                        fontSize: 13,
                        fontWeight: active ? 600 : 500,
                        cursor: 'pointer',
                        backgroundColor: active
                          ? colors.primarySoft
                          : 'transparent',
                        // A clay tab marks where you are, as a colour-free
                        // cue besides the weight change.
                        boxShadow: active
                          ? `inset 3px 0 0 ${colors.accent}`
                          : 'none',
                        transition: `background ${colors.motion}, color ${colors.motion}`,
                        '&:hover': {
                          backgroundColor: colors.surface2,
                          color: colors.heading,
                        },
                        '&:focus-visible': {
                          outline: `2px solid ${colors.primary}`,
                          outlineOffset: 1,
                        },
                      }}
                    >
                      <Icon
                        name={item.icon}
                        size={16}
                        color={active ? colors.heading : colors.secondary}
                      />
                      <Box sx={{ flex: 1, minWidth: 0 }}>{item.label}</Box>
                      {item.tag && (
                        <Typography
                          component="span"
                          sx={{
                            fontSize: 10,
                            fontWeight: 600,
                            padding: '1px 6px',
                            borderRadius: colors.radii.pill,
                            backgroundColor: TAG_STYLE[item.tag].bg,
                            color: TAG_STYLE[item.tag].color,
                          }}
                        >
                          {item.tag === 'pro' ? 'Pro' : 'Premium'}
                        </Typography>
                      )}
                      {item.kbd && (
                        <Typography
                          component="span"
                          sx={{
                            fontFamily: colors.fontMono,
                            fontSize: 10.5,
                            color: colors.tertiary,
                            '@media (hover: none)': { display: 'none' },
                          }}
                        >
                          {formatShortcut(item.kbd)}
                        </Typography>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          );
        })}
      </Box>

      {/* Trial foot: during early access, a link to the early access page */}
      <Box
        sx={{
          padding: '10px 12px',
          borderTop: `1px solid ${colors.border}`,
          fontSize: 11.5,
          color: colors.secondary,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <Box
          sx={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: EARLY_ACCESS ? colors.primary : colors.warning,
            flex: 'none',
          }}
        />
        {trialDaysRemaining !== null ? (
          <Box>
            Trial · {trialDaysRemaining} days left ·{' '}
            <Box
              component="span"
              onClick={() => navigate('/billing')}
              sx={{
                color: colors.primary,
                cursor: 'pointer',
                '&:hover': { color: colors.primaryHover },
              }}
            >
              Upgrade
            </Box>
          </Box>
        ) : (
          <Box sx={{ cursor: 'pointer' }} onClick={() => navigate('/billing')}>
            {EARLY_ACCESS ? 'Free early access' : 'Plan and pricing'}
          </Box>
        )}
      </Box>
      <Box sx={{ padding: '0 12px 10px', fontSize: 11.5 }}>
        <LegalLinks />
      </Box>
    </Box>
  );
}
