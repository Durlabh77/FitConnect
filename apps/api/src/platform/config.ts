import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parse } from 'dotenv';
import { z } from 'zod';
import { ConfigurationError, webConfigSchema } from '@fitconnect/shared';

export function apiRoot(): string {
  let folder = dirname(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 5; depth++) {
    try {
      const pkg = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as {
        name?: string;
      };
      if (pkg.name === '@fitconnect/api') return folder;
    } catch {
      /* Keep searching ancestors, never load the repository env inventory. */
    }
    folder = dirname(folder);
  }
  throw new ConfigurationError(['API_ROOT']);
}

export function apiEnvironment(host: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  let local: Record<string, string> = {};
  try {
    local = parse(readFileSync(join(apiRoot(), '.env')));
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error;
  }
  return { ...local, ...host };
}

const databaseUrl = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return (
      ['postgres:', 'postgresql:'].includes(url.protocol) &&
      !!url.hostname &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}, 'Expected a PostgreSQL connection URL');
const origin = webConfigSchema.shape.API_ORIGIN;
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    APP_ENV: z.enum(['local', 'test', 'staging', 'production']).default('local'),
    API_PORT: z.coerce.number().int().min(1024).max(65535).default(4000),
    WEB_ORIGIN: origin,
    CORS_ALLOWED_ORIGINS: z
      .string()
      .transform((value) => value.split(',').map((v) => v.trim()))
      .pipe(z.array(origin).min(1)),
    DATABASE_URL: databaseUrl,
    DIRECT_DATABASE_URL: databaseUrl.optional(),
    TEST_DATABASE_URL: databaseUrl.optional(),
    DB_QUERY_TIMEOUT_MS: z.coerce.number().int().min(100).max(10_000).default(3000),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(2).default(0),
    LOG_LEVEL: z.enum(['silent', 'error', 'warn', 'info', 'debug']).default('info'),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(3_600_000).default(60_000),
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(10_000).default(120),
    ENABLE_LIVE_PROVIDER_CALLS: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    GOOGLE_PLACES_API_KEY: z.string().max(256).default(''),
    GOOGLE_GEOCODING_API_KEY: z.string().max(256).default(''),
    PLACES_TIMEOUT_MS: z.coerce.number().int().min(100).max(8000).default(4000),
    PLACES_REQUESTS_PER_MINUTE: z.coerce.number().int().min(1).max(300).default(30),
  })
  .superRefine((value, context) => {
    if (value.ENABLE_LIVE_PROVIDER_CALLS && !value.GOOGLE_PLACES_API_KEY.trim())
      context.addIssue({
        code: 'custom',
        path: ['GOOGLE_PLACES_API_KEY'],
        message: 'Approved provider credentials required',
      });
    if (!value.CORS_ALLOWED_ORIGINS.includes(value.WEB_ORIGIN))
      context.addIssue({
        code: 'custom',
        path: ['CORS_ALLOWED_ORIGINS'],
        message: 'Must include web origin',
      });
    if (['staging', 'production'].includes(value.APP_ENV)) {
      if (value.NODE_ENV !== 'production')
        context.addIssue({
          code: 'custom',
          path: ['NODE_ENV'],
          message: 'Production runtime required',
        });
      for (const [key, val] of Object.entries({
        WEB_ORIGIN: value.WEB_ORIGIN,
        ...Object.fromEntries(
          value.CORS_ALLOWED_ORIGINS.map((v, i) => [`CORS_ALLOWED_ORIGINS_${i}`, v]),
        ),
      })) {
        if (!val.startsWith('https://'))
          context.addIssue({ code: 'custom', path: [key], message: 'HTTPS required' });
      }
      if (!URL.canParse(value.DATABASE_URL)) return;
      const url = new URL(value.DATABASE_URL);
      if (
        ['localhost', '127.0.0.1', '::1'].includes(url.hostname) ||
        !url.password ||
        /local_only|change_me/i.test(url.password) ||
        url.searchParams.get('sslmode') !== 'verify-full'
      ) {
        context.addIssue({
          code: 'custom',
          path: ['DATABASE_URL'],
          message: 'Nonlocal TLS database required',
        });
      }
    }
  });
export type ApiConfig = z.infer<typeof schema>;

export function parseApiConfig(raw: NodeJS.ProcessEnv): ApiConfig {
  const result = schema.safeParse({
    ...raw,
    APP_ENV: raw.APP_ENV ?? (raw.NODE_ENV === 'production' ? 'production' : 'local'),
  });
  if (!result.success)
    throw new ConfigurationError(result.error.issues.map((i) => String(i.path[0])));
  return result.data;
}

export function assertIsolatedTestDatabase(testUrl: string, developmentUrl?: string): void {
  if (!URL.canParse(testUrl) || (developmentUrl !== undefined && !URL.canParse(developmentUrl)))
    throw new ConfigurationError(['TEST_DATABASE_URL']);
  const test = new URL(testUrl);
  if (
    !test.pathname.endsWith('_test') ||
    !['localhost', '127.0.0.1', '::1'].includes(test.hostname)
  )
    throw new ConfigurationError(['TEST_DATABASE_URL']);
  if (developmentUrl) {
    const development = new URL(developmentUrl);
    if (
      test.hostname === development.hostname &&
      test.port === development.port &&
      test.pathname === development.pathname
    )
      throw new ConfigurationError(['TEST_DATABASE_URL']);
  }
}
