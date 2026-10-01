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
  workspaceTier,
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
import {
  formatBillingDate,
  isSubscribed,
  subscriptionNotice,
} from './billingStatus';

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
 *
 * Once billing is on, a workspace without a live subscription chooses a plan
 * through Stripe Checkout; one that already pays changes plan, card or
 * cancels in the Stripe billing portal (Manage subscription), never a second
 * Checkout.
 */

/** How often, and how many times, to re-read the plan after Checkout returns. */
const CONFIRM_POLL_MS = 2000;
const CONFIRM_POLL_TRIES = 10;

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

  // Checkout sends the owner back before Stripe's webhook may have reached the
  // server, so the plan is re-read for a short while until it shows up.
  const [confirming, setConfirming] = useState(false);
  const needsConfirming =
    flash === 'success' && info !== null && !isSubscribed(info);
  useEffect(() => {
    if (!needsConfirming) {
      setConfirming(false);
      return undefined;
    }
    let tries = 0;
    let stopped = false;
    setConfirming(true);
    const timer = window.setInterval(() => {
      tries += 1;
      const done = () => {
        window.clearInterval(timer);
        setConfirming(false);
      };
      getSubscription()
        .then((data) => {
          if (stopped) return;
          if (isSubscribed(data) || tries >= CONFIRM_POLL_TRIES) done();
          setInfo(data);
        })
        .catch(() => {
          if (!stopped && tries >= CONFIRM_POLL_TRIES) done();
        });
    }, CONFIRM_POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [needsConfirming]);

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
  const subscribed = isSubscribed(info);
  const notice = subscriptionNotice(info, isAdmin);
  // Only a plan in good standing "renews"; a failed or cancelled one has its
  // own notice above.
  const renewsOn =
    subscribed &&
    !info?.cancelAtPeriodEnd &&
    (info?.status === 'active' || info?.status === 'trialing')
      ? formatBillingDate(info?.currentPeriodEnd ?? null)
      : null;
  const trialStillAhead = !billingOn || info?.plan === 'trial' || !info?.plan;
  const onTrial = billingOn && info?.plan === 'trial' && info.active;
  const usageTier: PlanTier = workspaceTier(info?.plan, billingOn);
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
        {flash === 'success' &&
          info &&
          (subscribed ? (
            <Callout tone="success" title="Subscription active">
              Thanks. Your {planLabel(info.plan)} plan is active.
            </Callout>
          ) : (
            <Callout tone="info" title="Payment received">
              {confirming
                ? 'Confirming your plan with Stripe. This takes a few seconds.'
                : 'Your plan will show here once Stripe confirms it. Refresh the page in a minute.'}
            </Callout>
          ))}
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
        {notice && (
          <Callout tone={notice.tone} title={notice.title}>
            {notice.body}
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
                    {billingOn && info.plan === 'trial' && info.trialEndsAt && (
                      <Typography
                        variant="body2"
                        sx={{ color: colors.secondary }}
                      >
                        {info.active ? 'Trial ends' : 'Trial ended'}{' '}
                        {formatBillingDate(info.trialEndsAt)}
                      </Typography>
                    )}
                    {renewsOn && (
                      <Typography
                        variant="body2"
                        sx={{ color: colors.secondary }}
                      >
                        Renews on {renewsOn}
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
                  {isAdmin && subscribed && (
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

              {billingOn && !isAdmin && !notice && (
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
                  const isCurrent = subscribed && info.plan === tier;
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
                          ) : isAdmin && subscribed ? (
                            <Button
                              fullWidth
                              variant="outlined"
                              onClick={handlePortal}
                              disabled={busy !== null}
                            >
                              Switch to {plan.name} in Manage subscription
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

              {onTrial && isAdmin && (
                <Typography variant="body2" sx={{ color: colors.text }}>
                  Choosing a plan now starts billing today and ends the free
                  trial.
                </Typography>
              )}
              <Typography variant="body2" sx={{ color: colors.secondary }}>
                Prices are in Australian dollars, per venue per month. No GST is
                charged: the business is not registered for GST.
                {trialStillAhead
                  ? ` ${TRIAL_DAYS}-day free trial first, with no card.`
                  : ''}
                {billingOn
                  ? ' Change plan, update your card or cancel in Manage subscription. A cancelled plan runs to the end of the month you paid for.'
                  : ''}
              </Typography>
            </>
          )
        )}
      </Stack>
    </>
  );
}
