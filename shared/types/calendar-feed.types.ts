/**
 * A person's read-only iCal feed of their own published shifts (#5).
 *
 * The feed URL is a credential: it carries a secret token and needs no login,
 * so a calendar app can poll it. Only a hash of the token is stored, which is
 * why the URL can be shown once, when it is made, and never again.
 */

/** What the app shows about a person's feed. Never the URL. */
export interface CalendarFeedStatus {
  /** Whether a live (not revoked) feed exists for this person. */
  active: boolean;
  /** ISO 8601. Null when there is no live feed. */
  createdAt: string | null;
  /** ISO 8601 of the last time a calendar app read it. Null if never. */
  lastUsedAt: string | null;
}

/** The answer to creating or replacing a feed: the only time the URL is shown. */
export interface CalendarFeedLink {
  /** https URL to paste into a calendar app that takes a link. */
  url: string;
  /** The same address as webcal://, which opens most calendar apps directly. */
  webcalUrl: string;
  createdAt: string;
}
