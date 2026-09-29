import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { getUser } from '../utils/sessionUtils';
import {
  getSubscription,
  createCheckout,
  createPortal,
} from '../api/billing.api';
import { getOnboardingStatus } from '../api/gettingStarted.api';
import type { SubscriptionInfo } from '@shared/types/billing.types';
import {
  EARLY_ACCESS_TIER,
  LIMITS_ENFORCED,
  PLANS,
  PLAN_ORDER,
  TRIAL_DAYS,
  formatPlanPrice,
  staffUsage,
  type PlanTier,
} from '@shared/types/plans';
import PageHead from '../components/ui/PageHead';
import Callout from '../components/ui/Callout';
import Progress from '../components/ui/Progress';
import SectionCard from '../components/ui/SectionCard';
import { colors } from '../theme/colors';
import { errorMessageFrom } from '../utils/errorMessage';
import LegalLinks from '../components/LegalLinks';

const CONTACT_EMAIL = 'hello.campsitestudio@gmail.com';

/*
 * Premium (Monitor) is deliberately absent: the capture agent is blocked
 * pending Privacy Act and Surveillance Devices Act sign-off (ROADMAP.md M4),
 * and advertising a tier that cannot legally ship is the one thing on this
 * page with real liability attached.
 *
 * While the server has no Stripe keys (billingEnabled false) this page shows
 * planned pricing only: no checkout buttons, no countdown and no "cancel
 * anytime", because none of those would do anything.
 */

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
      return 'Cancelled';
    default:
      return 'Not subscribed';
  }
}

