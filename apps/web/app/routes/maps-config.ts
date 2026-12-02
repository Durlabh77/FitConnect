import { data } from 'react-router';
import { discoveryConfig } from '~/lib/config.server';
export function loader() {
  const config = discoveryConfig();
  return data(
    {
      enabled: config.ENABLE_LIVE_MAPS === 'true',
      test: config.MAPS_TEST_ADAPTER_ENABLED === 'true',
      key: config.ENABLE_LIVE_MAPS === 'true' ? config.VITE_GOOGLE_MAPS_BROWSER_KEY : '',
      mapId: config.ENABLE_LIVE_MAPS === 'true' ? config.VITE_GOOGLE_MAPS_MAP_ID : '',
    },
    { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
  );
}
