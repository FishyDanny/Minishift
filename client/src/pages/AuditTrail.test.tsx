import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import AuditTrail, { toFilter } from './AuditTrail';
import type { AuditEvent } from '@shared/types/audit.types';

vi.mock('axios');
const mockedAxios = vi.mocked(axios, true);

const event = (id: number, over: Partial<AuditEvent> = {}): AuditEvent => ({
  id,
  occurredAt: '2026-10-04T10:15:00.000Z',
  type: 'shift.assigned',
  actorKind: 'user',
  actorId: 'mgr-1',
  actorLabel: 'Dana Owner',
  subjectEmployeeId: 'emp-1',
  subjectLabel: 'Sara Kaur',
  shiftId: 41,
  rosterId: null,
  tradeId: null,
  detail: { fromLabel: null, toLabel: 'Sara Kaur' },
  ...over,
});

const reply = (events: AuditEvent[], nextCursor: string | null = null) => ({
  data: { success: true, data: { events, nextCursor } },
});

/** axios.get answers by URL: the audit page, settings and the staff list. */
function route(page: ReturnType<typeof reply>) {
  mockedAxios.get.mockImplementation(async (url: string) => {
    if (url.includes('/audit/shift-events')) return page;
    if (url.includes('/settings')) {
      return { data: { timezone: 'Australia/Sydney' } };
    }
    return { data: { success: true, data: [] } };
  });
}

const auditCalls = () =>
  mockedAxios.get.mock.calls.filter(([url]) =>
    String(url).includes('/audit/shift-events'),
  );

describe('toFilter', () => {
  it('leaves empty fields out and reads the shift number as a number', () => {
    expect(
      toFilter({
        from: '',
        to: '2026-10-05',
        type: 'bid.placed',
        employeeId: '',
        shiftId: '41',
      }),
    ).toEqual({ to: '2026-10-05', types: ['bid.placed'], shiftId: 41 });
    expect(
      toFilter({ from: '', to: '', type: '', employeeId: '', shiftId: 'abc' }),
    ).toEqual({});
  });
});

describe('AuditTrail', () => {
  beforeEach(() => vi.resetAllMocks());

  it('lists events in plain English on the venue’s clock', async () => {
    route(
      reply([
        event(2),
        event(1, {
          type: 'trade.rejected',
          detail: { reason: 'Short staffed' },
        }),
      ]),
    );
    render(<AuditTrail />);
    expect(
      await screen.findByText('Sara Kaur now has the shift (was open)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Rejected: Short staffed')).toBeInTheDocument();
    expect(screen.getAllByText('Dana Owner')).toHaveLength(2);
  });

  it('says when there is nothing to show', async () => {
    route(reply([]));
    render(<AuditTrail />);
    expect(await screen.findByText('No events match')).toBeInTheDocument();
  });

  it('asks again with the chosen filters, and points the export at the same ones', async () => {
    route(reply([event(1)]));
    render(<AuditTrail />);
    await screen.findByText(/now has the shift/);

    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-10-01' },
    });
    fireEvent.change(screen.getByLabelText('Shift number'), {
      target: { value: '41' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() => expect(auditCalls().length).toBe(2));
    expect(auditCalls()[1][1]?.params).toEqual({
      from: '2026-10-01',
      shiftId: '41',
    });
    expect(
      screen.getByRole('link', { name: /Export CSV/ }).getAttribute('href'),
    ).toMatch(/\/audit\/shift-events\/export\?from=2026-10-01&shiftId=41$/);
  });

  it('loads older events when there are more, appending them', async () => {
    mockedAxios.get.mockImplementation(async (url: string, config) => {
      if (url.includes('/audit/shift-events')) {
        return (config?.params as { cursor?: string } | undefined)?.cursor
          ? reply([event(1, { type: 'bid.placed', detail: {} })])
          : reply([event(2)], 'next-page');
      }
      if (url.includes('/settings'))
        return { data: { timezone: 'Australia/Sydney' } };
      return { data: { success: true, data: [] } };
    });
    render(<AuditTrail />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Show older events' }),
    );
    expect(
      await screen.findByText('Sara Kaur bid on the shift'),
    ).toBeInTheDocument();
    expect(screen.getByText(/now has the shift/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Show older events' }),
    ).toBeNull();
  });

  it('says so when the trail cannot be loaded', async () => {
    mockedAxios.get.mockRejectedValue({
      response: { status: 500, data: { error: 'Database unavailable' } },
    });
    render(<AuditTrail />);
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
  });
});
