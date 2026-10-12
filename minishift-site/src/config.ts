import { FEEDBACK_EMAIL } from './content.ts';

// The live product app, on the owner's self-hosted server. The old Vercel
// deployment (minishift-zeta.vercel.app) is being taken down, so it is no
// longer the fallback. Set VITE_APP_URL to point sign-up links elsewhere.
const DEFAULT_PRODUCT_APP_URL = 'https://minishift.campsitestudios.net';

const configuredProductAppUrl = import.meta.env?.VITE_APP_URL;

/**
 * Registering interest by email: the call to action while hosted sign-up is
 * not offered and no walkthrough contact is configured, so every button still
 * does something real instead of leading to a sign-up that cannot complete.
 */
export const INTEREST_URL = `mailto:${FEEDBACK_EMAIL}?subject=Minishift%20early%20access`;

export function registrationUrl(
  baseUrl = configuredProductAppUrl || DEFAULT_PRODUCT_APP_URL,
): string {
  return `${baseUrl.replace(/\/$/, '')}/register`;
}

/**
 * Whether this deployment of the site should send visitors to sign up.
 *
 * The product app has been live at minishift.campsitestudios.net since
 * 1 October 2026, but this stays a deliberate deploy-time switch: set
 * `VITE_BACKEND_LIVE=true` in the site's build environment once a sign-up
 * has been seen to complete end to end there. Until then the site offers a
 * walkthrough or registering interest instead, because sending visitors to a
 * form that cannot complete is worse than not offering the form.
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
 * conversation when it is not but a contact route exists, and finally
 * registering interest by email. Both inputs default to the build's settings;
 * passing them is for tests.
 */
export interface PrimaryAction {
  href: string;
  label: string;
  /**
   * A fuller accessible name, set only where it contains both the visible
   * label and the header's shorter one, so a voice-control user can say what
   * they see (WCAG 2.5.3). Without it the visible label is the name.
   */
  ariaLabel?: string;
  note: string;
}

export function primaryAction(
  live: boolean = isBackendLive(),
  contact: string | null = contactUrl(),
): PrimaryAction {
  if (live) {
    return {
      href: registrationUrl(),
      label: 'Get free early access',
      note: "Minishift is a free early access build. There's nothing to pay and no card to enter.",
    };
  }

  if (contact) {
    return {
      href: contact,
      label: 'Book a 20-minute walkthrough',
      note: 'Hosted accounts are not open to sign-ups from this site yet. Right now a walkthrough is a screen share on your own roster, run by the founder.',
    };
  }

  return {
    href: INTEREST_URL,
    label: 'Register interest',
    ariaLabel: 'Register interest in Minishift',
    note: 'Hosted accounts are not open to sign-ups from this site yet. Register interest and you will get one email when they are.',
  };
}

/**
 * The header's shorter label for the same action. Like the full label, it
 * follows the deployment state, and it sits inside the action's accessible
 * name wherever that name is set.
 */
export function headerActionLabel(
  live: boolean = isBackendLive(),
  contact: string | null = contactUrl(),
): string {
  if (live) return 'Start free';
  return contact ? 'Get in touch' : 'Register interest';
}

/**
 * A sentence on where sign-up stands, for the pages that describe it. It
 * follows the same deployment state as primaryAction, so the site never says
 * accounts are closed after they open, or open before they do.
 */
export function availabilityNote(live: boolean = isBackendLive()): string {
  if (live) {
    return "Accounts are open: Minishift runs as a free early access build, so there's nothing to pay and no card to enter.";
  }
  return 'Hosted accounts are not open to sign-ups from this site yet. Register interest and you will get one email when they are.';
}
