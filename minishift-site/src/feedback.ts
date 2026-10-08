/**
 * The address of the Feedback form. The form is a page on a separate website, the Campsite Studios hub (hub.campsitestudios.net), so this
 * marketing site still has no form, no script for it and no change to its security policy: the footer holds an ordinary link, which
 * does nothing until a visitor follows it. Nothing is sent from this site: the address names only the site and, for the pages listed
 * below, the page.
 */
export const FEEDBACK_ORIGIN = 'https://hub.campsitestudios.net';

/** The id this marketing site has in the hub's list of sites (shared/sites.ts in the hub repo). The hub lists Minishift once, as its marketing site. */
export const FEEDBACK_SITE = 'minishift';

/** The pages whose address may be passed to the form. Any other address is left out. */
const FEEDBACK_PAGES: readonly string[] = ['/', '/pricing/', '/privacy/'];

/** The page to name in the form's address for a path, or null when it is not one of the site's own pages. */
export function feedbackPage(pathname: string): string | null {
  return FEEDBACK_PAGES.includes(pathname) ? pathname : null;
}

/** The address of the form for a page, or for no page when `page` is null. */
export function feedbackHref(page: string | null): string {
  const query = new URLSearchParams({ site: FEEDBACK_SITE });
  if (page) query.set('page', page);
  return `${FEEDBACK_ORIGIN}/feedback?${query.toString()}`;
}
