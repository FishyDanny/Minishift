import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import CalendarFeedCard from './CalendarFeedCard';

vi.mock('axios');
const mockedAxios = vi.mocked(axios, true);

const status = (over: Record<string, unknown> = {}) => ({
  data: {
    success: true,
    data: { active: false, createdAt: null, lastUsedAt: null, ...over },
  },
});

const LINK = {
  url: 'https://minishift.example.test/api/calendar/abc123.ics',
  webcalUrl: 'webcal://minishift.example.test/api/calendar/abc123.ics',
  createdAt: '2026-10-05T00:00:00.000Z',
};

describe('CalendarFeedCard', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('offers to create a link when there is none', async () => {
    mockedAxios.get.mockResolvedValue(status());
    render(<CalendarFeedCard />);
    expect(
      await screen.findByRole('button', { name: 'Create my link' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Remove my link' }),
    ).not.toBeInTheDocument();
  });

  it('shows the new link once, with a warning, and what to do with it', async () => {
    mockedAxios.get.mockResolvedValue(status());
    mockedAxios.post.mockResolvedValue({ data: { success: true, data: LINK } });
    render(<CalendarFeedCard />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Create my link' }),
    );

    const box = await screen.findByLabelText('Your calendar link');
    expect(box).toHaveValue(LINK.url);
    expect(box).toHaveAttribute('readonly');
    expect(screen.getByText('Copy this link now')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open in my calendar app' }),
    ).toHaveAttribute('href', LINK.webcalUrl);
    // Now there is a link to replace or remove.
    expect(
      screen.getByRole('button', { name: 'Replace my link' }),
    ).toBeInTheDocument();
  });

  it('copies the link to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    mockedAxios.get.mockResolvedValue(status());
    mockedAxios.post.mockResolvedValue({ data: { success: true, data: LINK } });
    render(<CalendarFeedCard />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Create my link' }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Copy link' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(LINK.url));
    expect(
      await screen.findByRole('button', { name: 'Copied' }),
    ).toBeInTheDocument();
  });

  it('never shows the address of a link that already exists', async () => {
    mockedAxios.get.mockResolvedValue(
      status({
        active: true,
        createdAt: '2026-10-01T00:00:00.000Z',
        lastUsedAt: null,
      }),
    );
    render(<CalendarFeedCard />);
    expect(
      await screen.findByText(/cannot be shown again/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Your calendar link')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Replace my link' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Remove my link' }),
    ).toBeInTheDocument();
  });

  it('removes the link and goes back to offering to create one', async () => {
    mockedAxios.get.mockResolvedValue(
      status({ active: true, createdAt: '2026-10-01T00:00:00.000Z' }),
    );
    mockedAxios.delete.mockResolvedValue({ data: { success: true } });
    render(<CalendarFeedCard />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove my link' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Create my link' }),
    ).toBeInTheDocument();
    expect(mockedAxios.delete).toHaveBeenCalledTimes(1);
  });

  it('says so when it cannot make a link, and shows no address', async () => {
    mockedAxios.get.mockResolvedValue(status());
    // A rejection with a body, as the server answers a refusal.
    mockedAxios.post.mockRejectedValue({
      response: { status: 403, data: { error: 'Forbidden' } },
    });
    render(<CalendarFeedCard />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Create my link' }),
    );
    expect(await screen.findByText('Forbidden')).toBeInTheDocument();
    expect(screen.queryByLabelText('Your calendar link')).toBeNull();
  });

  it('explains when the server cannot be reached', async () => {
    mockedAxios.get.mockRejectedValue(new Error('network down'));
    render(<CalendarFeedCard />);
    expect(
      await screen.findByText(/Cannot reach the server/),
    ).toBeInTheDocument();
  });
});
