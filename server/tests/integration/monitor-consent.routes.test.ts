import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { createTestUser } from '../helpers/factories';
import { Role } from '../../../shared/types/user.types';

// POST /monitor/consent used to have no user auth at all: its only guard was a
// plan check that passed everyone while billing was off, which it is in
// production. A request with no cookie could create a consent row for any
// employee and walk away with a signed agent token. These tests pin the fix:
// a session is required whatever the billing state, and the profile and
// company come from that session.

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

jest.mock('../../src/services/stripe.service', () => ({
  isBillingEnabled: jest.fn(() => false),
  getCompanySubscription: jest.fn(),
}));

jest.mock('../../src/services/monitor.service', () => ({
  ConsentService: {
    consent: jest.fn(async (profileId: string, companyId: string) => ({
      token: 'agent-token',
      consent: {
        id: 'consent-1',
        profile_id: profileId,
        company_id: companyId,
      },
      expires_at: '2026-12-31T00:00:00.000Z',
    })),
    rotate: jest.fn(),
  },
  BlocklistService: {},
  MonitorIngestService: {},
  MonitorDashboardService: {},
  RetentionService: {},
  MonitorSelfService: {},
}));

import monitorRoutes from '../../src/routes/monitor.routes';
import { ConsentService } from '../../src/services/monitor.service';
import {
  isBillingEnabled,
  getCompanySubscription,
} from '../../src/services/stripe.service';

const consentMock = ConsentService.consent as jest.Mock;
const billingMock = isBillingEnabled as jest.Mock;
const subscriptionMock = getCompanySubscription as jest.Mock;

const app = express();
app.use(express.json());
app.use('/monitor', monitorRoutes);

const COMPANY = 'test-company-123';
const body = { policy_version: 'v1', agent_id: 'agent-abc' };

describe('POST /monitor/consent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    billingMock.mockReturnValue(false);
  });

  it('rejects a request with no session while billing is off', async () => {
    const victim = createTestUser({ company_id: COMPANY });
    const res = await request(app)
      .post('/monitor/consent')
      .send({ ...body, profile_id: victim.id, company_id: COMPANY });

    expect(res.status).toBe(401);
    expect(consentMock).not.toHaveBeenCalled();
  });

  it('rejects a request with no session while billing is on', async () => {
    billingMock.mockReturnValue(true);
    subscriptionMock.mockResolvedValue({ plan: 'premium', active: true });
    const res = await request(app)
      .post('/monitor/consent')
      .send({ ...body, profile_id: 'someone', company_id: COMPANY });

    expect(res.status).toBe(401);
    expect(consentMock).not.toHaveBeenCalled();
  });

  it('records consent for the signed-in employee, from the session', async () => {
    const employee = createTestUser({ company_id: COMPANY });
    const res = await request(app)
      .post('/monitor/consent')
      .set(authHeaders(employee.id))
      .send(body);

    expect(res.status).toBe(201);
    expect(res.body.token).toBe('agent-token');
    expect(consentMock).toHaveBeenCalledWith(
      employee.id,
      COMPANY,
      'v1',
      'agent-abc',
    );
  });

  it("refuses to record consent for another employee's profile", async () => {
    const manager = createTestUser({ role: Role.Manager, company_id: COMPANY });
    const employee = createTestUser({ company_id: COMPANY });
    const res = await request(app)
      .post('/monitor/consent')
      .set(authHeaders(manager.id))
      .send({ ...body, profile_id: employee.id });

    expect(res.status).toBe(403);
    expect(consentMock).not.toHaveBeenCalled();
  });

  it('refuses a body that names another company', async () => {
    const employee = createTestUser({ company_id: COMPANY });
    const res = await request(app)
      .post('/monitor/consent')
      .set(authHeaders(employee.id))
      .send({ ...body, profile_id: employee.id, company_id: 'other-company' });

    expect(res.status).toBe(403);
    expect(consentMock).not.toHaveBeenCalled();
  });

  it('requires policy_version and agent_id', async () => {
    const employee = createTestUser({ company_id: COMPANY });
    const res = await request(app)
      .post('/monitor/consent')
      .set(authHeaders(employee.id))
      .send({ policy_version: 'v1' });

    expect(res.status).toBe(400);
    expect(consentMock).not.toHaveBeenCalled();
  });

  it('applies the Premium plan gate when billing is on', async () => {
    billingMock.mockReturnValue(true);
    subscriptionMock.mockResolvedValue({
      plan: 'pro',
      status: 'active',
      active: true,
    });
    const employee = createTestUser({ company_id: COMPANY });
    const res = await request(app)
      .post('/monitor/consent')
      .set(authHeaders(employee.id))
      .send(body);

    expect(res.status).toBe(402);
    expect(consentMock).not.toHaveBeenCalled();
  });
});
