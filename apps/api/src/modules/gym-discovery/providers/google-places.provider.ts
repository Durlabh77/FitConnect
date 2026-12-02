import { z } from 'zod';
import {
  externalGymSchema,
  candidateSchema,
  distanceMeters,
  type ExternalGym,
  type Point,
  type LocationCandidate,
} from '@fitconnect/shared';
import { ApiError } from '../../../platform/errors';
import type { PlacesProvider, ProviderPage } from './places-provider';
import { ProviderHttp } from './http';

export const SEARCH_FIELDS =
  'id,displayName,formattedAddress,location,types,businessStatus,googleMapsUri,rating,userRatingCount,currentOpeningHours.openNow,attributions';
export const NEARBY_MASK = SEARCH_FIELDS.split(',')
  .map((field) => `places.${field}`)
  .join(',');
export const TEXT_MASK = `${NEARBY_MASK},nextPageToken`;
export const DETAIL_MASK = `${SEARCH_FIELDS},regularOpeningHours.weekdayDescriptions,currentOpeningHours.weekdayDescriptions,nationalPhoneNumber,websiteUri,photos.name,photos.authorAttributions`;
const attribution = z.object({
  displayName: z.string().optional(),
  provider: z.string().optional(),
  uri: z.string().optional(),
});
const place = z.object({
  id: z.string(),
  displayName: z.object({ text: z.string() }).optional(),
  formattedAddress: z.string().optional(),
  location: z
    .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
    .optional(),
  types: z.array(z.string()).optional(),
  businessStatus: z.string().optional(),
  googleMapsUri: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  userRatingCount: z.number().int().nonnegative().optional(),
  currentOpeningHours: z
    .object({
      openNow: z.boolean().optional(),
      weekdayDescriptions: z.array(z.string()).optional(),
    })
    .optional(),
  regularOpeningHours: z.object({ weekdayDescriptions: z.array(z.string()).optional() }).optional(),
  nationalPhoneNumber: z.string().optional(),
  websiteUri: z.string().optional(),
  attributions: z.array(attribution).optional(),
  photos: z
    .array(z.object({ name: z.string(), authorAttributions: z.array(attribution).optional() }))
    .optional(),
});
function safeUrl(value: string | undefined, googleOnly = false): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    if (
      googleOnly &&
      (!['www.google.com', 'maps.google.com', 'google.com', 'maps.app.goo.gl'].includes(
        url.hostname,
      ) ||
        url.protocol !== 'https:')
    )
      return null;
    return url.toString();
  } catch {
    return null;
  }
}
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new ApiError(
      502,
      'PROVIDER_INVALID_RESPONSE',
      'The location provider returned unsupported data.',
    );
  return result.data;
}
export class GooglePlacesProvider implements PlacesProvider {
  readonly source: 'GOOGLE' | 'TEST';
  readonly transport: ProviderHttp;
  constructor(
    private options: {
      placesKey: string;
      geocodingKey: string;
      fetcher?: typeof fetch;
      timeoutMs: number;
      perMinute: number;
      test?: boolean;
      observe?: (
        operation: string,
        counters: { requests: number; retries: number; failures: number },
      ) => void;
    },
  ) {
    this.source = options.test ? 'TEST' : 'GOOGLE';
    this.transport = new ProviderHttp({
      fetcher: options.fetcher ?? fetch,
      timeoutMs: options.timeoutMs,
      perMinute: options.perMinute,
      ...(options.observe ? { observe: options.observe } : {}),
    });
  }
  private headers(mask: string) {
    return {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': this.options.placesKey,
      'X-Goog-FieldMask': mask,
    };
  }
  private dto(raw: z.infer<typeof place>, center?: Point): ExternalGym {
    const point = raw.location ? { lat: raw.location.latitude, lng: raw.location.longitude } : null;
    const attrs = (values: z.infer<typeof attribution>[] | undefined) =>
      (values ?? []).map((a) => ({
        name: a.displayName ?? a.provider ?? 'Data provider',
        uri: safeUrl(a.uri),
      }));
    return parse(externalGymSchema, {
      id: `g:${raw.id}`,
      placeId: raw.id,
      source: this.source,
      fetchedAt: new Date().toISOString(),
      name: raw.displayName?.text ?? 'Name not available',
      address: raw.formattedAddress ?? null,
      point,
      distanceMeters: point && center ? distanceMeters(center, point) : null,
      types: raw.types ?? [],
      businessStatus: raw.businessStatus ?? null,
      rating: raw.rating ?? null,
      reviewCount: raw.userRatingCount ?? null,
      openNow: raw.currentOpeningHours?.openNow ?? null,
      hours:
        raw.currentOpeningHours?.weekdayDescriptions ??
        raw.regularOpeningHours?.weekdayDescriptions ??
        null,
      phone: raw.nationalPhoneNumber ?? null,
      website: safeUrl(raw.websiteUri),
      mapsUrl: safeUrl(raw.googleMapsUri, true),
      attributions: attrs(raw.attributions),
      photos: (raw.photos ?? [])
        .slice(0, 3)
        .filter((p) => new RegExp(`^places/${raw.id}/photos/[A-Za-z0-9_-]+$`).test(p.name))
        .map((p) => ({ name: p.name, authors: attrs(p.authorAttributions) })),
      partner: null,
    });
  }
  async resolve(query: string, signal?: AbortSignal): Promise<LocationCandidate[]> {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('address', query);
    url.searchParams.set('components', 'country:IN');
    url.searchParams.set('region', 'in');
    url.searchParams.set('language', 'en');
    url.searchParams.set('key', this.options.geocodingKey);
    const payload = parse(
      z.object({
        status: z.string(),
        results: z
          .array(
            z.object({
              place_id: z.string(),
              formatted_address: z.string(),
              partial_match: z.boolean().optional(),
              address_components: z.array(
                z.object({ short_name: z.string(), types: z.array(z.string()) }),
              ),
              geometry: z.object({
                location: z.object({ lat: z.number(), lng: z.number() }),
                location_type: z.string().optional(),
              }),
            }),
          )
          .optional(),
      }),
      await this.transport.json('geocode', url.toString(), {}, signal),
    );
    if (payload.status === 'ZERO_RESULTS') return [];
    if (payload.status !== 'OK')
      throw new ApiError(
        payload.status === 'OVER_QUERY_LIMIT' ? 429 : 503,
        payload.status === 'OVER_QUERY_LIMIT'
          ? 'PROVIDER_QUOTA_EXCEEDED'
          : payload.status === 'REQUEST_DENIED'
            ? 'PROVIDER_AUTH_FAILED'
            : 'PROVIDER_UNAVAILABLE',
        'Location resolution is unavailable. Check configuration or retry later.',
      );
    return (payload.results ?? [])
      .filter((r) =>
        r.address_components.some((a) => a.types.includes('country') && a.short_name === 'IN'),
      )
      .slice(0, 5)
      .map((r) =>
        parse(candidateSchema, {
          id: r.place_id,
          label: r.formatted_address,
          point: r.geometry.location,
          approximate: r.partial_match === true || r.geometry.location_type !== 'ROOFTOP',
        }),
      );
  }
  async nearby(center: Point, radius: number, signal?: AbortSignal): Promise<ProviderPage> {
    const payload = parse(
      z.object({ places: z.array(place).max(20).optional() }),
      await this.transport.json(
        'nearby',
        'https://places.googleapis.com/v1/places:searchNearby',
        {
          method: 'POST',
          headers: this.headers(NEARBY_MASK),
          body: JSON.stringify({
            includedTypes: ['gym', 'fitness_center'],
            maxResultCount: 20,
            languageCode: 'en',
            regionCode: 'IN',
            rankPreference: 'DISTANCE',
            locationRestriction: {
              circle: { center: { latitude: center.lat, longitude: center.lng }, radius },
            },
          }),
        },
        signal,
      ),
    );
    return {
      gyms: (payload.places ?? [])
        .filter((p) => p.types?.some((t) => ['gym', 'fitness_center'].includes(t)))
        .map((p) => this.dto(p, center)),
      nextPageToken: null,
    };
  }
  async text(
    query: string,
    center: Point | undefined,
    radius: number,
    pageToken: string | undefined,
    signal?: AbortSignal,
  ): Promise<ProviderPage> {
    const body = {
      textQuery: `gyms ${query}`,
      includedType: 'gym',
      strictTypeFiltering: true,
      pageSize: 20,
      languageCode: 'en',
      regionCode: 'IN',
      ...(center
        ? {
            locationBias: {
              circle: { center: { latitude: center.lat, longitude: center.lng }, radius },
            },
          }
        : {}),
      ...(pageToken ? { pageToken } : {}),
    };
    const payload = parse(
      z.object({ places: z.array(place).max(20).optional(), nextPageToken: z.string().optional() }),
      await this.transport.json(
        'text',
        'https://places.googleapis.com/v1/places:searchText',
        { method: 'POST', headers: this.headers(TEXT_MASK), body: JSON.stringify(body) },
        signal,
      ),
    );
    return {
      gyms: (payload.places ?? [])
        .filter((p) => p.types?.some((t) => ['gym', 'fitness_center'].includes(t)))
        .map((p) => this.dto(p, center)),
      nextPageToken: payload.nextPageToken ?? null,
    };
  }
  async details(id: string, signal?: AbortSignal) {
    const raw = parse(
      place,
      await this.transport.json(
        'details',
        `https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=en&regionCode=IN`,
        { headers: this.headers(DETAIL_MASK) },
        signal,
      ),
    );
    if (raw.id !== id)
      throw new ApiError(
        502,
        'PROVIDER_INVALID_RESPONSE',
        'The location provider returned an inconsistent place identity.',
      );
    if (!raw.types?.some((type) => ['gym', 'fitness_center'].includes(type)))
      throw new ApiError(404, 'NOT_FOUND', 'This place is not an available gym.');
    return this.dto(raw);
  }
  async photo(id: string, name: string, signal?: AbortSignal) {
    if (!name.startsWith(`places/${id}/photos/`))
      throw new ApiError(400, 'INVALID_REQUEST', 'Invalid photo reference.');
    const url = `https://places.googleapis.com/v1/${name}/media?maxWidthPx=1200&skipHttpRedirect=true`;
    const payload = parse(
      z.object({ photoUri: z.string().url() }),
      await this.transport.json(
        'photo',
        url,
        { headers: { 'X-Goog-Api-Key': this.options.placesKey } },
        signal,
      ),
    );
    const image = new URL(payload.photoUri);
    if (
      image.protocol !== 'https:' ||
      !image.hostname.endsWith('.googleusercontent.com') ||
      image.username ||
      image.password ||
      image.searchParams.has('key')
    )
      throw new ApiError(502, 'PROVIDER_INVALID_RESPONSE', 'Unsupported provider photo response.');
    return image.toString();
  }
}
