import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { resetMockData } from '../helpers/mockDatabase';
import { createTestUser } from '../helpers/factories';
import { errorHandler } from '../../src/middleware/error.middleware';
import { Role } from '../../../shared/types/user.types';
import {
  DEFAULT_COMPLIANCE_LIMITS,
  DEFAULT_TIMEZONE,
  type ComplianceLimits,
} from '../../../shared/types/settings.types';

// Auth is stubbed the same way as the other route suites: the x-employee-id
// header selects a profile from the in-memory store.
jest.mock('../../src/middleware/auth.middleware', () => ({
  requireAuth: (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.headers['x-employee-id'] as string;
    if (!employeeId) {
      return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }
    const { mockData: data } = jest.requireActual('../helpers/mockDatabase');
    const user = data.profiles.get(employeeId);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: Profile not found' });
    }
    (req as unknown as { user: unknown }).user = user;
    next();
  },
}));

// In-memory stand-in for company_settings so the suite does not need Postgres.
jest.mock('../../src/data-access/settings.repository', () => {
  const saved = new Map<string, ComplianceLimits & { timezone: string }>();
  const defaults = {
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
    timezone: 'Australia/Sydney',
  };
  return {
    __saved: saved,
    getCompanySettings: jest.fn(async (companyId: string) => ({
      companyId,
      companyName: 'Test Co',
      ...(saved.get(companyId) ?? defaults),
      updatedAt: new Date().toISOString(),
    })),
    saveComplianceLimits: jest.fn(
      async (companyId: string, limits: ComplianceLimits, timezone: string) => {
        saved.set(companyId, { ...limits, timezone });
        return {
          companyId,
          companyName: 'Test Co',
          ...limits,
          timezone,
          updatedAt: new Date().toISOString(),
        };
      },
    ),
  };
});

import settingsRoutes from '../../src/routes/settings.routes';

const app = express();
app.use(express.json());
app.use('/settings', settingsRoutes);
// The settings routes throw AppErrors rather than writing their own error
// responses (#80), so this stand-in app needs the same terminal handler the
// real src/app.ts mounts. Without it a rejected promise would hang the
// request instead of returning a status.
app.use(errorHandler);

const COMPANY = 'test-company-123';

describe('settings routes', () => {
  beforeEach(() => {
    resetMockData();
    jest.clearAllMocks();
  });

  describe('GET /settings', () => {
    it('returns the statutory defaults for a company with no saved settings', async () => {
      const user = createTestUser({ role: Role.Employee, company_id: COMPANY });

      const res = await request(app).get('/settings').set(authHeaders(user.id));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        maxDailyHours: DEFAULT_COMPLIANCE_LIMITS.maxDailyHours,
        maxMonthlyHours: DEFAULT_COMPLIANCE_LIMITS.maxMonthlyHours,
        minRestHours: DEFAULT_COMPLIANCE_LIMITS.minRestHours,
        timezone: DEFAULT_TIMEZONE,
      });
    });

    it('rejects an unauthenticated caller', async () => {
      const res = await request(app).get('/settings');
      expect(res.status).toBe(401);
    });
  });

  describe('PUT /settings', () => {
    const valid = {
      maxDailyHours: 10,
      maxMonthlyHours: 140,
      minRestHours: 11,
      timezone: 'Australia/Perth',
    };

    it('saves limits for an admin and reads them back', async () => {
      const admin = createTestUser({ role: Role.Admin, company_id: COMPANY });

      const put = await request(app)
        .put('/settings')
        .set(authHeaders(admin.id))
        .send(valid);

      expect(put.status).toBe(200);
      expect(put.body.data).toMatchObject(valid);

      const get = await request(app)
        .get('/settings')
        .set(authHeaders(admin.id));
      expect(get.body.data).toMatchObject(valid);
    });

    it('refuses a non-admin', async () => {
      const manager = createTestUser({
        role: Role.Manager,
        company_id: COMPANY,
      });

      const res = await request(app)
        .put('/settings')
        .set(authHeaders(manager.id))
        .send(valid);

      expect(res.status).toBe(403);
    });

    it('rejects a value outside the allowed bounds', async () => {
      const admin = createTestUser({ role: Role.Admin, company_id: COMPANY });

      const res = await request(app)
        .put('/settings')
        .set(authHeaders(admin.id))
        .send({ ...valid, maxDailyHours: 99 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Daily maximum/i);
    });

    it('rejects a non-numeric value', async () => {
      const admin = createTestUser({ role: Role.Admin, company_id: COMPANY });

      const res = await request(app)
        .put('/settings')
        .set(authHeaders(admin.id))
        .send({ ...valid, minRestHours: 'ten' });

      expect(res.status).toBe(400);
    });

    // A rest period that leaves no room for the daily cap makes every roster
    // infeasible, so the API refuses the combination rather than letting the
    // solver silently return nothing.
    it('rejects a daily cap and rest period that cannot both hold', async () => {
      const admin = createTestUser({ role: Role.Admin, company_id: COMPANY });

      const res = await request(app)
        .put('/settings')
        .set(authHeaders(admin.id))
        .send({ ...valid, maxDailyHours: 20, minRestHours: 10 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/24 hours/i);
    });

    it('rejects a timezone that is not offered', async () => {
      const admin = createTestUser({ role: Role.Admin, company_id: COMPANY });

      const res = await request(app)
        .put('/settings')
        .set(authHeaders(admin.id))
        .send({ ...valid, timezone: 'Mars/Olympus_Mons' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/timezone/i);
    });
  });
});
