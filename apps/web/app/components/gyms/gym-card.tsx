import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, Heart, MapPin, Star, Check } from 'lucide-react';
import { monthlyPrice, type DemoGym } from '@fitconnect/shared';
import { Photo } from '../ui/photo';
import { useComparison } from '~/features/gym-comparison/context';

export function GymCard({ gym }: { gym: DemoGym }) {
  const [saved, setSaved] = useState(false);
  const { selected, toggle } = useComparison();
  return (
    <article className="gym-card">
      <div className="gym-card-photo">
        <Photo
          image={gym.image}
          alt={`Illustrative fitness photograph for ${gym.name}; not actual premises`}
        />
        <span className="image-badge">SYNTHETIC DEMO</span>
        <button
          type="button"
          className={`favorite-button ${saved ? 'saved' : ''}`}
          aria-label={`${saved ? 'Unsave' : 'Save'} ${gym.name} temporarily`}
          aria-pressed={saved}
          onClick={() => setSaved(!saved)}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>
      <div className="gym-card-body">
        <div className="card-overline">
          <span>{gym.type}</span>
          <span>
            {gym.rating !== null ? (
              <>
                <Star size={13} aria-hidden="true" /> {gym.rating}{' '}
                <span className="muted">({gym.reviewCount} sample)</span>
              </>
            ) : (
              'Rating unavailable'
            )}
          </span>
        </div>
        <h3>
          <Link to={`/gyms/${gym.id}`}>{gym.name}</Link>
        </h3>
        <p className="gym-location">
          <MapPin size={14} aria-hidden="true" />
          {gym.area}, {gym.city}
        </p>
        <p className="sr-only">Distance unavailable. Ownership unverified. Sample facts only.</p>
        <div className="amenity-chips">
          {gym.amenities ? (
            gym.amenities.slice(0, 3).map((item) => (
              <span key={item}>
                <Check size={12} aria-hidden="true" />
                {item}
              </span>
            ))
          ) : (
            <span>Amenities not provided</span>
          )}
        </div>
        <div className="gym-card-bottom">
          <div>
            <span className="price-caption">SAMPLE MEMBERSHIP</span>
            <strong>{monthlyPrice(gym.monthlyPriceMinor)}</strong>
          </div>
          <Link
            className="detail-arrow"
            to={`/gyms/${gym.id}`}
            aria-label={`View details for ${gym.name}`}
          >
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
        </div>
        <div className="card-actions">
          <label>
            <input
              type="checkbox"
              checked={selected.some((item) => item.id === gym.id)}
              onChange={() => toggle(gym)}
            />{' '}
            Compare <span className="sr-only">{gym.name}</span>
          </label>
          <span>{saved ? 'Saved for this view only' : 'No verified partner status'}</span>
        </div>
      </div>
    </article>
  );
}
