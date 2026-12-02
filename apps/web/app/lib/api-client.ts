import {
  errorResponseSchema,
  systemStatusSchema,
  systemViewSchema,
  demoCatalogSchema,
  demoDetailSchema,
  demoCompareSchema,
  type DiscoveryQuery,
  type DiscoveryAction,
  locationsResponseSchema,
  placesResponseSchema,
  placeResponseSchema,
  placeComparisonResponseSchema,
  photoResponseSchema,
} from '@fitconnect/shared';

interface Decoder<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
}

export class ApiClientError extends Error {
  constructor(
    readonly code: string,
    readonly status: number | undefined = undefined,
  ) {
    super('The request could not be completed. Please try again.');
    this.name = 'ApiClientError';
  }
}

export function createApiClient(baseUrl: string, fetcher: typeof fetch = fetch) {
  let base: URL;
  try {
    base = new URL(baseUrl);
    if (
      !['http:', 'https:'].includes(base.protocol) ||
      base.username ||
      base.password ||
      base.pathname !== '/' ||
      base.search ||
      base.hash
    )
      throw new Error();
  } catch {
    throw new ApiClientError('INVALID_CONFIGURATION');
  }

  async function get<T>(path: string, decoder: Decoder<T>, signal?: AbortSignal): Promise<T> {
    let response: Response;
    try {
      response = await fetcher(new URL(path, base), {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(6500)])
          : AbortSignal.timeout(4500),
      });
    } catch {
      throw new ApiClientError('NETWORK_ERROR');
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ApiClientError(response.ok ? 'INVALID_RESPONSE' : 'HTTP_ERROR', response.status);
    }
    if (!response.ok) {
      const error = errorResponseSchema.safeParse(payload);
      throw new ApiClientError(
        error.success ? error.data.error.code : 'HTTP_ERROR',
        response.status,
      );
    }
    const decoded = decoder.safeParse(payload);
    if (!decoded.success) throw new ApiClientError('INVALID_RESPONSE', response.status);
    return decoded.data;
  }
  return {
    discovery: (action: DiscoveryAction, signal?: AbortSignal) => {
      const params = new URLSearchParams();
      if (action.operation === 'resolve') {
        params.set('q', action.query);
        return get('/api/locations/resolve?' + params, locationsResponseSchema, signal);
      }
      if (action.operation === 'nearby') {
        params.set('lat', String(action.lat));
        params.set('lng', String(action.lng));
        params.set('radius', String(action.radius));
        return get('/api/gyms/nearby?' + params, placesResponseSchema, signal);
      }
      if (action.operation === 'text') {
        params.set('query', action.query);
        params.set('radius', String(action.radius));
        if (action.center) {
          params.set('lat', String(action.center.lat));
          params.set('lng', String(action.center.lng));
        }
        if (action.pageToken) params.set('pageToken', action.pageToken);
        return get('/api/gyms/search?' + params, placesResponseSchema, signal);
      }
      if (action.operation === 'compare') {
        params.set('ids', action.ids.join(','));
        return get('/api/gyms/compare?' + params, placeComparisonResponseSchema, signal);
      }
      if (action.operation === 'photo') {
        params.set('name', action.name);
        return get(
          `/api/gyms/place/${encodeURIComponent(action.placeId)}/photo?` + params,
          photoResponseSchema,
          signal,
        );
      }
      return get(
        `/api/gyms/place/${encodeURIComponent(action.placeId)}`,
        placeResponseSchema,
        signal,
      );
    },
    health: () => get('/api/v1/health', systemStatusSchema),
    diagnostics: () => get('/resources/system-status', systemViewSchema),
    demoSearch: (query: DiscoveryQuery) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
        else params.set(key, value);
      }
      return get(`/api/demo/gyms?${params}`, demoCatalogSchema);
    },
    demoDetails: (id: string) => get(`/api/demo/gyms/${encodeURIComponent(id)}`, demoDetailSchema),
    demoCompare: (ids: string[]) =>
      get(`/api/demo/gyms/compare?ids=${encodeURIComponent(ids.join(','))}`, demoCompareSchema),
  };
}
