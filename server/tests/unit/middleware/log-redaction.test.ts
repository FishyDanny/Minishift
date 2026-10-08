import express from 'express';
import request from 'supertest';
import { redactUrl } from '../../../src/utils/redact';
import { serialiseRequest } from '../../../src/middleware/logging.middleware';
import { errorHandler } from '../../../src/middleware/error.middleware';
import { logger } from '../../../src/utils/logger';
import { generateFeedToken } from '../../../src/utils/feed-token';

describe('redactUrl', () => {
  const token = generateFeedToken();

  it('hides a calendar feed token, with or without the api prefix', () => {
    expect(redactUrl(`/calendar/${token}.ics`)).toBe(
      '/calendar/[redacted].ics',
    );
    expect(redactUrl(`/api/calendar/${token}.ics`)).toBe(
      '/api/calendar/[redacted].ics',
    );
  });

  it('hides it when a query string follows', () => {
    expect(redactUrl(`/api/calendar/${token}.ics?refresh=1`)).toBe(
      '/api/calendar/[redacted].ics?refresh=1',
    );
  });

  it('hides it wherever it appears in the string', () => {
    const line = `GET /calendar/${token}.ics then /calendar/${token}.ics`;
    expect(redactUrl(line)).not.toContain(token);
  });

  it('leaves every other URL alone', () => {
    for (const url of [
      '/api/calendar/feed',
      '/api/shifts/my-shifts?from=2026-10-05',
      '/calendar/short.ics',
      '/api/roster-week/receipts/export?from=2026-10-05',
    ]) {
      expect(redactUrl(url)).toBe(url);
    }
  });
});

describe('request logging', () => {
  it('serialises a request with the feed token redacted', () => {
    const token = generateFeedToken();
    expect(
      serialiseRequest({
        id: 'req-1',
        method: 'GET',
        url: `/api/calendar/${token}.ics`,
        remoteAddress: '203.0.113.9',
      }),
    ).toEqual({
      id: 'req-1',
      method: 'GET',
      url: '/api/calendar/[redacted].ics',
      remoteAddress: '203.0.113.9',
    });
  });

  it('logs a failed request without the token too', async () => {
    const token = generateFeedToken();
    const errorLog = jest.spyOn(logger, 'error').mockImplementation(() => {});
    const app = express();
    app.get('/calendar/:token.ics', () => {
      throw new Error('boom');
    });
    app.use(errorHandler);

    const res = await request(app).get(`/calendar/${token}.ics`);
    expect(res.status).toBe(500);

    const logged = JSON.stringify(errorLog.mock.calls);
    errorLog.mockRestore();
    expect(logged).toContain('/calendar/[redacted].ics');
    expect(logged).not.toContain(token);
  });
});
