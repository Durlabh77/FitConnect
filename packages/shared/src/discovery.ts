import { z } from 'zod';

export const amenities = [
  'Air conditioning',
  'Showers',
  'Lockers',
  'Parking',
  'Group classes',
] as const;
export const equipment = ['Free weights', 'Squat rack', 'Treadmills', 'Cable machines'] as const;
export const gymTypes = [
  'Strength studio',
  'Full-service gym',
  'Functional training',
  'Women-only studio',
] as const;
export const goals = ['muscle', 'strength', 'fitness', 'endurance', 'habits', 'beginner'] as const;
export const goalLabels: Record<(typeof goals)[number], string> = {
  muscle: 'Build muscle',
  strength: 'Improve strength',
  fitness: 'General fitness',
  endurance: 'Improve endurance',
  habits: 'Build healthy habits',
  beginner: 'Start as a beginner',
};
export const discoveryQuerySchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(120)
      .default('')
      .refine((v) => !/^\d+$/.test(v) || /^[1-9]\d{5}$/.test(v), 'Enter a six-digit Indian PIN.'),
    radius: z.enum(['1', '3', '5', '10', '25']).default('5'),
    price: z.enum(['any', '1500', '2500', '4000']).default('any'),
    type: z.enum(['', ...gymTypes]).default(''),
    amenities: z.array(z.enum(amenities)).max(5).default([]),
    equipment: z.array(z.enum(equipment)).max(4).default([]),
    rating: z.enum(['any', '4', '4.5']).default('any'),
    hours: z.enum(['any', 'early', 'late']).default('any'),
    women: z.enum(['any', 'only']).default('any'),
    goal: z.enum(['', ...goals]).default(''),
    sort: z.enum(['relevance', 'distance', 'rating', 'price']).default('relevance'),
  })
  .strict();
export type DiscoveryQuery = z.infer<typeof discoveryQuerySchema>;
export function readDiscoveryQuery(params: URLSearchParams) {
  const raw: Record<string, unknown> = {};
  for (const key of Object.keys(discoveryQuerySchema.shape)) {
    const value = key === 'amenities' || key === 'equipment' ? params.getAll(key) : params.get(key);
    if (value !== null) raw[key] = value;
  }
  return discoveryQuerySchema.safeParse(raw);
}
export const demoGymSchema = z
  .object({
    id: z.string().regex(/^demo-[a-z-]+$/),
    name: z.string(),
    area: z.string(),
    city: z.string(),
    pin: z.string(),
    type: z.enum(gymTypes),
    image: z.enum(['gym', 'weights', 'training']),
    overview: z.string(),
    amenities: z.array(z.enum(amenities)).nullable(),
    equipment: z.array(z.enum(equipment)).nullable(),
    monthlyPriceMinor: z.number().int().nonnegative().nullable(),
    rating: z.number().min(0).max(5).nullable(),
    reviewCount: z.number().int().nonnegative().nullable(),
    opensAt: z.number().int().min(0).max(23).nullable(),
    closesAt: z.number().int().min(0).max(24).nullable(),
    womenOnly: z.boolean().nullable(),
    goals: z.array(z.enum(goals)),
    source: z.literal('DEMO'),
    verification: z.literal('UNVERIFIED'),
  })
  .strict();
export type DemoGym = z.infer<typeof demoGymSchema>;
export const demoCatalogSchema = z
  .object({
    data: z.array(demoGymSchema).max(20),
    meta: z
      .object({
        source: z.literal('DEMO'),
        distanceAvailable: z.literal(false),
        requestId: z.uuid(),
      })
      .strict(),
  })
  .strict();
export const demoDetailSchema = z
  .object({
    data: demoGymSchema,
    meta: z.object({ source: z.literal('DEMO'), requestId: z.uuid() }).strict(),
  })
  .strict();
export const demoCompareSchema = z
  .object({
    data: z.array(demoGymSchema).max(3),
    meta: z.object({ source: z.literal('DEMO'), requestId: z.uuid() }).strict(),
  })
  .strict();
export function selectDemoGyms(gyms: readonly DemoGym[], query: DiscoveryQuery): DemoGym[] {
  const text = query.q.toLowerCase();
  const results = gyms.filter(
    (g) =>
      (!text || [g.name, g.area, g.city, g.pin].some((v) => v.toLowerCase().includes(text))) &&
      (!query.type || g.type === query.type) &&
      (query.price === 'any' ||
        (g.monthlyPriceMinor !== null && g.monthlyPriceMinor <= Number(query.price) * 100)) &&
      query.amenities.every((v) => g.amenities?.includes(v)) &&
      query.equipment.every((v) => g.equipment?.includes(v)) &&
      (query.rating === 'any' || (g.rating !== null && g.rating >= Number(query.rating))) &&
      (query.hours === 'any' ||
        (query.hours === 'early'
          ? g.opensAt !== null && g.opensAt <= 6
          : g.closesAt !== null && g.closesAt >= 22)) &&
      (query.women === 'any' || g.womenOnly === true) &&
      (!query.goal || g.goals.includes(query.goal)),
  );
  if (query.sort === 'price')
    results.sort((a, b) => (a.monthlyPriceMinor ?? Infinity) - (b.monthlyPriceMinor ?? Infinity));
  if (query.sort === 'rating') results.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
  return results;
}
export function monthlyPrice(value: number | null): string {
  return value === null
    ? 'Price not provided'
    : `${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value / 100)} / month`;
}
export function demoHours(gym: Pick<DemoGym, 'opensAt' | 'closesAt'>): string {
  return gym.opensAt === null || gym.closesAt === null
    ? 'Hours not provided'
    : `${String(gym.opensAt).padStart(2, '0')}:00–${String(gym.closesAt).padStart(2, '0')}:00 IST (sample daily hours)`;
}
export const compareIdsSchema = z
  .array(z.string().regex(/^demo-[a-z-]+$/))
  .max(3)
  .refine((ids) => new Set(ids).size === ids.length, 'Select distinct gyms.');
export const professionalQuerySchema = z
  .object({
    q: z.string().trim().max(120).default(''),
    specialty: z.string().max(64).default(''),
    format: z.enum(['', 'Online', 'In person', 'Online & in person']).default(''),
  })
  .strict();

export interface DiscoveryProvider<T> {
  readonly source: 'DEMO' | 'LIVE';
  search(query: DiscoveryQuery): Promise<T[]>;
  details(id: string): Promise<T | null>;
}
