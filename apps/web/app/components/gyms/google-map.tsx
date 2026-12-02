import { useEffect, useRef, useState } from 'react';
import { useRouteLoaderData } from 'react-router';
import type { ExternalGym, Point } from '@fitconnect/shared';
import { Button } from '../ui/button';
import { mapsPublicConfigSchema } from '@fitconnect/shared';

export function GoogleDiscoveryMap({
  gyms,
  center,
  selected,
  onSelect,
}: {
  gyms: ExternalGym[];
  center: Point | null;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const node = useRef<HTMLDivElement>(null),
    handle = useRef<{
      update: (gyms: ExternalGym[], center: Point | null) => void;
      select: (id: string | null) => void;
      destroy: () => void;
    } | null>(null);
  const latest = useRef({ gyms, center });
  latest.current = { gyms, center };
  const [state, setState] = useState<'loading' | 'ready' | 'blocked' | 'error' | 'test'>('loading'),
    [attempt, setAttempt] = useState(0);
  const nonce = (useRouteLoaderData('root') as { nonce?: string } | undefined)?.nonce ?? '';
  useEffect(() => {
    let canceled = false;
    setState('loading');
    const controller = new AbortController();
    async function run() {
      try {
        const response = await fetch('/resources/maps-config', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Map configuration unavailable');
        const config = mapsPublicConfigSchema.parse(await response.json());
        if (canceled) return;
        if (config.test && latest.current.gyms.every((gym) => gym.source === 'TEST')) {
          setState('test');
          return;
        }
        if (!config.enabled || !config.key || !config.mapId) {
          setState('blocked');
          return;
        }
        if (latest.current.gyms.some((gym) => gym.source !== 'GOOGLE')) {
          setState('error');
          return;
        }
        const { createGoogleMap } = await import('~/features/live-discovery/google-maps');
        if (!node.current || canceled) return;
        const map = await createGoogleMap(
          node.current,
          config.key,
          config.mapId,
          nonce,
          latest.current.gyms,
          latest.current.center,
          onSelect,
          () => {
            if (!canceled) setState('error');
          },
        );
        if (canceled) {
          map.destroy();
          return;
        }
        handle.current = map;
        setState('ready');
      } catch {
        if (!canceled) setState('error');
      }
    }
    void run();
    return () => {
      canceled = true;
      controller.abort();
      handle.current?.destroy();
      handle.current = null;
    };
  }, [nonce, attempt, onSelect]);
  useEffect(() => {
    handle.current?.update(gyms, center);
    handle.current?.select(selected);
  }, [gyms, center, state]);
  useEffect(() => {
    handle.current?.select(selected);
  }, [selected, state]);
  return (
    <section className="live-map-panel" aria-label="Gym map">
      <div
        ref={node}
        className="google-map-canvas"
        hidden={state !== 'ready' && state !== 'loading'}
        aria-label="Interactive Google map"
      />
      {state === 'loading' ? (
        <p role="status">Loading map…</p>
      ) : state === 'blocked' ? (
        <div className="map-message">
          <h2>Map is not connected yet</h2>
          <p>Approved browser Maps configuration is required. You can continue using the list.</p>
        </div>
      ) : state === 'error' ? (
        <div className="map-message" role="alert">
          <h2>The map could not be loaded</h2>
          <p>Check the connection or browser configuration. List results remain available.</p>
          <Button onClick={() => setAttempt((value) => value + 1)}>Retry map</Button>
        </div>
      ) : state === 'test' ? (
        <div className="test-map">
          <strong>TEST MAP · No Google tiles or live locations</strong>
          <p>Deterministic marker interaction test adapter</p>
          <div className="test-map-markers">
            {gyms
              .filter((gym) => gym.point)
              .map((gym, index) => (
                <button
                  className={selected === gym.id ? 'selected-test-marker' : ''}
                  type="button"
                  key={gym.id}
                  aria-pressed={selected === gym.id}
                  onClick={() => onSelect(gym.id)}
                  aria-label={`Test marker: ${gym.name}`}
                >
                  <span>{index + 1}</span>
                  {gym.name}
                </button>
              ))}
          </div>
        </div>
      ) : null}
      {selected && gyms.find((gym) => gym.id === selected) ? (
        <div className="map-selected-summary" role="status">
          <strong>Selected: {gyms.find((gym) => gym.id === selected)!.name}</strong>
          <p>{gyms.find((gym) => gym.id === selected)!.address ?? 'Address not available'}</p>
        </div>
      ) : null}
    </section>
  );
}
