import { describe, expect, it, vi } from 'vitest';
import { distanceMeters, pointSchema, liveRadiusSchema } from '@fitconnect/shared';
import {
  GooglePlacesProvider,
  NEARBY_MASK,
  TEXT_MASK,
  DETAIL_MASK,
} from '../../src/modules/gym-discovery/providers/google-places.provider';
import { ProviderHttp } from '../../src/modules/gym-discovery/providers/http';
import { fixtureGoogleFetch } from '../fixtures/google-http';

const options = {
  placesKey: 'offline-test-key',
  geocodingKey: 'offline-geocode-key',
  timeoutMs: 500,
  perMinute: 100,
  test: true,
};
describe('documented Google HTTP adapter, offline only', () => {
  it('uses Nearby circle/type fields with an explicit card mask and no pagination fiction', async () => {
    const fetcher = vi.fn(fixtureGoogleFetch()),
      provider = new GooglePlacesProvider({ ...options, fetcher });
    const result = await provider.nearby({ lat: 28.19, lng: 76.61 }, 5000);
    expect(String(fetcher.mock.calls[0]?.[0])).toBe(
      'https://places.googleapis.com/v1/places:searchNearby',
    );
    const init = fetcher.mock.calls[0]?.[1];
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      'X-Goog-FieldMask': NEARBY_MASK,
      'X-Goog-Api-Key': 'offline-test-key',
    });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      includedTypes: ['gym', 'fitness_center'],
      maxResultCount: 20,
      locationRestriction: {
        circle: { center: { latitude: 28.19, longitude: 76.61 }, radius: 5000 },
      },
    });
    expect(NEARBY_MASK).not.toContain('*');
    expect(NEARBY_MASK).not.toMatch(/price|reviews/);
    expect(result.nextPageToken).toBeNull();
    expect(result.gyms).toHaveLength(4);
    expect(result.gyms[0]).toMatchObject({ source: 'TEST', partner: null, openNow: true });
    expect(result.gyms[0]?.distanceMeters).toBeGreaterThan(0);
    expect(result.gyms[2]).toMatchObject({
      rating: null,
      reviewCount: null,
      address: null,
      hours: null,
      phone: null,
      website: null,
    });
  });
  it('uses Text Search pageSize/token with stable search parameters and lightweight versus detail masks', async () => {
    const fetcher = vi.fn(fixtureGoogleFetch()),
      provider = new GooglePlacesProvider({ ...options, fetcher });
    const first = await provider.text('Rewari', undefined, 5000, undefined);
    const second = await provider.text('Rewari', undefined, 5000, first.nextPageToken!);
    const one = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body)),
      two = JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body));
    expect(one).toMatchObject({
      textQuery: 'gyms Rewari',
      includedType: 'gym',
      strictTypeFiltering: true,
      pageSize: 20,
    });
    expect(two).toEqual({ ...one, pageToken: 'fixture-next-page' });
    expect(fetcher.mock.calls[0]?.[1]?.headers).toMatchObject({ 'X-Goog-FieldMask': TEXT_MASK });
    expect(second.gyms).toHaveLength(2);
    const detail = await provider.details('fixture-north');
    expect(fetcher.mock.calls[2]?.[1]?.headers).toMatchObject({ 'X-Goog-FieldMask': DETAIL_MASK });
    expect(detail.hours).toHaveLength(1);
    expect(detail.photos[0]?.authors[0]?.name).toBe('Synthetic test author');
    await expect(provider.photo('fixture-north', 'places/wrong/photos/test')).rejects.toMatchObject(
      { code: 'INVALID_REQUEST' },
    );
    expect(await provider.photo('fixture-north', 'places/fixture-north/photos/test-photo')).toMatch(
      /^https:\/\/lh3.googleusercontent.com\//,
    );
  });
  it('resolves India candidates without guessing, retains ambiguity and empty responses', async () => {
    const fetcher = vi.fn(fixtureGoogleFetch()),
      provider = new GooglePlacesProvider({ ...options, fetcher });
    expect(await provider.resolve('ambiguous locality')).toHaveLength(2);
    expect(await provider.resolve('empty city')).toEqual([]);
    const request = new URL(String(fetcher.mock.calls[0]?.[0]));
    expect(request.searchParams.get('components')).toBe('country:IN');
    expect(request.searchParams.get('key')).toBe('offline-geocode-key');
  });
  it('rejects malformed payloads and maps provider auth/quota/missing data without raw messages', async () => {
    for (const [status, code] of [
      [403, 'PROVIDER_AUTH_FAILED'],
      [429, 'PROVIDER_QUOTA_EXCEEDED'],
      [404, 'NOT_FOUND'],
      [400, 'INVALID_REQUEST'],
    ] as const) {
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(Response.json({ private: 'private-provider-key' }, { status }));
      const provider = new GooglePlacesProvider({ ...options, fetcher });
      await expect(provider.details('fixture-north')).rejects.toMatchObject({ code });
      expect(fetcher).toHaveBeenCalledTimes(1);
    }
    const provider = new GooglePlacesProvider({
      ...options,
      fetcher: async () =>
        Response.json({ id: 'fixture-north', types: ['gym'], rating: 'invented' }),
    });
    await expect(provider.details('fixture-north')).rejects.toMatchObject({
      code: 'PROVIDER_INVALID_RESPONSE',
    });
  });
  it('bounds transient retry, circuit budget, quota and actual timeout without paid HTTP calls', async () => {
    const transient = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValue(Response.json({ id: 'fixture-north', types: ['gym'] }));
    await new GooglePlacesProvider({ ...options, fetcher: transient }).details('fixture-north');
    expect(transient).toHaveBeenCalledTimes(2);
    const slow: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) =>
        init?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Canceled', 'AbortError')),
          { once: true },
        ),
      );
    await expect(
      new GooglePlacesProvider({ ...options, timeoutMs: 30, fetcher: slow }).details(
        'fixture-north',
      ),
    ).rejects.toMatchObject({ code: 'PROVIDER_TIMEOUT' });
    const transport = new ProviderHttp({
      fetcher: async () => Response.json({}),
      timeoutMs: 300,
      perMinute: 1,
    });
    await transport.json('test', 'https://places.googleapis.com/test', {});
    await expect(
      transport.json('test', 'https://places.googleapis.com/test', {}),
    ).rejects.toMatchObject({ code: 'PROVIDER_QUOTA_EXCEEDED' });
    expect(transport.counters.requests).toBe(1);
  });
  it('validates coordinate/radius boundaries and calculates approximate straight-line distances', () => {
    expect(pointSchema.safeParse({ lat: 91, lng: 0 }).success).toBe(false);
    expect(pointSchema.safeParse({ lat: 0, lng: -181 }).success).toBe(false);
    expect(liveRadiusSchema.safeParse('50001').success).toBe(false);
    for (const radius of [2000, 5000, 10000, 15000, 20000])
      expect(liveRadiusSchema.parse(String(radius))).toBe(radius);
    expect(distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 0 })).toBe(0);
    expect(distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeGreaterThan(111000);
  });
  it('honors quota Retry-After and opens a bounded failure circuit without leaking request details', async () => {
    let clock = 1000;
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('', { status: 429, headers: { 'Retry-After': '120' } }));
    const transport = new ProviderHttp({
      fetcher,
      timeoutMs: 400,
      perMinute: 100,
      now: () => clock,
    });
    await expect(
      transport.json('nearby', 'https://places.googleapis.com/test', {}),
    ).rejects.toMatchObject({ retryAfterSeconds: 120 });
    clock += 1000;
    await expect(
      transport.json('nearby', 'https://places.googleapis.com/test', {}),
    ).rejects.toMatchObject({ code: 'PROVIDER_QUOTA_EXCEEDED', retryAfterSeconds: 119 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const failed = vi.fn<typeof fetch>().mockResolvedValue(new Response('', { status: 503 }));
    const circuit = new ProviderHttp({
      fetcher: failed,
      timeoutMs: 400,
      perMinute: 100,
      now: () => clock,
    });
    for (let index = 0; index < 4; index++)
      await expect(
        circuit.json('details', 'https://places.googleapis.com/test', {}),
      ).rejects.toMatchObject({ code: 'PROVIDER_UNAVAILABLE' });
    expect(failed).toHaveBeenCalledTimes(5);
    clock += 30001;
    await expect(
      circuit.json('details', 'https://places.googleapis.com/test', {}),
    ).rejects.toMatchObject({ code: 'PROVIDER_UNAVAILABLE' });
    expect(failed).toHaveBeenCalledTimes(6);
  });
});
