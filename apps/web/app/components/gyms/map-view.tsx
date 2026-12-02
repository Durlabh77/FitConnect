import { Map, MapPin } from 'lucide-react';
import { Link } from 'react-router';

/** M4 supplies a compliant provider implementation; no tiles or pretend locations. */
export interface DiscoveryMapProps {
  source: 'DEMO';
  gyms: readonly { id: string; name: string }[];
}
export function DiscoveryMap({ gyms }: DiscoveryMapProps) {
  return (
    <section className="map-placeholder" aria-label="Non-live map preview">
      <div className="map-grid" aria-hidden="true">
        <Map size={70} />
      </div>
      <div className="map-message">
        <span className="eyebrow">MAP PREVIEW · NOT LIVE</span>
        <h2>The map comes next.</h2>
        <p>
          No live map, coordinates or gym pins are shown. A compliant provider will be connected
          after approval. You can always browse the list.
        </p>
        <MapPin size={22} aria-hidden="true" />
      </div>
      <div className="map-alternative">
        <strong>Demo results in this view</strong>
        {gyms.map((gym) => (
          <Link to={`/gyms/${gym.id}`} key={gym.id}>
            {gym.name}
          </Link>
        ))}
        {!gyms.length ? <p>No matching demo results.</p> : null}
      </div>
    </section>
  );
}
