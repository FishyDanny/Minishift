import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Stack, Typography } from '@mui/material';
import {
  SectionCard,
  Progress,
  Icon,
  Badge,
  Callout,
  LoadingState,
} from '../ui';
import { colors } from '../../theme/colors';
import { errorMessageFrom } from '../../utils/errorMessage';
import {
  getOnboardingStatus,
  loadSampleData,
  clearSampleData,
} from '../../api/gettingStarted.api';
import { getMondayStart, toInputDate } from '../roster/types';
import type {
  OnboardingStatus,
  OnboardingStepId,
} from '@shared/types/onboarding.types';

interface StepDefinition {
  id: OnboardingStepId;
  title: string;
  /** What this step is for, in the owner's terms rather than the schema's. */
  body: string;
  cta: string;
  to: string;
}

/**
 * The path from signing up to a published roster.
 *
 * Ordered by dependency, not by menu position: the solver cannot assign
 * anybody until it knows who exists, when they can work, and which shifts
 * need filling. Presenting them out of that order is how a trial ends up
 * running the auto-scheduler against an empty venue and concluding it does
 * nothing.
 */
const STEPS: StepDefinition[] = [
  {
    id: 'venue',
    title: 'Set your venue limits',
    body: 'Your timezone and the daily, monthly and rest limits the scheduler treats as hard constraints.',
    cta: 'Open settings',
    to: '/settings',
  },
  {
    id: 'staff',
    title: 'Add your staff',
    body: 'Invite your team with a join code, or load a sample crew to try it first.',
    cta: 'Manage staff',
    to: '/employees',
  },
  {
    id: 'availability',
    title: 'Capture availability',
    body: 'When each person can actually work. The scheduler will not roster anyone outside it.',
    cta: 'Open availability',
    to: '/availability',
  },
  {
    id: 'shifts',
    title: 'Put the week on the roster',
    body: 'The shifts your venue needs covered — open, mid, close. Leave them unassigned.',
    cta: 'Build the roster',
    to: '/roster',
  },
  {
    id: 'schedule',
    title: 'Run the auto-scheduler',
    body: 'One click fills the open shifts inside your limits, and says why any shift it could not fill is still open.',
    cta: 'Auto-schedule',
    to: '/scheduler',
  },
  {
    id: 'publish',
    title: 'Publish the week',
    body: 'Minishift checks the week against your limits one more time, then saves a receipt of what you published.',
    cta: 'Go to roster',
    to: '/roster',
  },
];

/**
 * Roster steps open next week, which is the week the sample data fills and
 * the week an owner is usually rostering.
 */
function destinationFor(step: StepDefinition): string {
  if (step.to !== '/roster') return step.to;
  return `/roster?week=${toInputDate(nextMonday(new Date()))}`;
}

function nextMonday(now: Date): Date {
  const d = getMondayStart(now);
  d.setDate(d.getDate() + 7);
  return d;
}

/**
 * The getting-started checklist, shown on the dashboard until it is finished.
 *
 * docs/GTM.md §6 names the empty first session as the leak that loses trials:
 * signup drops an owner into a calendar with nothing in it and no stated next
 * step, and the one feature worth switching for is four screens away with no
 * signposting. This is that signpost.
 *
 * Progress is read from the server on mount, derived from the data itself, so
 * a venue that did the steps in another order sees them already ticked.
 */
