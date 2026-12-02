import {
  discoveryActionSchema,
  locationsResponseSchema,
  placesResponseSchema,
  placeResponseSchema,
  placeComparisonResponseSchema,
  photoResponseSchema,
  type DiscoveryAction,
} from '@fitconnect/shared';
import { ApiClientError } from '~/lib/api-client';

export const discoveryErrors: Record<string, string> = {
  PROVIDER_NOT_CONFIGURED:
    'Real discovery is not connected yet. Approved provider configuration is required; no demo results are substituted.',
  PROVIDER_AUTH_FAILED:
    'The location provider could not authorize this application. Please try again after its configuration is corrected.',
  PROVIDER_QUOTA_EXCEEDED:
    'The discovery request limit has been reached. Please wait before trying again.',
  RATE_LIMITED: 'Too many discovery requests. Please wait a minute before retrying.',
  PROVIDER_TIMEOUT: 'The location provider took too long to respond. Please retry.',
  PROVIDER_INVALID_RESPONSE: 'The location provider returned unsupported data. Please retry later.',
  NOT_FOUND: 'This gym is no longer available. Remove it or return to discovery.',
  INVALID_REQUEST: 'Check the city, locality, PIN, radius or selected place.',
};
export function discoveryError(error: unknown) {
  return error instanceof ApiClientError
    ? (discoveryErrors[error.code] ??
        'Discovery could not be reached. Check your connection and retry.')
    : 'Discovery could not be reached. Check your connection and retry.';
}
export async function requestDiscovery(action: DiscoveryAction, signal?: AbortSignal) {
  const valid = discoveryActionSchema.safeParse(action);
  if (!valid.success) throw new ApiClientError('INVALID_REQUEST', 400);
  let response: Response;
  try {
    response = await fetch('/resources/discovery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(valid.data),
      cache: 'no-store',
      credentials: 'omit',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
        : AbortSignal.timeout(8000),
    });
  } catch {
    if (signal?.aborted) throw new DOMException('Canceled', 'AbortError');
    throw new ApiClientError('NETWORK_ERROR');
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiClientError('PROVIDER_INVALID_RESPONSE', response.status);
  }
  if (!response.ok) {
    const code =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'object' &&
      payload.error !== null &&
      'code' in payload.error &&
      typeof payload.error.code === 'string'
        ? payload.error.code
        : 'HTTP_ERROR';
    throw new ApiClientError(code, response.status);
  }
  const schema =
    action.operation === 'resolve'
      ? locationsResponseSchema
      : action.operation === 'details'
        ? placeResponseSchema
        : action.operation === 'compare'
          ? placeComparisonResponseSchema
          : action.operation === 'photo'
            ? photoResponseSchema
            : placesResponseSchema;
  const result = schema.safeParse(payload);
  if (!result.success) throw new ApiClientError('PROVIDER_INVALID_RESPONSE');
  return result.data;
}
