import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { demoCatalogSchema, demoCompareSchema, demoDetailSchema } from '@fitconnect/shared';
import { createApp } from '../../src/app';
import { parseApiConfig } from '../../src/platform/config';
import { createLogger } from '../../src/platform/logger';
const config = parseApiConfig({
  APP_ENV: 'test',
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://x:x@localhost/fitconnect_test',
  WEB_ORIGIN: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
});
const app = () =>
  createApp(config, { read: async () => ({ fixture: true }) }, createLogger('silent'));
describe('separate demo API adapter', () => {
  it('serves validated explicitly synthetic fixtures and grounded positive filters without database writes', async () => {
    const response = await request(app())
      .get('/api/demo/gyms?q=Bengaluru&amenities=Lockers&price=2500')
      .expect(200);
    const catalog = demoCatalogSchema.parse(response.body);
    expect(catalog.meta.source).toBe('DEMO');
    expect(catalog.meta.distanceAvailable).toBe(false);
    expect(catalog.data).toHaveLength(3);
    expect(
      catalog.data.every(
        (g) =>
          g.verification === 'UNVERIFIED' &&
          g.amenities?.includes('Lockers') &&
          g.monthlyPriceMinor !== null,
      ),
    ).toBe(true);
    expect(response.headers['cache-control']).toBe('no-store');
  });
  it('supports details and unique max-three comparison; rejects missing/invalid IDs and raw coordinates', async () => {
    const server = app();
    expect(
      demoDetailSchema.parse(
        (await request(server).get('/api/demo/gyms/demo-movement-house').expect(200)).body,
      ).data.monthlyPriceMinor,
    ).toBeNull();
    expect(
      demoCompareSchema.parse(
        (
          await request(server)
            .get('/api/demo/gyms/compare?ids=demo-form-lab,demo-everyday-club')
            .expect(200)
        ).body,
      ).data,
    ).toHaveLength(2);
    await request(server).get('/api/demo/gyms/demo-missing').expect(404);
    await request(server).get('/api/demo/gyms/compare?ids=demo-form-lab,demo-missing').expect(404);
    for (const path of [
      '/api/demo/gyms?q=123',
      '/api/demo/gyms?lat=12.123456&lng=77.123456',
      '/api/demo/gyms/compare?ids=demo-form-lab,demo-form-lab',
      '/api/demo/gyms/compare?ids=demo-a,demo-b,demo-c,demo-d',
    ]) {
      const rejected = await request(server).get(path).expect(400);
      expect(rejected.text).not.toContain('12.123456');
    }
  });
  it('does not mount synthetic endpoints in staging/production and never populates live routes', async () => {
    for (const environment of ['staging', 'production'] as const) {
      const server = createApp(
        { ...config, APP_ENV: environment },
        { read: async () => ({ fixture: true }) },
        createLogger('silent'),
      );
      await request(server).get('/api/demo/gyms?q=Bengaluru').expect(404);
      await request(server).get('/api/demo/gyms/demo-form-lab').expect(404);
    }
    await request(app()).get('/api/gyms/search?query=Bengaluru').expect(503);
    expect(() =>
      parseApiConfig({
        ...process.env,
        NODE_ENV: 'production',
        APP_ENV: undefined,
        DATABASE_URL: 'postgresql://x:x@localhost/fitconnect_test',
        WEB_ORIGIN: 'http://localhost:5173',
        CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
      }),
    ).toThrow();
  });
});
