import { createContext, useContext, useRef, useState, useEffect, type ReactNode } from 'react';
import {
  locationsResponseSchema,
  placesResponseSchema,
  type ExternalGym,
  type Point,
  type LocationCandidate,
  type PlacesResponse,
} from '@fitconnect/shared';
import { requestDiscovery, discoveryError } from './client';

interface DiscoveryState {
  gyms: ExternalGym[];
  candidates: LocationCandidate[];
  center: Point | null;
  centerLabel: string;
  status: 'idle' | 'loading' | 'ready' | 'choices' | 'error' | 'expired';
  error: string;
  meta: PlacesResponse['meta'] | null;
  selected: string | null;
  pages: number;
  select: (id: string) => void;
  resolve: (query: string) => Promise<void>;
  nearby: (center: Point, label: string, radius: number) => Promise<void>;
  text: (query: string, radius: number, more?: boolean) => Promise<void>;
  clear: () => void;
}
const Context = createContext<DiscoveryState | null>(null);
export function LiveDiscoveryProvider({ children }: { children: ReactNode }) {
  const [gyms, setGyms] = useState<ExternalGym[]>([]),
    [candidates, setCandidates] = useState<LocationCandidate[]>([]),
    [center, setCenter] = useState<Point | null>(null),
    [centerLabel, setCenterLabel] = useState('');
  const [status, setStatus] = useState<DiscoveryState['status']>('idle'),
    [error, setError] = useState(''),
    [meta, setMeta] = useState<DiscoveryState['meta']>(null),
    [selected, select] = useState<string | null>(null),
    [pages, setPages] = useState(0);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!gyms.length && !candidates.length) return;
    const timer = setTimeout(() => {
      setGyms([]);
      setCandidates([]);
      setCenter(null);
      setMeta(null);
      setStatus('expired');
    }, 300000);
    return () => clearTimeout(timer);
  }, [gyms, candidates]);
  function begin() {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setStatus('loading');
    setError('');
    return controller;
  }
  function failed(value: unknown, controller: AbortController) {
    if (!controller.signal.aborted) {
      setGyms([]);
      setMeta(null);
      setError(discoveryError(value));
      setStatus('error');
    }
  }
  async function resolve(query: string) {
    const controller = begin();
    setGyms([]);
    setCandidates([]);
    setCenter(null);
    setMeta(null);
    try {
      const response = locationsResponseSchema.parse(
        await requestDiscovery({ operation: 'resolve', query }, controller.signal),
      );
      if (controller.signal.aborted) return;
      setCandidates(response.data);
      setStatus('choices');
    } catch (value) {
      failed(value, controller);
    }
  }
  async function nearby(point: Point, label: string, radius: number) {
    const controller = begin();
    setCenter(point);
    setCenterLabel(label);
    setCandidates([]);
    select(null);
    setPages(1);
    try {
      const response = placesResponseSchema.parse(
        await requestDiscovery(
          { operation: 'nearby', ...point, radius: radius as 2000 | 5000 | 10000 | 15000 | 20000 },
          controller.signal,
        ),
      );
      if (controller.signal.aborted) return;
      setGyms(response.data);
      setMeta(response.meta);
      setStatus('ready');
    } catch (value) {
      failed(value, controller);
    }
  }
  async function text(query: string, radius: number, more = false) {
    const controller = begin();
    const token = more ? meta?.nextPageToken : undefined;
    try {
      const response = placesResponseSchema.parse(
        await requestDiscovery(
          {
            operation: 'text',
            query,
            radius: radius as 2000 | 5000 | 10000 | 15000 | 20000,
            ...(center ? { center } : {}),
            ...(token ? { pageToken: token } : {}),
          },
          controller.signal,
        ),
      );
      if (controller.signal.aborted) return;
      setCandidates([]);
      setGyms((previous) =>
        more
          ? [...new Map([...previous, ...response.data].map((gym) => [gym.id, gym])).values()]
          : response.data,
      );
      setMeta(response.meta);
      setPages((previous) => (more ? previous + 1 : 1));
      setStatus('ready');
    } catch (value) {
      failed(value, controller);
    }
  }
  function clear() {
    abort.current?.abort();
    setGyms([]);
    setCandidates([]);
    setCenter(null);
    setCenterLabel('');
    setMeta(null);
    setError('');
    select(null);
    setStatus('idle');
  }
  return (
    <Context.Provider
      value={{
        gyms,
        candidates,
        center,
        centerLabel,
        status,
        error,
        meta,
        selected,
        pages,
        select,
        resolve,
        nearby,
        text,
        clear,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useLiveDiscovery() {
  const value = useContext(Context);
  if (!value) throw new Error('Discovery provider required.');
  return value;
}
