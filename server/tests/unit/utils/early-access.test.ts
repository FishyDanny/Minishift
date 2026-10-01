import { isEarlyAccess } from '../../../src/utils/early-access';

describe('isEarlyAccess (EARLY_ACCESS)', () => {
  it('is on when EARLY_ACCESS is unset, so production keeps its behaviour', () => {
    expect(isEarlyAccess({})).toBe(true);
    expect(isEarlyAccess({ EARLY_ACCESS: '' })).toBe(true);
  });

  it('is off only when EARLY_ACCESS is set to false', () => {
    expect(isEarlyAccess({ EARLY_ACCESS: 'false' })).toBe(false);
    expect(isEarlyAccess({ EARLY_ACCESS: 'true' })).toBe(true);
  });

  it('does not read the client build variable', () => {
    expect(isEarlyAccess({ REACT_APP_EARLY_ACCESS: 'false' })).toBe(true);
  });

  it('reads process.env on every call', () => {
    const saved = process.env.EARLY_ACCESS;
    try {
      process.env.EARLY_ACCESS = 'false';
      expect(isEarlyAccess()).toBe(false);
      delete process.env.EARLY_ACCESS;
      expect(isEarlyAccess()).toBe(true);
    } finally {
      if (saved === undefined) delete process.env.EARLY_ACCESS;
      else process.env.EARLY_ACCESS = saved;
    }
  });
});
