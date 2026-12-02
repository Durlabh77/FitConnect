import { describe, expect, it } from 'vitest';
import { parseApiConfig, assertIsolatedTestDatabase } from '../../src/platform/config';

const base = {
  APP_ENV: 'test',
  NODE_ENV: 'test',
  WEB_ORIGIN: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://local:local@localhost:5432/fitconnect_test',
};
describe('API environment validation', () => {
  it('sets bounded rate limits and rejects unsafe window/limit configuration', () => {
    expect(parseApiConfig(base)).toMatchObject({
      RATE_LIMIT_WINDOW_MS: 60000,
      RATE_LIMIT_MAX: 120,
    });
    expect(() => parseApiConfig({ ...base, RATE_LIMIT_MAX: '0' })).toThrow('RATE_LIMIT_MAX');
    expect(() => parseApiConfig({ ...base, RATE_LIMIT_WINDOW_MS: '999' })).toThrow(
      'RATE_LIMIT_WINDOW_MS',
    );
  });
  it('does not require inactive provider secrets and ignores unrelated configuration', () => {
    expect(
      parseApiConfig({ ...base, GOOGLE_PLACES_API_KEY: '', PASSWORD: 'not-exposed' }).API_PORT,
    ).toBe(4000);
    expect(parseApiConfig(base)).not.toHaveProperty('PASSWORD');
  });
  it('reports only invalid key names, not the secret URL or value', () => {
    expect(() =>
      parseApiConfig({ ...base, DATABASE_URL: 'private-credential', API_PORT: '0' }),
    ).toThrow('API_PORT, DATABASE_URL');
    try {
      parseApiConfig({ ...base, DATABASE_URL: 'private-credential' });
    } catch (error) {
      expect(String(error)).not.toContain('private-credential');
    }
  });
  it('rejects unsafe production, wildcard CORS and leaked credentials in origins', () => {
    expect(() =>
      parseApiConfig({ ...base, APP_ENV: 'production', NODE_ENV: 'production' }),
    ).toThrow('DATABASE_URL');
    expect(() => parseApiConfig({ ...base, CORS_ALLOWED_ORIGINS: '*' })).toThrow();
    expect(() =>
      parseApiConfig({ ...base, WEB_ORIGIN: 'https://user:secret@example.com' }),
    ).toThrow();
    expect(() =>
      parseApiConfig({ ...base, APP_ENV: 'production', DATABASE_URL: 'private-invalid-url' }),
    ).toThrow('DATABASE_URL');
  });
  it('refuses nonlocal, non-test and shared database targets before integration work', () => {
    expect(() => assertIsolatedTestDatabase('private-invalid-url')).toThrow('TEST_DATABASE_URL');
    expect(() =>
      assertIsolatedTestDatabase('postgresql://x:x@db.example.com/fitconnect_test'),
    ).toThrow('TEST_DATABASE_URL');
    expect(() => assertIsolatedTestDatabase('postgresql://x:x@localhost/fitconnect_local')).toThrow(
      'TEST_DATABASE_URL',
    );
    expect(() => assertIsolatedTestDatabase(base.DATABASE_URL, base.DATABASE_URL)).toThrow(
      'TEST_DATABASE_URL',
    );
    expect(() =>
      assertIsolatedTestDatabase(
        base.DATABASE_URL,
        'postgresql://x:x@localhost:5432/fitconnect_local',
      ),
    ).not.toThrow();
  });
});
