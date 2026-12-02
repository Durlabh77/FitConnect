import { Link } from 'react-router';
import {
  ArrowUpRight,
  ArrowRight,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
  Compass,
  Heart,
  MoveUpRight,
  Check,
} from 'lucide-react';
import { goalLabels } from '@fitconnect/shared';
import { Button } from '~/components/ui/button';
import { Photo } from '~/components/ui/photo';

export function HowItWorks() {
  return (
    <section className="section page-wrap how-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">LESS SEARCHING. MORE STARTING.</p>
          <h2>
            A better fit.
            <br />
            <span>In three simple steps.</span>
          </h2>
        </div>
        <p>
          From your first search to your next training space.
          <br />
          Here’s the journey we’re building.
        </p>
      </div>
      <div className="how-grid">
        {[
          {
            icon: MapPin,
            title: 'Discover your space',
            copy: 'Explore gyms around your area, with the details that matter to your routine.',
          },
          {
            icon: SlidersHorizontal,
            title: 'Find your fit',
            copy: 'Compare facilities, equipment and membership terms, all in one place.',
          },
          {
            icon: MoveUpRight,
            title: 'Take the first step',
            copy: 'Request a trial at a participating gym or connect with a professional when these services launch.',
          },
        ].map((step, index) => (
          <article key={step.title}>
            <div className="step-top">
              <step.icon size={28} aria-hidden="true" />
              <span>0{index + 1}</span>
            </div>
            <h3>{step.title}</h3>
            <p>{step.copy}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function WhyFitConnect() {
  return (
    <section className="section page-wrap why-section">
      <div>
        <p className="eyebrow">FITNESS, WITH LESS FRICTION</p>
        <h2>
          Built around
          <br />
          <span>your next step.</span>
        </h2>
        <p className="section-copy">
          The right environment can make showing up feel easier. We’re bringing the things you need
          to choose together.
        </p>
        <Link className="text-link" to="/about">
          Meet FitConnect <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="why-grid">
        {[
          {
            icon: Compass,
            title: 'Close to your everyday',
            copy: 'Discover spaces that work with your area and schedule.',
          },
          {
            icon: SlidersHorizontal,
            title: 'Clarity before commitment',
            copy: 'Compare known facilities and owner-confirmed terms when available.',
          },
          {
            icon: ShieldCheck,
            title: 'Trust has a process',
            copy: 'Professional credentials and ownership will require independent review.',
          },
          {
            icon: Heart,
            title: 'Support for your journey',
            copy: 'Explore future partner trials, coaching and qualified nutrition support.',
          },
        ].map((item) => (
          <article key={item.title}>
            <item.icon aria-hidden="true" size={24} />
            <h3>{item.title}</h3>
            <p>{item.copy}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function NutritionPreview() {
  return (
    <section className="section page-wrap nutrition-section">
      <div className="nutrition-art">
        <span className="eyebrow">MAKE ROOM FOR BALANCE</span>
        <span className="food-ring">
          <span>
            YOUR FOOD.
            <br />
            <strong>YOUR ROUTINE.</strong>
          </span>
        </span>
        <span className="nutrition-tag">Familiar foods. Personal preferences.</span>
      </div>
      <div>
        <p className="eyebrow">NUTRITION THAT FITS YOUR LIFE</p>
        <h2>
          Guidance for
          <br />
          <span>your everyday.</span>
        </h2>
        <p className="section-copy">
          Future qualified dietitian consultations will support your goals, Indian food preferences
          and daily routine — with space for the foods you enjoy.
        </p>
        <ul className="clean-list">
          <li>
            <Check size={16} aria-hidden="true" />
            Individual preferences and familiar Indian meals
          </li>
          <li>
            <Check size={16} aria-hidden="true" />
            Online consultation formats
          </li>
          <li>
            <Check size={16} aria-hidden="true" />
            Professional review before personalized guidance
          </li>
        </ul>
        <Button asChild variant="outline">
          <Link to="/dietitians">
            Explore dietitian previews <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </Button>
        <p className="small-print">
          Directory preview only. Consultations and meal planning are not available yet. No medical
          advice is provided.
        </p>
      </div>
    </section>
  );
}

export function FitnessGoals() {
  return (
    <section className="section page-wrap goals-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">EVERY JOURNEY STARTS SOMEWHERE</p>
          <h2>
            What moves <span>you?</span>
          </h2>
        </div>
        <p>No single finish line. Just your next step.</p>
      </div>
      <div className="goals-grid">
        {Object.entries(goalLabels).map(([key, label], index) => (
          <Link key={key} to={`/gyms?q=Bengaluru&goal=${key}`}>
            <span>0{index + 1}</span>
            <h3>{label}</h3>
            <ArrowUpRight aria-hidden="true" size={22} />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function OwnerPromotion() {
  return (
    <section className="owner-section page-wrap">
      <div className="owner-photo">
        <Photo image="gym" alt="Illustrative gym equipment, not a partner gym" />
      </div>
      <div className="owner-copy">
        <p className="eyebrow">FOR THE PEOPLE BUILDING FITNESS SPACES</p>
        <h2>
          Grow your gym
          <br />
          with <span>FitConnect.</span>
        </h2>
        <p>
          Showcase your facilities. Share clear membership information. Connect with people ready to
          take their next step.
        </p>
        <Button asChild>
          <Link to="/for-gym-owners">
            List your gym <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </Button>
        <span className="small-print">
          Learn about future onboarding. Applications are not open yet.
        </span>
      </div>
    </section>
  );
}

export function ResourceTeaser() {
  return (
    <section className="section page-wrap resource-teaser">
      <div>
        <p className="eyebrow">SMALL STEPS, STRONG FOUNDATIONS</p>
        <h2>
          New to the gym?
          <br />
          <span>Start with a little clarity.</span>
        </h2>
      </div>
      <Link to="/resources" className="resource-link">
        <span>THE BEGINNER’S NOTEBOOK</span>
        <strong>
          Choosing a space.
          <br />
          Building a routine.
        </strong>
        <ArrowUpRight size={24} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function FinalCallToAction() {
  return (
    <section className="final-cta">
      <div className="page-wrap">
        <p className="eyebrow">YOUR NEXT CHAPTER</p>
        <h2>
          Your fitness journey
          <br />
          starts <span>here.</span>
        </h2>
        <div>
          <Button asChild>
            <Link to="/gyms">
              Explore gyms <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/trainers">
              Find a trainer <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <p>
          Start with an area. Results clearly identify their source and unavailable information.
        </p>
      </div>
    </section>
  );
}

export function ValuesStrip() {
  return (
    <div className="values-strip">
      <div className="page-wrap">
        <span>FIND YOUR SPACE</span>
        <Sparkles size={16} aria-hidden="true" />
        <span>TRAIN YOUR WAY</span>
        <Sparkles size={16} aria-hidden="true" />
        <span>BUILD YOUR ROUTINE</span>
        <Sparkles size={16} aria-hidden="true" />
        <span>MAKE YOUR MOVE</span>
      </div>
    </div>
  );
}
