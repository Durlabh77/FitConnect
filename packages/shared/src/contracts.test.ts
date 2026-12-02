import { describe, expect, it } from 'vitest';
import {
  ConfigurationError,
  errorResponseSchema,
  parseWebConfig,
  systemStatusSchema,
  requestLogMetadata,
  parseAppEnvironment,
  diagnosticsAllowed,
} from './index';

describe('public contracts', () => {
  it('limits diagnostics to explicit local/test environments', () => {
    for (const environment of ['local', 'test', 'staging', 'production']) {
      expect(diagnosticsAllowed(parseAppEnvironment(environment))).toBe(
        ['local', 'test'].includes(environment),
      );
    }
    expect(() => parseAppEnvironment('private-invalid')).toThrow('APP_ENV');
    expect(() => parseAppEnvironment('private-invalid')).not.toThrow('private-invalid');
  });
  it('does not log arbitrary paths, queries or unexpected HTTP methods', () => {
    expect(
      requestLogMetadata('PRIVATE-METHOD', '/private-token?lat=private-coordinate', 404, 1.6),
    ).toEqual({ method: 'OTHER', route: 'unmatched', statusCode: 404, durationMs: 2 });
    expect(requestLogMetadata('GET', '/assets/private-file.js', 200, 1).route).toBe('assets');
  });
  it('rejects response leakage and malformed readiness', () => {
    expect(
      systemStatusSchema.safeParse({ data: { status: 'ready', database: 'offline' } }).success,
    ).toBe(false);
    expect(
      errorResponseSchema.safeParse({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Safe',
          requestId: crypto.randomUUID(),
          stack: 'secret',
        },
      }).success,
    ).toBe(false);
  });
  it('selects only public web config, ignoring server credentials', () => {
    expect(
      parseWebConfig({
        API_ORIGIN: 'http://localhost:4000',
        PUBLIC_SITE_URL: 'http://localhost:5173',
        DATABASE_URL: 'private',
      }),
    ).toEqual({ API_ORIGIN: 'http://localhost:4000', PUBLIC_SITE_URL: 'http://localhost:5173' });
  });
  it('reports invalid key names without values and rejects credential-bearing origins', () => {
    expect(() =>
      parseWebConfig({
        API_ORIGIN: 'https://user:private@example.com',
        PUBLIC_SITE_URL: 'bad-secret',
      }),
    ).toThrow(ConfigurationError);
    try {
      parseWebConfig({ API_ORIGIN: 'bad-secret', PUBLIC_SITE_URL: '' });
    } catch (error) {
      expect(String(error)).not.toContain('bad-secret');
      expect(String(error)).toContain('API_ORIGIN');
    }
  });
});
