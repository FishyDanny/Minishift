import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Stack, Typography } from '@mui/material';

import PageHead from '../components/ui/PageHead';
import SectionCard from '../components/ui/SectionCard';
import Callout from '../components/ui/Callout';
import LoadingState from '../components/ui/LoadingState';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import CalendarFeedCard from '../components/profile/CalendarFeedCard';
import { colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { getProfile, logout, type UserProfile } from '../api/user.api';
import { Role } from '@shared/types/user.types';

const ROLE_LABEL: Record<Role, string> = {
  [Role.Admin]: 'Owner / Admin',
  [Role.Manager]: 'Manager',
  [Role.TeamLeader]: 'Team Leader',
  [Role.Employee]: 'Employee',
};

const formatDate = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

interface DetailRow {
  label: string;
  value: React.ReactNode;
}

// Gives each detail its own stable hook for the end-to-end suite, so the tests
// select on intent rather than on grid position or MUI class names.
const testIdFor = (label: string): string =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export default function Profile() {
  const navigate = useNavigate();
  const { user: sessionUser, logout: clearSession } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProfile(await getProfile());
    } catch {
      setError('Could not load your profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      // Revoke the server session first; clear locally regardless so a user
      // who asks to sign out always ends up signed out.
      await logout();
    } catch {
      /* ignore — the local session is cleared either way */
    } finally {
      clearSession();
      navigate('/login', { replace: true });
    }
  };

  const name = profile
    ? `${profile.first_name} ${profile.last_name}`.trim()
    : `${sessionUser?.first_name ?? ''} ${sessionUser?.last_name ?? ''}`.trim();

  const rows: DetailRow[] = [
    { label: 'Email', value: profile?.email ?? sessionUser?.email ?? '—' },
    {
      label: 'Role',
      value: profile?.role ? ROLE_LABEL[profile.role] : '—',
    },
    {
      label: 'Employment type',
      value: profile?.employment_type ? (
        <Badge tone="neutral">{profile.employment_type}</Badge>
      ) : (
        '—'
      ),
    },
    {
      label: 'Workspace',
      value: profile?.company_name ?? sessionUser?.company_name ?? '—',
    },
    { label: 'Member since', value: formatDate(profile?.created_at) },
  ];

  return (
    <>
      <PageHead
        title="My Profile"
        subtitle="Your details and how you appear to the rest of the team."
      />

      <Stack spacing={2}>
        {error && (
          <Callout tone="err" title="Could not load your profile">
            {error}
          </Callout>
        )}

        <SectionCard title="Details">
          {loading ? (
            <LoadingState label="Loading your profile…" />
          ) : (
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar name={name} size={48} />
                <Box>
                  <Typography
                    sx={{
                      fontSize: 16,
                      fontWeight: 600,
                      color: colors.heading,
                    }}
                  >
                    {name || '—'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: colors.secondary }}>
                    {profile?.company_name ?? sessionUser?.company_name ?? ''}
                  </Typography>
                </Box>
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                  gap: '14px',
                }}
              >
                {rows.map((row) => (
                  <Box key={row.label}>
                    <Typography
                      sx={{
                        fontSize: 11.5,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        color: colors.tertiary,
                        mb: 0.5,
                      }}
                    >
                      {row.label}
                    </Typography>
                    <Typography
                      data-testid={`profile-${testIdFor(row.label)}`}
                      sx={{ fontSize: 13.5, color: colors.text }}
                    >
                      {row.value}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Stack>
          )}
        </SectionCard>

        <SectionCard title="Availability">
          <Stack spacing={1.5} alignItems="flex-start">
            <Typography variant="body2" sx={{ color: colors.secondary }}>
              The auto-scheduler only assigns you to times you have marked as
              available, so keeping this current is the single best way to get
              the shifts you want.
            </Typography>
            <Button
              variant="outlined"
              onClick={() => navigate('/availability')}
            >
              Manage my availability
            </Button>
          </Stack>
        </SectionCard>

        <CalendarFeedCard />

        <SectionCard title="Session">
          <Stack spacing={1.5} alignItems="flex-start">
            <Typography variant="body2" sx={{ color: colors.secondary }}>
              Signing out revokes this session on the server, so the browser
              cannot be used to get back in without your password.
            </Typography>
            <Button
              variant="danger"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </Stack>
        </SectionCard>
      </Stack>
    </>
  );
}
