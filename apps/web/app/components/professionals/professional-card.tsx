import { ArrowUpRight, Video, BadgeInfo } from 'lucide-react';
import { Link } from 'react-router';
import type { SampleProfessional } from '~/data/demo/professionals';
export function ProfessionalCard({ professional: p }: { professional: SampleProfessional }) {
  return (
    <article className="professional-card">
      <div
        className={`professional-portrait portrait-${p.profession}`}
        role="img"
        aria-label="Illustrative monogram; no real person depicted"
      >
        <span>{p.initials}</span>
        <span className="portrait-tag">SAMPLE PROFILE</span>
      </div>
      <div className="professional-body">
        <span className="eyebrow">{p.specialty}</span>
        <h3>{p.name}</h3>
        <p>
          {p.experience} · <Video size={13} aria-hidden="true" /> {p.format}
        </p>
        <p className="verification-note">
          <BadgeInfo size={14} aria-hidden="true" />
          Not verified · Fictional example
        </p>
        <div className="professional-bottom">
          <span>
            {p.samplePriceMinor === null
              ? 'Rate not provided'
              : `Sample ₹${p.samplePriceMinor / 100} / session`}
          </span>
          <Link to={`/professionals/${p.id}`} aria-label={`View profile for ${p.name}`}>
            <ArrowUpRight size={21} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
