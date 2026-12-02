import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import {
  ConfigurationError,
  parseWebConfig,
  parseAppEnvironment,
  webDiscoveryConfigSchema,
} from '@fitconnect/shared';

const envPath = new URL('./.env', import.meta.url);
const local = existsSync(envPath) ? parse(readFileSync(envPath)) : {};
try {
  const environment = parseAppEnvironment(
    process.env.APP_ENV ??
      local.APP_ENV ??
      (process.env.NODE_ENV === 'production' ? 'production' : 'local'),
  );
  const discovery = webDiscoveryConfigSchema.safeParse({
    ...local,
    ...process.env,
    APP_ENV: environment,
  });
  if (!discovery.success)
    throw new ConfigurationError(discovery.error.issues.map((issue) => String(issue.path[0])));
  parseWebConfig({
    API_ORIGIN: process.env.API_ORIGIN ?? local.API_ORIGIN,
    PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL ?? local.PUBLIC_SITE_URL,
  });
} catch (error) {
  console.error(error instanceof ConfigurationError ? error.message : 'Invalid web configuration.');
  process.exitCode = 1;
}
