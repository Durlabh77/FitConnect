import { z } from 'zod';
export * from './discovery.js';
export * from './places.js';

export const requestIdSchema = z.uuid();
export const errorCodeSchema = z.enum([
  'INVALID_REQUEST',
  'NOT_FOUND',
  'ORIGIN_DENIED',
  'INTERNAL_ERROR',
  'DEPENDENCY_UNAVAILABLE',
  'RATE_LIMITED',
  'PROVIDER_NOT_CONFIGURED',
  'PROVIDER_AUTH_FAILED',
  'PROVIDER_QUOTA_EXCEEDED',
  'PROVIDER_UNAVAILABLE',
  'PROVIDER_TIMEOUT',
  'PROVIDER_INVALID_RESPONSE',
]);
export const errorResponseSchema = z
  .object({
    error: z
      .object({
        code: errorCodeSchema,
        message: z.string().min(1),
        requestId: requestIdSchema,
      })
      .strict(),
  })
  .strict();
export const systemStatusSchema = z
  .object({
    data: z
      .object({
        status: z.literal('ready'),
        database: z.literal('reachable'),
        fixture: z.enum(['available', 'not-seeded']),
        checkedAt: z.iso.datetime(),
      })
      .strict(),
    meta: z.object({ requestId: requestIdSchema }).strict(),
  })
  .strict();
export type ErrorCode = z.infer<typeof errorCodeSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type SystemStatus = z.infer<typeof systemStatusSchema>;
export const systemViewSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ready'), response: systemStatusSchema }).strict(),
  z.object({ kind: z.literal('unavailable'), code: z.literal('DEPENDENCY_UNAVAILABLE') }).strict(),
]);
export type SystemView = z.infer<typeof systemViewSchema>;

/** Allowlisted access metadata: never retain arbitrary URLs, queries or user content. */
export function requestLogMetadata(
  method: string,
  path: string,
  statusCode: number,
  durationMs: number,
) {
  return {
    method: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].includes(method)
      ? method
      : 'OTHER',
    route: [
      '/',
      '/dev/diagnostics',
      '/resources/system-status',
      '/gyms',
      '/trainers',
      '/dietitians',
      '/login',
      '/register',
    ].includes(path)
      ? path
      : path.startsWith('/assets/')
        ? 'assets'
        : 'unmatched',
    statusCode,
    durationMs: Math.max(0, Math.round(durationMs)),
  };
}

function isHttpOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}
export const webConfigSchema = z.object({
  API_ORIGIN: z.string().refine(isHttpOrigin, 'Expected an HTTP origin'),
  PUBLIC_SITE_URL: z.string().refine(isHttpOrigin, 'Expected an HTTP origin'),
});
export type WebConfig = z.infer<typeof webConfigSchema>;
export const appEnvironmentSchema = z.enum(['local', 'test', 'staging', 'production']);
export type AppEnvironment = z.infer<typeof appEnvironmentSchema>;

export function parseAppEnvironment(value: unknown): AppEnvironment {
  const result = appEnvironmentSchema.safeParse(value);
  if (!result.success) throw new ConfigurationError(['APP_ENV']);
  return result.data;
}

export function diagnosticsAllowed(environment: AppEnvironment): boolean {
  return environment === 'local' || environment === 'test';
}

export class ConfigurationError extends Error {
  constructor(readonly keys: string[]) {
    super(`Invalid configuration keys: ${[...new Set(keys)].sort().join(', ')}`);
    this.name = 'ConfigurationError';
  }
}

export function parseWebConfig(env: Record<string, unknown>): WebConfig {
  const result = webConfigSchema.safeParse({
    API_ORIGIN: env.API_ORIGIN,
    PUBLIC_SITE_URL: env.PUBLIC_SITE_URL,
  });
  if (!result.success)
    throw new ConfigurationError(result.error.issues.map((i) => String(i.path[0])));
  return result.data;
}
