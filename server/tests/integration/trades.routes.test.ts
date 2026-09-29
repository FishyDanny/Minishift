import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { resetMockData, mockData } from '../helpers/mockDatabase';
import { createTestUser, createTestShift } from '../helpers/factories';
import { Role, Employee } from '../../../shared/types/user.types';
import { Shift } from '../../../shared/types/shift.types';

// Ownership checks answer from the in-memory tables, like every other
// repository here.
jest.mock('../../src/data-access/tenancy.repository', () =>
  jest.requireActual('../helpers/tenancyMock').tenancyMock(),
);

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

    (req as any).user = user;
    next();
  },
}));

jest.mock('../../src/data-access/shift.repository', () => {
  const { mockData } = jest.requireActual('../helpers/mockDatabase');

  return {
    getShiftById: jest.fn(async (shiftId: number) => {
      const shift = mockData.shifts.get(shiftId.toString());
      if (!shift) return null;
      return shift;
    }),

    getScheduledShiftsByEmployee: jest.fn(async (employeeId: string) => {
      return (Array.from(mockData.shifts.values()) as Shift[]).filter(
        (shift) => shift.employee_id === employeeId,
      );
    }),

    insertTradeOffer: jest.fn(
      async (
        posted_shift_id: number,
        offered_shift_id: number,
        company_id: string,
        shift_owner_id: string,
        offering_employee_id: string,
        notes: string,
        shift_start_date: Date,
      ) => {
        const trade = {
          id: (mockData.trades.size + 1).toString(),
          posted_shift_id,
          offered_shift_id,
          company_id,
          shift_owner_id,
          offering_employee_id,
          owner_review_status: 'pending',
          manager_review_status: 'pending',
          notes: notes || null,
          created_at: new Date().toISOString(),
          shift_start_date: shift_start_date.toISOString(),
          reviewed_by: null,
        };
        mockData.trades.set(trade.id, trade);
        return trade;
      },
    ),

    checkExistingTradeOffer: jest.fn(async () => null),

    getTradeOfferWithShiftOwner: jest.fn(async (tradeId: string) => {
      const trade = mockData.trades.get(tradeId);
      if (!trade) throw new Error('Trade not found');

      const postedShift = mockData.shifts.get(trade.posted_shift_id.toString());
      return {
        ...trade,
        posted_shift: postedShift,
      };
    }),

    updateTradeOwnerResponse: jest.fn(
      async (tradeId: string, action: string) => {
        const trade = mockData.trades.get(tradeId);
        if (!trade) throw new Error('Trade not found');

        trade.owner_review_status = action;
        mockData.trades.set(tradeId, trade);
        return trade;
      },
    ),

    cancelPreviousAcceptedTrades: jest.fn(async () => {}),

    getTradeRequestById: jest.fn(async (tradeId: string) => {
      const trade = mockData.trades.get(tradeId);
      if (!trade) throw new Error('Trade not found');
      return trade;
    }),

    approveTradeRequest: jest.fn(async (tradeId: string, managerId: string) => {
      const trade = mockData.trades.get(tradeId);
      if (!trade) throw new Error('Trade not found');

      trade.manager_review_status = 'approved';
      trade.reviewed_by = managerId;
      mockData.trades.set(tradeId, trade);
      return trade;
    }),

    swapShiftEmployees: jest.fn(
      async (
        postedShiftId: number,
        offeredShiftId: number,
        offeringEmployeeId: string,
        shiftOwnerId: string,
      ) => {
        const postedShift = mockData.shifts.get(postedShiftId.toString());
        const offeredShift = mockData.shifts.get(offeredShiftId.toString());

        if (postedShift) {
          postedShift.employee_id = offeringEmployeeId;
          mockData.shifts.set(postedShiftId.toString(), postedShift);
        }

        if (offeredShift) {
          offeredShift.employee_id = shiftOwnerId;
          mockData.shifts.set(offeredShiftId.toString(), offeredShift);
        }
      },
    ),

    rejectTradeRequest: jest.fn(
      async (tradeId: string, managerId: string, reason: string) => {
        const trade = mockData.trades.get(tradeId);
        if (!trade) throw new Error('Trade not found');

        trade.manager_review_status = 'rejected';
        trade.reviewed_by = managerId;
        trade.rejection_reason = reason;
        mockData.trades.set(tradeId, trade);
        return trade;
      },
    ),
  };
});

jest.mock('../../src/services/compliance.service', () => ({
  ComplianceService: {
    checkShiftCompliance: jest.fn(),
  },
}));

