/**
 * @interface ComplianceResult
 * @property {boolean} compliant - true if adding the shift is compliant
 * @property {string[]} error - array containing compliance laws that have been broken
 */
 export type ComplianceResult = {
  compliant: boolean;
  warnings: string[];
};