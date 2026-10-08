import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import Analytics from './Analytics';
import BarChart from '../components/ui/BarChart';
import { coverageLevel, coverageRows, percent } from '../utils/analyticsView';
import type { AnalyticsOverview } from '@shared/types/analytics.types';

vi.mock('axios');
const mockedAxios = vi.mocked(axios, true);

const overview = (
  over: Partial<AnalyticsOverview> = {},
): AnalyticsOverview => ({
  from: '2026-09-28',
  to: '2026-10-11',
  weeks: 2,
  timezone: 'Australia/Sydney',
  maxMonthlyHours: 152,
  totals: {
    scheduledHours: 96,
    shifts: 12,
    assignedShifts: 9,
    openShifts: 3,
    fillRate: 0.75,
    staffScheduled: 3,
  },
  weekly: [
    {
      weekStart: '2026-09-28',
      scheduledHours: 40,
      assignedShifts: 5,
      openShifts: 1,
      fillRate: 0.833,
    },
    {
      weekStart: '2026-10-05',
      scheduledHours: 56,
      assignedShifts: 4,
      openShifts: 2,
      fillRate: 0.667,
    },
  ],
  staff: [
    {
      employeeId: 'a',
      name: 'Ann Lee',
      hours: 60,
      shifts: 6,
      peakMonthHours: 140,
      nearMonthlyLimit: true,
    },
    {
      employeeId: 'b',
      name: 'Ben Wu',
      hours: 36,
      shifts: 3,
      peakMonthHours: 36,
      nearMonthlyLimit: false,
    },
  ],
  coverage: [
    { weekday: 0, hour: 6, assignedHours: 4, openHours: 0 },
    { weekday: 0, hour: 7, assignedHours: 2, openHours: 1 },
  ],
  compliance: {
    publishes: 2,
    publishesWithBreaches: 1,
    breachesByRule: { daily: 0, monthly: 0, rest: 2 },
  },
  activity: {
    tradesRequested: 2,
    tradesApproved: 1,
    tradesRejected: 0,
    bidsPlaced: 3,
  },
  ...over,
});

describe('analyticsView', () => {
  it('shades coverage from 0 to 4 against the busiest cell', () => {
    expect(coverageLevel(0, 10)).toBe(0);
    expect(coverageLevel(10, 10)).toBe(4);
    expect(coverageLevel(1, 10)).toBe(1);
    expect(coverageLevel(5, 10)).toBe(2);
    expect(coverageLevel(3, 0)).toBe(0);
  });

  it('builds heatmap rows for the hours that have cover, Monday first', () => {
    const rows = coverageRows(overview().coverage);
    expect(rows.map((r) => r.hour)).toEqual(['06', '07']);
    expect(rows[0].days).toEqual([4, 0, 0, 0, 0, 0, 0]);
    expect(rows[1].days[0]).toBe(2);
    expect(coverageRows([])).toEqual([]);
  });

  it('writes a share as a whole percent', () => {
    expect(percent(0.833)).toBe('83%');
  });
});

describe('BarChart', () => {
  it('draws a bar per value, scaled to the largest, and keeps the numbers in a table', () => {
    render(
      <BarChart
        title="Hours"
        data={[
          { label: 'a', value: 40 },
          { label: 'b', value: 20 },
        ]}
        format={(n) => `${n}h`}
      />,
    );
    const bars = screen.getAllByTestId('bar');
    expect(bars.map((b) => b.getAttribute('height'))).toEqual(['140', '70']);
    expect(screen.getByRole('img', { name: 'Hours' })).toBeInTheDocument();
    expect(screen.getByText('40h')).toBeInTheDocument();
  });

  it('says so when there is nothing to draw', () => {
    render(<BarChart title="Hours" data={[]} />);
    expect(screen.getByText('No data for this period.')).toBeInTheDocument();
  });
});

describe('Analytics page', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shows the numbers, the people, and why there is no labour cost', async () => {
    mockedAxios.get.mockResolvedValue({
      data: { success: true, data: overview() },
    });
    render(<Analytics />);
    expect(await screen.findByText('96')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Ann Lee')).toBeInTheDocument();
    expect(screen.getByText('near monthly limit')).toBeInTheDocument();
    expect(screen.getByText('Hours, not dollars')).toBeInTheDocument();
    expect(
      screen.getByText(/2 publishes, 1 with a breach noted/),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\$\d/);
  });

  it('asks again when the period changes', async () => {
    mockedAxios.get.mockResolvedValue({
      data: { success: true, data: overview() },
    });
    render(<Analytics />);
    await screen.findByText('96');
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Period' }));
    fireEvent.click(
      await screen.findByRole('option', { name: 'Last 13 weeks' }),
    );
    await waitFor(() => expect(mockedAxios.get).toHaveBeenCalledTimes(2));
    expect(mockedAxios.get.mock.calls[1][1]?.params).toEqual({ weeks: 13 });
  });

  it('says when there are no shifts, and when it cannot load', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: overview({
          totals: {
            scheduledHours: 0,
            shifts: 0,
            assignedShifts: 0,
            openShifts: 0,
            fillRate: 0,
            staffScheduled: 0,
          },
        }),
      },
    });
    const { unmount } = render(<Analytics />);
    expect(
      await screen.findByText('No shifts in this period'),
    ).toBeInTheDocument();
    unmount();
    mockedAxios.get.mockRejectedValueOnce({
      response: { status: 403, data: { error: 'Forbidden' } },
    });
    render(<Analytics />);
    expect(await screen.findByText('Forbidden')).toBeInTheDocument();
  });
});
