import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { DemoNotice } from '~/components/gyms/demo-notice';
import { ProfessionalCard } from '~/components/professionals/professional-card';
import { sampleProfessionals } from '~/data/demo/professionals';

export function FeaturedTrainers({ professionals }: { professionals: boolean }) {
  return (
    <section className="section section-raised">
      <div className="page-wrap">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A LITTLE GUIDANCE. A STRONGER START.</p>
            <h2>
              Your goals.
              <br />
              <span>The right support.</span>
            </h2>
          </div>
          <Link className="text-link" to="/trainers">
            Find a trainer <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <p className="section-copy">
          Explore how trainer profiles will look. These are fictional examples; no professional has
          been verified or is available to book.
        </p>
        {professionals ? (
          <>
            <DemoNotice compact />
            <div className="professional-grid">
              {sampleProfessionals
                .filter((p) => p.profession === 'trainer')
                .slice(0, 3)
                .map((p) => (
                  <ProfessionalCard key={p.id} professional={p} />
                ))}
            </div>
          </>
        ) : (
          <p className="content-empty">
            Verified trainer profiles will appear after credential review is available.
          </p>
        )}
      </div>
    </section>
  );
}
