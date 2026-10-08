const mockFindLiveTokenByHash = jest.fn();
const mockGetLiveFeed = jest.fn();
const mockListFeedShifts = jest.fn();
const mockReplaceFeed = jest.fn();
const mockRevokeFeed = jest.fn();
const mockTouchFeed = jest.fn();

jest.mock('../../../src/data-access/calendar-feed.repository', () => ({
  findLiveTokenByHash: (...a: unknown[]) => mockFindLiveTokenByHash(...a),
  getLiveFeed: (...a: unknown[]) => mockGetLiveFeed(...a),
  listFeedShifts: (...a: unknown[]) => mockListFeedShifts(...a),
  replaceFeed: (...a: unknown[]) => mockReplaceFeed(...a),
  revokeFeed: (...a: unknown[]) => mockRevokeFeed(...a),
  touchFeed: (...a: unknown[]) => mockTouchFeed(...a),
}));

jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    companyId: 'co-1',
    companyName: 'Laneway Cafe',
    timezone: 'Australia/Sydney',
  })),
}));

const mockIsBillingEnabled = jest.fn(() => false);
const mockGetCompanySubscription = jest.fn();
jest.mock('../../../src/services/stripe.service', () => ({
  isBillingEnabled: () => mockIsBillingEnabled(),
  getCompanySubscription: (...a: unknown[]) => mockGetCompanySubscription(...a),
}));

import {
  CalendarFeedService,
  FEED_FUTURE_DAYS,
  FEED_PAST_DAYS,
  feedUrl,
} from '../../../src/services/calendar-feed.service';
import {
  generateFeedToken,
  hashFeedToken,
} from '../../../src/utils/feed-token';

const OWNER = { tokenId: 't-1', companyId: 'co-1', profileId: 'p-1' };
const NOW = new Date('2026-10-05T00:00:00.000Z');

