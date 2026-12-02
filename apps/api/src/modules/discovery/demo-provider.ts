import { selectDemoGyms, type DiscoveryProvider, type DemoGym } from '@fitconnect/shared';
import { demoGyms } from './demo-fixtures';

export const demoProvider: DiscoveryProvider<DemoGym> = {
  source: 'DEMO',
  search: async (query) => selectDemoGyms(demoGyms, query),
  details: async (id) => demoGyms.find((gym) => gym.id === id) ?? null,
};
