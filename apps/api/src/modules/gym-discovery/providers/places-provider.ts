import type { ExternalGym, LocationCandidate, Point } from '@fitconnect/shared';
export interface ProviderPage {
  gyms: ExternalGym[];
  nextPageToken: string | null;
}
export interface PlacesProvider {
  readonly source: 'GOOGLE' | 'TEST';
  resolve(query: string, signal?: AbortSignal): Promise<LocationCandidate[]>;
  nearby(center: Point, radius: number, signal?: AbortSignal): Promise<ProviderPage>;
  text(
    query: string,
    center: Point | undefined,
    radius: number,
    pageToken: string | undefined,
    signal?: AbortSignal,
  ): Promise<ProviderPage>;
  details(placeId: string, signal?: AbortSignal): Promise<ExternalGym>;
  photo(placeId: string, name: string, signal?: AbortSignal): Promise<string>;
}
