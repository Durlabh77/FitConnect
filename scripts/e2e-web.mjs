import { completed, pnpm } from './lib.mjs';

const offline = process.argv.includes('--offline');
const publicProduction = process.argv.includes('--production');
const unavailable = process.argv.includes('--unavailable');
const places = process.argv.includes('--places');
const port = places
  ? '4177'
  : unavailable
    ? '4176'
    : publicProduction
      ? '4175'
      : offline
        ? '4174'
        : '4173';
await completed(
  pnpm(['--filter', '@fitconnect/web', 'start'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      APP_ENV: publicProduction ? 'production' : 'test',
      ENABLE_LIVE_MAPS: 'false',
      VITE_GOOGLE_MAPS_BROWSER_KEY: '',
      VITE_GOOGLE_MAPS_MAP_ID: '',
      DISCOVERY_MODE: places ? 'google' : publicProduction ? 'google' : 'demo',
      MAPS_TEST_ADAPTER_ENABLED: places ? 'true' : 'false',
      API_ORIGIN: places
        ? 'http://127.0.0.1:4102'
        : unavailable
          ? 'http://127.0.0.1:4199'
          : offline
            ? 'http://127.0.0.1:4101'
            : 'http://127.0.0.1:4100',
      PUBLIC_SITE_URL: `http://127.0.0.1:${port}`,
      PORT: port,
      HOST: '127.0.0.1',
    },
  }),
);
