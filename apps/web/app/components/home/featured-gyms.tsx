import { Link, useRouteLoaderData } from 'react-router';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { GymCard } from '~/components/gyms/gym-card';
import { DemoNotice } from '~/components/gyms/demo-notice';
import type { DemoGym } from '@fitconnect/shared';

export function FeaturedGyms({ gyms, unavailable }: { gyms: DemoGym[]; unavailable: boolean }) {
  const real =
    (useRouteLoaderData('root') as { discoveryDefaultMode?: string } | undefined)
      ?.discoveryDefaultMode === 'google';
  return (
    <section className="section section-raised">
      <div className="page-wrap">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SPACES THAT MOVE YOU</p>
            <h2>
              Your next gym.
              <br />
              <span>Your kind of energy.</span>
            </h2>
          </div>
          <Link className="text-link" to="/gyms?q=Bengaluru">
            {real ? 'Explore gyms' : 'Explore demo gyms'}{' '}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        {!real && <DemoNotice />}
        {gyms.length ? (
          <div className="gym-grid home-gym-grid">
            {gyms.map((gym) => (
              <GymCard key={gym.id} gym={gym} />
            ))}
          </div>
        ) : (
          <div className="content-empty">
            <h3>
              {real
                ? 'Your search starts with your area'
                : unavailable
                  ? 'The demo could not be loaded'
                  : 'Live gym discovery is not connected yet'}
            </h3>
            <p>
              {real
                ? 'Choose a city, locality or PIN code. Current provider results show available facts and their source; no listings load before your search.'
                : unavailable
                  ? 'Check that the API is running, then retry from the discovery page.'
                  : 'There are no verified partner listings to display. Demo fixtures are available only in local development.'}
            </p>
            <Link to="/gyms" className="text-link">
              Open discovery <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