export default function Billing() {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const [info, setInfo] = useState<SubscriptionInfo | null>(null);
  const [staffCount, setStaffCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<PlanTier | 'portal' | null>(null);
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
          setError(errorMessageFrom(err, 'Could not load your plan.'));
        }
      })
      .finally(() => active && setLoading(false));
    getOnboardingStatus()
      .then((s) => {
        if (active) setStaffCount(s.staffCount);
      })
      .catch(() => {
        /* usage is a nicety; the page still works without it */
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCheckout = async (tier: PlanTier) => {
    setError(null);
    setBusy(tier);
    try {
      const url = await createCheckout(tier);
      window.location.href = url;
    } catch (err: unknown) {
      setError(errorMessageFrom(err, 'Checkout failed.'));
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
      setError(errorMessageFrom(err, 'Could not open the billing portal.'));
      setBusy(null);
    }
  };

  const billingOn = info?.billingEnabled === true;
  const usageTier: PlanTier =
    billingOn && (info?.plan === 'small' || info?.plan === 'pro')
      ? info.plan
      : EARLY_ACCESS_TIER;
  const usage = staffCount === null ? null : staffUsage(staffCount, usageTier);

  return (
    <>
      <PageHead
        title="Plan and pricing"
        subtitle={
          billingOn
            ? 'Your plan, and the plans you can move to.'
            : 'Planned pricing. Payments are not switched on yet.'
        }
      />
      <Stack spacing={2} sx={{ maxWidth: 880 }}>
        {flash === 'success' && (
          <Callout tone="success" title="Subscription active">
            Thanks. Your plan is active.
          </Callout>
        )}
        {flash === 'cancelled' && (
          <Callout tone="info" title="Checkout cancelled">
            No charge was made.
          </Callout>
        )}
        {error && (
          <Callout tone="err" title="Something went wrong">
            {error}
          </Callout>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress aria-label="Loading your plan" />
          </Box>
        ) : (
          info && (
            <>
              {!billingOn && (
                <Callout
                  tone="info"
                  title="Early access: Pro features at no cost"
                >
                  Payments are not switched on yet, so there is nothing to pay
                  and no card to enter. Every workspace gets the Pro features
                  while that is true. The staff limits below are for the planned
                  pricing and are{' '}
                  {LIMITS_ENFORCED ? 'enforced' : 'not enforced yet'}. Want to
                  know when billing starts, or have a question?{' '}
                  <Link href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</Link>.
                  Before any charge starts, see the draft <LegalLinks />.
                </Callout>
              )}

              <SectionCard
                title={billingOn ? 'Current plan' : 'Your workspace'}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={2}
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      sx={{
                        fontSize: 18,
                        fontWeight: 600,
                        color: colors.heading,
                      }}
                    >
                      {billingOn
                        ? planLabel(info.plan)
                        : `${PLANS[EARLY_ACCESS_TIER].name} features (early access)`}{' '}
                      {billingOn &&
                        info.plan === 'trial' &&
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
                    {billingOn && info.trialEndsAt && (
                      <Typography
                        variant="body2"
                        sx={{ color: colors.secondary }}
                      >
                        Trial ends{' '}
                        {new Date(info.trialEndsAt).toLocaleDateString('en-AU')}
                      </Typography>
                    )}
                    {usage && (
                      <Box sx={{ mt: 1.5, maxWidth: 360 }}>
                        <Typography
                          variant="body2"
                          sx={{ color: colors.text, mb: 0.75 }}
                        >
                          {usage.used} of {usage.limit} staff
                          {billingOn
                            ? ''
                            : ` (the planned ${PLANS[usageTier].name} limit)`}
                        </Typography>
                        <Progress
                          value={(usage.used / usage.limit) * 100}
                          tone={usage.atLimit ? 'warn' : 'primary'}
                          label="Staff used against the plan limit"
                        />
                      </Box>
                    )}
                  </Box>
                  {billingOn &&
                    isAdmin &&
                    info.plan !== 'trial' &&
                    info.plan !== null &&
                    info.plan !== 'canceled' && (
                      <Button
                        variant="outlined"
                        onClick={handlePortal}
                        disabled={busy !== null}
                      >
                        {busy === 'portal' ? (
                          <CircularProgress size={20} aria-label="Opening" />
                        ) : (
                          'Manage subscription'
                        )}
                      </Button>
                    )}
                </Stack>
              </SectionCard>

              {billingOn && !isAdmin && (
                <Callout tone="info">
                  Only the workspace owner can change the plan.
                </Callout>
              )}

              <Typography
                component="h2"
                sx={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: colors.heading,
                  pt: 1,
                }}
              >
                {billingOn ? 'Plans' : 'Planned pricing'}
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                  gap: 2,
                }}
              >
                {PLAN_ORDER.map((tier) => {
                  const plan = PLANS[tier];
                  const isCurrent = billingOn && info.plan === tier;
                  return (
                    <Card
                      key={tier}
                      variant="outlined"
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: colors.radii.md,
                        borderColor: isCurrent ? 'primary.main' : 'divider',
                        borderWidth: isCurrent ? 2 : 1,
                      }}
                    >
                      <CardContent sx={{ flex: 1 }}>
                        <Typography
                          component="h3"
                          sx={{
                            fontSize: 15,
                            fontWeight: 600,
                            color: colors.heading,
                          }}
                        >
                          {plan.name}
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: 22,
                            fontWeight: 700,
                            my: 0.5,
                            color: colors.heading,
                          }}
                        >
                          {formatPlanPrice(plan)}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ color: colors.secondary }}
                        >
                          {plan.summary}
                        </Typography>
                        <Stack
                          component="ul"
                          spacing={0.75}
                          sx={{ mt: 2, p: 0, m: 0 }}
                        >
                          {plan.features.map((f) => (
                            <Stack
                              component="li"
                              key={f}
                              direction="row"
                              spacing={1}
                              alignItems="flex-start"
                              sx={{ listStyle: 'none' }}
                            >
                              <CheckCircleIcon
                                aria-hidden
                                fontSize="small"
                                color="success"
                              />
                              <Typography variant="body2">{f}</Typography>
                            </Stack>
                          ))}
                        </Stack>
                      </CardContent>
                      {billingOn && (
                        <Box sx={{ p: 2 }}>
                          {isCurrent ? (
                            <Button disabled fullWidth variant="contained">
                              Current plan
                            </Button>
                          ) : isAdmin ? (
                            <Button
                              fullWidth
                              variant="contained"
                              onClick={() => handleCheckout(tier)}
                              disabled={busy !== null}
                            >
                              {busy === tier ? (
                                <CircularProgress
                                  size={20}
                                  aria-label="Opening checkout"
                                />
                              ) : (
                                `Choose ${plan.name}`
                              )}
                            </Button>
                          ) : null}
                        </Box>
                      )}
                    </Card>
                  );
                })}
              </Box>

              <Typography variant="body2" sx={{ color: colors.secondary }}>
                Prices in AUD per venue per month, GST-free until the business
                registers for GST. {TRIAL_DAYS}-day trial first, with no card.
                {billingOn
                  ? ' You can change or cancel your plan from the billing portal.'
                  : ''}
              </Typography>
            </>
          )
        )}
      </Stack>
    </>
  );
}
