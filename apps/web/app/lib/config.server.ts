import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'dotenv';
import {
  ConfigurationError,
  diagnosticsAllowed,
  parseAppEnvironment,
  parseWebConfig,
  webDiscoveryConfigSchema,
} from '@fitconnect/shared';

function webEnvironment() {
  let folder = dirname(fileURLToPath(import.meta.url));
  let found = false;
  for (let depth = 0; depth < 6; depth++) {
    try {
      const pkg = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as {
        name?: string;
      };
      if (pkg.name === '@fitconnect/web') {
        found = true;
        break;
      }
    } catch {
      /* Only locate this application's root; never load root .env. */
    }
    folder = dirname(folder);
  }
  if (!found) throw new ConfigurationError(['WEB_ROOT']);
  let local: Record<string, string> = {};
  try {
    local = parse(readFileSync(join(folder, '.env')));
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error;
  }
  return { ...local, ...process.env };
}

export function webConfig() {
  const env = webEnvironment();
  return parseWebConfig({ API_ORIGIN: env.API_ORIGIN, PUBLIC_SITE_URL: env.PUBLIC_SITE_URL });
}

export function developmentDiagnosticsEnabled(): boolean {
  // Explicit application environment controls availability, not the build mode.
  // Missing configuration in a production process fails closed.
  const env = webEnvironment();
  return diagnosticsAllowed(
    parseAppEnvironment(env.APP_ENV ?? (env.NODE_ENV === 'production' ? 'production' : 'local')),
  );
}

export function requireDevelopmentDiagnostics(): void {
  if (!developmentDiagnosticsEnabled())
    throw new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
}
export function discoveryConfig() {
  const env = webEnvironment();
  const appEnvironment = parseAppEnvironment(
    env.APP_ENV ?? (env.NODE_ENV === 'production' ? 'production' : 'local'),
  );
  const parsed = webDiscoveryConfigSchema.safeParse({ ...env, APP_ENV: appEnvironment });
  if (!parsed.success)
    throw new ConfigurationError(parsed.error.issues.map((issue) => String(issue.path[0])));
  return {
    ...parsed.data,
    mode:
      parsed.data.DISCOVERY_MODE ??
      (['local', 'test'].includes(appEnvironment) ? 'demo' : 'google'),
  };
}
export function discoveryMode(url: URL): 'demo' | 'google' {
  const requested = url.searchParams.get('mode');
  if (requested === 'google') return 'google';
  if (requested === 'demo' && developmentDiagnosticsEnabled()) return 'demo';
  return discoveryConfig().mode;
}
