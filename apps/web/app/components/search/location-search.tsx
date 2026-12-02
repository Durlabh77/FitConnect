import { useState } from 'react';
import { Form, useNavigation, useNavigate, useRouteLoaderData } from 'react-router';
import { LocateFixed, Search, X, ArrowUpRight } from 'lucide-react';
import { discoveryQuerySchema, pointSchema } from '@fitconnect/shared';
import { useLiveDiscovery } from '~/features/live-discovery/context';
import { Button } from '../ui/button';
import { LoadingIndicator } from '../ui/states';

export function LocationSearch({
  initialQuery = '',
  compact = false,
  mode: modeProp,
}: {
  initialQuery?: string;
  compact?: boolean;
  mode?: 'demo' | 'google';
}) {
  const config = useRouteLoaderData('root') as
    { discoveryDefaultMode?: 'demo' | 'google' } | undefined;
  const mode = modeProp ?? config?.discoveryDefaultMode ?? 'demo',
    live = useLiveDiscovery(),
    navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [error, setError] = useState('');
  const [location, setLocation] = useState('');
  const [locating, setLocating] = useState(false);
  const navigation = useNavigation();
  const searching = navigation.state !== 'idle' && navigation.location?.pathname === '/gyms';
  function locate() {
    if (!navigator.geolocation) {
      setLocation('Location is unavailable in this browser. Enter a city, area or PIN instead.');
      return;
    }
    setLocating(true);
    setLocation('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        if (mode === 'google') {
          const point = pointSchema.safeParse({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          if (!point.success) {
            setLocation('The browser returned an invalid location. Enter an area instead.');
            return;
          }
          void live.nearby(point.data, 'Current location', 5000);
          void navigate('/gyms?mode=google&location=current');
          return;
        }
        setLocation(
          'Location permission received. Live discovery is not connected; enter Bengaluru to explore the demo. Your coordinates are not saved.',
        );
      },
      (geoError) => {
        setLocating(false);
        setLocation(
          'Location could not be accessed. ' +
            (geoError.code === 1
              ? 'Permission was denied. '
              : geoError.code === 3
                ? 'The location request timed out. '
                : 'Browser location is unavailable. ') +
            'You can still enter a city, area or PIN.',
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 },
    );
  }
  return (
    <div className={`location-search ${compact ? 'compact-search' : ''}`}>
      <Form
        role="search"
        aria-label="Find gyms by location"
        action="/gyms"
        method="get"
        onSubmit={(event) => {
          const parsed = discoveryQuerySchema.shape.q.safeParse(query);
          if (!parsed.success || !query.trim()) {
            event.preventDefault();
            setError(
              parsed.success
                ? 'Enter a city, area or six-digit PIN.'
                : 'Enter a valid city, area or six-digit Indian PIN.',
            );
          } else setError('');
        }}
      >
        {mode === 'google' ? <input type="hidden" name="mode" value="google" /> : null}
        <label htmlFor={compact ? 'results-location' : 'hero-location'}>
          Where do you want to train?
        </label>
        <div className="search-line">
          <div className="search-input-wrap">
            <Search size={20} aria-hidden="true" />
            <input
              id={compact ? 'results-location' : 'hero-location'}
              name="q"
              type="search"
              placeholder="Enter city, area, or PIN code"
              maxLength={120}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setError('');
              }}
              aria-invalid={!!error}
              aria-describedby={error ? 'location-error' : 'location-hint'}
              required
            />
            {query ? (
              <button
                type="button"
                className="clear-search"
                aria-label="Clear location"
                onClick={() => {
                  setQuery('');
                  document.getElementById(compact ? 'results-location' : 'hero-location')?.focus();
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <Button type="submit" disabled={searching}>
            {searching ? (
              <LoadingIndicator label="Searching…" announce={false} />
            ) : (
              <>
                Search gyms <ArrowUpRight size={18} aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
        {error ? (
          <p className="form-error" id="location-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="search-meta">
          <button type="button" className="text-button" onClick={locate} disabled={locating}>
            <LocateFixed size={15} aria-hidden="true" />
            {locating ? 'Getting location…' : 'Use my location'}
          </button>
          <span id="location-hint">
            {mode === 'demo'
              ? 'Demo: try Bengaluru or 560038'
              : 'City, locality or six-digit Indian PIN'}
          </span>
        </div>
        <p className="sr-only">
          Location permission is optional. Live discovery is unavailable; coordinates are never
          placed in the URL.
        </p>
        {location ? (
          <p className="location-feedback" role="status">
            {location}
          </p>
        ) : null}
      </Form>
    </div>
  );
}
