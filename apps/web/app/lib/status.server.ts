import { type SystemView } from '@fitconnect/shared';
import { webConfig } from './config.server';
import { createApiClient } from './api-client';

export async function readSystemStatus(): Promise<SystemView> {
  // Config errors remain explicit; network/database failures become recoverable UI.
  const config = webConfig();
  try {
    return { kind: 'ready', response: await createApiClient(config.API_ORIGIN).health() };
  } catch {
    return { kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' };
  }
}
