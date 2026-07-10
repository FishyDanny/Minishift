// Central place for client configuration. Use REACT_APP_BACKEND_URL to override in env.
import axios from 'axios';

export const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || 'http://localhost:3080';

// Ensure cookies are sent with cross-origin requests to the API
axios.defaults.withCredentials = true;

// M1 billing gate: when the server returns 402 Payment Required the company's
// subscription is inactive — send the user to /billing to choose a plan. Avoid
// a redirect loop by never bouncing while already on the billing page.
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const onBillingPage =
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/billing');
    if (status === 402 && !onBillingPage) {
      window.location.href = '/billing';
    }
    return Promise.reject(error);
  },
);
