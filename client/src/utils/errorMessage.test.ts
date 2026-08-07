import { errorMessageFrom } from './errorMessage';

const FALLBACK = 'Login failed.';

describe('errorMessageFrom', () => {
  it('returns the API error string when the backend answers', () => {
    const err = {
      response: { status: 401, data: { error: 'Invalid email or password' } },
    };
    expect(errorMessageFrom(err, FALLBACK)).toBe('Invalid email or password');
  });

  // The bug this module exists for: Vercel's proxy returns a nested object,
  // which previously reached React as a child and tripped the error boundary.
  it('unwraps a nested {code, message} error object', () => {
    const err = {
      response: {
        status: 500,
        data: { error: { code: 'BAD_GATEWAY', message: 'Upstream refused' } },
      },
    };
    expect(errorMessageFrom(err, FALLBACK)).toBe('Upstream refused');
  });

  it('always returns a string, never an object', () => {
    const err = {
      response: { status: 500, data: { error: { code: 'X', nope: 1 } } },
    };
    const result = errorMessageFrom(err, FALLBACK);
    expect(typeof result).toBe('string');
    expect(result).toBe(FALLBACK);
  });

  describe('unreachable backend', () => {
    it.each([502, 503, 504])(
      'explains a %i without quoting the proxy',
      (status) => {
        const err = {
          response: {
            status,
            data: {
              error: {
                code: 'X',
                message: 'An error occurred with your deployment',
              },
            },
          },
        };
        expect(errorMessageFrom(err, FALLBACK)).toBe(
          'Cannot reach the server. Check your connection and try again.',
        );
      },
    );

    it('treats a request with no response as unreachable', () => {
      expect(errorMessageFrom({ message: 'Network Error' }, FALLBACK)).toBe(
        'Cannot reach the server. Check your connection and try again.',
      );
    });
  });

  it('ignores an HTML error page', () => {
    const err = {
      response: { status: 500, data: '<!doctype html><title>500</title>' },
    };
    expect(errorMessageFrom(err, FALLBACK)).toBe(FALLBACK);
  });

  it('reads FastAPI-style detail from the scheduler', () => {
    const err = {
      response: { status: 422, data: { detail: 'roster is empty' } },
    };
    expect(errorMessageFrom(err, FALLBACK)).toBe('roster is empty');
  });

  it('accepts a plain string body', () => {
    const err = { response: { status: 400, data: 'Too many shifts' } };
    expect(errorMessageFrom(err, FALLBACK)).toBe('Too many shifts');
  });

  it('ignores a blank message', () => {
    const err = { response: { status: 400, data: { error: '   ' } } };
    expect(errorMessageFrom(err, FALLBACK)).toBe(FALLBACK);
  });

  it('falls back for non-object throws', () => {
    expect(errorMessageFrom('boom', FALLBACK)).toBe(FALLBACK);
    expect(errorMessageFrom(null, FALLBACK)).toBe(FALLBACK);
    expect(errorMessageFrom(undefined, FALLBACK)).toBe(FALLBACK);
  });
});
