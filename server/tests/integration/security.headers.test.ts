/**
 * Boots the real `src/app.ts` -- not a hand-assembled stand-in -- so the
 * middleware order in app.ts is what gets asserted. VERCEL suppresses
 * app.listen() and runMigrations(); the database module is mocked because
 * importing the router tree reaches it.
 */
process.env.VERCEL = '1';
process.env.CORS_ORIGIN = 'http://localhost:3000';

import request from 'supertest';
import '../helpers/mockDatabase';
import app from '../../src/app';

describe('security headers', () => {
  it('sets helmet defaults on an API response', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['strict-transport-security']).toContain('max-age=');
    expect(res.headers['content-security-policy']).toContain(
      "default-src 'self'",
    );
    // helmet removes Express's version-advertising header.
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('widens resource policy so the separately-hosted SPA can read responses', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
  });

  it('relaxes CSP only on the docs page, which loads Swagger UI from a CDN', async () => {
    const docs = await request(app).get('/api-docs');
    expect(docs.headers['content-security-policy']).toContain(
      'cdn.jsdelivr.net',
    );

    // The relaxation must not leak onto a route that handles real data.
    const api = await request(app).get('/health');
    expect(api.headers['content-security-policy']).not.toContain(
      'cdn.jsdelivr.net',
    );
  });
});

describe('request correlation (#80)', () => {
  it('stamps every response with a request id', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it('echoes an inbound id so one trace survives the proxy hop', async () => {
    const res = await request(app)
      .get('/health')
      .set('x-request-id', 'trace-from-the-edge');
    expect(res.headers['x-request-id']).toBe('trace-from-the-edge');
  });

  it('gives a fresh id per request', async () => {
    const [a, b] = await Promise.all([
      request(app).get('/health'),
      request(app).get('/health'),
    ]);
    expect(a.headers['x-request-id']).not.toBe(b.headers['x-request-id']);
  });

  it('returns a JSON 404 carrying the request id for an unrouted path', async () => {
    const res = await request(app).get('/definitely-not-a-route');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.success).toBe(false);
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });
});

describe('CORS preflight', () => {
  it('still answers a preflight for a cross-origin write', async () => {
    // helmet is mounted ahead of cors, and enforceSameOrigin deliberately
    // ignores OPTIONS. If either of those changed, every write from the
    // deployed SPA would fail at the preflight and nothing else here
    // would notice.
    const res = await request(app)
      .options('/shifts')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.status).toBeLessThan(400);
    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('exposes x-request-id so client JS can read it', async () => {
    // Without Access-Control-Expose-Headers the browser hides the header from
    // the SPA, and the id could never reach an error message.
    const res = await request(app)
      .options('/shifts')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.headers['access-control-expose-headers']).toContain(
      'x-request-id',
    );
  });
});

describe('same-origin enforcement (CSRF stance)', () => {
  it('refuses a mutation from a foreign origin', async () => {
    const res = await request(app)
      .post('/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ email: 'a@b.c', password: 'x' });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/cross-origin/i);
  });

  it('lets the configured client origin through', async () => {
    const res = await request(app)
      .post('/auth/login')
      .set('Origin', 'http://localhost:3000')
      .send({ email: 'a@b.c', password: 'x' });
    expect(res.status).not.toBe(403);
  });

  it('does not block a request without an Origin, so the Stripe webhook still lands', async () => {
    const res = await request(app).post('/billing/webhook').send({});
    expect(res.status).not.toBe(403);
  });

  it('leaves reads alone', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'https://evil.example');
    expect(res.status).toBe(200);
  });
});
