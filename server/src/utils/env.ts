/**
 * Boot-time environment validation.
 * Throws a clear, single error listing every missing required variable so the
 * container fails fast with a readable message instead of a cryptic downstream
 * crash. Called once from app.ts on startup.
 */

export interface RequiredEnv {
  DATABASE_URL: string;
  REDIS_URL: string;
  JWT_SECRET: string;
  PORT: string;
  CORS_ORIGIN: string;
  SCHEDULER_URL: string;
  // Billing (M1): required in production, optional in dev. When STRIPE_SECRET_KEY
  // is unset, the subscription gate is bypassed (grandfathered) so local dev and
  // tests run without a Stripe account. APP_URL is needed for checkout redirect URLs.
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  STRIPE_SMALL_PRICE_ID: string;
  STRIPE_PRO_PRICE_ID: string;
  APP_URL: string;
}

const REQUIRED_VARS: ReadonlyArray<keyof RequiredEnv> = [
  'DATABASE_URL',
  'REDIS_URL',
  'JWT_SECRET',
  'PORT',
  'CORS_ORIGIN',
];

/**
 * Returns the validated environment, or throws if any required var is missing.
 */
export function loadRequiredEnv(
  env: NodeJS.ProcessEnv = process.env,
): RequiredEnv {
  const missing = REQUIRED_VARS.filter((name) => {
    const value = env[name];
    return value === undefined || value === null || value.trim() === '';
  });

  if (missing.length > 0) {
    const list = missing.map((name) => `  - ${name}`).join('\n');
    throw new Error(
      `Missing required environment variables:\n${list}\n` +
        'Copy .env.example to .env and fill in the values before starting the server.',
    );
  }

  // In production the billing gate must be live — Stripe is mandatory.
  // In dev/test an unset STRIPE_SECRET_KEY keeps the gate open (grandfathered).
  if (env.NODE_ENV === 'production') {
    const billingMissing = [
      'STRIPE_SECRET_KEY',
      'STRIPE_WEBHOOK_SECRET',
      'STRIPE_SMALL_PRICE_ID',
      'STRIPE_PRO_PRICE_ID',
      'APP_URL',
    ].filter((name) => {
      const value = env[name];
      return value === undefined || value === null || value.trim() === '';
    });
    if (billingMissing.length > 0) {
      const list = billingMissing.map((name) => `  - ${name}`).join('\n');
      throw new Error(
        `Missing required billing environment variables (production):\n${list}\n` +
          'Configure Stripe keys and price IDs before deploying. See .env.example.',
      );
    }
  }

  return {
    DATABASE_URL: env.DATABASE_URL as string,
    REDIS_URL: env.REDIS_URL as string,
    JWT_SECRET: env.JWT_SECRET as string,
    PORT: env.PORT as string,
    CORS_ORIGIN: env.CORS_ORIGIN as string,
    SCHEDULER_URL: env.SCHEDULER_URL || 'http://localhost:3081',
    STRIPE_SECRET_KEY: env.STRIPE_SECRET_KEY ?? '',
    STRIPE_WEBHOOK_SECRET: env.STRIPE_WEBHOOK_SECRET ?? '',
    STRIPE_SMALL_PRICE_ID: env.STRIPE_SMALL_PRICE_ID ?? '',
    STRIPE_PRO_PRICE_ID: env.STRIPE_PRO_PRICE_ID ?? '',
    APP_URL: env.APP_URL ?? 'http://localhost:3000',
  };
}
