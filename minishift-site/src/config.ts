const DEFAULT_PRODUCT_APP_URL = 'https://minishift-zeta.vercel.app';

const configuredProductAppUrl = import.meta.env?.VITE_APP_URL;

export function registrationUrl(
  baseUrl = configuredProductAppUrl || DEFAULT_PRODUCT_APP_URL,
): string {
  return `${baseUrl.replace(/\/$/, '')}/register`;
}

/**
 * Whether a reachable production backend is wired up behind the product app.
 *
 * While this is false the registration form still renders but every API call
 * returns 502, because `vercel.json` rewrites `/api/*` to the placeholder host
 * `backend.invalid`. Sending visitors to a form that cannot submit is worse
 * than not offering the form, so the site asks for a walkthrough instead.
 *
 * Set `VITE_BACKEND_LIVE=true` in the site's build environment once the
 * rewrite points at a real host and a signup completes end to end.
 */
export function isBackendLive(
  flag = import.meta.env?.VITE_BACKEND_LIVE,
): boolean {
  return String(flag).toLowerCase() === 'true';
}

/**
 * Where a visitor goes when they want to talk to the founder — a mailto:,
 * a LinkedIn profile, or a booking link. Set `VITE_CONTACT_URL` to enable it.
 *
 * There is no default. An invented address would bounce, and a contact route
 * that silently fails is the same failure this flag exists to avoid.
 */
export function contactUrl(
  configured = import.meta.env?.VITE_CONTACT_URL,
): string | null {
  const value = typeof configured === 'string' ? configured.trim() : '';
  return value.length > 0 ? value : null;
}

/**
 * The primary call to action for the current deployment state.
 *
 * Order of preference: a working sign-up when the backend is live, a walkthrough
 * conversation when it is not but a contact route exists, and finally a plain
 * look at the product with no promise attached.
 */
export interface PrimaryAction {
  href: string;
  label: string;
  ariaLabel: string;
  note: string;
}

export function primaryAction(): PrimaryAction {
  if (isBackendLive()) {
    return {
      href: registrationUrl(),
      label: 'Get free early access',
      ariaLabel: 'Open Minishift registration',
      note: "Minishift is a free early access build. There's nothing to pay and no card to enter.",
    };
  }

  const contact = contactUrl();
  if (contact) {
    return {
      href: contact,
      label: 'Book a 20-minute walkthrough',
      ariaLabel: 'Contact Minishift to arrange a walkthrough',
      note: 'Hosted accounts are not open yet. Right now a walkthrough is a screen share on your own roster, run by the founder.',
    };
  }

  return {
    href: '#product',
    label: 'See what is checked',
    ariaLabel: 'Jump to the product section',
    note: 'Hosted accounts are not open yet. The solver limits below are what the product enforces today.',
  };
}
