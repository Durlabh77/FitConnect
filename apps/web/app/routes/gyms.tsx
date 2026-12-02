import { useEffect, useState } from 'react';
import {
  Link,
  data,
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
  type LoaderFunctionArgs,
} from 'react-router';
import { List, Map, SlidersHorizontal, ArrowLeft } from 'lucide-react';
import { readDiscoveryQuery, discoveryQuerySchema, type DiscoveryQuery } from '@fitconnect/shared';
import { demoClient, noStoreHeaders } from '~/lib/discovery.server';
import { LocationSearch } from '~/components/search/location-search';
import { GymCard } from '~/components/gyms/gym-card';
import { GymFilters, SelectField } from '~/components/gyms/filters';
import { DemoNotice } from '~/components/gyms/demo-notice';
import { DiscoveryMap } from '~/components/gyms/map-view';
import { ResultsSkeleton } from '~/components/gyms/results-skeleton';
import { Button } from '~/components/ui/button';
import { Drawer } from '~/components/ui/drawer';
import { EmptyState, ErrorState } from '~/components/ui/states';
import { discoveryMode } from '~/lib/config.server';
import { LiveDiscoveryPage } from '~/features/live-discovery/page';

export const headers = noStoreHeaders;
export function meta() {
  return [
    { title: 'Explore gyms · FitConnect demo' },
    {
      name: 'description',
      content:
        'Explore synthetic gym listings with honest filters and up to three comparisons. Live discovery is not connected.',
    },
  ];
}
export async function loader({ request }: LoaderFunctionArgs) {
  if (discoveryMode(new URL(request.url)) === 'google')
    return { query: discoveryQuerySchema.parse({}), gyms: [], state: 'google' as const };
  const parsed = readDiscoveryQuery(new URL(request.url).searchParams);
  const query = parsed.success ? parsed.data : discoveryQuerySchema.parse({});
  const client = demoClient();
  if (!parsed.success) return data({ query, gyms: [], state: 'invalid' as const }, { status: 400 });
  if (!client) return { query, gyms: [], state: 'disabled' as const };
  if (!query.q && !query.goal) return { query, gyms: [], state: 'prompt' as const };
  try {
    return { query, gyms: (await client.demoSearch(query)).data, state: 'ready' as const };
  } catch {
    return data({ query, gyms: [], state: 'error' as const }, { status: 503 });
  }
}
export default function GymsPage() {
  const result = useLoaderData<typeof loader>();
  return result.state === 'google' ? <LiveDiscoveryPage /> : <DemoGymsPage />;
}
function DemoGymsPage() {
  const { query, gyms, state } = useLoaderData<typeof loader>();
  const [draftQuery, setDraftQuery] = useState(query);
  useEffect(() => {
    setDraftQuery(query);
  }, [query]);
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const map = params.get('view') === 'map';
  const busy = navigation.state !== 'idle' || revalidator.state !== 'idle';
  function change(key: keyof DiscoveryQuery, value: string | string[]) {
    const draft = discoveryQuerySchema.parse({ ...draftQuery, [key]: value });
    setDraftQuery(draft);
    const next = new URLSearchParams(params);
    for (const [field, selected] of Object.entries(draft)) {
      next.delete(field);
      if (Array.isArray(selected)) selected.forEach((item) => next.append(field, item));
      else if (selected) next.set(field, selected);
    }
    setParams(next, { preventScrollReset: true });
  }
  function clear() {
    setDraftQuery(discoveryQuerySchema.parse({ q: query.q }));
    const next = new URLSearchParams();
    if (query.q) next.set('q', query.q);
    setParams(next, { preventScrollReset: true });
  }
  const filterContents = <GymFilters query={draftQuery} change={change} clear={clear} />;
  return (
    <main id="main" className="market-main discovery-page page-wrap">
      <div className="page-topline">
        <Link to="/" className="text-link">
          <ArrowLeft size={14} aria-hidden="true" />
          Home
        </Link>
        <span>FIND YOUR NEXT SPACE</span>
      </div>
      <div className="section-heading discovery-title">
        <div>
          <p className="eyebrow">YOUR ROUTINE STARTS WITH THE RIGHT PLACE</p>
          <h1>
            Explore <span>gyms.</span>
          </h1>
        </div>
        <p>Find the space that feels like you.</p>
      </div>
      <LocationSearch key={query.q} initialQuery={query.q} compact />
      <DemoNotice />
      <div className="discovery-layout">
        <aside className="desktop-filters" aria-label="Gym filters">
          {filterContents}
        </aside>
        <div className="results-area" aria-busy={busy}>
          <div className="results-toolbar">
            <div>
              <h2>
                {state === 'ready'
                  ? `${gyms.length} demo ${gyms.length === 1 ? 'gym' : 'gyms'}`
                  : 'Your next training space'}
              </h2>
              <p>{query.q ? `Search: ${query.q}` : 'Choose a city, area or PIN to begin.'}</p>
            </div>
            <div className="results-controls">
              <button type="button" className="filter-toggle" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal size={16} aria-hidden="true" />
                Filters
              </button>
              <SelectField
                label="Sort results"
                value={draftQuery.sort}
                options={[
                  { value: 'relevance', label: 'Relevance' },
                  { value: 'price', label: 'Sample price: low to high' },
                  { value: 'rating', label: 'Sample rating: high to low' },
                  ...(query.sort === 'distance'
                    ? [{ value: 'distance', label: 'Distance unavailable' }]
                    : []),
                ]}
                onChange={(value) => change('sort', value)}
              />
              <div className="view-toggle" role="group" aria-label="Results presentation">
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={!map}
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.delete('view');
                    setParams(next, { preventScrollReset: true });
                  }}
                >
                  <List size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Map preview"
                  aria-pressed={map}
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set('view', 'map');
                    setParams(next, { preventScrollReset: true });
                  }}
                >
                  <Map size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
          <p className="results-disclosure">
            Synthetic sample facts · No verified prices or live inventory · Distances unavailable
            {query.sort === 'distance'
              ? ' · Distance sort cannot be applied; original demo order retained.'
              : ''}
          </p>
          {busy ? (
            <ResultsSkeleton />
          ) : state === 'error' ? (
            <ErrorState
              headingLevel={2}
              title="Discovery is temporarily unavailable"
              description="The demo service could not be reached. Check the API connection and try again. No live or fallback listings are shown."
              action={
                <Button onClick={() => void revalidator.revalidate()}>Retry discovery</Button>
              }
            />
          ) : state === 'disabled' ? (
            <EmptyState
              title="Live discovery is not connected"
              description="Demo fixtures are disabled in this environment. Live provider and partner integrations require approval before real listings can appear."
            />
          ) : state === 'invalid' ? (
            <EmptyState
              title="Check your search filters"
              description="A search value is invalid. Use a city, area or six-digit PIN and the available filter controls."
              action={
                <Button asChild>
                  <Link to="/gyms">Start a new search</Link>
                </Button>
              }
            />
          ) : state === 'prompt' ? (
            <EmptyState
              title="Where will you find your next step?"
              description="Enter a city, area or PIN above. Try Bengaluru for fictional demo listings; no live search is performed."
              action={
                <Button asChild>
                  <Link to="/gyms?q=Bengaluru">Explore the Bengaluru demo</Link>
                </Button>
              }
            />
          ) : !gyms.length ? (
            <EmptyState
              title="No demo gyms match your filters"
              description="Try another area or reset the filters. Demo fixtures cover a few fictional Bengaluru examples only."
              action={<Button onClick={clear}>Reset filters</Button>}
            />
          ) : map ? (
            <DiscoveryMap source="DEMO" gyms={gyms} />
          ) : (
            <div className="gym-grid">
              {gyms.map((gym) => (
                <GymCard gym={gym} key={gym.id} />
              ))}
            </div>
          )}
        </div>
      </div>
      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
        {filterContents}
        <Button onClick={() => setFiltersOpen(false)}>Show results</Button>
      </Drawer>
    </main>
  );
}
