import { createHash } from 'crypto';
import type {
  CalendarFeedLink,
  CalendarFeedStatus,
} from '../../../shared/types/calendar-feed.types';
import {
  findLiveTokenByHash,
  getLiveFeed,
  listFeedShifts,
  replaceFeed,
  revokeFeed,
  touchFeed,
} from '../data-access/calendar-feed.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import { buildShiftCalendar } from '../utils/ics';
import {
  generateFeedToken,
  hashFeedToken,
  isWellFormedFeedToken,
} from '../utils/feed-token';
import { isEarlyAccess } from '../utils/early-access';
import { logger } from '../utils/logger';
import { appUrl } from './email-templates';
import { getCompanySubscription, isBillingEnabled } from './stripe.service';

/** How far back and forward from now the feed reaches. */
export const FEED_PAST_DAYS = 7;
export const FEED_FUTURE_DAYS = 120;

const DAY_MS = 86_400_000;

/**
 * What the public feed endpoint should answer. A feed that is unknown,
 * revoked, malformed or belongs to a company that no longer has an active
 * plan all give the same `not_found`, so a caller learns nothing about which
 * it was.
 */
export type FeedResponse =
  | { kind: 'not_found' }
  | { kind: 'not_modified'; etag: string }
  | { kind: 'ok'; etag: string; body: string };

const NOT_FOUND: FeedResponse = { kind: 'not_found' };

const etagOf = (body: string): string =>
  `"${createHash('sha256').update(body).digest('hex').slice(0, 32)}"`;

/** The feed URL for a token, on the app's own origin (the Pi proxies /api). */
export function feedUrl(token: string): string {
  return `${appUrl()}/api/calendar/${token}.ics`;
}

export class CalendarFeedService {
  /** Whether the person has a live feed. Never reveals the URL. */
  static async status(
    companyId: string,
    profileId: string,
  ): Promise<CalendarFeedStatus> {
    const live = await getLiveFeed(companyId, profileId);
    return {
      active: live !== null,
      createdAt: live ? live.createdAt.toISOString() : null,
      lastUsedAt: live?.lastUsedAt ? live.lastUsedAt.toISOString() : null,
    };
  }

  /**
   * Makes a new feed, ending any live one, and returns its URL. This is the
   * only time the URL exists in readable form: the database keeps a hash.
   */
  static async rotate(
    companyId: string,
    profileId: string,
  ): Promise<CalendarFeedLink> {
    const token = generateFeedToken();
    const createdAt = await replaceFeed(
      companyId,
      profileId,
      hashFeedToken(token),
    );
    // The id of the person and company are logged, never the token or URL.
    logger.info({ companyId, profileId }, 'calendar feed created');
    const url = feedUrl(token);
    return {
      url,
      webcalUrl: url.replace(/^https?:/, 'webcal:'),
      createdAt: createdAt.toISOString(),
    };
  }

  /** Ends the person's feed. Returns whether there was one to end. */
  static async revoke(companyId: string, profileId: string): Promise<boolean> {
    const revoked = await revokeFeed(companyId, profileId);
    if (revoked) logger.info({ companyId, profileId }, 'calendar feed revoked');
    return revoked;
  }

  /**
   * The feed for a token from a URL, or why there is none. `ifNoneMatch` is
   * the request's If-None-Match header, so an unchanged feed answers 304.
   */
  static async render(
    token: string,
    ifNoneMatch: string | undefined,
    now: Date = new Date(),
  ): Promise<FeedResponse> {
    // Malformed tokens never reach the database.
    if (!isWellFormedFeedToken(token)) return NOT_FOUND;

    const owner = await findLiveTokenByHash(hashFeedToken(token));
    if (!owner) return NOT_FOUND;

    // A feed does not outlive the paid service, as the app's own routes do
    // not (requireActiveSubscription).
    if (isBillingEnabled() && !isEarlyAccess()) {
      const plan = await getCompanySubscription(owner.companyId);
      if (!plan.active) return NOT_FOUND;
    }

    const [settings, shifts] = await Promise.all([
      getCompanySettings(owner.companyId),
      listFeedShifts(
        owner.companyId,
        owner.profileId,
        new Date(now.getTime() - FEED_PAST_DAYS * DAY_MS),
        new Date(now.getTime() + FEED_FUTURE_DAYS * DAY_MS),
      ),
    ]);

    const base = appUrl();
    const body = buildShiftCalendar({
      venueName: settings.companyName || 'your venue',
      timezone: settings.timezone,
      uidDomain: new URL(base).hostname,
      appUrl: base,
      shifts,
    });
    const etag = etagOf(body);

    // Recording the read must never fail the read.
    touchFeed(owner.tokenId).catch((err: unknown) =>
      logger.warn({ err }, 'could not record calendar feed use'),
    );

    if (ifNoneMatch !== undefined && ifNoneMatch.trim() === etag) {
      return { kind: 'not_modified', etag };
    }
    return { kind: 'ok', etag, body };
  }
}