describe('CalendarFeedService', () => {
  const savedApp = process.env.APP_URL;
  const savedEarly = process.env.EARLY_ACCESS;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.APP_URL = 'https://minishift.example.test';
    delete process.env.EARLY_ACCESS;
    mockIsBillingEnabled.mockReturnValue(false);
    mockTouchFeed.mockResolvedValue(undefined);
    mockListFeedShifts.mockResolvedValue([]);
  });

  afterAll(() => {
    if (savedApp === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = savedApp;
    if (savedEarly === undefined) delete process.env.EARLY_ACCESS;
    else process.env.EARLY_ACCESS = savedEarly;
  });

  describe('status', () => {
    it('says there is no feed, with nothing else', async () => {
      mockGetLiveFeed.mockResolvedValue(null);
      expect(await CalendarFeedService.status('co-1', 'p-1')).toEqual({
        active: false,
        createdAt: null,
        lastUsedAt: null,
      });
    });

    it('says when a live feed was made and last read, never where it is', async () => {
      mockGetLiveFeed.mockResolvedValue({
        createdAt: new Date('2026-10-01T00:00:00.000Z'),
        lastUsedAt: new Date('2026-10-04T08:00:00.000Z'),
      });
      const status = await CalendarFeedService.status('co-1', 'p-1');
      expect(status).toEqual({
        active: true,
        createdAt: '2026-10-01T00:00:00.000Z',
        lastUsedAt: '2026-10-04T08:00:00.000Z',
      });
      expect(Object.keys(status)).not.toContain('url');
    });
  });

  describe('rotate', () => {
    it('stores only the hash of the token it returns in the URL', async () => {
      mockReplaceFeed.mockResolvedValue(new Date('2026-10-05T00:00:00.000Z'));
      const link = await CalendarFeedService.rotate('co-1', 'p-1');

      const match =
        /^https:\/\/minishift\.example\.test\/api\/calendar\/([A-Za-z0-9_-]{43})\.ics$/.exec(
          link.url,
        );
      expect(match).not.toBeNull();
      const token = match?.[1] as string;
      expect(mockReplaceFeed).toHaveBeenCalledWith(
        'co-1',
        'p-1',
        hashFeedToken(token),
      );
      // The stored value is the hash, so it is not the token and not in the URL.
      expect(mockReplaceFeed.mock.calls[0][2]).not.toContain(token);
      expect(link.webcalUrl).toBe(
        `webcal://minishift.example.test/api/calendar/${token}.ics`,
      );
      expect(link.createdAt).toBe('2026-10-05T00:00:00.000Z');
    });

    it('puts nothing about the person in the URL', async () => {
      mockReplaceFeed.mockResolvedValue(new Date());
      const link = await CalendarFeedService.rotate('co-1', 'p-1');
      expect(link.url).not.toContain('p-1');
      expect(link.url).not.toContain('co-1');
    });

    it('makes a different URL every time', async () => {
      mockReplaceFeed.mockResolvedValue(new Date());
      const a = await CalendarFeedService.rotate('co-1', 'p-1');
      const b = await CalendarFeedService.rotate('co-1', 'p-1');
      expect(a.url).not.toBe(b.url);
    });
  });

  describe('revoke', () => {
    it('reports whether there was a feed to end', async () => {
      mockRevokeFeed.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
      expect(await CalendarFeedService.revoke('co-1', 'p-1')).toBe(true);
      expect(await CalendarFeedService.revoke('co-1', 'p-1')).toBe(false);
    });
  });

  describe('render', () => {
    it('answers not found for a token that is malformed, without a lookup', async () => {
      expect(await CalendarFeedService.render('short', undefined)).toEqual({
        kind: 'not_found',
      });
      expect(mockFindLiveTokenByHash).not.toHaveBeenCalled();
    });

    it('answers not found for a token nobody holds, revoked or never made', async () => {
      mockFindLiveTokenByHash.mockResolvedValue(null);
      const res = await CalendarFeedService.render(
        generateFeedToken(),
        undefined,
      );
      expect(res).toEqual({ kind: 'not_found' });
      expect(mockListFeedShifts).not.toHaveBeenCalled();
    });

    it('looks the token up by its hash, never by the token', async () => {
      const token = generateFeedToken();
      mockFindLiveTokenByHash.mockResolvedValue(null);
      await CalendarFeedService.render(token, undefined);
      expect(mockFindLiveTokenByHash).toHaveBeenCalledWith(
        hashFeedToken(token),
      );
    });

    it('builds the calendar from the owner’s own shifts, in the window', async () => {
      mockFindLiveTokenByHash.mockResolvedValue(OWNER);
      mockListFeedShifts.mockResolvedValue([
        {
          id: 41,
          start: '2026-10-04T19:00:00.000Z',
          end: '2026-10-05T03:00:00.000Z',
          roleTag: 'employee',
          location: null,
          createdAt: '2026-09-28T01:30:00.000Z',
        },
      ]);
      const res = await CalendarFeedService.render(
        generateFeedToken(),
        undefined,
        NOW,
      );
      expect(res.kind).toBe('ok');
      if (res.kind !== 'ok') return;
      expect(res.body).toContain('UID:shift-41@minishift.example.test');
      expect(res.body).toContain('SUMMARY:Shift at Laneway Cafe');
      expect(res.etag).toMatch(/^"[0-9a-f]{32}"$/);

      // Scoped to the company and person the token names, and the window.
      const [company, person, from, to] = mockListFeedShifts.mock.calls[0];
      expect(company).toBe('co-1');
      expect(person).toBe('p-1');
      expect((from as Date).toISOString()).toBe(
        new Date(NOW.getTime() - FEED_PAST_DAYS * 86_400_000).toISOString(),
      );
      expect((to as Date).toISOString()).toBe(
        new Date(NOW.getTime() + FEED_FUTURE_DAYS * 86_400_000).toISOString(),
      );
    });

    it('answers 304 when the caller already has this version', async () => {
      mockFindLiveTokenByHash.mockResolvedValue(OWNER);
      const token = generateFeedToken();
      const first = await CalendarFeedService.render(token, undefined, NOW);
      if (first.kind !== 'ok') throw new Error('expected a feed');
      const again = await CalendarFeedService.render(token, first.etag, NOW);
      expect(again).toEqual({ kind: 'not_modified', etag: first.etag });
    });

    it('sends the whole feed again when something changed', async () => {
      mockFindLiveTokenByHash.mockResolvedValue(OWNER);
      const token = generateFeedToken();
      const first = await CalendarFeedService.render(token, undefined, NOW);
      if (first.kind !== 'ok') throw new Error('expected a feed');
      mockListFeedShifts.mockResolvedValue([
        {
          id: 7,
          start: '2026-10-06T19:00:00.000Z',
          end: '2026-10-07T03:00:00.000Z',
          roleTag: 'employee',
          location: null,
          createdAt: '2026-10-01T00:00:00.000Z',
        },
      ]);
      const next = await CalendarFeedService.render(token, first.etag, NOW);
      expect(next.kind).toBe('ok');
    });

    it('records the read, and a failure to record it does not fail the read', async () => {
      mockFindLiveTokenByHash.mockResolvedValue(OWNER);
      mockTouchFeed.mockRejectedValue(new Error('database blinked'));
      const res = await CalendarFeedService.render(
        generateFeedToken(),
        undefined,
        NOW,
      );
      expect(res.kind).toBe('ok');
      expect(mockTouchFeed).toHaveBeenCalledWith('t-1');
    });

    it('stops answering once the company has no active plan', async () => {
      mockFindLiveTokenByHash.mockResolvedValue(OWNER);
      mockIsBillingEnabled.mockReturnValue(true);
      process.env.EARLY_ACCESS = 'false';
      mockGetCompanySubscription.mockResolvedValue({ active: false });
      const res = await CalendarFeedService.render(
        generateFeedToken(),
        undefined,
        NOW,
      );
      expect(res).toEqual({ kind: 'not_found' });
      expect(mockListFeedShifts).not.toHaveBeenCalled();
    });

    it('does not ask about a plan during free early access', async () => {
      mockFindLiveTokenByHash.mockResolvedValue(OWNER);
      mockIsBillingEnabled.mockReturnValue(true);
      delete process.env.EARLY_ACCESS;
      const res = await CalendarFeedService.render(
        generateFeedToken(),
        undefined,
        NOW,
      );
      expect(res.kind).toBe('ok');
      expect(mockGetCompanySubscription).not.toHaveBeenCalled();
    });
  });

  describe('feedUrl', () => {
    it('is on the app origin under /api, which the Pi proxies to the backend', () => {
      expect(feedUrl('abc')).toBe(
        'https://minishift.example.test/api/calendar/abc.ics',
      );
    });
  });
});
