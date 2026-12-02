import { ArrowUpRight, Dumbbell, Check } from 'lucide-react';
import { Photo } from '~/components/ui/photo';
import { LocationSearch } from '~/components/search/location-search';
import { useRouteLoaderData } from 'react-router';

export function HomeHero() {
  const real =
    (useRouteLoaderData('root') as { discoveryDefaultMode?: string } | undefined)
      ?.discoveryDefaultMode === 'google';
  return (
    <section className="hero-section page-wrap">
      <div className="hero-copy">
        <p className="eyebrow">
          <span className="accent-line" />
          YOUR CITY. YOUR GOALS. YOUR GYM.
        </p>
        <h1>
          Find your <br />
          perfect gym.
          <br />
          <span>
            Build your
            <br className="hero-break" /> best self.
          </span>
        </h1>
        <p className="hero-description">
          Discover nearby gyms, compare membership plans, find expert trainers, and take the first
          step toward your fitness goals.
        </p>
        <LocationSearch />
        <p className="hero-demo-label">
          {real
            ? 'Choose an area to request current provider results. Availability depends on approved provider configuration.'
            : 'Explore a synthetic demo. Live discovery is not connected.'}
        </p>
        <div className="hero-trust">
          <span>
            <Check size={14} aria-hidden="true" />
            Your goals, your pace
          </span>
          <span>
            <Check size={14} aria-hidden="true" />
            Made for India
          </span>
        </div>
      </div>
      <div className="hero-visual">
        <Photo
          image="weights"
          eager
          alt="Illustrative photograph of a gym training floor with weights and equipment"
        />
        <div className="hero-image-shade" />
        <div className="hero-vertical">FIND YOUR EVERYDAY STRONG</div>
        <div className="hero-photo-caption">
          <span className="lime-dot" />A SPACE TO BECOME MORE.
        </div>
        <div className="hero-note">
          <span className="icon-circle">
            <Dumbbell size={22} aria-hidden="true" />
          </span>
          <div>
            <strong>
              Your next chapter
              <br />
              starts here.
            </strong>
            <span>One step. One session. One day at a time.</span>
          </div>
          <ArrowUpRight size={24} aria-hidden="true" />
        </div>
        <span className="hero-photo-credit">Illustrative fitness photography · Unsplash</span>
      </div>
    </section>
  );
}
