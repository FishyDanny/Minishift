import { MonitorIngestService } from '../../../src/services/monitor.service';
import type { AgentAuth } from '../../../src/services/monitor-auth.service';

const mockInsertActivityEvents = jest.fn();
const mockInsertScreenshot = jest.fn();
const mockInsertFlag = jest.fn();

jest.mock('../../../src/data-access/monitor.repository', () => ({
  insertActivityEvents: (...args: unknown[]) =>
    mockInsertActivityEvents(...args),
  insertScreenshot: (...args: unknown[]) => mockInsertScreenshot(...args),
  insertFlag: (...args: unknown[]) => mockInsertFlag(...args),
}));

interface ActiveShift {
  id: number;
  employee_id: string;
  time_start: string;
  time_end: string;
}

function makeAgent(overrides: Partial<AgentAuth> = {}): AgentAuth {
  return {
    profileId: 'prof-1',
    consentId: 'consent-1',
    consent: {
      id: 'consent-1',
      profile_id: 'prof-1',
      company_id: 'comp-1',
      consented_at: new Date().toISOString(),
      policy_version: 1,
      agent_id: 'agent-1',
      revoked_at: null,
    },
    ...overrides,
  };
}

function makeActiveShift(overrides: Partial<ActiveShift> = {}): ActiveShift {
  return {
    id: 1,
    employee_id: 'prof-1',
    time_start: new Date(Date.now() - 3600000).toISOString(),
    time_end: new Date(Date.now() + 3600000).toISOString(),
    ...overrides,
  };
}

describe('MonitorIngestService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('ingestEvents', () => {
    it('inserts activity events with the active shift id', async () => {
      const agent = makeAgent();
      const activeShift = makeActiveShift();
      const events = [
        {
          ts: new Date().toISOString(),
          active_window_title: 'VS Code',
          active_url: null,
          duration_ms: 5000,
          idle_ms: 0,
        },
      ];
      const inserted = [
        {
          id: 'evt-1',
          profile_id: agent.profileId,
          company_id: agent.consent.company_id,
          shift_id: activeShift.id,
          ts: events[0].ts,
          active_window_title: 'VS Code',
          active_url: null,
          duration_ms: 5000,
          idle_ms: 0,
        },
      ];
      mockInsertActivityEvents.mockResolvedValue(inserted);

      const result = await MonitorIngestService.ingestEvents(
        agent,
        agent.consent.company_id,
        events,
        activeShift,
      );

      expect(result).toEqual(inserted);
      expect(mockInsertActivityEvents).toHaveBeenCalledWith(
        agent.profileId,
        agent.consent.company_id,
        expect.arrayContaining([
          expect.objectContaining({ shift_id: activeShift.id }),
        ]),
      );
    });

    it('returns empty array for empty events', async () => {
      const agent = makeAgent();
      const activeShift = makeActiveShift();

      const result = await MonitorIngestService.ingestEvents(
        agent,
        agent.consent.company_id,
        [],
        activeShift,
      );

      expect(result).toEqual([]);
      expect(mockInsertActivityEvents).not.toHaveBeenCalled();
    });

    it('uses explicit shift_id from events over active shift', async () => {
      const agent = makeAgent();
      const activeShift = makeActiveShift();
      const events = [
        {
          ts: new Date().toISOString(),
          active_window_title: 'Slack',
          active_url: null,
          duration_ms: 3000,
          idle_ms: 0,
          shift_id: 99,
        },
      ];
      mockInsertActivityEvents.mockResolvedValue([]);

      await MonitorIngestService.ingestEvents(
        agent,
        agent.consent.company_id,
        events,
        activeShift,
      );

      expect(mockInsertActivityEvents).toHaveBeenCalledWith(
        agent.profileId,
        agent.consent.company_id,
        expect.arrayContaining([
          expect.objectContaining({ shift_id: 99 }),
        ]),
      );
    });
  });

  describe('ingestScreenshot', () => {
    it('inserts a screenshot with retention_until computed', async () => {
      const agent = makeAgent();
      const activeShift = makeActiveShift();
      const screenshot = {
        id: 'shot-1',
        profile_id: agent.profileId,
        company_id: agent.consent.company_id,
        activity_event_id: null,
        storage_path: '/shots/1.png',
        ts: new Date().toISOString(),
        retention_until: new Date(
          Date.now() + 14 * 24 * 60 * 60 * 1000,
        ).toISOString(),
      };
      mockInsertScreenshot.mockResolvedValue(screenshot);

      const result = await MonitorIngestService.ingestScreenshot(
        agent,
        agent.consent.company_id,
        {
          storage_path: '/shots/1.png',
          ts: new Date().toISOString(),
        },
        activeShift,
      );

      expect(result).toEqual(screenshot);
      expect(mockInsertScreenshot).toHaveBeenCalled();
    });
  });

  describe('ingestFlag', () => {
    it('inserts a flagged site event', async () => {
      const agent = makeAgent();
      const activeShift = makeActiveShift();
      const flag = {
        id: 'flag-1',
        profile_id: agent.profileId,
        company_id: agent.consent.company_id,
        activity_event_id: null,
        blocklist_id: null,
        ts: new Date().toISOString(),
        severity: 'medium',
      };
      mockInsertFlag.mockResolvedValue(flag);

      const result = await MonitorIngestService.ingestFlag(
        agent,
        agent.consent.company_id,
        {
          ts: new Date().toISOString(),
          active_url: 'https://facebook.com',
        },
        activeShift,
      );

      expect(result).toEqual(flag);
      expect(mockInsertFlag).toHaveBeenCalled();
    });
  });
});
