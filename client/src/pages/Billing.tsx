import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Stack,
  Alert,
  CircularProgress,
  Chip,
  Divider,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { getUser } from '../utils/sessionUtils';
import {
  getSubscription,
  createCheckout,
  createPortal,
} from '../api/billing.api';
import type { SubscriptionInfo } from '@shared/types/billing.types';

interface PlanCard {
  tier: 'small' | 'pro' | 'premium';
  name: string;
  price: string;
  blurb: string;
  features: string[];
  comingSoon?: boolean;
}

const PLANS: PlanCard[] = [
  {
    tier: 'small',
    name: 'Small',
    price: '$29 / month',
    blurb: 'A single location up to ~10 staff.',
    features: [
      'Rosters, shifts & availability',
      'Shift trading & bidding',
      '14-day free trial, no card',
    ],
  },
  {
    tier: 'pro',
    name: 'Pro',
    price: '$69 / month',
    blurb: 'Multi-location teams with HR + onboarding.',
    features: [
      'Everything in Small',
      'HR, onboarding and policies',
      'Onboarding workflows',
      'Priority support',
    ],
  },
  {
    tier: 'premium',
    name: 'Premium',
    price: '$129 / month',
    blurb: 'Consent-first monitoring and analytics.',
    features: [
      'Everything in Pro',
      'Consent-first activity monitoring',
      'Worked-hours analytics',
      'Dedicated onboarding',
    ],
    comingSoon: true,
  },
];

function planLabel(plan: SubscriptionInfo['plan']): string {
  switch (plan) {
    case 'trial':
      return 'Trial';
    case 'small':
      return 'Small';
    case 'pro':
      return 'Pro';
    case 'premium':
      return 'Premium';
    case 'canceled':
      return 'Canceled';
    default:
      return 'Not subscribed';
  }
}

export default function Billing() {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const [info, setInfo] = useState<SubscriptionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<
    'small' | 'pro' | 'premium' | 'portal' | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const flash = searchParams.get('status');

  useEffect(() => {
    let active = true;
    setLoading(true);
    getSubscription()
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load subscription',
          );
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleCheckout = async (tier: 'small' | 'pro' | 'premium') => {
    setError(null);
    setBusy(tier);
    try {
      const url = await createCheckout(tier);
      window.location.href = url;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
      setBusy(null);
    }
  };

  const handlePortal = async () => {
    setError(null);
    setBusy('portal');
    try {
      const url = await createPortal();
      window.location.href = url;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to open portal');
      setBusy(null);
    }
  };

  return (
    <Container sx={{ py: 4 }} maxWidth="md">
      <Stack spacing={2}>
        <Typography variant="h4">Billing</Typography>

        {flash === 'success' && (
          <Alert severity="success">
            Thanks! Your subscription is active — welcome aboard.
          </Alert>
        )}
        {flash === 'cancelled' && (
          <Alert severity="info">
            Checkout was cancelled. No charge was made.
          </Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          info && (
            <>
              <Card variant="outlined">
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    spacing={2}
                  >
                    <Box>
                      <Typography color="text.secondary" variant="overline">
                        Current plan
                      </Typography>
                      <Typography variant="h5">
                        {planLabel(info.plan)}{' '}
                        {info.plan === 'trial' &&
                          info.trialDaysRemaining != null && (
                            <Chip
                              size="small"
                              color="warning"
                              label={
                                info.trialDaysRemaining === 1
                                  ? '1 day left'
                                  : `${info.trialDaysRemaining} days left`
                              }
                            />
                          )}
                      </Typography>
                      {info.trialEndsAt && (
                        <Typography color="text.secondary" variant="body2">
                          Trial ends{' '}
                          {new Date(info.trialEndsAt).toLocaleDateString()}
                        </Typography>
                      )}
                      {info.status && (
                        <Typography color="text.secondary" variant="body2">
                          Status: {info.status}
                        </Typography>
                      )}
                    </Box>
                    {isAdmin &&
                      info.plan !== 'trial' &&
                      info.plan !== null &&
                      info.plan !== 'canceled' && (
                        <Button
                          variant="outlined"
                          onClick={handlePortal}
                          disabled={busy !== null}
                        >
                          {busy === 'portal' ? (
                            <CircularProgress size={20} />
                          ) : (
                            'Manage subscription'
                          )}
                        </Button>
                      )}
                  </Stack>
                </CardContent>
              </Card>

              {info.plan === 'trial' && (
                <Alert severity="info">
                  {info.trialDaysRemaining === 1
                    ? 'Your trial ends tomorrow.'
                    : `Your trial ends in ${info.trialDaysRemaining ?? 0} days.`}{' '}
                  Choose a plan below to keep your team rostered after the
                  trial.
                </Alert>
              )}

              {!isAdmin && (
                <Alert severity="info">
                  Only an admin can change your company's plan. Ask your admin
                  to visit Billing.
                </Alert>
              )}

              <Divider sx={{ my: 1 }}>Choose a plan</Divider>

              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                {PLANS.map((plan) => {
                  const isCurrent = info.plan === plan.tier;
                  return (
                    <Card
                      key={plan.tier}
                      variant="outlined"
                      sx={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        borderColor: isCurrent ? 'primary.main' : 'divider',
                        borderWidth: isCurrent ? 2 : 1,
                      }}
                    >
                      <CardContent sx={{ flex: 1 }}>
                        <Typography variant="h6">{plan.name}</Typography>
                        <Typography variant="h5" sx={{ my: 1 }}>
                          {plan.price}
                        </Typography>
                        <Typography color="text.secondary" variant="body2">
                          {plan.blurb}
                        </Typography>
                        <Stack spacing={0.5} sx={{ mt: 2 }}>
                          {plan.features.map((f) => (
                            <Stack
                              key={f}
                              direction="row"
                              spacing={1}
                              alignItems="center"
                            >
                              <CheckCircleIcon
                                fontSize="small"
                                color="success"
                              />
                              <Typography variant="body2">{f}</Typography>
                            </Stack>
                          ))}
                        </Stack>
                      </CardContent>
                      <Box sx={{ p: 2 }}>
                        {isCurrent ? (
                          <Button disabled fullWidth variant="contained">
                            Current plan
                          </Button>
                        ) : plan.comingSoon ? (
                          <Button disabled fullWidth variant="outlined">
                            Coming soon
                          </Button>
                        ) : isAdmin ? (
                          <Button
                            fullWidth
                            variant="contained"
                            onClick={() => handleCheckout(plan.tier)}
                            disabled={busy !== null}
                          >
                            {busy === plan.tier ? (
                              <CircularProgress size={20} />
                            ) : (
                              'Choose'
                            )}
                          </Button>
                        ) : (
                          <Button disabled fullWidth variant="outlined">
                            Admin only
                          </Button>
                        )}
                      </Box>
                    </Card>
                  );
                })}
              </Stack>

              <Typography color="text.secondary" variant="caption">
                Prices in AUD, billed monthly. Cancel anytime from the billing
                portal. See the{' '}
                <a href="/pricing" rel="noreferrer">
                  pricing page
                </a>{' '}
                for full details.
              </Typography>
            </>
          )
        )}
      </Stack>
    </Container>
  );
}