import shiftRoutes from '../../src/routes/shift.routes';
import { ComplianceService } from '../../src/services/compliance.service';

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
app.use('/shifts', shiftRoutes);

describe('Trade Operations - Controller Integration Tests', () => {
  let alice: Employee;
  let bob: Employee;
  let manager: Employee;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    resetMockData();
    jest.clearAllMocks();

    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    alice = createTestUser({
      id: 'alice-123',
      role: Role.Employee,
      company_id: 'acme-corp',
    });

    bob = createTestUser({
      id: 'bob-456',
      role: Role.Employee,
      company_id: 'acme-corp',
    });

    manager = createTestUser({
      id: 'manager-789',
      role: Role.Manager,
      company_id: 'acme-corp',
    });

    (ComplianceService.checkShiftCompliance as jest.Mock).mockReturnValue({
      compliant: true,
      warnings: [],
    });
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe('POST /shifts/offer-trade - createTradeOffer', () => {
    it('returns 404 when the posted shift does not exist', async () => {
      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: alice.company_id,
      });

      const response = await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: 999,
          offeredShiftId: parseInt(bobsShift.id),
          notes: 'Happy to trade!',
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Posted shift not found');
    });

    it('returns 404 when the offered shift does not exist', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
      });

      const response = await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: 999,
          notes: 'I can cover this',
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Offered shift not found');
    });

    it('creates a trade offer when both shifts exist and are compliant', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
        time_start: new Date('2026-01-20T09:00:00Z'),
        time_end: new Date('2026-01-20T17:00:00Z'),
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: bob.company_id,
        time_start: new Date('2026-01-22T09:00:00Z'),
        time_end: new Date('2026-01-22T17:00:00Z'),
      });

      const response = await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
          notes: 'Would love to swap',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Trade offer submitted');
      expect(response.body.data).toBeDefined();
      expect(response.body.data.owner_review_status).toBe('pending');
    });

    it('rejects trade when accepting would violate rest period rules for the shift owner', async () => {
      const alicesNightShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
        time_start: new Date('2026-01-15T22:00:00Z'),
        time_end: new Date('2026-01-16T06:00:00Z'),
      });

      const bobsMorningShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: bob.company_id,
        time_start: new Date('2026-01-16T08:00:00Z'),
        time_end: new Date('2026-01-16T16:00:00Z'),
      });

      createTestShift({
        id: '3',
        employee_id: alice.id,
        company_id: alice.company_id,
        time_start: new Date('2026-01-16T18:00:00Z'),
        time_end: new Date('2026-01-17T02:00:00Z'),
      });

      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReturnValueOnce({
          compliant: false,
          warnings: ['Insufficient rest period between shifts'],
        })
        .mockReturnValueOnce({
          compliant: true,
          warnings: [],
        });

      const response = await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesNightShift.id),
          offeredShiftId: parseInt(bobsMorningShift.id),
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('shift owner out of compliance');
      expect(response.body.warnings).toBeDefined();
      expect(response.body.warnings.length).toBeGreaterThan(0);
    });

    it('rejects trade when accepting would violate rest period rules for the offerer', async () => {
      const alicesDayShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
        time_start: new Date('2026-01-15T09:00:00Z'),
        time_end: new Date('2026-01-15T17:00:00Z'),
      });

      const bobsNextDayShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: bob.company_id,
        time_start: new Date('2026-01-16T09:00:00Z'),
        time_end: new Date('2026-01-16T17:00:00Z'),
      });

      createTestShift({
        id: '3',
        employee_id: bob.id,
        company_id: bob.company_id,
        time_start: new Date('2026-01-15T18:00:00Z'),
        time_end: new Date('2026-01-16T02:00:00Z'),
      });

      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReset()
        .mockReturnValueOnce({
          compliant: true,
          warnings: [],
        })
        .mockReturnValueOnce({
          compliant: false,
          warnings: ['Insufficient rest period between shifts'],
        });

      const response = await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesDayShift.id),
          offeredShiftId: parseInt(bobsNextDayShift.id),
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('put you out of compliance');
      expect(response.body.warnings).toBeDefined();
      expect(response.body.warnings.length).toBeGreaterThan(0);
    });

    it('accepts trade when both parties have enough rest between all their shifts', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
        time_start: new Date('2026-01-15T09:00:00Z'),
        time_end: new Date('2026-01-15T17:00:00Z'),
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: bob.company_id,
        time_start: new Date('2026-01-20T09:00:00Z'),
        time_end: new Date('2026-01-20T17:00:00Z'),
      });

      (ComplianceService.checkShiftCompliance as jest.Mock)
        .mockReset()
        .mockReturnValue({
          compliant: true,
          warnings: [],
        });

      const response = await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(ComplianceService.checkShiftCompliance).toHaveBeenCalledTimes(2);
    });
  });

  describe('POST /shifts/owner-respond-offer - ownerRespondToOffer', () => {
    it('allows the shift owner to accept a trade offer', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: bob.company_id,
      });

      await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      const trades = Array.from(mockData.trades.values());
      const tradeId = trades[0]?.id;

      const response = await request(app)
        .post('/shifts/owner-respond-offer')
        .set(authHeaders(alice.id))
        .send({
          tradeRequestId: tradeId,
          action: 'accepted',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('accepted');
      expect(response.body.message).toContain('manager approval');
    });

    it('prevents someone who does not own the shift from responding', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: bob.company_id,
      });

      await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      const trades = Array.from(mockData.trades.values());
      const tradeId = trades[0]?.id;

      const response = await request(app)
        .post('/shifts/owner-respond-offer')
        .set(authHeaders(bob.id))
        .send({
          tradeRequestId: tradeId,
          action: 'accepted',
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toContain('Not your shift');
    });

    it('prevents the owner from responding to the same offer twice', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: alice.company_id,
        is_trading: true,
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: bob.company_id,
      });

      await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      const trades = Array.from(mockData.trades.values());
      const tradeId = trades[0]?.id;

      await request(app)
        .post('/shifts/owner-respond-offer')
        .set(authHeaders(alice.id))
        .send({
          tradeRequestId: tradeId,
          action: 'accepted',
        });

      const response = await request(app)
        .post('/shifts/owner-respond-offer')
        .set(authHeaders(alice.id))
        .send({
          tradeRequestId: tradeId,
          action: 'rejected',
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toContain('Already responded');
    });
  });

  describe('POST /shifts/manager-action - managerRespondToTrade', () => {
    it('allows a manager to approve a trade and complete the shift swap', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: manager.company_id,
        is_trading: true,
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: manager.company_id,
      });

      await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      const trades = Array.from(mockData.trades.values());
      const tradeId = trades[0]?.id;

      await request(app)
        .post('/shifts/owner-respond-offer')
        .set(authHeaders(alice.id))
        .send({
          tradeRequestId: tradeId,
          action: 'accepted',
        });

      const response = await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({
          tradeRequestId: tradeId,
          action: 'approve',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('approved');
      expect(response.body.message).toContain('swapped');
    });

    it('requires a reason when rejecting a trade', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: manager.company_id,
        is_trading: true,
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: manager.company_id,
      });

      await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      const trades = Array.from(mockData.trades.values());
      const tradeId = trades[0]?.id;

      await request(app)
        .post('/shifts/owner-respond-offer')
        .set(authHeaders(alice.id))
        .send({
          tradeRequestId: tradeId,
          action: 'accepted',
        });

      const response = await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({
          tradeRequestId: tradeId,
          action: 'reject',
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('reason for rejection');
    });

    it('prevents manager approval before the shift owner has accepted', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: manager.company_id,
        is_trading: true,
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: manager.company_id,
      });

      await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      const trades = Array.from(mockData.trades.values());
      const tradeId = trades[0]?.id;

      const response = await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({
          tradeRequestId: tradeId,
          action: 'approve',
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toContain("hasn't accepted");
    });

    it('prevents a manager from reviewing the same trade twice', async () => {
      const alicesShift = createTestShift({
        id: '1',
        employee_id: alice.id,
        company_id: manager.company_id,
        is_trading: true,
      });

      const bobsShift = createTestShift({
        id: '2',
        employee_id: bob.id,
        company_id: manager.company_id,
      });

      await request(app)
        .post('/shifts/offer-trade')
        .set(authHeaders(bob.id))
        .send({
          postedShiftId: parseInt(alicesShift.id),
          offeredShiftId: parseInt(bobsShift.id),
        });

      const trades = Array.from(mockData.trades.values());
      const tradeId = trades[0]?.id;

      await request(app)
        .post('/shifts/owner-respond-offer')
        .set(authHeaders(alice.id))
        .send({
          tradeRequestId: tradeId,
          action: 'accepted',
        });

      await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({
          tradeRequestId: tradeId,
          action: 'approve',
        });

      const response = await request(app)
        .post('/shifts/manager-action')
        .set(authHeaders(manager.id))
        .send({
          tradeRequestId: tradeId,
          action: 'reject',
          reason: 'Changed my mind',
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toContain('already reviewed');
    });
  });
});
