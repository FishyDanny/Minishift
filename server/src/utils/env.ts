/**
 * Boot-time environment validation.
 * Throws a clear, single error listing every missing required variable so the
 * container fails fast with a readable message instead of a cryptic downstream
 * crash. Called once from app.ts on startup.
 */

export interface RequiredEnv {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  PORT: string;
  CORS_ORIGIN: string;
}

const REQUIRED_VARS: ReadonlyArray<keyof RequiredEnv> = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'PORT',
  'CORS_ORIGIN',
];

/**
 * Returns the validated environment, or throws if any required var is missing
 * or (for URL fields) obviously malformed.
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

  const url = env.SUPABASE_URL as string;
  try {
    // eslint-disable-next-line no-new
    new URL(url);
  } catch {
    throw new Error(`SUPABASE_URL is not a valid URL: "${url}"`);
  }

  return {
    SUPABASE_URL: url,
    SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY as string,
    PORT: env.PORT as string,
    CORS_ORIGIN: env.CORS_ORIGIN as string,
  };
}