export default function GettingStarted() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await getOnboardingStatus());
      setError(null);
    } catch (e) {
      setError(errorMessageFrom(e, 'Could not read your setup progress.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSample = async () => {
    if (!status) return;
    setBusy(true);
    setNotice(null);
    try {
      if (status.hasSampleData) {
        const { removed } = await clearSampleData();
        setNotice(`Sample data cleared — ${removed} records removed.`);
      } else {
        const result = await loadSampleData();
        setNotice(
          `Loaded ${result.staffCreated} sample staff and ${result.shiftsCreated} open shifts for next week (from ${result.weekStart}). Run the auto-scheduler to fill them.`,
        );
      }
      await load();
    } catch (e) {
      setError(errorMessageFrom(e, 'Could not change the sample data.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !status) return <LoadingState label="Checking your setup…" />;

  // Nothing to nag about once the venue has published a roster. The checklist
  // is scaffolding, and scaffolding that never comes down is clutter.
  if (status?.complete) return null;

  const done = status ? STEPS.filter((s) => status.steps[s.id]).length : 0;
  const percent = Math.round((done / STEPS.length) * 100);
  const nextStep = status ? STEPS.find((s) => !status.steps[s.id]) : undefined;

  return (
    <SectionCard
      title="Get your first roster live"
      actions={
        <Badge tone={done === STEPS.length ? 'success' : 'primary'}>
          {done} of {STEPS.length}
        </Badge>
      }
      sx={{ mb: 2 }}
    >
      <Stack spacing={2}>
        <Box>
          <Progress
            value={percent}
            tone={done === 0 ? 'warn' : 'primary'}
            label="Getting started progress"
          />
        </Box>

        {error && (
          <Callout tone="err" title="Could not read your setup progress.">
            {error}
          </Callout>
        )}

        {notice && (
          <Callout tone="success" title="Done.">
            {notice}
          </Callout>
        )}

        <Stack spacing={1}>
          {STEPS.map((step) => {
            const complete = status?.steps[step.id] ?? false;
            const isNext = nextStep?.id === step.id;
            return (
              <Stack
                key={step.id}
                direction="row"
                spacing={1.5}
                alignItems="flex-start"
                sx={{
                  padding: '10px 12px',
                  borderRadius: colors.radii.sm,
                  border: `1px solid ${isNext ? colors.primary : colors.border}`,
                  // Done steps recede by colour, not opacity: opacity took
                  // their text under 4.5:1 on the new warm surfaces.
                  backgroundColor: isNext
                    ? colors.primarySoft
                    : complete
                      ? colors.surface2
                      : 'transparent',
                }}
              >
                <Box
                  sx={{
                    width: 20,
                    height: 20,
                    flexShrink: 0,
                    marginTop: '2px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: complete
                      ? colors.successText
                      : colors.surface3,
                    color: colors.surface,
                  }}
                >
                  {complete && <Icon name="check" size={12} />}
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: complete ? colors.secondary : colors.heading,
                      textDecoration: complete ? 'line-through' : 'none',
                    }}
                  >
                    {step.title}
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: colors.secondary }}>
                    {step.body}
                  </Typography>
                </Box>

                {!complete && (
                  <Button
                    size="small"
                    onClick={() => navigate(destinationFor(step))}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      fontSize: 12,
                      whiteSpace: 'nowrap',
                      color: isNext ? colors.surface : colors.heading,
                      backgroundColor: isNext
                        ? colors.primary
                        : colors.surface2,
                      '&:hover': {
                        backgroundColor: isNext
                          ? colors.primaryHover
                          : colors.surface3,
                      },
                    }}
                  >
                    {step.cta}
                  </Button>
                )}
              </Stack>
            );
          })}
        </Stack>

        <Box
          sx={{
            borderTop: `1px solid ${colors.border}`,
            paddingTop: 1.5,
          }}
        >
          <Typography sx={{ fontSize: 12, color: colors.secondary, mb: 1 }}>
            {status?.hasSampleData
              ? 'Sample staff and shifts are loaded. They are marked as sample data and can be removed without touching anything you entered yourself.'
              : 'Want to see it working before entering your own team? Load a sample week — six staff, their availability, and a week of unassigned shifts for the scheduler to fill.'}
          </Typography>
          <Button
            size="small"
            disabled={busy}
            onClick={() => void handleSample()}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: 12,
              color: colors.heading,
              backgroundColor: colors.surface2,
              '&:hover': { backgroundColor: colors.surface3 },
            }}
          >
            {busy
              ? 'Working…'
              : status?.hasSampleData
                ? 'Clear sample data'
                : 'Load a sample week'}
          </Button>
        </Box>
      </Stack>
    </SectionCard>
  );
}
