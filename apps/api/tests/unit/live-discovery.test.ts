import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  placesResponseSchema,
  locationsResponseSchema,
  placeResponseSchema,
  placeComparisonResponseSchema,
} from '@fitconnect/shared';
import { createApp } from '../../src/app';
import { parseApiConfig } from '../../src/platform/config';
import { createLogger } from '../../src/platform/logger';
import { GooglePlacesProvider } from '../../src/modules/gym-discovery/providers/google-places.provider';
import { GymDiscoveryService } from '../../src/modules/gym-discovery/service';
import { InflightRequests } from '../../src/modules/gym-discovery/inflight';
import { fixtureGoogleFetch } from '../fixtures/google-http';
const config = parseApiConfig({
  APP_ENV: 'test',
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://x:x@localhost/fitconnect_test',
  WEB_ORIGIN: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
});
const provider = () =>
  new GooglePlacesProvider({
    placesKey: 'offline-test',
    geocodingKey: 'offline-test',
    fetcher: fixtureGoogleFetch(),
    timeoutMs: 400,
    perMinute: 300,
    test: true,
  });
const app = () =>
  createApp(config, { read: async () => ({ fixture: true }) }, createLogger('silent'), provider());
describe('real-discovery HTTP contracts with synthetic transport', () => {
  it('supports location, nearby, text, detail, photo and comparison through the real adapter', async () => {
    const server = app();
    expect(
      locationsResponseSchema.parse(
        (await request(server).get('/api/locations/resolve?q=Rewari').expect(200)).body,
      ).data,
    ).toHaveLength(1);
    const nearby = await request(server)
      .get('/api/gyms/nearby?lat=28.19&lng=76.61&radius=2000')
      .expect(200);
    expect(placesResponseSchema.parse(nearby.body).data).toHaveLength(4);
    expect(nearby.headers['cache-control']).toBe('no-store');
    const text = placesResponseSchema.parse(
      (await request(server).get('/api/gyms/search?query=Rewari').expect(200)).body,
    );
    expect(text.meta.nextPageToken).toBe('fixture-next-page');
    expect(
      placeResponseSchema.parse(
        (await request(server).get('/api/gyms/place/fixture-north').expect(200)).body,
      ).data.partner,
    ).toBeNull();
    const compared = placeComparisonResponseSchema.parse(
      (
        await request(server)
          .get('/api/gyms/compare?ids=g:fixture-north,g:missing-fixture')
          .expect(200)
      ).body,
    );
    expect(compared.data[1]?.unavailable).toBe(true);
    await request(server)
      .get('/api/gyms/place/fixture-north/photo?name=places/fixture-north/photos/test-photo')
      .expect(200);
  });
  it('rejects invalid parameters, inappropriate pagination and missing place', async () => {
    const server = app();
    for (const path of [
      '/api/gyms/nearby?lat=91&lng=0',
      '/api/gyms/nearby?lat=1&lng=1&radius=50001',
      '/api/gyms/nearby?lat=1&lng=1&pageToken=unsupported',
      '/api/gyms/search?query=Rewari&lat=1',
      '/api/locations/resolve?q=123',
      '/api/gyms/compare?ids=a,b,c,d',
      '/api/gyms/compare?ids=fixture-north,fixture-north',
    ])
      await request(server).get(path).expect(400);
    await request(server).get('/api/gyms/place/missing-place').expect(404);
  });
  it('returns typed configuration, empty, quota and network failures instead of demo fallback', async () => {
    const disabled = createApp(
      config,
      { read: async () => ({ fixture: true }) },
      createLogger('silent'),
    );
    expect(
      (await request(disabled).get('/api/gyms/search?query=Rewari').expect(503)).body.error.code,
    ).toBe('PROVIDER_NOT_CONFIGURED');
    const server = app();
    expect(
      (await request(server).get('/api/gyms/search?query=empty').expect(200)).body.data,
    ).toEqual([]);
    const quota = await request(server).get('/api/gyms/search?query=quota').expect(429);
    expect(quota.headers['retry-after']).toBe('1');
    expect(quota.body.error.code).toBe('PROVIDER_QUOTA_EXCEEDED');
    expect(quota.text).not.toContain('private quota');
    const failure = await request(app()).get('/api/gyms/search?query=offline').expect(503);
    expect(failure.text).not.toContain('private error');
  });
  it('limits logical request floods before upstream access', async () => {
    const server = app();
    for (let index = 0; index < 30; index++)
      await request(server).get('/api/gyms/place/fixture-north').expect(200);
    const limited = await request(server).get('/api/gyms/place/fixture-north').expect(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
  });
  it('merges only validated published independent partner fields and deduplicates IDs', async () => {
    const service = new GymDiscoveryService(config, provider(), {
      publishedByPlaceIds: async () =>
        new Map([
          [
            'fixture-north',
            {
              id: crypto.randomUUID(),
              name: 'Independent submitted name',
              published: true,
              ownershipVerified: true,
              confirmedAt: new Date().toISOString(),
              monthlyPriceMinor: 220000,
              amenities: ['Independent amenity'],
              equipment: null,
            },
          ],
        ]),
    });
    const result = await service.nearby({ lat: 28.19, lng: 76.61 }, 5000);
    expect(result.gyms[0]?.name).toBe('North Gym — HTTP TEST');
    expect(result.gyms[0]?.partner?.name).toBe('Independent submitted name');
    expect(result.gyms[1]?.partner).toBeNull();
  });
  it('coalesces only active identical requests and lets other callers survive one cancellation', async () => {
    const inflight = new InflightRequests();
    let calls = 0,
      release!: (value: number) => void;
    const work = () => {
      calls++;
      return new Promise<number>((resolve) => {
        release = resolve;
      });
    };
    const canceled = new AbortController(),
      first = inflight.run(['same'], work, canceled.signal),
      second = inflight.run(['same'], work);
    await Promise.resolve();
    canceled.abort();
    await expect(first).rejects.toMatchObject({ status: 499 });
    release(7);
    await expect(second).resolves.toBe(7);
    expect(calls).toBe(1);
    expect(await inflight.run(['same'], async () => 9)).toBe(9);
  });
  it('returns a typed HTTP timeout and never logs search coordinates, keys or provider messages', async () => {
    const logs: string[] = [];
    const logger = createLogger('info', {
      write: (chunk: string) => {
        logs.push(chunk);
      },
    });
    const slow = new GooglePlacesProvider({
      placesKey: 'secret-key-for-test',
      geocodingKey: 'secret-key-for-test',
      test: true,
      timeoutMs: 25,
      perMinute: 30,
      fetcher: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => reject(new Error('private upstream text')),
            { once: true },
          );
        }),
    });
    const server = createApp(config, { read: async () => ({ fixture: true }) }, logger, slow);
    const result = await request(server)
      .get('/api/gyms/nearby?lat=28.123456&lng=76.654321&radius=5000')
      .expect(504);
    expect(result.body.error.code).toBe('PROVIDER_TIMEOUT');
    expect(logs.join(' ') + result.text).not.toMatch(
      /28\.123456|76\.654321|secret-key-for-test|private upstream text/,
    );
  });
  it('deduplicates provider identities and rejects unverified partner enrichment', async () => {
    const base = provider();
    const sample = await base.nearby({ lat: 28, lng: 76 }, 5000);
    const service = new GymDiscoveryService(
      config,
      {
        source: 'TEST',
        resolve: base.resolve.bind(base),
        nearby: async () => ({ ...sample, gyms: [...sample.gyms, sample.gyms[0]!] }),
        text: base.text.bind(base),
        details: base.details.bind(base),
        photo: base.photo.bind(base),
      },
      {
        publishedByPlaceIds: async () =>
          new Map([
            [
              'fixture-north',
              { id: crypto.randomUUID(), published: true, ownershipVerified: false },
            ],
          ]),
      },
    );
    const result = await service.nearby({ lat: 28, lng: 76 }, 5000);
    expect(result.gyms).toHaveLength(4);
    expect(result.gyms.every((g) => g.partner === null)).toBe(true);
  });
});
