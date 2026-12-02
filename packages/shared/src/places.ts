import { z } from 'zod';

export const pointSchema = z
  .object({
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
  })
  .strict();
export type Point = z.infer<typeof pointSchema>;
export const placeIdSchema = z
  .string()
  .min(3)
  .max(256)
  .regex(/^[A-Za-z0-9_-]+$/);
export const liveRadiusSchema = z.coerce
  .number()
  .pipe(
    z.union([
      z.literal(2000),
      z.literal(5000),
      z.literal(10000),
      z.literal(15000),
      z.literal(20000),
    ]),
  );
export const locationQuerySchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .refine(
    (v) => !/^\d+$/.test(v) || /^[1-9]\d{5}$/.test(v),
    'Enter an Indian city, locality or six-digit PIN.',
  );
const nullableText = z.string().max(2000).nullable();
export const attributionSchema = z
  .object({ name: z.string().max(500), uri: z.string().url().nullable() })
  .strict();
export const partnerFactsSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    published: z.literal(true),
    ownershipVerified: z.literal(true),
    confirmedAt: z.iso.datetime(),
    monthlyPriceMinor: z.number().int().nonnegative().nullable(),
    amenities: z.array(z.string()).nullable(),
    equipment: z.array(z.string()).nullable(),
  })
  .strict();
export type PartnerFacts = z.infer<typeof partnerFactsSchema>;
export const externalGymSchema = z
  .object({
    id: z.string().startsWith('g:'),
    placeId: placeIdSchema,
    source: z.enum(['GOOGLE', 'TEST']),
    fetchedAt: z.iso.datetime(),
    name: z.string().max(500),
    address: nullableText,
    point: pointSchema.nullable(),
    distanceMeters: z.number().nonnegative().nullable(),
    types: z.array(z.string()),
    businessStatus: nullableText,
    rating: z.number().min(0).max(5).nullable(),
    reviewCount: z.number().int().nonnegative().nullable(),
    openNow: z.boolean().nullable(),
    hours: z.array(z.string()).nullable(),
    phone: nullableText,
    website: z.string().url().nullable(),
    mapsUrl: z.string().url().nullable(),
    attributions: z.array(attributionSchema),
    photos: z
      .array(z.object({ name: z.string().max(1500), authors: z.array(attributionSchema) }).strict())
      .max(3),
    partner: partnerFactsSchema.nullable(),
  })
  .strict();
export type ExternalGym = z.infer<typeof externalGymSchema>;
export const candidateSchema = z
  .object({ id: placeIdSchema, label: z.string(), point: pointSchema, approximate: z.boolean() })
  .strict();
export type LocationCandidate = z.infer<typeof candidateSchema>;
const providerMeta = z.object({ source: z.enum(['GOOGLE', 'TEST']), requestId: z.uuid() }).strict();
export const locationsResponseSchema = z
  .object({ data: z.array(candidateSchema).max(5), meta: providerMeta })
  .strict();
export const placesResponseSchema = z
  .object({
    data: z.array(externalGymSchema).max(20),
    meta: providerMeta.extend({
      coverage: z.literal('BOUNDED_PROVIDER_RESULTS'),
      nextPageToken: z.string().max(4096).nullable(),
      pagination: z.enum(['NONE', 'TEXT_SEARCH']),
      warnings: z.array(z.string()),
    }),
  })
  .strict();
export type PlacesResponse = z.infer<typeof placesResponseSchema>;
export const placeResponseSchema = z
  .object({ data: externalGymSchema, meta: providerMeta })
  .strict();
export const placeComparisonResponseSchema = z
  .object({
    data: z
      .array(
        z
          .object({ id: z.string(), gym: externalGymSchema.nullable(), unavailable: z.boolean() })
          .strict(),
      )
      .max(3),
    meta: providerMeta,
  })
  .strict();
export const photoResponseSchema = z
  .object({ data: z.object({ url: z.string().url() }).strict(), meta: providerMeta })
  .strict();
