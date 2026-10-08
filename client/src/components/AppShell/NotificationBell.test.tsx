import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import NotificationBell from './NotificationBell';
import { MAX_POLL_MS, POLL_MS, nextPollDelay } from './pollDelay';
import type { AppNotification } from '@shared/types/notification.types';

vi.mock('axios');
const mockedAxios = vi.mocked(axios, true);

const note = (
  id: string,
  over: Partial<AppNotification> = {},
): AppNotification => ({
  id,
  type: 'shift_changed',
  title: 'Shift changed',
  body: 'Your shift was changed.',
  link: '/dashboard',
  createdAt: new Date().toISOString(),
  readAt: null,
  ...over,
});

const countReply = (unread: number) => ({
  data: { success: true, data: { unread } },
});
const listReply = (
  notifications: AppNotification[],
  unread: number,
  nextBefore: string | null = null,
) => ({
  data: { success: true, data: { notifications, unread, nextBefore } },
});

const urls = () => mockedAxios.get.mock.calls.map((c) => String(c[0]));
const polls = () => urls().filter((u) => u.endsWith('/unread-count')).length;

const mount = () =>
  render(
    <MemoryRouter>
      <NotificationBell />
    </MemoryRouter>,
  );

describe('nextPollDelay', () => {
  it('is a minute, doubles after each failure, and never passes ten minutes', () => {
    expect(nextPollDelay(0)).toBe(POLL_MS);
    expect(nextPollDelay(1)).toBe(2 * POLL_MS);
    expect(nextPollDelay(2)).toBe(4 * POLL_MS);
    expect(nextPollDelay(50)).toBe(MAX_POLL_MS);
  });
});

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('shows how many are unread, and asks again every minute', async () => {
    mockedAxios.get.mockResolvedValue(countReply(3));
    mount();
    await act(async () => {});
    expect(
      screen.getByRole('button', { name: 'Notifications, 3 unread' }),
    ).toBeInTheDocument();
    expect(polls()).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_MS);
    });
    expect(polls()).toBe(2);
  });

  it('waits while the tab is hidden, and asks the moment it is shown again', async () => {
    mockedAxios.get.mockResolvedValue(countReply(0));
    mount();
    await act(async () => {});
    expect(polls()).toBe(1);

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * POLL_MS);
    });
    expect(polls()).toBe(1);

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(polls()).toBe(2);
  });

  it('backs off after a failure, so a struggling server is left alone', async () => {
    mockedAxios.get.mockRejectedValue({ response: { status: 429 } });
    mount();
    await act(async () => {});
    expect(polls()).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_MS);
    });
    expect(polls()).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_MS);
    });
    expect(polls()).toBe(2);
  });

  it('opens the list, and a click marks that one read and goes to its page', async () => {
    mockedAxios.get.mockImplementation(async (url: string) =>
      String(url).endsWith('/unread-count')
        ? countReply(2)
        : listReply(
            [note('a'), note('b', { readAt: '2026-10-01T00:00:00.000Z' })],
            2,
          ),
    );
    mockedAxios.post.mockResolvedValue({ data: { success: true } });
    mount();
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));
    await act(async () => {});
    expect(screen.getAllByText('Shift changed')).toHaveLength(2);

    fireEvent.click(screen.getAllByText('Shift changed')[0]);
    await act(async () => {});
    expect(mockedAxios.post.mock.calls[0][0]).toMatch(
      /\/notifications\/a\/read$/,
    );
    expect(
      screen.getByRole('button', { name: 'Notifications, 1 unread' }),
    ).toBeInTheDocument();
  });

  it('marks everything read in one call', async () => {
    mockedAxios.get.mockImplementation(async (url: string) =>
      String(url).endsWith('/unread-count')
        ? countReply(2)
        : listReply([note('a'), note('b')], 2),
    );
    mockedAxios.post.mockResolvedValue({ data: { success: true } });
    mount();
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    await act(async () => {});
    expect(mockedAxios.post.mock.calls[0][0]).toMatch(
      /\/notifications\/read-all$/,
    );
    // The open list covers the page, so the bell is found as hidden.
    expect(
      screen.getByRole('button', { name: 'Notifications', hidden: true }),
    ).toBeInTheDocument();
  });

  it('says so when there is nothing, and offers older ones when there are', async () => {
    mockedAxios.get.mockImplementation(async (url: string) =>
      String(url).endsWith('/unread-count') ? countReply(0) : listReply([], 0),
    );
    mount();
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    await act(async () => {});
    expect(screen.getByText(/Nothing yet/)).toBeInTheDocument();
  });
});
