import { describe, expect, it } from 'vitest';
import {
  discoveryActionSchema,
  webDiscoveryConfigSchema,
  externalGymSchema,
  filterExternalGyms,
} from './places';
describe('M4 public/privacy boundaries', () => {
  it('strictly validates anonymous request bodies and rejects credential/coordinate overposting', () => {
    expect(
      discoveryActionSchema.safeParse({ operation: 'nearby', lat: 28, lng: 76, radius: 2000 })
        .success,
    ).toBe(true);
    for (const input of [
      { operation: 'nearby', lat: 91, lng: 0, radius: 5000 },
      { operation: 'text', query: 'Delhi', radius: 5000, apiKey: 'private' },
      { operation: 'compare', ids: ['one', 'one'] },
      { operation: 'resolve', query: '12345' },
      { operation: 'photo', placeId: 'one', name: 'https://untrusted.invalid/photo' },
    ])
      expect(discoveryActionSchema.safeParse(input).success).toBe(false);
  });
  it('keeps paid map loads off by default, requires browser configuration and rejects test maps in production', () => {
    expect(webDiscoveryConfigSchema.parse({ APP_ENV: 'local' }).ENABLE_LIVE_MAPS).toBe('false');
    expect(
      webDiscoveryConfigSchema.safeParse({
        APP_ENV: 'production',
        MAPS_TEST_ADAPTER_ENABLED: 'true',
      }).success,
    ).toBe(false);
    expect(
      webDiscoveryConfigSchema.safeParse({ APP_ENV: 'production', DISCOVERY_MODE: 'demo' }).success,
    ).toBe(false);
    expect(
      webDiscoveryConfigSchema.safeParse({ APP_ENV: 'local', ENABLE_LIVE_MAPS: 'true' }).success,
    ).toBe(false);
  });
  it('filters only known returned facts and puts unknown distance/rating last', () => {
    const known = externalGymSchema.parse({
      id: 'g:fixture-one',
      placeId: 'fixture-one',
      source: 'TEST',
      fetchedAt: new Date().toISOString(),
      name: 'Fixture',
      address: null,
      point: null,
      distanceMeters: 100,
      types: ['gym'],
      businessStatus: null,
      rating: 4.6,
      reviewCount: 1,
      openNow: true,
      hours: null,
      phone: null,
      website: null,
      mapsUrl: null,
      attributions: [],
      photos: [],
      partner: null,
    });
    const unknown = {
      ...known,
      id: 'g:fixture-two',
      placeId: 'fixture-two',
      rating: null,
      distanceMeters: null,
      openNow: null,
    };
    expect(
      filterExternalGyms([unknown, known], {
        rating: 4,
        open: true,
        type: 'gym',
        sort: 'relevance',
      }),
    ).toEqual([known]);
    expect(
      filterExternalGyms([unknown, known], { rating: 0, open: false, type: '', sort: 'distance' }),
    ).toEqual([known, unknown]);
  });
});
