import request from 'supertest';
import express from 'express';
import {
  asyncHandler,
  errorHandler,
  notFoundHandler,
} from '../../src/middleware/error.middleware';
import { badRequest, notFound } from '../../src/utils/errors';
import { REQUEST_ID_HEADER } from '../../../shared/types/error.types';

/**
 * The behaviour #80 exists for: on Express 4 an async handler that rejects
 * reaches no error middleware of its own accord -- the request hangs and
 * nothing is logged. These assert the wiring, in both environments, because
 * the production branch is the one that decides what a customer sees.
 */

function buildApp(): express.Express {
  const app = express();
  app.use(express.json());

  // Assign an id the way logging.middleware does, without pulling pino into
  // the test -- the logger is disabled under NODE_ENV=test anyway.
  app.use((req, res, next) => {
    (req as express.Request & { id?: string }).id = 'req-under-test';
    res.setHeader(REQUEST_ID_HEADER, 'req-under-test');
    next();
  });

  app.get(
    '/async-throw',
    asyncHandler(async () => {
      throw new Error('the database connection dropped, table users_secret');
    }),
  );

  app.get(
    '/async-app-error',
    asyncHandler(async () => {
      throw badRequest('Daily maximum must be a number', { field: 'maxDaily' });
    }),
  );

  app.get(
    '/async-not-found',
    asyncHandler(async () => {
      throw notFound('No such roster');
    }),
  );

  app.get(
    '/sync-throw',
    asyncHandler(async () => {
      throw badRequest('nope');
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe('central error handler', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it('answers an unhandled async throw instead of hanging', async () => {
    const res = await request(buildApp()).get('/async-throw');
    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.requestId).toBe('req-under-test');
  });

  it('never puts a stack trace in the body', async () => {
    const res = await request(buildApp()).get('/async-throw');
    expect(JSON.stringify(res.body)).not.toMatch(/at .*error\.handling/);
    expect(res.body.stack).toBeUndefined();
  });

  it('withholds an unplanned error message in production', async () => {
    process.env.NODE_ENV = 'production';
    const res = await request(buildApp()).get('/async-throw');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Internal server error');
    // The internals that leaked before are the point of the issue.
    expect(res.body.error).not.toMatch(/users_secret/);
  });

  it('shows the message outside production, where it is the whole point', async () => {
    process.env.NODE_ENV = 'development';
    const res = await request(buildApp()).get('/async-throw');
    expect(res.body.error).toMatch(/database connection dropped/);
  });

  it('keeps a deliberately raised 4xx message and status, even in production', async () => {
    process.env.NODE_ENV = 'production';
    const res = await request(buildApp()).get('/async-app-error');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Daily maximum must be a number');
    expect(res.body.details).toEqual({ field: 'maxDaily' });
  });

  it('maps AppError status codes', async () => {
    const res = await request(buildApp()).get('/async-not-found');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('No such roster');
  });

  it('returns a JSON 404 for an unrouted path rather than Express HTML', async () => {
    const res = await request(buildApp()).get('/no-such-route');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.error).toMatch(/Cannot GET \/no-such-route/);
    expect(res.body.requestId).toBe('req-under-test');
  });

  it('falls back to a placeholder id when nothing assigned one', async () => {
    const bare = express();
    bare.get(
      '/boom',
      asyncHandler(async () => {
        throw new Error('x');
      }),
    );
    bare.use(errorHandler);
    const res = await request(bare).get('/boom');
    expect(res.body.requestId).toBe('unknown');
  });
});
