import {
  Link,
  useLoaderData,
  useRevalidator,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import {
  ArrowLeft,
  MapPin,
  Star,
  Check,
  BadgeInfo,
  ArrowUpRight,
  Clock,
  Dumbbell,
} from 'lucide-react';
import { demoHours, monthlyPrice } from '@fitconnect/shared';
import { demoClient, noStoreHeaders } from '~/lib/discovery.server';
import { ApiClientError } from '~/lib/api-client';
import { DemoNotice } from '~/components/gyms/demo-notice';
import { Photo } from '~/components/ui/photo';
import { Button } from '~/components/ui/button';
import { ErrorState, EmptyState } from '~/components/ui/states';
import { GymCard } from '~/components/gyms/gym-card';
import { discoveryQuerySchema } from '@fitconnect/shared';
import { useComparison } from '~/features/gym-comparison/context';
import { placeIdSchema } from '@fitconnect/shared';
import { LiveGymDetails } from '~/features/live-discovery/details';

export const headers = noStoreHeaders;
export const meta: MetaFunction<typeof loader> = ({ loaderData: profile }) => {
  return [
    { title: `${profile?.gym?.name ?? 'Gym profile preview'} · FitConnect` },
    {
      name: 'description',
      content:
        'Synthetic gym profile preview. No verified premises, prices, reviews or trial availability.',
    },
  ];
};
export async function loader({ params }: LoaderFunctionArgs) {
  if (params.id?.startsWith('g:')) {
    const id = placeIdSchema.safeParse(params.id.slice(2));
    if (!id.success) throw new Response('Not found', { status: 404 });
    return { gym: null, similar: [], state: 'google' as const, placeId: id.data };
  }
  const client = demoClient();
  if (!client) return { gym: null, similar: [], state: 'disabled' as const };
  if (!/^demo-[a-z-]+$/.test(params.id ?? '')) throw new Response('Not found', { status: 404 });
  try {
    const gym = (await client.demoDetails(params.id!)).data;
    let similar: (typeof gym)[] = [];
    try {
      similar = (await client.demoSearch(discoveryQuerySchema.parse({ q: gym.city }))).data
        .filter((item) => item.id !== gym.id)
        .slice(0, 2);
    } catch {
      /* Detail stays useful if recommendations fail. */
    }
    return { gym, similar, state: 'ready' as const };
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404)
      throw new Response('Not found', { status: 404 });
    return { gym: null, similar: [], state: 'error' as const };
  }
}
export default function GymDetailsPage() {
  const result = useLoaderData<typeof loader>();
  return result.state === 'google' ? (
    <LiveGymDetails placeId={result.placeId} />
  ) : (
    <DemoGymDetailsPage />
  );
}
function DemoGymDetailsPage() {
  const { gym, similar, state } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const comparison = useComparison();
  if (!gym)
    return (
      <main id="main" className="page-wrap inner-page">
        {state === 'disabled' ? (
          <EmptyState
            title="Live gym profiles are not connected"
            description="Synthetic profiles are disabled in this environment."
          />
        ) : (
          <ErrorState
            title="Gym details could not be loaded"
            description="Check the connection and try again."
            action={
              <Button
                disabled={revalidator.state !== 'idle'}
                onClick={() => void revalidator.revalidate()}
              >
                Retry details
              </Button>
            }
          />
        )}
      </main>
    );
  return (
    <main id="main" className="page-wrap inner-page detail-page">
      <Link to={`/gyms?q=${gym.city}`} className="text-link">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to gyms
      </Link>
      <DemoNotice />
      <div className="detail-gallery">
        <Photo
          image={gym.image}
          eager
          alt={`Illustrative photograph for ${gym.name}, not actual premises`}
        />
        <div>
          <Photo
            image={gym.image === 'gym' ? 'weights' : 'gym'}
            alt="Illustrative gym equipment, not actual premises"
          />
          <Photo
            image="training"
            alt="Illustrative close-up of weight training, not a trainer at this gym"
          />
        </div>
        <span>Illustrative stock photography · Not actual premises</span>
      </div>
      <div className="detail-layout">
        <div>
          <p className="eyebrow">{gym.type} · SYNTHETIC DEMO</p>
          <h1>{gym.name}</h1>
          <p className="gym-location">
            <MapPin size={16} aria-hidden="true" />
            {gym.area}, {gym.city} · Sample PIN {gym.pin}
          </p>
          <p className="verification-note">
            <BadgeInfo size={16} aria-hidden="true" />
            Unclaimed · Ownership not verified · No independent fact verification
          </p>
          <p>
            {gym.rating === null ? (
              'Rating and review count not available'
            ) : (
              <>
                <Star size={14} aria-hidden="true" /> {gym.rating} from {gym.reviewCount} synthetic
                sample ratings — not genuine reviews
              </>
            )}
          </p>
          <section className="detail-section">
            <h2>About this example</h2>
            <p>{gym.overview}</p>
            <p>
              Distance, exact address and contact information are not provided. This is not a real
              business.
            </p>
          </section>
          <section className="detail-section">
            <h2>Amenities & facilities</h2>
            {gym.amenities ? (
              <ul className="detail-feature-grid">
                {gym.amenities.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    {item}
                    <span>Sample only</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Amenities not provided. Unknown does not mean unavailable.</p>
            )}
          </section>
          <section className="detail-section">
            <h2>Equipment</h2>
            {gym.equipment ? (
              <ul className="detail-feature-grid">
                {gym.equipment.map((item) => (
                  <li key={item}>
                    <Dumbbell size={16} aria-hidden="true" />
                    {item}
                    <span>Sample only</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Equipment not provided.</p>
            )}
          </section>
          <section className="detail-section">
            <h2>Operating hours</h2>
            <p>
              <Clock size={16} aria-hidden="true" /> {demoHours(gym)}
            </p>
            <p>Sample schedule only. Holiday hours and current open status are unknown.</p>
          </section>
          <section className="detail-section">
            <h2>Membership plans</h2>
            <div className="membership-preview">
              <div>
                <strong>Monthly access · Synthetic example</strong>
                <p>
                  Joining fees and tax treatment not provided. No owner confirmation or price
                  validity date.
                </p>
              </div>
              <strong>{monthlyPrice(gym.monthlyPriceMinor)}</strong>
            </div>
          </section>
          <section className="detail-section">
            <h2>Trainers at this gym</h2>
            <p>No verified staff profiles are linked to this example.</p>
            <Link to="/trainers" className="text-link">
              Explore trainer previews <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </section>
          <section className="detail-section">
            <h2>Reviews</h2>
            <p>
              No genuine member reviews. Any numerical rating above is synthetic fixture data; it is
              not a customer testimonial.
            </p>
          </section>
          <section className="detail-section">
            <h2>Directions</h2>
            <p>
              No real address or coordinates are assigned. Directions are unavailable for synthetic
              gyms.
            </p>
            <Button disabled variant="outline">
              Directions unavailable
            </Button>
          </section>
        </div>
        <aside className="detail-actions">
          <span className="eyebrow">YOUR NEXT STEP</span>
          <h2>
            Get a feel for
            <br />
            your next space.
          </h2>
          <strong className="detail-price">{monthlyPrice(gym.monthlyPriceMinor)}</strong>
          <p>Synthetic price · No owner verification</p>
          <Button disabled>Trial requests unavailable</Button>
          <p>
            No participating inventory is connected. A preview does not reserve a trial or confirm a
            booking.
          </p>
          <Button variant="outline" onClick={() => comparison.toggle(gym)}>
            {comparison.selected.some((item) => item.id === gym.id)
              ? 'Remove from comparison'
              : 'Add to comparison'}
          </Button>
        </aside>
      </div>
      {similar.length ? (
        <section className="section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">KEEP EXPLORING</p>
              <h2>
                Other demo <span>spaces.</span>
              </h2>
            </div>
          </div>
          <DemoNotice compact />
          <div className="gym-grid similar-grid">
            {similar.map((item) => (
              <GymCard key={item.id} gym={item} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
