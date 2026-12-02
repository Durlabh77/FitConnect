import { describe, expect, it } from 'vitest';
import {
  compareIdsSchema,
  demoGymSchema,
  discoveryQuerySchema,
  readDiscoveryQuery,
  selectDemoGyms,
  monthlyPrice,
  demoHours,
  type DemoGym,
} from './discovery';
const base: DemoGym = demoGymSchema.parse({
  id: 'demo-example',
  name: 'Example — Demo',
  area: 'Indiranagar',
  city: 'Bengaluru',
  pin: '560038',
  type: 'Strength studio',
  image: 'weights',
  overview: 'Synthetic fixture',
  amenities: ['Lockers', 'Parking'],
  equipment: ['Free weights'],
  monthlyPriceMinor: 150000,
  rating: 4.5,
  reviewCount: 12,
  opensAt: 6,
  closesAt: 22,
  womenOnly: false,
  goals: ['strength'],
  source: 'DEMO',
  verification: 'UNVERIFIED',
});
const fixtures = [
  base,
  {
    ...base,
    id: 'demo-unknown',
    name: 'Unknown — Demo',
    amenities: null,
    equipment: null,
    monthlyPriceMinor: null,
    rating: null,
    reviewCount: null,
    opensAt: null,
    closesAt: null,
    womenOnly: null,
  },
  {
    ...base,
    id: 'demo-women',
    name: 'Women — Demo',
    monthlyPriceMinor: 250000,
    rating: 4.8,
    womenOnly: true,
  },
];
const query = (values: Record<string, unknown> = {}) => discoveryQuerySchema.parse(values);
describe('honest synthetic discovery', () => {
  it('restores repeated filters and validates PIN, enums, lengths and unexpected API fields', () => {
    const parsed = readDiscoveryQuery(
      new URLSearchParams('q=560038&amenities=Lockers&amenities=Parking&sort=price'),
    );
    expect(parsed.success && parsed.data.amenities).toEqual(['Lockers', 'Parking']);
    for (const input of [
      { q: '12345' },
      { q: '0'.repeat(6) },
      { q: 'x'.repeat(121) },
      { sort: 'secret' },
      { rating: '5' },
      { lat: 12.9 },
    ])
      expect(discoveryQuerySchema.safeParse(input).success).toBe(false);
  });
  it('requires ALL selected amenities/equipment and excludes unknowns from every positive fact filter', () => {
    for (const filter of [
      { price: '1500' },
      { amenities: ['Lockers', 'Parking'] },
      { equipment: ['Free weights'] },
      { rating: '4.5' },
      { hours: 'early' },
      { hours: 'late' },
      { women: 'only' },
    ]) {
      const result = selectDemoGyms(fixtures, query(filter));
      expect(result.length).toBeGreaterThan(0);
      expect(result.map((g) => g.id)).not.toContain('demo-unknown');
    }
    expect(selectDemoGyms(fixtures, query({ amenities: ['Showers', 'Parking'] }))).toEqual([]);
    expect(selectDemoGyms(fixtures, query({ equipment: ['Treadmills'] }))).toEqual([]);
  });
  it('filters location, goals, types and women-only correctly and sorts missing values last', () => {
    expect(selectDemoGyms(fixtures, query({ q: '560038' }))).toHaveLength(3);
    expect(selectDemoGyms(fixtures, query({ q: 'Unknown' })).map((g) => g.id)).toEqual([
      'demo-unknown',
    ]);
    expect(selectDemoGyms(fixtures, query({ q: 'Mumbai' }))).toEqual([]);
    expect(selectDemoGyms(fixtures, query({ goal: 'endurance' }))).toEqual([]);
    expect(selectDemoGyms(fixtures, query({ type: 'Functional training' }))).toEqual([]);
    expect(selectDemoGyms(fixtures, query({ women: 'only' })).map((g) => g.id)).toEqual([
      'demo-women',
    ]);
    expect(selectDemoGyms(fixtures, query({ sort: 'price' })).map((g) => g.id)).toEqual([
      'demo-example',
      'demo-women',
      'demo-unknown',
    ]);
    expect(selectDemoGyms(fixtures, query({ sort: 'rating' })).map((g) => g.id)).toEqual([
      'demo-women',
      'demo-example',
      'demo-unknown',
    ]);
    expect(selectDemoGyms(fixtures, query({ sort: 'distance' }))).toEqual(fixtures);
  });
  it('bounds unique comparison references and renders missing facts without inventing zero values', () => {
    expect(compareIdsSchema.safeParse(['demo-a', 'demo-b', 'demo-c']).success).toBe(true);
    for (const ids of [
      ['demo-a', 'demo-a'],
      ['demo-a', 'demo-b', 'demo-c', 'demo-d'],
      ['real-gym'],
    ])
      expect(compareIdsSchema.safeParse(ids).success).toBe(false);
    expect(monthlyPrice(null)).toBe('Price not provided');
    expect(monthlyPrice(150000)).toContain('1,500');
    expect(demoHours({ opensAt: null, closesAt: null })).toBe('Hours not provided');
  });
});
