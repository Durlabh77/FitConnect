import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { errorResponseSchema, systemStatusSchema } from '@fitconnect/shared';
import { createApp } from '../../src/app';
import { parseApiConfig } from '../../src/platform/config';
import { createLogger } from '../../src/platform/logger';

const config = parseApiConfig({
  NODE_ENV: 'test',
  APP_ENV: 'test',
  WEB_ORIGIN: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://x:x@localhost/fitconnect_test',
});
const logger = createLogger('silent');
describe('read-only API boundary', () => {
  it('keeps liveness independent of failed DB and sends sanitized readiness errors', async () => {
    const app = createApp(
      config,
      {
        read: async () => {
          throw new Error('postgresql://private-password secret-query');
        },
      },
      logger,
    );
    expect((await request(app).get('/health/live')).status).toBe(200);
    for (const path of ['/health/ready', '/api/system/status', '/api/health', '/api/v1/health']) {
      const response = await request(app).get(path);
      expect(response.status).toBe(503);
      expect(errorResponseSchema.parse(response.body).error.code).toBe('DEPENDENCY_UNAVAILABLE');
      expect(response.text).not.toMatch(/private-password|secret-query|stack/);
      expect(response.headers['cache-control']).toBe('no-store');
    }
  });
  it('returns a validated healthy response with a fresh safe request ID', async () => {
    const app = createApp(config, { read: async () => ({ fixture: false }) }, logger);
    const response = await request(app)
      .get('/api/system/status')
      .set('X-Request-Id', 'untrusted-id');
    expect(response.status).toBe(200);
    expect(systemStatusSchema.parse(response.body).data.fixture).toBe('not-seeded');
    expect(response.headers['x-request-id']).toBe(response.body.meta.requestId);
    expect(response.headers['x-request-id']).not.toBe('untrusted-id');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    for (const path of ['/api/health', '/api/v1/health']) {
      const alias = await request(app).get(path);
      expect(alias.status).toBe(200);
      expect(systemStatusSchema.parse(alias.body).data).toMatchObject({
        status: 'ready',
        database: 'reachable',
        fixture: 'not-seeded',
      });
    }
  });
  it('bounds requests with consistent errors and retry metadata before querying the database', async () => {
    let queries = 0;
    const app = createApp(
      { ...config, RATE_LIMIT_MAX: 2 },
      {
        read: async () => {
          queries++;
          return { fixture: true };
        },
      },
      logger,
    );
    await request(app).get('/api/health').expect(200);
    await request(app).get('/api/health').expect(200);
    const limited = await request(app).get('/api/health').expect(429);
    expect(errorResponseSchema.parse(limited.body).error.code).toBe('RATE_LIMITED');
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
    expect(limited.headers.ratelimit).toBeDefined();
    expect(limited.headers['ratelimit-policy']).toBeDefined();
    expect(limited.headers['x-ratelimit-limit']).toBeUndefined();
    expect(queries).toBe(2);
  });
  it('permits only exact configured browser origins, including preflight', async () => {
    const app = createApp(config, { read: async () => ({ fixture: true }) }, logger);
    const allowed = await request(app).get('/api/system/status').set('Origin', config.WEB_ORIGIN);
    expect(allowed.headers['access-control-allow-origin']).toBe(config.WEB_ORIGIN);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    const denied = await request(app)
      .get('/api/system/status')
      .set('Origin', 'https://attacker.example');
    expect(denied.status).toBe(403);
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
    expect(
      (
        await request(app)
          .options('/api/system/status')
          .set('Origin', config.WEB_ORIGIN)
          .set('Access-Control-Request-Method', 'GET')
      ).status,
    ).toBe(204);
  });
  it('rejects query input/malformed JSON/oversized bodies without reflecting them', async () => {
    let logs = '';
    const app = createApp(
      config,
      { read: async () => ({ fixture: true }) },
      createLogger('info', {
        write: (line: string) => {
          logs += line;
        },
      }),
    );
    const query = await request(app).get('/api/system/status?lat=confidential-coordinate');
    expect(query.status).toBe(400);
    const json = await request(app)
      .post('/unknown')
      .set('Content-Type', 'application/json')
      .send('{private-malformed');
    expect(json.status).toBe(400);
    const large = await request(app)
      .post('/unknown')
      .send({ payload: 'private-large'.repeat(2000) });
    expect(large.status).toBe(413);
    expect(logs).not.toMatch(/confidential-coordinate|private-malformed|private-large/);
    expect((await request(app).get('/not-implemented')).status).toBe(404);
  });
});
