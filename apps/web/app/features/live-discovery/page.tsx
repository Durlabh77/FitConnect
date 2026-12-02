import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, useRouteLoaderData } from 'react-router';
import { filterExternalGyms, liveRadiusSchema } from '@fitconnect/shared';
import { useLiveDiscovery } from './context';
import { LocationSearch } from '~/components/search/location-search';
import { SelectField } from '~/components/gyms/filters';
import { ExternalGymCard } from '~/components/gyms/external-gym-card';
import { GoogleDiscoveryMap } from '~/components/gyms/google-map';
import { ResultsSkeleton } from '~/components/gyms/results-skeleton';
import { Button } from '~/components/ui/button';
import { EmptyState, ErrorState } from '~/components/ui/states';
import { useComparison } from '~/features/gym-comparison/context';
import { Drawer } from '~/components/ui/drawer';

export function LiveDiscoveryPage() {
  const demoAllowed = (useRouteLoaderData('root') as { diagnosticsEnabled?: boolean } | undefined)
    ?.diagnosticsEnabled;
  const live = useLiveDiscovery(),
    comparison = useComparison();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState(params);
  useEffect(() => setDraft(params), [params]);
  const query = draft.get('q') ?? '',
    parsedRadius = liveRadiusSchema.safeParse(draft.get('radius') ?? '5000'),
    radius = parsedRadius.success ? parsedRadius.data : 5000;
  const map = draft.get('view') === 'map',
    method = draft.get('method') === 'text' ? 'text' : 'nearby';
  const [filtersOpen, setFiltersOpen] = useState(false);
  const rating = Number(draft.get('minRating') ?? 0),
    open = draft.get('open') === 'true',
    type = draft.get('placeType') ?? '',
    sort = draft.get('liveSort') ?? 'relevance';
  const resolve = live.resolve,
    text = live.text;
  useEffect(() => {
    if (!query || !parsedRadius.success) return;
    const timer = setTimeout(() => {
      if (method === 'text') void text(query, radius);
      else void resolve(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, method, parsedRadius.success]); // Radius requests are explicit below; never per keystroke.
  useEffect(() => {
    if (params.has('lat') || params.has('lng')) {
      const clean = new URLSearchParams(params);
      clean.delete('lat');
      clean.delete('lng');
      setParams(clean, { replace: true });
    }
  }, [params, setParams]);
  const visible = useMemo(
    () =>
      filterExternalGyms(live.gyms, {
        rating: Number.isFinite(rating) ? rating : 0,
        open,
        type,
        sort,
      }),
    [live.gyms, rating, open, type, sort],
  );
  const select = useCallback(
    (id: string) => {
      live.select(id);
      document
        .getElementById('live-card-' + id.slice(2))
        ?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    },
    [live.select],
  );
  function change(key: string, value: string) {
    const next = new URLSearchParams(draft);
    if (value) next.set(key, value);
    else next.delete(key);
    setDraft(next);
    setParams(next, { preventScrollReset: true });
  }
  function retry() {
    if (live.center) void live.nearby(live.center, live.centerLabel, radius);
    else if (query) {
      if (method === 'text') void live.text(query, radius);
      else void live.resolve(query);
    }
  }
  const filterContent = (
    <>
      <SelectField
        label="Search radius"
        value={String(radius)}
        options={[2000, 5000, 10000, 15000, 20000].map((value) => ({
          value: String(value),
          label: `${value / 1000} km`,
        }))}
        onChange={(value) => {
          change('radius', value);
          if (live.center) void live.nearby(live.center, live.centerLabel, Number(value));
          else if (method === 'text' && query) void live.text(query, Number(value));
        }}
      />
      <SelectField
        label="Provider rating"
        value={String(rating)}
        options={[
          { value: '0', label: 'Any / unknown' },
          { value: '4', label: '4.0 and above' },
          { value: '4.5', label: '4.5 and above' },
        ]}
        onChange={(value) => change('minRating', value)}
      />
      <SelectField
        label="Provider gym type"
        value={type}
        options={[
          { value: '', label: 'All returned gyms' },
          { value: 'gym', label: 'Gym' },
          { value: 'fitness_center', label: 'Fitness center' },
        ]}
        onChange={(value) => change('placeType', value)}
      />
      <label className="check-label">
        <input
          type="checkbox"
          checked={open}
          onChange={(event) => change('open', event.target.checked ? 'true' : '')}
        />
        Reported open now
      </label>
      <SelectField
        label="Sort returned results"
        value={sort}
        options={[
          { value: 'relevance', label: 'Provider order' },
          { value: 'distance', label: 'Approximate distance' },
          { value: 'rating', label: 'Provider rating' },
        ]}
        onChange={(value) => change('liveSort', value)}
      />
      <p className="filter-help">
        Filters and sorting cover this returned sample only. Unknown values do not match positive
        filters. Membership price, equipment, amenities and women-only filters need independently
        verified partner records.
      </p>
      <Button
        variant="outline"
        onClick={() => {
          const next = new URLSearchParams();
          next.set('mode', 'google');
          if (query) next.set('q', query);
          setParams(next);
        }}
      >
        Reset result filters
      </Button>
    </>
  );
  return (
    <main id="main" className="page-wrap inner-page live-discovery-page">
      <div className="page-topline">
        <Link className="text-link" to="/">
          ← Home
        </Link>
        {demoAllowed && (
          <Link
            className="text-link"
            to="/gyms?mode=demo&q=Bengaluru"
            onClick={() => comparison.clear()}
          >
            Separate demo preview
          </Link>
        )}
      </div>
      <p className="eyebrow">REAL DISCOVERY · PROVIDER CONNECTION</p>
      <h1>
        Find your <span>training space.</span>
      </h1>
      <LocationSearch mode="google" initialQuery={query} key={query} compact />
      {!parsedRadius.success && (
        <div role="alert">
          Unsupported radius. Choose 2, 5, 10, 15 or 20 km.{' '}
          <button type="button" onClick={() => change('radius', '5000')}>
            Use 5 km
          </button>
        </div>
      )}
      <div className="live-search-options">
        <SelectField
          label="Search method"
          value={method}
          options={[
            { value: 'nearby', label: 'Resolve an area, then find nearby gyms' },
            { value: 'text', label: 'Text search for gyms by name / locality' },
          ]}
          onChange={(value) => change('method', value)}
        />
        <button
          className="text-button"
          type="button"
          onClick={() => {
            live.clear();
            comparison.clear();
          }}
        >
          Clear search and location data
        </button>
      </div>
      {live.meta?.source === 'TEST' ? (
        <div className="demo-notice">
          <strong>
            TEST FIXTURE RESULTS — synthetic provider HTTP responses, not actual Google listings
          </strong>
        </div>
      ) : null}
      {live.status === 'choices' ? (
        <section className="location-choices" aria-label="Choose a location">
          <h2>
            {live.candidates.length
              ? 'Which location did you mean?'
              : 'No matching location was returned'}
          </h2>
          <p>Choose a provider-resolved area. No coordinates are invented from the text.</p>
          {live.candidates.map((candidate) => (
            <button
              type="button"
              key={candidate.id}
              onClick={() => void live.nearby(candidate.point, candidate.label, radius)}
            >
              {candidate.label}
              {candidate.approximate ? <span>Approximate area center</span> : null}
            </button>
          ))}
        </section>
      ) : null}
      <div className="live-toolbar">
        <p role="status">
          {live.status === 'ready'
            ? `${visible.length} of ${live.gyms.length} returned gyms${live.centerLabel ? ' · ' + live.centerLabel : ''}`
            : 'Choose an area or explicitly use your current location.'}
        </p>
        <div>
          <button
            type="button"
            className="filter-toggle"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            Result filters
          </button>
          <button
            type="button"
            className="text-button"
            aria-pressed={!map}
            onClick={() => change('view', '')}
          >
            List view
          </button>
          <button
            type="button"
            className="text-button"
            aria-pressed={map}
            onClick={() => change('view', 'map')}
          >
            Load map view
          </button>
        </div>
      </div>
      <div className={`live-discovery-layout ${map ? 'with-map' : ''}`}>
        <aside className="live-filters" aria-label="Live result filters">
          {filterContent}
        </aside>
        <div
          className={`live-results ${map && live.gyms.length && live.status === 'ready' ? 'map-selected' : ''}`}
          aria-busy={live.status === 'loading'}
        >
          {live.status === 'loading' ? (
            <ResultsSkeleton />
          ) : live.status === 'error' ? (
            <ErrorState
              headingLevel={2}
              title="Real discovery is unavailable"
              description={live.error}
              action={<Button onClick={retry}>Retry real discovery</Button>}
            />
          ) : live.status === 'expired' ? (
            <EmptyState
              title="Search data cleared"
              description="Provider details and location are kept only temporarily. Search again to retrieve current data."
              action={<Button onClick={retry}>Search again</Button>}
            />
          ) : live.status === 'ready' && !visible.length ? (
            <EmptyState
              title="No gyms match the returned results"
              description="Try another area, radius or result filter. Provider coverage is limited and does not guarantee every gym."
            />
          ) : live.status === 'ready' ? (
            <>
              <p className="results-disclosure">
                {live.meta?.warnings.join(' ')} No real membership prices, facilities or trials are
                inferred.
              </p>
              <div className="gym-grid live-gym-grid">
                {visible.map((gym) => (
                  <ExternalGymCard
                    key={gym.id}
                    gym={gym}
                    selected={live.selected === gym.id}
                    onSelect={select}
                  />
                ))}
              </div>
              {live.meta?.nextPageToken && live.pages < 3 ? (
                <Button onClick={() => void live.text(query, radius, true)}>
                  Load next provider page
                </Button>
              ) : null}
            </>
          ) : live.status !== 'choices' ? (
            <EmptyState
              title="Choose your search location"
              description="Enter an Indian city, locality or PIN, or explicitly use browser location. Real searches need approved provider access."
            />
          ) : null}
        </div>
        {map && live.gyms.length ? (
          <GoogleDiscoveryMap
            gyms={visible}
            center={live.center}
            selected={live.selected}
            onSelect={select}
          />
        ) : null}
      </div>
      <Drawer title="Live result filters" open={filtersOpen} onClose={() => setFiltersOpen(false)}>
        {filterContent}
        <Button onClick={() => setFiltersOpen(false)}>Show real results</Button>
      </Drawer>
    </main>
  );
}
