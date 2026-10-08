import request from 'supertest';
import express, { Response, NextFunction } from 'express';
import type { AuthRequest } from '../../src/types/auth-request';
import { Role, type Employee } from '../../../shared/types/user.types';

/**
 * The audit actor comes from the session or API key that authenticated the
 * request, never from the body (#4). Auth and the services are faked; what is
 * checked is what the handlers pass down.
 */

const manager: Employee = {
  id: 'mgr-1',
  company_id: 'co-1',
  role: Role.Manager,
  first_name: 'Dana',
  last_name: 'Owner',
  employment_type: 'full-time',
  created_at: '2026-09-01T00:00:00.000Z',
};

jest.mock('../../src/middleware/unified-auth.middleware', () => ({
  requireApiAuth: (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.headers['x-test-apikey']) {
      req.apiKey = {
        keyId: String(req.headers['x-test-apikey']),
        companyId: 'co-1',
        scopeRole: null,
        label: 'Agent',
      };
      return next();
    }
    if (req.headers['x-test-user'] === 'mgr-1') {
      req.user = manager;
      return next();
    }
    return res.status(401).json({ error: 'Unauthorized' });
  },
}));
jest.mock('../../src/data-access/tenancy.repository', () => ({
  inCompany: jest.fn(async () => true),
  allInCompany: jest.fn(async () => true),
}));

const mockDeleteShift = jest.fn();
jest.mock('../../src/services/shift.service', () => ({
  ShiftService: { deleteShift: (...a: unknown[]) => mockDeleteShift(...a) },
}));
const mockWithdraw = jest.fn();
jest.mock('../../src/services/bid.service', () => ({
  BidService: { withdrawBid: (...a: unknown[]) => mockWithdraw(...a) },
}));

import shiftRoutes from '../../src/routes/shift.routes';
import bidsRoutes from '../../src/routes/bids.routes';

const app = express();
app.use(express.json());
app.use('/shifts', shiftRoutes);
app.use('/bids', bidsRoutes);

describe('who an audit event is attributed to', () => {
  beforeEach(() => jest.clearAllMocks());

  it('is the signed-in person for a session', async () => {
    await request(app)
      .delete('/shifts/delete?shiftId=41')
      .set('x-test-user', 'mgr-1');
    expect(mockDeleteShift).toHaveBeenCalledWith('41', undefined, {
      kind: 'user',
      profileId: 'mgr-1',
      apiKeyId: null,
    });
  });

  it('is the API key for a headless caller, with no person', async () => {
    await request(app)
      .delete('/shifts/delete?shiftId=41')
      .set('x-test-apikey', 'key-9');
    expect(mockDeleteShift).toHaveBeenCalledWith('41', undefined, {
      kind: 'api_key',
      profileId: null,
      apiKeyId: 'key-9',
    });
  });

  it('ignores an actor sent in the body', async () => {
    await request(app)
      .delete('/shifts/delete')
      .set('x-test-user', 'mgr-1')
      .send({
        shiftId: 41,
        actor: { kind: 'system' },
        actorId: 'someone-else',
      });
    expect(mockDeleteShift.mock.calls[0][2]).toEqual({
      kind: 'user',
      profileId: 'mgr-1',
      apiKeyId: null,
    });
  });

  it('is passed with the company when a bid is withdrawn', async () => {
    await request(app).delete('/bids/41').set('x-test-user', 'mgr-1');
    expect(mockWithdraw).toHaveBeenCalledWith(41, 'mgr-1', {
      companyId: 'co-1',
      actor: { kind: 'user', profileId: 'mgr-1', apiKeyId: null },
    });
  });
});
