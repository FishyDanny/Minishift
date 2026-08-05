import { Request, Response, NextFunction } from 'express';
import { resetMockData, mockData } from '../../helpers/mockDatabase';
import { createTestCompany, createTestUser } from '../../helpers/factories';
import { mockRequireActiveSubscription } from '../../helpers/mockMiddleware';

function mockRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

function mockNext(): NextFunction {
  return jest.fn() as unknown as NextFunction;
}

describe('Test helpers — subscription gate (#9)', () => {
  beforeEach(() => {
    resetMockData();
  });

  describe('createTestCompany', () => {
    it('defaults to Pro plan with active status', () => {
      const company = createTestCompany();
      expect(company.plan).toBe('pro');
      expect(company.subscription_status).toBe('active');
      expect(company.trial_ends_at).toBeNull();
      expect(mockData.companies.has(company.id)).toBe(true);
    });

    it('accepts overrides for testing the 402 path', () => {
      const company = createTestCompany({
        plan: 'canceled',
        subscription_status: 'canceled',
      });
      expect(company.plan).toBe('canceled');
      expect(company.subscription_status).toBe('canceled');
    });

    it('accepts a trial override with a future trial_ends_at', () => {
      const future = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const company = createTestCompany({
        plan: 'trial',
        subscription_status: 'trialing',
        trial_ends_at: future,
      });
      expect(company.plan).toBe('trial');
      expect(company.trial_ends_at).toBe(future);
    });
  });

  describe('mockRequireActiveSubscription', () => {
    it('passes for a Pro/active company (default seed)', () => {
      const user = createTestUser({ company_id: 'test-company-123' });
      const req = { user } as unknown as Request;
      const res = mockRes();
      const next = mockNext();

      mockRequireActiveSubscription(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('passes for a trial company with a future trial_ends_at', () => {
      const future = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const company = createTestCompany({
        plan: 'trial',
        subscription_status: 'trialing',
        trial_ends_at: future,
      });
      const user = createTestUser({ company_id: company.id });
      const req = { user } as unknown as Request;
      const res = mockRes();
      const next = mockNext();

      mockRequireActiveSubscription(req, res, next);

      expect(next).toHaveBeenCalled();
    });

    it('returns 402 for a canceled company', () => {
      const company = createTestCompany({
        plan: 'canceled',
        subscription_status: 'canceled',
      });
      const user = createTestUser({ company_id: company.id });
      const req = { user } as unknown as Request;
      const res = mockRes();
      const next = mockNext();

      mockRequireActiveSubscription(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(402);
    });

    it('returns 402 for an expired trial', () => {
      const past = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString();
      const company = createTestCompany({
        plan: 'trial',
        subscription_status: 'trialing',
        trial_ends_at: past,
      });
      const user = createTestUser({ company_id: company.id });
      const req = { user } as unknown as Request;
      const res = mockRes();
      const next = mockNext();

      mockRequireActiveSubscription(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(402);
    });

    it('returns 402 when the user has no company_id', () => {
      const req = { user: { id: 'u1' } } as unknown as Request;
      const res = mockRes();
      const next = mockNext();

      mockRequireActiveSubscription(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(402);
    });

    it('returns 402 when the company is not in mockData', () => {
      const user = createTestUser({ company_id: 'nonexistent-company' });
      const req = { user } as unknown as Request;
      const res = mockRes();
      const next = mockNext();

      mockRequireActiveSubscription(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(402);
    });

    it('passes for a grandfathered company (plan null)', () => {
      const company = createTestCompany({
        plan: null,
        subscription_status: null,
      });
      const user = createTestUser({ company_id: company.id });
      const req = { user } as unknown as Request;
      const res = mockRes();
      const next = mockNext();

      mockRequireActiveSubscription(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });
});
