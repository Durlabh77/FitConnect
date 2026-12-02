import type { Point, ExternalGym } from '@fitconnect/shared';

interface MapPort {
  fitBounds: (bounds: unknown, padding?: number) => void;
  panTo: (point: Point) => void;
}
interface MarkerPort extends HTMLElement {
  map: MapPort | null;
  zIndex: number;
  addListener: (name: string, fn: () => void) => { remove: () => void };
}
interface MapConstructors {
  Map: new (node: HTMLElement, options: Record<string, unknown>) => MapPort;
  LatLngBounds: new () => { extend: (point: Point) => void };
}
interface PinPort extends HTMLElement {
  background: string;
  glyphColor: string;
}
interface MarkerConstructors {
  AdvancedMarkerElement: new (options: Record<string, unknown>) => MarkerPort;
  PinElement: new (options: Record<string, unknown>) => PinPort;
}
interface Sdk {
  importLibrary: (name: string) => Promise<unknown>;
}
let loading: Promise<Sdk> | undefined;
export function loadGoogleMaps(key: string, nonce: string): Promise<Sdk> {
  if (loading) return loading;
  loading = new Promise<Sdk>((resolve, reject) => {
    const state = window as unknown as {
      google?: { maps: Sdk };
      fitConnectMapsReady?: () => void;
      gm_authFailure?: () => void;
    };
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      delete state.fitConnectMapsReady;
      script.remove();
      loading = undefined;
      reject(new Error('Map loading failed'));
    };
    state.fitConnectMapsReady = () => {
      clearTimeout(timer);
      delete state.fitConnectMapsReady;
      if (state.google?.maps) resolve(state.google.maps);
      else fail();
    };
    state.gm_authFailure = fail;
    const url = new URL('https://maps.googleapis.com/maps/api/js');
    url.searchParams.set('key', key);
    url.searchParams.set('v', 'quarterly');
    url.searchParams.set('loading', 'async');
    url.searchParams.set('callback', 'fitConnectMapsReady');
    url.searchParams.set('auth_referrer_policy', 'origin');
    script.src = url.toString();
    script.async = true;
    script.nonce = nonce;
    script.referrerPolicy = 'strict-origin';
    script.onerror = fail;
    const timer = setTimeout(fail, 12000);
    document.head.append(script);
  });
  return loading;
}
export async function createGoogleMap(
  node: HTMLElement,
  key: string,
  mapId: string,
  nonce: string,
  gyms: ExternalGym[],
  center: Point | null,
  onSelect: (id: string) => void,
  onFailure?: () => void,
) {
  const sdk = await loadGoogleMaps(key, nonce);
  const maps = (await sdk.importLibrary('maps')) as MapConstructors;
  const markers = (await sdk.importLibrary('marker')) as MarkerConstructors;
  const map = new maps.Map(node, {
    center: center ?? gyms.find((gym) => gym.point)?.point ?? { lat: 22.5, lng: 79 },
    zoom: 12,
    mapId,
    streetViewControl: false,
    mapTypeControl: false,
    fullscreenControl: true,
  });
  const state = window as unknown as { gm_authFailure?: () => void };
  const previousFailure = state.gm_authFailure;
  const authFailure = () => {
    previousFailure?.();
    onFailure?.();
  };
  state.gm_authFailure = authFailure;
  let instances: {
    id: string;
    marker: MarkerPort;
    pin: PinPort;
    listener: { remove: () => void };
    point: Point;
  }[] = [];
  function update(next: ExternalGym[], newCenter: Point | null) {
    for (const item of instances) {
      item.listener.remove();
      item.marker.map = null;
    }
    const bounds = new maps.LatLngBounds();
    let count = 0;
    instances = next
      .filter((gym) => gym.point)
      .map((gym, index) => {
        bounds.extend(gym.point!);
        count++;
        const marker = new markers.AdvancedMarkerElement({
          map,
          position: gym.point,
          title: gym.name,
          gmpClickable: true,
        });
        const pin = new markers.PinElement({
          background: '#C6F44B',
          borderColor: '#314228',
          glyphColor: '#10170A',
          glyphText: String(index + 1),
        });
        marker.append(pin);
        const listener = marker.addListener('click', () => onSelect(gym.id));
        return { id: gym.id, marker, pin, listener, point: gym.point! };
      });
    if (count > 1) map.fitBounds(bounds, 48);
    else if (instances[0]) map.panTo(instances[0].point);
    else if (newCenter) map.panTo(newCenter);
  }
  update(gyms, center);
  return {
    update,
    select: (id: string | null) => {
      for (const item of instances) {
        item.marker.zIndex = item.id === id ? 10 : 1;
        item.pin.background = item.id === id ? '#C6F44B' : '#CBD5E1';
        item.marker.setAttribute('data-selected', String(item.id === id));
        if (item.id === id) map.panTo(item.point);
      }
    },
    destroy: () => {
      if (state.gm_authFailure === authFailure) {
        if (previousFailure) state.gm_authFailure = previousFailure;
        else delete state.gm_authFailure;
      }
      for (const item of instances) {
        item.listener.remove();
        item.marker.map = null;
      }
      node.replaceChildren();
    },
  };
}
