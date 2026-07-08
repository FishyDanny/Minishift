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

  return {
    DATABASE_URL: env.DATABASE_URL as string,
    REDIS_URL: env.REDIS_URL as string,
    JWT_SECRET: env.JWT_SECRET as string,
    PORT: env.PORT as string,
    CORS_ORIGIN: env.CORS_ORIGIN as string,
  };
}