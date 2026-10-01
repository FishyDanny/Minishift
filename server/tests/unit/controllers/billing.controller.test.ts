import type { Response } from 'express';
import type { AuthRequest } from '../../../src/types/auth-request';

jest.mock('../../../src/services/stripe.service', () => ({
  ...jest.requireActual('../../../src/services/stripe.service'),
  isBillingEnabled: jest.fn(() => true),
  createCheckoutSession: jest.fn(),
}));

import { createCheckout } from '../../../src/controllers/billing.controller';
import {
  BillingConflictError,
  createCheckoutSession,
} from '../../../src/services/stripe.service';

const mockedCheckout = createCheckoutSession as jest.Mock;

interface FakeRes {
  statusCode: number;
  body: Record<string, unknown> | null;
}

async function checkout(tier: string): Promise<FakeRes> {
  const out: FakeRes = { statusCode: 200, body: null };
  const res = {
    status(code: number) {
      out.statusCode = code;
      return this;
    },
    json(body: Record<string, unknown>) {
      out.body = body;
      return this;
    },
  } as unknown as Response;
  const req = {
    body: { tier },
    user: { id: 'u1', company_id: 'comp-1', email: 'owner@example.test' },
  } as unknown as AuthRequest;
  await createCheckout(req, res);
  return out;
}

describe('POST /billing/checkout', () => {
  const saved = process.env.EARLY_ACCESS;

  beforeEach(() => {
    mockedCheckout.mockReset();
    mockedCheckout.mockResolvedValue('https://checkout.stripe.test/s');
  });

  afterAll(() => {
    if (saved === undefined) delete process.env.EARLY_ACCESS;
    else process.env.EARLY_ACCESS = saved;
  });

  it('refuses to charge during free early access, even with Stripe keys set', async () => {
    delete process.env.EARLY_ACCESS;

    const res = await checkout('pro');

    expect(res.statusCode).toBe(409);
    expect(res.body?.error).toMatch(/free early access/);
    expect(mockedCheckout).not.toHaveBeenCalled();
  });

  it('returns the Checkout URL once early access is off', async () => {
    process.env.EARLY_ACCESS = 'false';

    const res = await checkout('pro');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ url: 'https://checkout.stripe.test/s' });
    expect(mockedCheckout).toHaveBeenCalledWith(
      'comp-1',
      'pro',
      'owner@example.test',
    );
  });

  it('answers 409 when the workspace already has a plan', async () => {
    process.env.EARLY_ACCESS = 'false';
    mockedCheckout.mockRejectedValue(
      new BillingConflictError('This workspace already has a plan.'),
    );

    const res = await checkout('small');

    expect(res.statusCode).toBe(409);
    expect(res.body).toEqual({ error: 'This workspace already has a plan.' });
  });

  it('rejects an unknown tier', async () => {
    process.env.EARLY_ACCESS = 'false';

    const res = await checkout('enterprise');

    expect(res.statusCode).toBe(400);
  });
});
