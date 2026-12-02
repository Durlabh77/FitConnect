import {
  Link,
  useLoaderData,
  useRevalidator,
  useSearchParams,
  type LoaderFunctionArgs,
} from 'react-router';
import { ArrowLeft, X } from 'lucide-react';
import { compareIdsSchema, monthlyPrice, demoHours } from '@fitconnect/shared';
import { demoClient, noStoreHeaders } from '~/lib/discovery.server';
import { ApiClientError } from '~/lib/api-client';
import { DemoNotice } from '~/components/gyms/demo-notice';
import { Button } from '~/components/ui/button';
import { EmptyState, ErrorState } from '~/components/ui/states';
import { useComparison } from '~/features/gym-comparison/context';
import { externalCompareIdsSchema } from '@fitconnect/shared';
import { LiveGymComparison } from '~/features/live-discovery/comparison';

export const headers = noStoreHeaders;
export function meta() {
  return [
    { title: 'Compare demo gyms · FitConnect' },
    {
      name: 'description',
      content:
        'Compare up to three synthetic gym examples. Missing facts remain unknown; none are verified partner information.',
    },
  ];
}
export async function loader({ request }: LoaderFunctionArgs) {
  const raw = new URL(request.url).searchParams.get('ids');
  if (raw?.split(',').some((id) => id.startsWith('g:'))) {
    const ids = externalCompareIdsSchema.safeParse(
      raw.split(',').map((id) => (id.startsWith('g:') ? id.slice(2) : '')),
    );
    if (!ids.success)
      throw new Response('Choose up to three places from the same source.', { status: 400 });
    return { gyms: [], state: 'google' as const, placeIds: ids.data };
  }
  const ids = compareIdsSchema.safeParse(raw ? raw.split(',') : []);
  if (!ids.success) throw new Response('Choose up to three distinct demo gyms.', { status: 400 });
  const client = demoClient();
  if (!client) return { gyms: [], state: 'disabled' as const };
  if (!ids.data.length) return { gyms: [], state: 'empty' as const };
  try {
    return { gyms: (await client.demoCompare(ids.data)).data, state: 'ready' as const };
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404)
      throw new Response('Not found', { status: 404 });
    return { gyms: [], state: 'error' as const };
  }
}
export default function ComparePage() {
  const result = useLoaderData<typeof loader>();
  return result.state === 'google' ? (
    <LiveGymComparison placeIds={result.placeIds} />
  ) : (
    <DemoComparePage />
  );
}
function DemoComparePage() {
  const { gyms, state } = useLoaderData<typeof loader>();
  const [params, setParams] = useSearchParams();
  const comparison = useComparison();
  const revalidator = useRevalidator();
  function remove(id: string) {
    const next = new URLSearchParams(params);
    next.set(
      'ids',
      gyms
        .filter((gym) => gym.id !== id)
        .map((gym) => gym.id)
        .join(','),
    );
    const gym = comparison.selected.find((item) => item.id === id);
    if (gym) comparison.toggle(gym);
    setParams(next, { preventScrollReset: true });
  }
  return (
    <main id="main" className="page-wrap inner-page">
      <Link to="/gyms?q=Bengaluru" className="text-link">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to discovery
      </Link>
      <p className="eyebrow page-eyebrow">CLARITY BEFORE COMMITMENT</p>
      <h1>
        Find the right <span>fit.</span>
      </h1>
      <p className="section-copy">
        Compare up to three gyms. Every value below is a synthetic example, never verified
        information.
      </p>
      <DemoNotice />
      {state === 'error' ? (
        <ErrorState
          headingLevel={2}
          title="Comparison could not be loaded"
          description="The demo service is unavailable. Try again when the API is reachable."
          action={<Button onClick={() => void revalidator.revalidate()}>Retry comparison</Button>}
        />
      ) : !gyms.length ? (
        <EmptyState
          title={
            state === 'disabled'
              ? 'Live comparison is not connected'
              : 'Your comparison starts with a gym'
          }
          description="Select up to three demo gyms in the directory, then compare them here."
          action={
            <Button asChild>
              <Link to="/gyms?q=Bengaluru">Explore demo gyms</Link>
            </Button>
          }
        />
      ) : (
        <div
          className="comparison-table-wrap"
          role="region"
          aria-label="Gym comparison table"
          tabIndex={0}
        >
          <table className="comparison-table">
            <caption>
              Demo comparison · Missing facts are not confirmed · Scroll horizontally on small
              screens
            </caption>
            <thead>
              <tr>
                <th scope="col">What matters to you</th>
                {gyms.map((gym) => (
                  <th scope="col" key={gym.id}>
                    <Link to={`/gyms/${gym.id}`}>{gym.name}</Link>
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={`Remove ${gym.name} from table`}
                      onClick={() => remove(gym.id)}
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                {
                  name: 'Location',
                  value: (g: (typeof gyms)[number]) => `${g.area}, ${g.city} (sample)`,
                },
                { name: 'Gym type', value: (g: (typeof gyms)[number]) => g.type },
                {
                  name: 'Sample monthly membership',
                  value: (g: (typeof gyms)[number]) => monthlyPrice(g.monthlyPriceMinor),
                },
                {
                  name: 'Owner price confirmation',
                  value: () => 'Not verified · Fees/taxes unknown',
                },
                {
                  name: 'Amenities (sample)',
                  value: (g: (typeof gyms)[number]) => g.amenities?.join(', ') ?? 'Not provided',
                },
                {
                  name: 'Equipment (sample)',
                  value: (g: (typeof gyms)[number]) => g.equipment?.join(', ') ?? 'Not provided',
                },
                { name: 'Sample hours', value: (g: (typeof gyms)[number]) => demoHours(g) },
                {
                  name: 'Sample rating',
                  value: (g: (typeof gyms)[number]) =>
                    g.rating === null
                      ? 'Not available'
                      : `${g.rating} (${g.reviewCount} synthetic ratings)`,
                },
                { name: 'Distance', value: () => 'Unavailable · No real coordinates' },
                { name: 'Trial availability', value: () => 'Unavailable · No partner inventory' },
              ].map((row) => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  {gyms.map((gym) => (
                    <td key={gym.id}>{row.value(gym)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
