import express from 'express';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import request from 'supertest';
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

interface ResolvedAddress {
  ip: string | undefined;
  ips: string[];
}

describe('req.ip behind TRUST_PROXY', () => {
  const original = process.env.TRUST_PROXY;

  afterEach(() => {
    if (original === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = original;
  });

  // Wired the way app.ts wires it, with one route that reports what Express
  // resolved. The rate limiters key on req.ip, so this is the address they see.
  function addressProbe(): express.Express {
    const app = express();
    app.set('trust proxy', trustProxyHops());
    app.get('/whoami', (req, res) => {
      const body: ResolvedAddress = { ip: req.ip, ips: req.ips };
      res.json(body);
    });
    return app;
  }

  // What a request through two proxies could look like: the first entry is a
  // value the client forged, the second is the real client as the outer proxy
  // saw it, the third is the outer proxy as the inner proxy saw it. The
  // connection itself comes from the inner proxy, here the loopback socket.
  const FORWARDED = '192.0.2.99, 198.51.100.7, 10.0.0.2';
  const LOOPBACK = /^(::ffff:)?127\.0\.0\.1$|^::1$/;

  async function resolve(): Promise<ResolvedAddress> {
    const res = await request(addressProbe())
      .get('/whoami')
      .set('X-Forwarded-For', FORWARDED)
      .expect(200);
    return res.body as ResolvedAddress;
  }

  it('ignores X-Forwarded-For entirely by default', async () => {
    delete process.env.TRUST_PROXY;
    const { ip, ips } = await resolve();
    expect(ip).toMatch(LOOPBACK);
    expect(ips).toEqual([]);
  });

  it('with one hop, believes only the entry the trusted proxy appended', async () => {
    process.env.TRUST_PROXY = '1';
    const { ip, ips } = await resolve();
    expect(ip).toBe('10.0.0.2');
    expect(ips).toEqual(['10.0.0.2']);
  });

  it('with two hops, stops at the real client and never reaches the forged entry', async () => {
    process.env.TRUST_PROXY = '2';
    const { ip, ips } = await resolve();
    expect(ip).toBe('198.51.100.7');
    expect(ips).toEqual(['198.51.100.7', '10.0.0.2']);
  });

  it('treats a boolean-looking value as 0 rather than trusting every header', async () => {
    process.env.TRUST_PROXY = 'true';
    const { ip, ips } = await resolve();
    expect(ip).toMatch(LOOPBACK);
    expect(ips).toEqual([]);
  });
});

describe('apiRateLimiter', () => {
  const saved = {
    max: process.env.API_RATE_LIMIT_MAX,
    nodeEnv: process.env.NODE_ENV,
    trustProxy: process.env.TRUST_PROXY,
  };

  afterEach(() => {
    if (saved.max === undefined) delete process.env.API_RATE_LIMIT_MAX;
    else process.env.API_RATE_LIMIT_MAX = saved.max;
    if (saved.trustProxy === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = saved.trustProxy;
    process.env.NODE_ENV = saved.nodeEnv;
  });

  // The budget is read when the module loads, so each case loads a fresh copy
  // with API_RATE_LIMIT_MAX set the way a deploy would set it.
  async function appWithBudget(max: string): Promise<express.Express> {
    process.env.API_RATE_LIMIT_MAX = max;
    let limiter: RequestHandler | undefined;
    await jest.isolateModulesAsync(async () => {
      ({ apiRateLimiter: limiter } =
        await import('../../../src/middleware/security.middleware'));
    });
    if (!limiter) throw new Error('apiRateLimiter did not load');
    const app = express();
    app.use(limiter);
    app.get('/ping', (_req, res) => {
      res.json({ ok: true });
    });
    return app;
  }

  it('answers 429 once an address has spent its budget', async () => {
    const app = await appWithBudget('2');
    process.env.NODE_ENV = 'development';
    await request(app).get('/ping').expect(200);
    await request(app).get('/ping').expect(200);
    const refused = await request(app).get('/ping').expect(429);
    expect(refused.body.error).toMatch(/Too many requests/);
  });

  it('keys on the connection at the default TRUST_PROXY, so a forged X-Forwarded-For buys no fresh budget', async () => {
    delete process.env.TRUST_PROXY;
    const app = await appWithBudget('2');
    app.set('trust proxy', trustProxyHops());
    process.env.NODE_ENV = 'development';
    // express-rate-limit warns when it sees the header with trust proxy off.
    const warn = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await request(app)
        .get('/ping')
        .set('X-Forwarded-For', '192.0.2.1')
        .expect(200);
      await request(app)
        .get('/ping')
        .set('X-Forwarded-For', '192.0.2.2')
        .expect(200);
      await request(app)
        .get('/ping')
        .set('X-Forwarded-For', '192.0.2.3')
        .expect(429);
    } finally {
      warn.mockRestore();
    }
  });

  it('is skipped under NODE_ENV=test, like the auth limiter', async () => {
    const app = await appWithBudget('1');
    process.env.NODE_ENV = 'test';
    for (let i = 0; i < 3; i += 1) {
      await request(app).get('/ping').expect(200);
    }
  });
});
