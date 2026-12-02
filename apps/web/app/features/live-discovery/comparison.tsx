import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  placeComparisonResponseSchema,
  monthlyPrice,
  distanceMeters,
  type ExternalGym,
} from '@fitconnect/shared';
import { requestDiscovery, discoveryError } from './client';
import { useComparison } from '~/features/gym-comparison/context';
import { ProviderAttribution, DirectionsLink } from '~/components/gyms/provider-attribution';
import { Button } from '~/components/ui/button';
import { ErrorState } from '~/components/ui/states';
import { useLiveDiscovery } from './context';

type Row = { id: string; gym: ExternalGym | null; unavailable: boolean };
export function LiveGymComparison({ placeIds }: { placeIds: string[] }) {
  const live = useLiveDiscovery();
  const [rows, setRows] = useState<Row[]>([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [attempt, setAttempt] = useState(0);
  const [params, setParams] = useSearchParams();
  const comparison = useComparison();
  const key = placeIds.join(',');
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    requestDiscovery({ operation: 'compare', ids: placeIds }, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted)
          setRows(
            placeComparisonResponseSchema.parse(value).data.map((row) => ({
              ...row,
              gym: row.gym
                ? {
                    ...row.gym,
                    distanceMeters:
                      live.center && row.gym.point
                        ? distanceMeters(live.center, row.gym.point)
                        : null,
                  }
                : null,
            })),
          );
      })
      .catch((value) => {
        if (!controller.signal.aborted) setError(discoveryError(value));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const timer = setTimeout(() => {
      setRows([]);
      setError('Temporary comparison data cleared. Retrieve current places again.');
    }, 300000);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [key, attempt]);
  function remove(id: string) {
    const next = new URLSearchParams(params);
    const rest = rows.filter((row) => row.id !== id);
    const selected = comparison.selected.find((item) => item.id === id);
    if (selected) comparison.toggle(selected);
    if (!rest.length) {
      next.delete('ids');
    } else next.set('ids', rest.map((row) => row.id).join(','));
    setParams(next, { preventScrollReset: true });
  }
  return (
    <main id="main" className="page-wrap inner-page">
      <Link to="/gyms?mode=google" className="text-link">
        ← Back to real discovery
      </Link>
      <p className="eyebrow">CURRENT PROVIDER VALUES · INDEPENDENT PARTNER FACTS</p>
      <h1>
        Compare your <span>next step.</span>
      </h1>
      <p className="section-copy">
        Up to three gyms. Google data and independent FitConnect partner information remain
        separate. Missing information stays unknown.
      </p>
      {loading ? (
        <p role="status">Retrieving current comparison details…</p>
      ) : error ? (
        <ErrorState
          headingLevel={2}
          title="Comparison is unavailable"
          description={error}
          action={
            <Button onClick={() => setAttempt((value) => value + 1)}>Retry real comparison</Button>
          }
        />
      ) : (
        <div
          className="comparison-table-wrap"
          role="region"
          aria-label="Current gym comparison"
          tabIndex={0}
        >
          <table className="comparison-table">
            <caption>Current source-labeled results · Scroll horizontally on mobile</caption>
            <thead>
              <tr>
                <th scope="col">Information</th>
                {rows.map((row) => (
                  <th scope="col" key={row.id}>
                    {row.gym ? (
                      <>
                        <Link to={`/gyms/${encodeURIComponent(row.id)}`}>{row.gym.name}</Link>
                        <ProviderAttribution gym={row.gym} />
                      </>
                    ) : (
                      <strong>Place no longer available</strong>
                    )}
                    <button
                      type="button"
                      className="text-button"
                      aria-label={`Remove ${row.gym?.name ?? row.id} from real comparison`}
                      onClick={() => remove(row.id)}
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                {
                  label: 'Provider address',
                  value: (g: ExternalGym) => g.address ?? 'Not available',
                },
                {
                  label: 'Approximate distance',
                  value: (g: ExternalGym) =>
                    g.distanceMeters === null
                      ? 'Not available'
                      : `${(g.distanceMeters / 1000).toFixed(1)} km, straight line`,
                },
                {
                  label: 'Provider rating',
                  value: (g: ExternalGym) =>
                    g.rating === null
                      ? 'Not available'
                      : `${g.rating} (${g.reviewCount ?? 'unknown'} ratings)`,
                },
                {
                  label: 'Provider opening hours',
                  value: (g: ExternalGym) => g.hours?.join('; ') ?? 'Not available',
                },
                {
                  label: 'FitConnect verified ownership',
                  value: (g: ExternalGym) =>
                    g.partner ? 'Verified independent partner record' : 'Not verified',
                },
                {
                  label: 'Owner-confirmed monthly price',
                  value: (g: ExternalGym) =>
                    g.partner ? monthlyPrice(g.partner.monthlyPriceMinor) : 'Not available',
                },
                {
                  label: 'Partner-provided amenities',
                  value: (g: ExternalGym) => g.partner?.amenities?.join(', ') ?? 'Not available',
                },
                {
                  label: 'Partner-provided equipment',
                  value: (g: ExternalGym) => g.partner?.equipment?.join(', ') ?? 'Not available',
                },
              ].map((field) => (
                <tr key={field.label}>
                  <th scope="row">{field.label}</th>
                  {rows.map((row) => (
                    <td key={row.id}>{row.gym ? field.value(row.gym) : 'Place unavailable'}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row">Directions / website</th>
                {rows.map((row) => (
                  <td key={row.id}>
                    {row.gym ? (
                      <>
                        <DirectionsLink gym={row.gym} />
                        {row.gym.website ? (
                          <a
                            href={row.gym.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            referrerPolicy="no-referrer"
                          >
                            Gym website ↗
                          </a>
                        ) : null}
                      </>
                    ) : (
                      'Not available'
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
