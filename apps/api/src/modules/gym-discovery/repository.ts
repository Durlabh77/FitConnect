import { partnerFactsSchema, type PartnerFacts } from '@fitconnect/shared';
export interface OwnedGymRepository {
  publishedByPlaceIds(ids: readonly string[]): Promise<ReadonlyMap<string, unknown>>;
}
/** No owned catalog tables ship before M5. This never fabricates a partner. */
export const noOwnedCatalog: OwnedGymRepository = { publishedByPlaceIds: async () => new Map() };
export function validatedPartner(value: unknown): PartnerFacts | null {
  const parsed = partnerFactsSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
