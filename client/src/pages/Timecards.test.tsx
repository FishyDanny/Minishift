import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import Timecards, { hoursText } from './Timecards';
import type { Timecard } from '@shared/types/timecard.types';

let current: { id: string; role: string } | null = null;
vi.mock('../utils/sessionUtils', () => ({ getUser: () => current }));
vi.mock('axios');
const mockedAxios = vi.mocked(axios, true);

const card = (over: Partial<Timecard> = {}): Timecard => ({
  id: 't1',
  employeeId: 'u1',
  employeeName: 'Sara Kaur',
  shiftId: 1,
  clockInAt: '2026-10-04T19:00:00.000Z',
  clockOutAt: '2026-10-05T03:00:00.000Z',
  recordedClockInAt: '2026-10-04T19:00:00.000Z',
  recordedClockOutAt: '2026-10-05T03:00:00.000Z',
  breakMinutes: 30,
  status: 'pending',
  source: 'self',
  flags: [],
  employeeNote: null,
  decidedByName: null,
  decidedAt: null,
  decisionReason: null,
  exported: false,
  workedMinutes: 450,
  ...over,
});
const reply = (data: unknown) => ({ data: { success: true, data } });
const signIn = (role: 'employee' | 'manager') => {
  current = { id: 'u1', role };
};

describe('hoursText', () => {
  it('writes minutes as hours and minutes', () => {
    expect(hoursText(450)).toBe('7h 30m');
    expect(hoursText(null)).toBe('-');
  });
});

describe('Timecards', () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => {
    current = null;
  });

  it('offers Clock in, and sends no time when it is pressed', async () => {
    signIn('employee');
    mockedAxios.get.mockResolvedValue(reply({ open: null, recent: [] }));
    mockedAxios.post.mockResolvedValue(
      reply(card({ status: 'open', clockOutAt: null })),
    );
    render(<Timecards />);
    fireEvent.click(await screen.findByRole('button', { name: 'Clock in' }));
    await waitFor(() => expect(mockedAxios.post).toHaveBeenCalled());
    expect(mockedAxios.post.mock.calls[0][0]).toMatch(/\/timecards\/clock-in$/);
    expect(mockedAxios.post.mock.calls[0][1]).toEqual({});
  });

  it('shows an open card with a note and Clock out, and warns when unrostered', async () => {
    signIn('employee');
    mockedAxios.get.mockResolvedValue(
      reply({
        open: card({ status: 'open', clockOutAt: null, flags: ['unrostered'] }),
        recent: [],
      }),
    );
    render(<Timecards />);
    expect(
      await screen.findByRole('button', { name: 'Clock out' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/not on the roster for this time/),
    ).toBeInTheDocument();
  });

  it('lists my cards with their flags in plain words', async () => {
    signIn('employee');
    mockedAxios.get.mockResolvedValue(
      reply({ open: null, recent: [card({ flags: ['over_daily'] })] }),
    );
    render(<Timecards />);
    expect(await screen.findByText('over the daily limit')).toBeInTheDocument();
    expect(screen.getByText('7h 30m')).toBeInTheDocument();
  });

  it('shows approvals and payroll only to managers, and approves with the reason typed', async () => {
    signIn('manager');
    mockedAxios.get.mockImplementation(async (url: string) =>
      String(url).endsWith('/me')
        ? reply({ open: null, recent: [] })
        : reply([card({ flags: ['outside_shift'] })]),
    );
    mockedAxios.post.mockResolvedValue(reply(card({ status: 'approved' })));
    render(<Timecards />);
    expect(
      await screen.findByText(/A reason is needed to approve/),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Reason'), {
      target: { value: 'Stayed to close' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(mockedAxios.post).toHaveBeenCalled());
    expect(mockedAxios.post.mock.calls[0][0]).toMatch(
      /\/timecards\/t1\/approve$/,
    );
    expect(mockedAxios.post.mock.calls[0][1]).toEqual({
      reason: 'Stayed to close',
    });
    expect(screen.getByText('Payroll export')).toBeInTheDocument();
  });

  it('hides approvals and payroll from staff', async () => {
    signIn('employee');
    mockedAxios.get.mockResolvedValue(reply({ open: null, recent: [] }));
    render(<Timecards />);
    await screen.findByRole('button', { name: 'Clock in' });
    expect(screen.queryByText('Payroll export')).toBeNull();
    expect(screen.queryByText('Waiting for approval')).toBeNull();
  });
});
