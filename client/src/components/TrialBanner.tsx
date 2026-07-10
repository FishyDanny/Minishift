import { useEffect, useState } from 'react';
import { Alert, AlertTitle, Link } from '@mui/material';
import { getSubscription } from '../api/billing.api';
import { getUser } from '../utils/sessionUtils';
import type { SubscriptionInfo } from '@shared/types/billing.types';

/**
 * Shows a trial countdown banner above the app shell for admins on an active
 * trial. Non-admins and non-trial companies render nothing. Billing-disabled
 * servers return active=true with no trial info, so the banner stays hidden.
 */
export default function TrialBanner() {
  const user = getUser();
  const [info, setInfo] = useState<SubscriptionInfo | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getSubscription()
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch(() => {
        // Billing unavailable (e.g. dev with no backend) — stay silent.
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!info || info.plan !== 'trial' || info.trialDaysRemaining == null) {
    return null;
  }

  const days = info.trialDaysRemaining;
  const severity = days <= 3 ? 'warning' : 'info';
  const message =
    days <= 0
      ? 'Your trial has ended — subscribe to keep rostering.'
      : `Your free trial ends in ${days} day${days === 1 ? '' : 's'}.`;

  return (
    <Alert severity={severity} sx={{ borderRadius: 0 }}>
      <AlertTitle>Trial</AlertTitle>
      {message}{' '}
      {user?.role === 'admin' && (
        <Link href="/billing" underline="hover">
          Choose a plan
        </Link>
      )}
    </Alert>
  );
}
