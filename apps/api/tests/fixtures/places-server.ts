import { createApp } from '../../src/app';
import { apiEnvironment, parseApiConfig } from '../../src/platform/config';
import { createDatabase } from '../../src/platform/database';
import { createLogger } from '../../src/platform/logger';
import { statusRepository } from '../../src/modules/system/repository';
import { GooglePlacesProvider } from '../../src/modules/gym-discovery/providers/google-places.provider';
import { fixtureGoogleFetch } from './google-http';

const config = parseApiConfig({
  ...apiEnvironment(),
  APP_ENV: 'test',
  ENABLE_LIVE_PROVIDER_CALLS: 'false',
  GOOGLE_PLACES_API_KEY: '',
  GOOGLE_GEOCODING_API_KEY: '',
  NODE_ENV: 'test',
  API_PORT: '4102',
  RATE_LIMIT_MAX: '10000',
  PLACES_REQUESTS_PER_MINUTE: '300',
});
const db = createDatabase(config);
const provider = new GooglePlacesProvider({
  placesKey: 'offline-only-test',
  geocodingKey: 'offline-only-test',
  fetcher: fixtureGoogleFetch(),
  timeoutMs: 400,
  perMinute: 10000,
  test: true,
});
const server = createApp(config, statusRepository(db), createLogger('silent'), provider).listen(
  4102,
  '127.0.0.1',
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => server.close(() => void db.$disconnect()));
