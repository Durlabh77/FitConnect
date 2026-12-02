import { createApiClient } from './api-client';
import { developmentDiagnosticsEnabled, webConfig } from './config.server';

export function demoClient() {
  if (!developmentDiagnosticsEnabled()) return null;
  return createApiClient(webConfig().API_ORIGIN);
}
export function noStoreHeaders() {
  return { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
}
