import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { demoGymSchema, discoveryQuerySchema } from '@fitconnect/shared';
import { SiteLayout } from '../app/components/layout/site-layout';
import { LocationSearch } from '../app/components/search/location-search';
import { GymFilters } from '../app/components/gyms/filters';
import { GymCard } from '../app/components/gyms/gym-card';
import { DiscoveryMap } from '../app/components/gyms/map-view';
import { ComparisonProvider } from '../app/features/gym-comparison/context';
import { DemoNotice } from '../app/components/gyms/demo-notice';
import { LiveDiscoveryProvider } from '../app/features/live-discovery/context';

describe('marketplace components and native semantics', () => {
  it('renders real router navigation, labeled optional location controls and disabled account boundaries', () => {
    const router = createMemoryRouter([
      {
        path: '/',
        element: createElement(SiteLayout, {
          children: createElement(LiveDiscoveryProvider, {
            children: createElement(LocationSearch, { initialQuery: 'Bengaluru' }),
          }),
        }),
      },
    ]);
    const html = renderToStaticMarkup(createElement(RouterProvider, { router }));
    expect(html).toContain('Primary navigation');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('Fitness resources');
    expect(html).toContain('For gym owners');
    expect(html).toContain('name="q"');
    expect(html).toContain('value="Bengaluru"');
    expect(html).toContain('Use my location');
    expect(html).toContain('Clear location');
  });
  it('associates controlled filters with labels, preserves selections and marks distance unsupported', () => {
    const html = renderToStaticMarkup(
      createElement(GymFilters, {
        query: discoveryQuerySchema.parse({ amenities: ['Lockers'], price: '1500' }),
        change: () => undefined,
        clear: () => undefined,
      }),
    );
    expect(html).toContain('Sample monthly price');
    expect(html).toContain('value="1500" selected=""');
    expect(html).toContain('checked=""');
    expect(html).toContain('Distance radius — unavailable');
    expect(html).toContain('disabled=""');
    expect(html).toContain('Unknown prices do not match a price filter');
  });
  it('renders unverified cards with explicit missing facts and temporary comparison/favorite semantics', () => {
    const gym = demoGymSchema.parse({
      id: 'demo-unknown',
      name: 'Unknown — Demo',
      area: 'Example area',
      city: 'Bengaluru',
      pin: '560038',
      type: 'Strength studio',
      image: 'weights',
      overview: 'Synthetic',
      amenities: null,
      equipment: null,
      monthlyPriceMinor: null,
      rating: null,
      reviewCount: null,
      opensAt: null,
      closesAt: null,
      womenOnly: null,
      goals: [],
      source: 'DEMO',
      verification: 'UNVERIFIED',
    });
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        {},
        createElement(ComparisonProvider, { children: createElement(GymCard, { gym }) }),
      ),
    );
    expect(html).toContain('SYNTHETIC DEMO');
    expect(html).toContain('Price not provided');
    expect(html).toContain('Rating unavailable');
    expect(html).toContain('Amenities not provided');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('not actual premises');
    expect(html).not.toContain('₹0');
  });
  it('labels all demonstration content and supplies a useful map alternative without live tiles', () => {
    expect(renderToStaticMarkup(createElement(DemoNotice))).toContain(
      'All gyms, profiles, prices and ratings are synthetic examples',
    );
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        {},
        createElement(DiscoveryMap, {
          source: 'DEMO',
          gyms: [{ id: 'demo-example', name: 'Example — Demo' }],
        }),
      ),
    );
    expect(html).toContain('MAP PREVIEW · NOT LIVE');
    expect(html).toContain('Example — Demo');
    expect(html).not.toContain('<iframe');
  });
});
