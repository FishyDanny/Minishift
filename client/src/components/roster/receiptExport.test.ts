import {
  MAX_EXPORT_DAYS,
  addDaysIso,
  defaultExportRange,
  exportRangeError,
} from './receiptExport';

describe('addDaysIso', () => {
  it('moves a date by whole days across month and year ends', () => {
    expect(addDaysIso('2026-10-05', -7)).toBe('2026-09-28');
    expect(addDaysIso('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDaysIso('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('hands back something that is not a date unchanged', () => {
    expect(addDaysIso('soon', 1)).toBe('soon');
  });
});

describe('defaultExportRange', () => {
  it('covers twelve weeks ending with the week on screen', () => {
    expect(defaultExportRange('2026-10-05')).toEqual({
      from: '2026-07-20',
      to: '2026-10-05',
    });
  });
});

describe('exportRangeError', () => {
  it('accepts a normal range, and the longest allowed one', () => {
    expect(exportRangeError('2026-07-20', '2026-10-05')).toBeNull();
    expect(exportRangeError('2026-10-05', '2026-10-05')).toBeNull();
    expect(
      exportRangeError('2025-10-05', addDaysIso('2025-10-05', MAX_EXPORT_DAYS)),
    ).toBeNull();
  });

  it('asks for both dates when one is missing or not a real date', () => {
    expect(exportRangeError('', '2026-10-05')).toBe('Choose both dates.');
    expect(exportRangeError('2026-02-30', '2026-03-05')).toBe(
      'Choose both dates.',
    );
  });

  it('refuses a range that runs backwards', () => {
    expect(exportRangeError('2026-10-12', '2026-10-05')).toMatch(
      /must not be after/,
    );
  });

  it('refuses more than a year', () => {
    expect(
      exportRangeError(
        '2025-10-05',
        addDaysIso('2025-10-05', MAX_EXPORT_DAYS + 1),
      ),
    ).toMatch(/at most 366 days/);
  });
});
