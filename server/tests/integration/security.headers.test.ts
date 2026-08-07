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
