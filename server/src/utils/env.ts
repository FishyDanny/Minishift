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
  // Billing (M1): all-or-nothing. Set every one of these or none of them --
  // see the check in loadRequiredEnv. When STRIPE_SECRET_KEY is unset the
  // subscription gate is bypassed, so local dev, tests and a pre-#76 soft
  // launch all run without a Stripe account. APP_URL is the checkout redirect.
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  STRIPE_SMALL_PRICE_ID: string;
  STRIPE_PRO_PRICE_ID: string;
  APP_URL: string;
}

const BILLING_VARS: ReadonlyArray<keyof RequiredEnv> = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_SMALL_PRICE_ID',
  'STRIPE_PRO_PRICE_ID',
  'APP_URL',
];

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

  // Billing in production: Stripe must be either fully configured or wholly
  // absent. Half-configured is the state that actually hurts -- checkout that
  // 500s, or webhooks that cannot be verified -- so that is what throws.
  //
  // Wholly absent is a supported deployment. Stripe live mode (#76) is gated on
  // a business bank account (the ABN is done), which is paperwork with an
  // external turnaround, and a soft launch to a handful of venues collects no
  // payment. With STRIPE_SECRET_KEY unset, requireActiveSubscription treats
  // every company as active: nobody is paying, so nobody is gated. Refusing to
  // boot instead would mean the product cannot ship until the paperwork clears.
  if (env.NODE_ENV === 'production') {
    const isSet = (name: string): boolean => {
      const value = env[name];
      return value !== undefined && value !== null && value.trim() !== '';
    };
    const billingMissing = BILLING_VARS.filter((name) => !isSet(name));

    if (
      billingMissing.length > 0 &&
      billingMissing.length < BILLING_VARS.length
    ) {
      const list = billingMissing.map((name) => `  - ${name}`).join('\n');
      throw new Error(
        'Stripe is partly configured in production, which is worse than not at all.\n' +
          `Set all of these, or none of them:\n${list}\n` +
          'See .env.example and docs/PRICING.md.',
      );
    }

    if (billingMissing.length === BILLING_VARS.length) {
      // Loud on purpose. This is a revenue-affecting state and it must not be
      // discovered months later from a billing report of zero.
      console.warn(
        '[env] No Stripe configuration found. Billing is DISABLED: every company ' +
          'is treated as having an active subscription and no payment can be ' +
          'collected. Intended for a pre-#76 soft launch only.',
      );
    }
  }

  // Email (#73). An unknown transport name, or Resend chosen without its key
  // and sender, would otherwise surface as the first reset request quietly
  // failing, so both fail here.
  const emailTransport = (env.EMAIL_TRANSPORT ?? '').trim().toLowerCase();
  if (!['', 'log', 'memory', 'resend'].includes(emailTransport)) {
    throw new Error(
      `EMAIL_TRANSPORT=${emailTransport} is not supported. Use "log" (the ` +
        'default, which only logs), "memory" or "resend". See docs/DEPLOY.md §9.',
    );
  }
  if (emailTransport === 'resend') {
    const emailMissing = ['RESEND_API_KEY', 'EMAIL_FROM'].filter(
      (name) => (env[name] ?? '').trim() === '',
    );
    if (emailMissing.length > 0) {
      throw new Error(
        `EMAIL_TRANSPORT=resend needs ${emailMissing.join(' and ')}. ` +
          'See docs/DEPLOY.md §9.',
      );
    }
  }

  // Notification email (#2): anything but "critical" or "off" is a typo.
  const notificationEmail = (env.NOTIFICATION_EMAIL ?? '').trim().toLowerCase();
  if (!['', 'critical', 'off'].includes(notificationEmail)) {
    throw new Error(
      `NOTIFICATION_EMAIL=${notificationEmail} is not supported. Use "critical" (the default) or "off".`,
    );
  }

  // File storage (#86): a typo here would otherwise surface as the first
  // document upload failing.
  const storageDriver = (env.STORAGE_DRIVER ?? '').trim().toLowerCase();
  if (!['', 'local', 's3'].includes(storageDriver)) {
    throw new Error(
      `STORAGE_DRIVER=${storageDriver} is not supported. Use "local" or "s3".`,
    );
  }
  if (storageDriver === 's3' && !env.STORAGE_S3_BUCKET) {
    throw new Error('STORAGE_DRIVER=s3 needs STORAGE_S3_BUCKET.');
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
