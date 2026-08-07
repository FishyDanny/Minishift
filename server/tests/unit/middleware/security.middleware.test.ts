import type { Request, Response, NextFunction } from 'express';
import {
  enforceSameOrigin,
  trustProxyHops,
} from '../../../src/middleware/security.middleware';

interface MockRes {
  status: jest.Mock;
  json: jest.Mock;
}

function mockRes(): MockRes {
  const res: Partial<MockRes> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as MockRes;
}

function mockReq(method: string, origin?: string): Request {
  return {
    method,
    get: (name: string) =>
      name.toLowerCase() === 'origin' ? origin : undefined,
  } as unknown as Request;
}

describe('enforceSameOrigin', () => {
  const originalCorsOrigin = process.env.CORS_ORIGIN;

  afterEach(() => {
    if (originalCorsOrigin === undefined) delete process.env.CORS_ORIGIN;
    else process.env.CORS_ORIGIN = originalCorsOrigin;
  });

  const run = (method: string, origin?: string) => {
    const res = mockRes();
    const next = jest.fn() as NextFunction;
    enforceSameOrigin(
      mockReq(method, origin),
      res as unknown as Response,
      next,
    );
    return { res, next };
  };

  it('allows reads regardless of origin', () => {
    const { next, res } = run('GET', 'https://evil.example');
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('refuses a mutation from an unlisted origin', () => {
    process.env.CORS_ORIGIN = 'https://app.minishift.test';
    const { next, res } = run('POST', 'https://evil.example');
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('allows a mutation from the configured origin', () => {
    process.env.CORS_ORIGIN = 'https://app.minishift.test';
    const { next, res } = run('POST', 'https://app.minishift.test');
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('honours a comma-separated CORS_ORIGIN list', () => {
    process.env.CORS_ORIGIN =
      'https://app.minishift.test, https://staging.minishift.test';
    const { next } = run('DELETE', 'https://staging.minishift.test');
    expect(next).toHaveBeenCalled();
  });

  it('allows a mutation with no Origin header', () => {
    // Stripe's webhook, health probes and curl land here. A browser always
    // sets Origin on a cross-site POST, so this is not an attack path.
    process.env.CORS_ORIGIN = 'https://app.minishift.test';
    const { next, res } = run('POST', undefined);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('defaults to the local client origin when CORS_ORIGIN is unset', () => {
    delete process.env.CORS_ORIGIN;
    expect(run('POST', 'http://localhost:3000').next).toHaveBeenCalled();
    expect(
      run('POST', 'http://localhost:9999').res.status,
    ).toHaveBeenCalledWith(403);
  });
});

describe('trustProxyHops', () => {
  const original = process.env.TRUST_PROXY;

  afterEach(() => {
    if (original === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = original;
  });

  it('trusts nothing by default', () => {
    delete process.env.TRUST_PROXY;
    expect(trustProxyHops()).toBe(0);
  });

  it('reads a hop count', () => {
    process.env.TRUST_PROXY = '1';
    expect(trustProxyHops()).toBe(1);
  });

  it('falls back to 0 rather than trusting a malformed value', () => {
    // 'true' is the value most tutorials suggest, and it is exactly the one
    // that would let a client forge X-Forwarded-For past the rate limiter.
    process.env.TRUST_PROXY = 'true';
    expect(trustProxyHops()).toBe(0);
    process.env.TRUST_PROXY = '-1';
    expect(trustProxyHops()).toBe(0);
  });
});
