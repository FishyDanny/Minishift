import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  CheckoutResponse,
  PortalResponse,
  SubscriptionInfo,
} from '@shared/types/billing.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** GET /billing/subscription — current plan/status/trial. */
export const getSubscription = async (): Promise<SubscriptionInfo> => {
  const { data } = await axios.get<SubscriptionInfo>(
    `${BACKEND_URL}/billing/subscription`,
    { headers: authHeaders() },
  );
  return data;
};

/** POST /billing/checkout — start Stripe Checkout for a paid tier, returns a URL. */
export const createCheckout = async (
  tier: 'small' | 'pro' | 'premium',
): Promise<string> => {
  const { data } = await axios.post<CheckoutResponse>(
    `${BACKEND_URL}/billing/checkout`,
    { tier },
    { headers: authHeaders() },
  );
  return data.url;
};

/** POST /billing/portal — open the Stripe Billing Portal, returns a URL. */
export const createPortal = async (): Promise<string> => {
  const { data } = await axios.post<PortalResponse>(
    `${BACKEND_URL}/billing/portal`,
    {},
    { headers: authHeaders() },
  );
  return data.url;
};
