import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { resetMockData } from '../helpers/mockDatabase';
import {
  createTestUser,
  createTestShift,
  createTestBid,
} from '../helpers/factories';
import { Role, Employee } from '../../../shared/types/user.types';

// Mock the middleware BEFORE importing routes
jest.mock('../../src/middleware/auth.middleware', () => ({
  requireAuth: (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.headers['x-employee-id'] as string;
    if (!employeeId) {
      return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }

    // Use dynamic import to get mockData
    const { mockData: data } = jest.requireActual('../helpers/mockDatabase');
    const user = data.profiles.get(employeeId);

    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: Profile not found' });
    }

    (req as any).user = user;
    next();
  },
}));

// Mock the bid repository (backed by in-memory mockData) so the bid service
// does not hit the undefined Postgres pool in tests.
jest.mock('../../src/data-access/bid.repository', () => {
  const { mockData } = jest.requireActual(
    '../helpers/mockDatabase',
  ) as typeof import('../helpers/mockDatabase');

  const toListItem = (
    shift: import('../../../shared/types/shift.types').Shift,
  ) => ({
    id: Number(shift.id),
    company_id: shift.company_id,
    employee_id: shift.employee_id,
    role_tag: shift.role_tag,
    location: shift.location ?? null,
    status: shift.status,
    date: null,
    time_start: shift.time_start,
    time_end: shift.time_end,
  });

  return {
    fetchAvailableShifts: jest.fn(async (companyId: string, role: string) => {
      return Array.from(mockData.shifts.values())
        .filter(
          (shift) =>
            shift.company_id === companyId &&
            shift.employee_id === null &&
            shift.status === 'scheduled' &&
            String(shift.role_tag) === String(role),
        )
        .map(toListItem);
    }),

    fetchBidCountsForShiftIds: jest.fn(async (shiftIds: number[]) => {
      const map: Record<number, number> = {};
      Array.from(mockData.shift_bids.values()).forEach((bid) => {
        if (shiftIds.includes(Number(bid.shift_id))) {
          map[Number(bid.shift_id)] = (map[Number(bid.shift_id)] ?? 0) + 1;
        }
      });
      return map;
    }),

    fetchMyBidShiftIds: jest.fn(async (companyId: string, bidderId: string) => {
      return Array.from(mockData.shift_bids.values())
        .filter(
          (bid) => bid.company_id === companyId && bid.bidder_id === bidderId,
        )
        .map((bid) => Number(bid.shift_id));
    }),

    fetchShiftsByIds: jest.fn(async (companyId: string, shiftIds: number[]) => {
      return Array.from(mockData.shifts.values())
        .filter(
          (shift) =>
            shift.company_id === companyId &&
            shiftIds.includes(Number(shift.id)),
        )
        .map(toListItem);
    }),

    insertBidIfNotExists: jest.fn(
      async (companyId: string, shiftId: number, bidderId: string) => {
        const exists = Array.from(mockData.shift_bids.values()).some(
          (bid) =>
            Number(bid.shift_id) === Number(shiftId) &&
            bid.bidder_id === bidderId,
        );
        if (exists) return { created: false };
        const id = `bid-${Date.now()}-${Math.random().toString(36).substring(7)}`;
        const bid: import('../../../shared/types/bid.types').ShiftBid = {
          id,
          shift_id: Number(shiftId),
          bidder_id: bidderId,
          company_id: companyId,
          created_at: new Date().toISOString(),
        };
        mockData.shift_bids.set(id, bid);
        return { created: true };
      },
    ),

    deleteBid: jest.fn(async (shiftId: number, bidderId: string) => {
      const toRemove = Array.from(mockData.shift_bids.entries())
        .filter(
          ([, bid]) =>
            Number(bid.shift_id) === Number(shiftId) &&
            bid.bidder_id === bidderId,
        )
        .map(([id]) => id);
      toRemove.forEach((id) => mockData.shift_bids.delete(id));
    }),

    fetchBidderIdsForShift: jest.fn(
      async (companyId: string, shiftId: number) => {
        return Array.from(mockData.shift_bids.values())
          .filter(
            (bid) =>
              bid.company_id === companyId &&
              Number(bid.shift_id) === Number(shiftId),
          )
          .map((bid) => String(bid.bidder_id));
      },
    ),
  };
});

// The bid service also calls getShiftById and getShiftsByEmployee from the
// shift repository — mock that module too.
jest.mock('../../src/data-access/shift.repository', () => {
  const { mockData } = jest.requireActual(
    '../helpers/mockDatabase',
  ) as typeof import('../helpers/mockDatabase');

  return {
    getShiftById: jest.fn(async (shiftId: number) => {
      const shift = mockData.shifts.get(String(shiftId));
      return shift ?? null;
    }),
    getShiftsByEmployee: jest.fn(async (employeeId: string) => {
      return Array.from(mockData.shifts.values()).filter(
        (shift) => shift.employee_id === employeeId,
      );
    }),
  };
});

