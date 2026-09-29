/**
 * The password rule, shared by register (server), password reset (server and
 * client) so the three cannot drift apart. The register check in
 * auth.service.ts predates this module and states the same rule.
 */
export const PASSWORD_RULE_MESSAGE =
  'Password must be at least 8 characters long and include uppercase, lowercase, and a number.';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export function isStrongPassword(password: unknown): password is string {
  return typeof password === 'string' && PASSWORD_PATTERN.test(password);
}

/** How long a password reset link works, in minutes. */
export const PASSWORD_RESET_TTL_MINUTES = 30;
