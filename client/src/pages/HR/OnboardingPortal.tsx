import { useEffect, useState, useCallback } from 'react';
import {
  Container,
  Typography,
  Box,
  Link,
  Card,
  CardContent,
  Button,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  LinearProgress,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { getUser } from '../../utils/sessionUtils';
import {
  getOnboarding,
  completeOnboardingTask,
  pendingPolicies,
  acknowledgePolicy,
  getProfile,
} from '../../api/hr.api';
import { selfId } from '../../api/hr.api';
import type {
  OnboardingProgress,
  Policy,
  HrTaskStatus,
  EmployeeDocument,
} from '@shared/types/hr.types';
import { Link as RouterLink } from 'react-router-dom';
import MarkdownView from '../../components/MarkdownView';
import DocumentPanel from '../../components/documents/DocumentPanel';

/**
 * onboarding_tasks.kind is a database enum. It was rendered straight into a
 * Chip, so staff saw `policy_ack`, `profile_complete` and `doc_upload` on
 * their first screen in the product.
 */
const TASK_KIND_LABEL: Record<string, string> = {
  policy_ack: 'Policy',
  profile_complete: 'Profile',
  doc_upload: 'Document',
  task: 'Task',
};

export default function OnboardingPortal() {
  const me = selfId();
  const [progress, setProgress] = useState<OnboardingProgress | null>(null);
  const [pending, setPending] = useState<Policy[]>([]);
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!me) return;
    setLoading(true);
    setError(null);
    try {
      const [p, pol, profile] = await Promise.all([
        getOnboarding(me),
        pendingPolicies(),
        getProfile(me),
      ]);
      setProgress(p);
      setPending(pol);
      setDocuments(profile.documents);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load onboarding');
    } finally {
      setLoading(false);
    }
  }, [me]);

  useEffect(() => {
    load();
  }, [load]);

  const ack = async (policy: Policy) => {
    setBusy(true);
    try {
      await acknowledgePolicy(policy.id, policy.version);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to acknowledge');
    } finally {
      setBusy(false);
    }
  };

  const completeTask = async (taskId: string) => {
    setBusy(true);
    try {
      await completeOnboardingTask(taskId, 'done' as HrTaskStatus);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update task');
    } finally {
      setBusy(false);
    }
  };

  if (!me)
    return <Alert severity="warning">Sign in to view your onboarding.</Alert>;
  if (loading) {
    return (
      <Container sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  const pct =
    progress && progress.total
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h5" sx={{ mb: 0.5 }}>
        Your onboarding
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {getUser()?.first_name
          ? `${getUser()?.first_name}, complete`
          : 'Complete'}{' '}
        these to finish joining {getUser()?.company_name ?? 'your workspace'}.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Pending policy acknowledgements */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ mb: 1 }}
          >
            <Typography variant="subtitle1">Policies to acknowledge</Typography>
            <Chip
              size="small"
              color={pending.length ? 'warning' : 'success'}
              label={pending.length ? `${pending.length} pending` : 'All done'}
            />
          </Stack>
          {pending.length === 0 ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <CheckCircleIcon color="success" fontSize="small" />
              <Typography variant="body2" color="text.secondary">
                You’re up to date on all policies.
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={1}>
              {pending.map((p) => (
                <Accordion key={p.id} variant="outlined">
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography>{p.title}</Typography>
                      <Chip size="small" label={`v${p.version}`} />
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box sx={{ mb: 2 }}>
                      <MarkdownView source={p.body} format={p.body_format} />
                    </Box>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Button
                        variant="contained"
                        size="small"
                        disabled={busy}
                        onClick={() => ack(p)}
                      >
                        I have read this policy
                      </Button>
                      <Link component={RouterLink} to={`/policies/${p.id}`}>
                        Open in the policy library
                      </Link>
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Onboarding checklist */}
      <Card variant="outlined">
        <CardContent>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ mb: 1 }}
          >
            <Typography variant="subtitle1">Checklist</Typography>
            {progress && progress.total > 0 && (
              <Typography variant="caption" color="text.secondary">
                {progress.completed}/{progress.total} done
              </Typography>
            )}
          </Stack>
          {/* A full bar above "no tasks assigned yet" read as complete when
              nothing had been assigned, so only show it once there is work. */}
          {progress && progress.total > 0 && (
            <LinearProgress
              variant="determinate"
              value={pct}
              aria-label="Onboarding checklist progress"
              sx={{ mb: 1.5, height: 8, borderRadius: 4 }}
            />
          )}
          {!progress || progress.tasks.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No tasks assigned yet.
            </Typography>
          ) : (
            <Stack divider={<Divider />}>
              {progress.tasks.map((t) => {
                const done = t.status === 'done' || t.status === 'skipped';
                return (
                  <Stack
                    key={t.id}
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ py: 1 }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      {done ? (
                        <CheckCircleIcon color="success" fontSize="small" />
                      ) : (
                        <Box
                          sx={{
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            border: '2px solid',
                            borderColor: 'divider',
                          }}
                        />
                      )}
                      <Box>
                        <Typography
                          variant="body2"
                          sx={{
                            textDecoration: done ? 'line-through' : 'none',
                            color: done ? 'text.secondary' : 'text.primary',
                          }}
                        >
                          {t.title}
                        </Typography>
                        <Chip
                          size="small"
                          sx={{ mt: 0.5 }}
                          label={TASK_KIND_LABEL[t.kind] ?? 'Task'}
                        />
                      </Box>
                    </Stack>
                    {!done && (
                      <Button
                        size="small"
                        disabled={busy}
                        onClick={() => completeTask(t.id)}
                      >
                        Mark done
                      </Button>
                    )}
                  </Stack>
                );
              })}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* ID, right-to-work and other documents (#86) */}
      {me && (
        <Card variant="outlined" sx={{ mt: 3 }}>
          <CardContent>
            <DocumentPanel
              profileId={me}
              documents={documents}
              onChanged={() => void load()}
              title="Your documents"
            />
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
