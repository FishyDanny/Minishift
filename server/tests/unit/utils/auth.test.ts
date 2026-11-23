process.env.JWT_SECRET = 'test-jwt-secret-for-auth-tests';

import jwt from 'jsonwebtoken';
import { issueAccessToken, verifyAccessToken } from '../../../src/utils/auth';

jest.mock('../../../src/utils/database', () => ({
  pool: {},
  redis: {},
}));

describe('access tokens', () => {
  const profile = { id: 'prof-1', email: 'sam@example.com', role: 'staff' };

  it('accepts a token it issued', () => {
    const { token, jti } = issueAccessToken(profile);
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe(profile.id);
    expect(payload.jti).toBe(jti);
  });

  it('signs with HS256', () => {
    const { token } = issueAccessToken(profile);
    const decoded = jwt.decode(token, { complete: true });
    expect(decoded?.header.alg).toBe('HS256');
  });

  it.each(['HS384', 'HS512'] as const)(
    'refuses a token signed with %s, even with the right secret',
    (algorithm) => {
      const forged = jwt.sign(
        { sub: profile.id, email: profile.email, role: 'admin', jti: 'x' },
        process.env.JWT_SECRET as string,
        { algorithm },
      );
      expect(() => verifyAccessToken(forged)).toThrow();
    },
  );
});