import bidsRoutes from '../../src/routes/bids.routes';

// The compliance check reads the company's configured limits and venue
// timezone; this suite has no database behind it.
jest.mock('../../src/data-access/settings.repository', () => {
  const { testCompanySettings } = jest.requireActual('../helpers/mockSettings');
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

const app = express();
app.use(express.json());
app.use('/bids', bidsRoutes);

describe('Bids Routes Integration Tests', () => {
  let testEmployee: Employee;
  let testEmployee2: Employee;
  let managerUser: Employee;

  beforeEach(() => {
    resetMockData();
    testEmployee = createTestUser({
      id: 'test-employee-123',
      role: Role.Employee,
      company_id: 'test-company-123',
    });
    testEmployee2 = createTestUser({
      id: 'test-employee-456',
      role: Role.Employee,
      company_id: 'test-company-123',
    });
    managerUser = createTestUser({
      id: 'manager-user-789',
      role: Role.Manager,
      company_id: 'test-company-123',
    });
  });

  describe('GET /bids/available', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).get('/bids/available');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return available shifts for bidding', async () => {
      createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
        time_start: new Date('2025-11-01T09:00:00Z'),
        time_end: new Date('2025-11-01T17:00:00Z'),
      });
      createTestShift({
        id: '2',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
        time_start: new Date('2025-11-02T09:00:00Z'),
        time_end: new Date('2025-11-02T17:00:00Z'),
      });

      const response = await request(app)
        .get('/bids/available')
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('count');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should include bid counts and hasBid flags', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
        status: 'scheduled',
        time_start: new Date('2026-01-15T20:00:00Z'),
        time_end: new Date('2026-01-16T04:00:00Z'),
        ...({ date: '2026-01-15' } as any),
      });

      createTestBid({
        shift_id: parseInt(shift.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });

      const response = await request(app)
        .get('/bids/available')
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('bid_count');
      expect(response.body.data[0]).toHaveProperty('hasBid');
    });

    it('should exclude shifts above employee role level', async () => {
      createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Manager,
        time_start: new Date('2025-11-01T09:00:00Z'),
        time_end: new Date('2025-11-01T17:00:00Z'),
      });

      const response = await request(app)
        .get('/bids/available')
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(0);
    });
  });

  describe('GET /bids/mine', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).get('/bids/mine');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return user bids with status', async () => {
      const shift1 = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        status: 'scheduled',
        time_start: new Date('2026-01-15T20:00:00Z'),
        time_end: new Date('2026-01-16T04:00:00Z'),
        ...({ date: '2026-01-15' } as any),
      });
      const shift2 = createTestShift({
        id: '2',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        status: 'scheduled',
        time_start: new Date('2026-01-16T20:00:00Z'),
        time_end: new Date('2026-01-17T04:00:00Z'),
        ...({ date: '2026-01-16' } as any),
      });

      createTestBid({
        shift_id: parseInt(shift1.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });
      createTestBid({
        shift_id: parseInt(shift2.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });

      const response = await request(app)
        .get('/bids/mine')
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data[0]).toHaveProperty('derivedStatus');
    });

    it('should show correct bid status (pending, accepted, lost)', async () => {
      const pendingShift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        status: 'scheduled',
        time_start: new Date('2026-01-15T20:00:00Z'),
        time_end: new Date('2026-01-16T04:00:00Z'),
        ...({ date: '2026-01-15' } as any),
      });
      const acceptedShift = createTestShift({
        id: '2',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        status: 'scheduled',
        time_start: new Date('2026-01-16T20:00:00Z'),
        time_end: new Date('2026-01-17T04:00:00Z'),
        ...({ date: '2026-01-16' } as any),
      });
      const lostShift = createTestShift({
        id: '3',
        employee_id: testEmployee2.id,
        company_id: testEmployee.company_id,
        status: 'scheduled',
        time_start: new Date('2026-01-17T20:00:00Z'),
        time_end: new Date('2026-01-18T04:00:00Z'),
        ...({ date: '2026-01-17' } as any),
      });

      createTestBid({
        shift_id: parseInt(pendingShift.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });
      createTestBid({
        shift_id: parseInt(acceptedShift.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });
      createTestBid({
        shift_id: parseInt(lostShift.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });

      const response = await request(app)
        .get('/bids/mine')
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(200);
      const bids = response.body.data;

      expect(bids.length).toBe(3);

      const pending = bids.find(
        (b: any) => String(b.id) === String(pendingShift.id),
      );
      const accepted = bids.find(
        (b: any) => String(b.id) === String(acceptedShift.id),
      );
      const lost = bids.find((b: any) => String(b.id) === String(lostShift.id));

      expect(pending?.derivedStatus).toBe('pending');
      expect(accepted?.derivedStatus).toBe('accepted');
      expect(lost?.derivedStatus).toBe('lost');
    });
  });

  describe('POST /bids', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).post('/bids').send({ shiftId: 1 });

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 400 without shiftId', async () => {
      const response = await request(app)
        .post('/bids')
        .set(authHeaders(testEmployee.id))
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('shiftId is required');
    });

    it('should create a new bid successfully', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });

      const response = await request(app)
        .post('/bids')
        .set(authHeaders(testEmployee.id))
        .send({ shiftId: parseInt(shift.id) });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
    });

    it('should return 200 if bid already exists (idempotent)', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });

      createTestBid({
        shift_id: parseInt(shift.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });

      const response = await request(app)
        .post('/bids')
        .set(authHeaders(testEmployee.id))
        .send({ shiftId: parseInt(shift.id) });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should prevent bidding on shifts requiring higher role', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Manager,
      });

      const response = await request(app)
        .post('/bids')
        .set(authHeaders(testEmployee.id))
        .send({ shiftId: parseInt(shift.id) });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Failed to post bid');
    });

    it('should prevent bidding on already assigned shifts', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: testEmployee2.id,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });

      const response = await request(app)
        .post('/bids')
        .set(authHeaders(testEmployee.id))
        .send({ shiftId: parseInt(shift.id) });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Failed to post bid');
    });
  });

  describe('POST /bids/bulk', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/bids/bulk')
        .send({ shiftIds: [1, 2] });

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 400 without shiftIds', async () => {
      const response = await request(app)
        .post('/bids/bulk')
        .set(authHeaders(testEmployee.id))
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('shiftIds array is required');
    });

    it('should return 400 with empty shiftIds array', async () => {
      const response = await request(app)
        .post('/bids/bulk')
        .set(authHeaders(testEmployee.id))
        .send({ shiftIds: [] });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('must not be empty');
    });

    it('should create multiple bids successfully', async () => {
      const shift1 = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });
      const shift2 = createTestShift({
        id: '2',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });

      const response = await request(app)
        .post('/bids/bulk')
        .set(authHeaders(testEmployee.id))
        .send({ shiftIds: [parseInt(shift1.id), parseInt(shift2.id)] });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.summary.total).toBe(2);
      expect(response.body.summary.successful).toBe(2);
      expect(response.body.summary.failed).toBe(0);
    });

    it('should return partial success when some bids fail', async () => {
      const validShift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });
      const assignedShift = createTestShift({
        id: '2',
        employee_id: testEmployee2.id,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });

      const response = await request(app)
        .post('/bids/bulk')
        .set(authHeaders(testEmployee.id))
        .send({
          shiftIds: [parseInt(validShift.id), parseInt(assignedShift.id)],
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.summary.total).toBe(2);
      expect(response.body.summary.successful).toBe(1);
      expect(response.body.summary.failed).toBe(1);
      expect(response.body.results).toHaveLength(2);
    });

    it('should provide detailed results for each bid', async () => {
      const shift1 = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
        role_tag: Role.Employee,
      });

      const response = await request(app)
        .post('/bids/bulk')
        .set(authHeaders(testEmployee.id))
        .send({ shiftIds: [parseInt(shift1.id)] });

      expect(response.status).toBe(200);
      expect(response.body.results[0]).toHaveProperty('shiftId');
      expect(response.body.results[0]).toHaveProperty('success');
    });
  });

  describe('DELETE /bids/:shiftId', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).delete('/bids/1');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should delete a bid successfully', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: testEmployee.company_id,
      });

      createTestBid({
        shift_id: parseInt(shift.id),
        bidder_id: testEmployee.id,
        company_id: testEmployee.company_id,
      });

      const response = await request(app)
        .delete(`/bids/${shift.id}`)
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(204);
    });

    it('should handle deleting non-existent bid gracefully', async () => {
      const response = await request(app)
        .delete('/bids/999')
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(204);
    });
  });

  describe('GET /bids/shift/:shiftId/bidders', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).get('/bids/shift/1/bidders');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return list of bidders for a shift', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: managerUser.company_id,
      });

      createTestBid({
        shift_id: parseInt(shift.id),
        bidder_id: testEmployee.id,
        company_id: managerUser.company_id,
      });
      createTestBid({
        shift_id: parseInt(shift.id),
        bidder_id: testEmployee2.id,
        company_id: managerUser.company_id,
      });

      const response = await request(app)
        .get(`/bids/shift/${shift.id}/bidders`)
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.count).toBe(2);
    });

    it('should return bidder IDs for each bidder', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: managerUser.company_id,
      });

      createTestBid({
        shift_id: parseInt(shift.id),
        bidder_id: testEmployee.id,
        company_id: managerUser.company_id,
      });

      const response = await request(app)
        .get(`/bids/shift/${shift.id}/bidders`)
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(200);
      expect(response.body.data[0]).toBe(testEmployee.id);
    });

    it('should return empty array when no bidders exist', async () => {
      const shift = createTestShift({
        id: '1',
        employee_id: null as any,
        company_id: managerUser.company_id,
      });

      const response = await request(app)
        .get(`/bids/shift/${shift.id}/bidders`)
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(0);
      expect(response.body.count).toBe(0);
    });
  });
});
