import { Link } from 'react-router';
import { MapPin, Star, ArrowUpRight } from 'lucide-react';
import { monthlyPrice, type ExternalGym } from '@fitconnect/shared';
import { useComparison } from '~/features/gym-comparison/context';
import { ProviderAttribution, DirectionsLink } from './provider-attribution';

export function ExternalGymCard({
  gym,
  selected,
  onSelect,
}: {
  gym: ExternalGym;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const comparison = useComparison();
  return (
    <article
      id={`live-card-${gym.placeId}`}
      className={`gym-card external-gym-card ${selected ? 'selected-gym' : ''}`}
    >
      <div className="external-card-heading">
        <span className="icon-circle">
          <MapPin aria-hidden="true" size={23} />
        </span>
        <div>
          <span className="eyebrow">
            {gym.source === 'TEST' ? 'SYNTHETIC HTTP TEST FIXTURE' : 'GOOGLE PLACES'}
          </span>
          <h3>
            <Link to={`/gyms/${encodeURIComponent(gym.id)}`}>{gym.name}</Link>
          </h3>
        </div>
      </div>
      <div className="gym-card-body">
        <p className="gym-location">{gym.address ?? 'Address not available'}</p>
        <div className="live-fact-line">
          <span>
            <Star size={14} aria-hidden="true" />
            {gym.rating === null
              ? 'Rating not available'
              : `${gym.rating} (${gym.reviewCount ?? 'unknown'} ${gym.source === 'GOOGLE' ? 'Google' : 'fixture'} ratings)`}
          </span>
          <span>
            {gym.distanceMeters === null
              ? 'Distance not available'
              : `${(gym.distanceMeters / 1000).toFixed(1)} km · approx. straight line`}
          </span>
        </div>
        <p className="small-print">
          {gym.openNow === null
            ? 'Current opening status not available'
            : gym.openNow
              ? 'Reported open now'
              : 'Reported closed now'}{' '}
          · {gym.types.includes('fitness_center') ? 'Fitness center' : 'Gym'}
        </p>
        <ProviderAttribution gym={gym} />
        <div className="owned-facts">
          <strong>FitConnect partner information</strong>
          <p>
            {gym.partner
              ? 'Verified ownership · Independent partner record'
              : 'Not a verified FitConnect partner'}
          </p>
          <span>
            {gym.partner
              ? monthlyPrice(gym.partner.monthlyPriceMinor)
              : 'Membership price, facilities and equipment not available'}
          </span>
        </div>
        <div className="live-card-actions">
          <button
            type="button"
            className="text-button"
            aria-pressed={selected}
            onClick={() => onSelect(gym.id)}
          >
            Select {gym.name} on map
          </button>
          <Link className="text-link" to={`/gyms/${encodeURIComponent(gym.id)}`}>
            View details <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="card-actions">
          <label>
            <input
              type="checkbox"
              checked={comparison.selected.some((item) => item.id === gym.id)}
              onChange={() => comparison.toggle({ id: gym.id, name: gym.name })}
            />
            Compare <span className="sr-only">{gym.name}</span>
          </label>
          <span>No trial inventory</span>
        </div>
        <DirectionsLink gym={gym} />
      </div>
    </article>
  );
}