export const externalCompareIdsSchema = z
  .array(placeIdSchema)
  .min(1)
  .max(3)
  .refine((ids) => new Set(ids).size === ids.length);
export const nearbyInputSchema = pointSchema
  .extend({ radius: liveRadiusSchema.default(5000) })
  .strict();
export const textInputSchema = z
  .object({
    query: locationQuerySchema,
    center: pointSchema.optional(),
    radius: liveRadiusSchema.default(5000),
    pageToken: z.string().min(1).max(4096).optional(),
  })
  .strict();
export const photoNameSchema = z
  .string()
  .max(1500)
  .regex(/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/);
export const discoveryActionSchema = z.discriminatedUnion('operation', [
  z.object({ operation: z.literal('resolve'), query: locationQuerySchema }).strict(),
  z.object({ operation: z.literal('nearby'), ...nearbyInputSchema.shape }).strict(),
  z.object({ operation: z.literal('text'), ...textInputSchema.shape }).strict(),
  z.object({ operation: z.literal('details'), placeId: placeIdSchema }).strict(),
  z.object({ operation: z.literal('compare'), ids: externalCompareIdsSchema }).strict(),
  z
    .object({ operation: z.literal('photo'), placeId: placeIdSchema, name: photoNameSchema })
    .strict(),
]);
export type DiscoveryAction = z.infer<typeof discoveryActionSchema>;
export const mapsPublicConfigSchema = z
  .object({
    enabled: z.boolean(),
    test: z.boolean(),
    key: z.string().max(256),
    mapId: z.string().max(256),
  })
  .strict();
export const webDiscoveryConfigSchema = z
  .object({
    APP_ENV: z.enum(['local', 'test', 'staging', 'production']),
    DISCOVERY_MODE: z.enum(['demo', 'google']).optional(),
    ENABLE_LIVE_MAPS: z.enum(['true', 'false']).default('false'),
    VITE_GOOGLE_MAPS_BROWSER_KEY: z.string().max(256).default(''),
    VITE_GOOGLE_MAPS_MAP_ID: z.string().max(256).default(''),
    MAPS_TEST_ADAPTER_ENABLED: z.enum(['true', 'false']).default('false'),
  })
  .superRefine((value, ctx) => {
    if (value.ENABLE_LIVE_MAPS === 'true')
      for (const key of ['VITE_GOOGLE_MAPS_BROWSER_KEY', 'VITE_GOOGLE_MAPS_MAP_ID'] as const)
        if (!value[key].trim())
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: 'Approved Maps configuration required',
          });
    if (value.MAPS_TEST_ADAPTER_ENABLED === 'true' && value.APP_ENV !== 'test')
      ctx.addIssue({
        code: 'custom',
        path: ['MAPS_TEST_ADAPTER_ENABLED'],
        message: 'Only allowed in tests',
      });
    if (value.DISCOVERY_MODE === 'demo' && ['staging', 'production'].includes(value.APP_ENV))
      ctx.addIssue({
        code: 'custom',
        path: ['DISCOVERY_MODE'],
        message: 'Synthetic data unavailable',
      });
  });
/** Approximate straight-line display only. No routing, travel-time or geographic index. */
export function distanceMeters(a: Point, b: Point): number {
  const rad = (value: number) => (value * Math.PI) / 180;
  const sinLat = Math.sin(rad(b.lat - a.lat) / 2),
    sinLng = Math.sin(rad(b.lng - a.lng) / 2);
  const value = sinLat * sinLat + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * sinLng * sinLng;
  return Math.round(
    6371008.8 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(Math.max(0, 1 - value))),
  );
}
export function filterExternalGyms(
  gyms: readonly ExternalGym[],
  filters: { rating: number; open: boolean; type: string; sort: string },
): ExternalGym[] {
  const result = gyms.filter(
    (g) =>
      (!filters.rating || (g.rating !== null && g.rating >= filters.rating)) &&
      (!filters.open || g.openNow === true) &&
      (!filters.type || g.types.includes(filters.type)),
  );
  if (filters.sort === 'distance')
    result.sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
  if (filters.sort === 'rating') result.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
  return result;
}
