import {
  DEFAULT_COMPLIANCE_LIMITS,
  type CompanySettings,
} from '../../../shared/types/settings.types';

/**
 * Company settings for suites that mock the database. The compliance check
 * reads a company's own limits and venue timezone, so any suite that reaches
 * it has to stand something in for the settings repository; this keeps that
 * stand-in identical everywhere rather than four slightly different objects.
 */
export const testCompanySettings = (companyId: string): CompanySettings => ({
  companyId,
  companyName: 'Test Company',
  ...DEFAULT_COMPLIANCE_LIMITS,
  timezone: 'Australia/Sydney',
  updatedAt: '2026-01-01T00:00:00.000Z',
});
