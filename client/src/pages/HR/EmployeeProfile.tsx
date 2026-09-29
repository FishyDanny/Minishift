import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Button,
  Divider,
  LinearProgress,
} from '@mui/material';
import { getUser } from '../../utils/sessionUtils';
import EmployeePolicyAcks from '../../components/policies/EmployeePolicyAcks';
import { Role } from '@shared/types/user.types';
import {
  getProfile,
  createOffboarding,
  completeOnboardingTask,
  completeOffboardingTask,
  createScreening,
} from '../../api/hr.api';
import type {
  EnrichedProfile,
  HrTaskStatus,
  ScreeningKind,
} from '@shared/types/hr.types';

const STATUS_COLORS: Record<
  HrTaskStatus,
  'default' | 'warning' | 'success' | 'info'
> = {
  pending: 'default',
  in_progress: 'info',
  done: 'success',
  skipped: 'warning',
};

export default function EmployeeProfile({ profileId }: { profileId: string }) {
  const user = getUser();
  const isManager = user?.role === Role.Manager || user?.role === Role.Admin;
  const [profile, setProfile] = useState<EnrichedProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setProfile(await getProfile(profileId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const wrap = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <CircularProgress />;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!profile) return <Alert severity="warning">Profile not found</Alert>;

  const onbPct = profile.onboarding.length
    ? Math.round(
        (profile.onboarding.filter(
          (t) => t.status === 'done' || t.status === 'skipped',
        ).length /
          profile.onboarding.length) *
          100,
      )
    : 0;

  return (
    <Box>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Box>
          <Typography variant="h6">
            {profile.first_name} {profile.last_name}
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 0.5, alignItems: 'center' }}
          >
            <Chip size="small" label={profile.role} />
            <Chip size="small" label={profile.employment_type} />
            {profile.pending_policy_count > 0 && (
              <Chip
                size="small"
                color="warning"
                label={`${profile.pending_policy_count} pending acks`}
              />
            )}
          </Stack>
        </Box>
        {isManager && profile.offboarding.length === 0 && (
          <Button
            variant="outlined"
            disabled={busy}
            onClick={() => wrap(() => createOffboarding(profileId))}
          >
            Start offboarding
          </Button>
        )}
      </Stack>

      {profile.email && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {profile.email}
        </Typography>
      )}

      {/* Onboarding */}
      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ mb: 1 }}
          >
            <Typography variant="subtitle2">Onboarding</Typography>
            <Typography variant="caption" color="text.secondary">
              {onbPct}% complete
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={onbPct}
            sx={{ mb: 1.5 }}
          />
          {profile.onboarding.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No onboarding tasks yet.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {profile.onboarding.map((t) => (
                <Stack
                  key={t.id}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip
                      size="small"
                      color={STATUS_COLORS[t.status]}
                      label={t.status}
                    />
                    <Typography variant="body2">{t.title}</Typography>
                  </Stack>
                  {(isManager || t.profile_id === user?.id) &&
                    t.status !== 'done' && (
                      <Button
                        size="small"
                        disabled={busy}
                        onClick={() =>
                          wrap(() =>
                            completeOnboardingTask(
                              t.id,
                              'done' as HrTaskStatus,
                            ),
                          )
                        }
                      >
                        Mark done
                      </Button>
                    )}
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Offboarding */}
      {profile.offboarding.length > 0 && (
        <Card variant="outlined" sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Offboarding checklist
            </Typography>
            <Stack spacing={1}>
              {profile.offboarding.map((t) => (
                <Stack
                  key={t.id}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip
                      size="small"
                      color={STATUS_COLORS[t.status]}
                      label={t.status}
                    />
                    <Typography variant="body2">{t.title}</Typography>
                  </Stack>
                  {isManager && t.status !== 'done' && (
                    <Button
                      size="small"
                      disabled={busy}
                      onClick={() =>
                        wrap(() =>
                          completeOffboardingTask(t.id, 'done' as HrTaskStatus),
                        )
                      }
                    >
                      Mark done
                    </Button>
                  )}
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Screenings */}
      {isManager && (
        <Card variant="outlined" sx={{ mb: 2 }}>
          <CardContent>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ mb: 1 }}
            >
              <Typography variant="subtitle2">Screenings</Typography>
              <Button
                size="small"
                disabled={busy}
                onClick={() =>
                  wrap(() =>
                    createScreening({
                      profile_id: profileId,
                      kind: 'background' as ScreeningKind,
                      status: 'pending',
                    }),
                  )
                }
              >
                Add screening
              </Button>
            </Stack>
            {profile.screenings.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                None recorded.
              </Typography>
            ) : (
              <Stack spacing={0.5}>
                {profile.screenings.map((s) => (
                  <Stack
                    key={s.id}
                    direction="row"
                    spacing={1}
                    alignItems="center"
                  >
                    <Chip size="small" label={s.kind} />
                    <Chip
                      size="small"
                      color={s.status === 'complete' ? 'success' : 'default'}
                      label={s.status}
                    />
                    {s.provider_ref && (
                      <Typography variant="caption" color="text.secondary">
                        {s.provider_ref}
                      </Typography>
                    )}
                  </Stack>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      )}

      <EmployeePolicyAcks profileId={profileId} />

      {/* Documents */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Documents
          </Typography>
          {profile.documents.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No documents uploaded. (Storage layer TBD — record a path to test
              the flow.)
            </Typography>
          ) : (
            <Stack divider={<Divider />}>
              {profile.documents.map((d) => (
                <Stack
                  key={d.id}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{ py: 0.5 }}
                >
                  <Chip size="small" label={d.type} />
                  <Typography variant="body2" color="text.secondary">
                    {d.storage_path ?? '—'}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
