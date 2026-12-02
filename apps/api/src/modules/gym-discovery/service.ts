import { type ExternalGym, type Point } from '@fitconnect/shared';
import { ApiError } from '../../platform/errors';
import type { ApiConfig } from '../../platform/config';
import type { PlacesProvider, ProviderPage } from './providers/places-provider';
import { GooglePlacesProvider } from './providers/google-places.provider';
import { noOwnedCatalog, validatedPartner, type OwnedGymRepository } from './repository';
import { InflightRequests } from './inflight';
import type { Logger } from 'pino';

export class GymDiscoveryService {
  private readonly provider: PlacesProvider | undefined;
  private active = new InflightRequests();
  constructor(
    config: ApiConfig,
    injected?: PlacesProvider,
    private owned: OwnedGymRepository = noOwnedCatalog,
    logger?: Logger,
  ) {
    if (injected && (config.APP_ENV !== 'test' || injected.source !== 'TEST'))
      throw new Error('Test providers require the test environment.');
    this.provider =
      injected ??
      (config.ENABLE_LIVE_PROVIDER_CALLS
        ? new GooglePlacesProvider({
            placesKey: config.GOOGLE_PLACES_API_KEY,
            geocodingKey: config.GOOGLE_GEOCODING_API_KEY || config.GOOGLE_PLACES_API_KEY,
            timeoutMs: config.PLACES_TIMEOUT_MS,
            perMinute: config.PLACES_REQUESTS_PER_MINUTE,
            observe: (operation, counters) =>
              logger?.info({ operation, ...counters }, 'provider usage counters'),
          })
        : undefined);
  }
  get source() {
    return this.provider?.source ?? 'GOOGLE';
  }
  private ready() {
    if (!this.provider)
      throw new ApiError(
        503,
        'PROVIDER_NOT_CONFIGURED',
        'Real gym discovery is not enabled. No substitute listings are shown.',
      );
    return this.provider;
  }
  private async enrich(gyms: ExternalGym[]) {
    const unique = [...new Map(gyms.map((gym) => [gym.placeId, gym])).values()];
    const matches = await this.owned.publishedByPlaceIds(unique.map((gym) => gym.placeId));
    return unique.map((gym) => ({ ...gym, partner: validatedPartner(matches.get(gym.placeId)) }));
  }
  resolve(query: string, signal?: AbortSignal) {
    const provider = this.ready();
    return this.active.run(['resolve', query], (s) => provider.resolve(query, s), signal);
  }
  async nearby(center: Point, radius: number, signal?: AbortSignal): Promise<ProviderPage> {
    const provider = this.ready();
    const result = await this.active.run(
      ['nearby', center, radius],
      (s) => provider.nearby(center, radius, s),
      signal,
    );
    return { ...result, gyms: await this.enrich(result.gyms) };
  }
  async text(
    query: string,
    center: Point | undefined,
    radius: number,
    pageToken: string | undefined,
    signal?: AbortSignal,
  ): Promise<ProviderPage> {
    const provider = this.ready();
    const result = await this.active.run(
      ['text', query, center, radius, pageToken],
      (s) => provider.text(query, center, radius, pageToken, s),
      signal,
    );
    return { ...result, gyms: await this.enrich(result.gyms) };
  }
  async details(id: string, signal?: AbortSignal) {
    const provider = this.ready();
    const gym = await this.active.run(['details', id], (s) => provider.details(id, s), signal);
    return (await this.enrich([gym]))[0]!;
  }
  photo(id: string, name: string, signal?: AbortSignal) {
    const provider = this.ready();
    return this.active.run(['photo', id, name], (s) => provider.photo(id, name, s), signal);
  }
  async compare(ids: string[], signal?: AbortSignal) {
    return Promise.all(
      ids.map(async (id) => {
        try {
          return { id: `g:${id}`, gym: await this.details(id, signal), unavailable: false };
        } catch (error) {
          if (error instanceof ApiError && error.status === 404)
            return { id: `g:${id}`, gym: null, unavailable: true };
          throw error;
        }
      }),
    );
  }
}
