import type { Router } from 'express';

/** Future modules expose routers only when their approved vertical slice is implemented. */
export interface ApiModule {
  id: string;
  router: Router;
}

export const moduleRegistry = [
  {
    id: 'demo-discovery',
    state: 'demo-only',
    responsibility: 'Local/test-only synthetic UI adapter; never live data',
  },
  { id: 'system', state: 'implemented', responsibility: 'Health, readiness and status contracts' },
  { id: 'authentication', state: 'planned', responsibility: 'Sessions and account recovery' },
  { id: 'gyms', state: 'planned', responsibility: 'Independently maintained gym profiles' },
  {
    id: 'discovery',
    state: 'live-acceptance-blocked',
    responsibility:
      'Guarded Google Places/geocoding adapter; transient source-separated search, details and comparison',
  },
  { id: 'ownership', state: 'planned', responsibility: 'Claims and authorized branch grants' },
  { id: 'trainers', state: 'planned', responsibility: 'Trainer profile and credential policies' },
  { id: 'dietitians', state: 'planned', responsibility: 'Qualified dietitian credential policies' },
  { id: 'bookings', state: 'planned', responsibility: 'Trial and consultation requests' },
  { id: 'users', state: 'planned', responsibility: 'Private account settings and favorites' },
  {
    id: 'administration',
    state: 'planned',
    responsibility: 'Independent review, moderation and audit',
  },
] as const;
