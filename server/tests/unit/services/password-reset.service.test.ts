import { FakeRedis } from '../../helpers/fakeRedis';

interface FakeProfile {
  id: string;
  email: string;
  first_name: string;
  is_sample: boolean;
  password_hash: string;
}

const fakeRedis = new FakeRedis();
const profiles: FakeProfile[] = [];

const fakePool = {
  query: jest.fn(async (sql: string, params: unknown[]) => {
    if (sql.includes('FROM profiles WHERE email = $1')) {
      return { rows: profiles.filter((p) => p.email === params[0]) };
    }
    if (sql.startsWith('UPDATE profiles SET password_hash')) {
      const p = profiles.find((x) => x.id === params[1]);
      if (p) p.password_hash = params[0] as string;
      return { rowCount: p ? 1 : 0, rows: [] };
    }
    throw new Error(`unexpected query: ${sql}`);
  }),
};

jest.mock('../../../src/utils/database', () => ({
  pool: fakePool,
  redis: fakeRedis,
}));

process.env.VERCEL = '1';
process.env.CORS_ORIGIN = 'http://localhost:3000';
process.env.APP_URL = 'http://localhost:5200';

import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../../../src/app';
import {
  PasswordResetService,
  INVALID_RESET_LINK,
  hashToken,
} from '../../../src/services/password-reset.service';
import {
  EmailService,
  MemoryTransport,
} from '../../../src/services/email.service';
import { createSession, sessionExists } from '../../../src/utils/auth';
import { PASSWORD_RULE_MESSAGE } from '../../../../shared/types/password';

const outbox = new MemoryTransport();
EmailService.setTransport(outbox);

const NEW_PASSWORD = 'NewHarbour2026';

const reset = () => {
  profiles.length = 0;
  profiles.push(
    {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'pat@harbourside.test',
      first_name: 'Pat',
      is_sample: false,
      password_hash: 'old-hash-pat',
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'kim@harbourside.test',
      first_name: 'Kim',
      is_sample: false,
      password_hash: 'old-hash-kim',
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      email: 'sara.kaur.abcd@sample.minishift.invalid',
      first_name: 'Sara',
      is_sample: true,
      password_hash: 'unusable',
    },
  );
  outbox.clear();
  for (const k of fakeRedis.keys()) void fakeRedis.del(k);
};

beforeEach(reset);

const pat = () => profiles[0];
const kim = () => profiles[1];

describe('PasswordResetService.request', () => {
  it('emails a single-use link and stores only a hash of the token', async () => {
    const token = await PasswordResetService.request('pat@harbourside.test');
    expect(token).toBeTruthy();
    expect(outbox.outbox).toHaveLength(1);
    const mail = outbox.outbox[0];
    expect(mail.kind).toBe('password_reset');
    expect(mail.to).toBe('pat@harbourside.test');
    expect(mail.text).toContain(
      `http://localhost:5200/reset-password?token=${token}`,
    );
    // The raw token appears in no Redis key or value.
    const everything = fakeRedis.keys().join(' ');
    expect(everything).not.toContain(token as string);
    expect(everything).toContain(hashToken(token as string));
  });

  it('does nothing for an unknown address or a sample employee', async () => {
    expect(
      await PasswordResetService.request('nobody@nowhere.test'),
    ).toBeNull();
    expect(
      await PasswordResetService.request(
        'sara.kaur.abcd@sample.minishift.invalid',
      ),
    ).toBeNull();
    expect(await PasswordResetService.request(undefined)).toBeNull();
    expect(outbox.outbox).toHaveLength(0);
    expect(fakeRedis.keys()).toHaveLength(0);
  });

  it('revokes the previous link when asked again', async () => {
    const first = await PasswordResetService.request('pat@harbourside.test');
    const second = await PasswordResetService.request('pat@harbourside.test');
    await expect(
      PasswordResetService.reset(first, NEW_PASSWORD),
    ).rejects.toThrow(INVALID_RESET_LINK);
    await expect(
      PasswordResetService.reset(second, NEW_PASSWORD),
    ).resolves.toMatchObject({ profileId: pat().id });
  });
});

describe('PasswordResetService.reset', () => {
  it('sets the new password and ends every session the person had', async () => {
    await createSession(pat().id, 'jti-phone');
    await createSession(pat().id, 'jti-laptop');
    await createSession(kim().id, 'jti-kim');

    const token = await PasswordResetService.request('pat@harbourside.test');
    const result = await PasswordResetService.reset(token, NEW_PASSWORD);

    expect(result.sessionsEnded).toBe(2);
    expect(await sessionExists('jti-phone')).toBe(false);
    expect(await sessionExists('jti-laptop')).toBe(false);
    // Someone else's session is untouched.
    expect(await sessionExists('jti-kim')).toBe(true);
    expect(await bcrypt.compare(NEW_PASSWORD, pat().password_hash)).toBe(true);
    expect(kim().password_hash).toBe('old-hash-kim');
  });

  it('refuses a reused token', async () => {
    const token = await PasswordResetService.request('pat@harbourside.test');
    await PasswordResetService.reset(token, NEW_PASSWORD);
    await expect(
      PasswordResetService.reset(token, 'AnotherOne2026'),
    ).rejects.toThrow(INVALID_RESET_LINK);
  });

  it('refuses an expired token', async () => {
    const token = await PasswordResetService.request('pat@harbourside.test');
    fakeRedis.advanceSeconds(30 * 60 + 1);
    await expect(
      PasswordResetService.reset(token, NEW_PASSWORD),
    ).rejects.toThrow(INVALID_RESET_LINK);
    expect(pat().password_hash).toBe('old-hash-pat');
  });

  it('only ever changes the password of the person the token was issued to', async () => {
    const kimToken = await PasswordResetService.request('kim@harbourside.test');
    await PasswordResetService.reset(kimToken, NEW_PASSWORD);
    expect(pat().password_hash).toBe('old-hash-pat');
    expect(kim().password_hash).not.toBe('old-hash-kim');
    await expect(
      PasswordResetService.reset('made-up-token', NEW_PASSWORD),
    ).rejects.toThrow(INVALID_RESET_LINK);
  });

  it('rejects a weak password without burning the link', async () => {
    const token = await PasswordResetService.request('pat@harbourside.test');
    await expect(PasswordResetService.reset(token, 'short')).rejects.toThrow(
      PASSWORD_RULE_MESSAGE,
    );
    await expect(
      PasswordResetService.reset(token, NEW_PASSWORD),
    ).resolves.toMatchObject({ profileId: pat().id });
  });
});

describe('reset routes', () => {
  const origin = { Origin: 'http://localhost:3000' };

  it('answers forgot-password identically for known and unknown addresses', async () => {
    const known = await request(app)
      .post('/api/auth/forgot-password')
      .set(origin)
      .send({ email: 'pat@harbourside.test' });
    const unknown = await request(app)
      .post('/api/auth/forgot-password')
      .set(origin)
      .send({ email: 'nobody@nowhere.test' });
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
    expect(outbox.outbox).toHaveLength(1);
  });

  it('returns 400 with a plain message for a bad token', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .set(origin)
      .send({ token: 'nope', password: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(INVALID_RESET_LINK);
  });

  it('resets through the route with a real token', async () => {
    const token = await PasswordResetService.request('kim@harbourside.test');
    const res = await request(app)
      .post('/api/auth/reset-password')
      .set(origin)
      .send({ token, password: NEW_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
