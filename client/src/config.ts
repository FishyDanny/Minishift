// Central place for client configuration. Use REACT_APP_BACKEND_URL to override in env.
import axios from 'axios';
import { setUser } from './utils/sessionUtils';

export const BACKEND_URL =
  import.meta.env.REACT_APP_BACKEND_URL || 'http://localhost:3080';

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

    // The session cookie is HttpOnly with a 24h max-age; the cached user in
    // localStorage has no expiry. When the cookie lapses the app still
    // believes it is signed in and renders the whole shell with "Unauthorized"
    // banners, which is what a returning trial user saw on day two. Treat a
    // 401 as the session being gone and start again.
    //
    // Sign-in and sign-up are excluded by request URL: a mistyped password is
    // also a 401, and redirecting there would replace "Invalid email or
    // password" with a silent bounce back to the same form.
    const requestUrl: string = error?.config?.url ?? '';
    const isAuthCall = /\/auth\/(login|register)/.test(requestUrl);
    const onLoginPage =
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/login');
    if (status === 401 && !isAuthCall && !onLoginPage) {
      setUser(null);
      // Full navigation rather than a router push: components mid-render hold
      // the old user, and a remount is the only way to clear them all.
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);
