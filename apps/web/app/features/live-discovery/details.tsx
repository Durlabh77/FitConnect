import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  externalGymSchema,
  placeResponseSchema,
  photoResponseSchema,
  monthlyPrice,
  distanceMeters,
  type ExternalGym,
} from '@fitconnect/shared';
import { useComparison } from '~/features/gym-comparison/context';
import { requestDiscovery, discoveryError } from './client';
import { ProviderAttribution, DirectionsLink } from '~/components/gyms/provider-attribution';
import { Button } from '~/components/ui/button';
import { ErrorState } from '~/components/ui/states';
import { useLiveDiscovery } from './context';

export function LiveGymDetails({ placeId }: { placeId: string }) {
  const live = useLiveDiscovery();
  const photoController = useRef<AbortController | null>(null);
  const [gym, setGym] = useState<ExternalGym | null>(null),
    [error, setError] = useState(''),
    [attempt, setAttempt] = useState(0),
    [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<string | null>(null),
    [photoError, setPhotoError] = useState(''),
    [photoBusy, setPhotoBusy] = useState(false);
  const comparison = useComparison();
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setPhoto(null);
    photoController.current?.abort();
    setPhotoBusy(false);
    setPhotoError('');
    setGym(null);
    requestDiscovery({ operation: 'details', placeId }, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted)
          setGym(externalGymSchema.parse(placeResponseSchema.parse(value).data));
      })
      .catch((value) => {
        if (!controller.signal.aborted) setError(discoveryError(value));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const timer = setTimeout(() => {
      controller.abort();
      setGym(null);
      setPhoto(null);
      photoController.current?.abort();
      setError('Temporary place details cleared. Retrieve current details again.');
      setLoading(false);
    }, 300000);
    return () => {
      controller.abort();
      photoController.current?.abort();
      clearTimeout(timer);
    };
  }, [placeId, attempt]);
  async function loadPhoto() {
    if (!gym?.photos[0]) return;
    photoController.current?.abort();
    const controller = new AbortController();
    photoController.current = controller;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const response = photoResponseSchema.parse(
        await requestDiscovery(
          { operation: 'photo', placeId, name: gym.photos[0].name },
          controller.signal,
        ),
      );
      if (!controller.signal.aborted) setPhoto(response.data.url);
    } catch (value) {
      if (!controller.signal.aborted) setPhotoError(discoveryError(value));
    } finally {
      if (!controller.signal.aborted) setPhotoBusy(false);
    }
  }
  return (
    <main id="main" className="page-wrap inner-page live-place-details">
      <Link className="text-link" to="/gyms?mode=google">
        ← Back to real discovery
      </Link>
      {loading ? (
        <div role="status" className="detail-loading">
          <h1>Loading current gym information…</h1>
        </div>
      ) : error ? (
        <ErrorState
          title="Gym information is unavailable"
          description={error}
          action={
            <Button onClick={() => setAttempt((value) => value + 1)}>Retry place details</Button>
          }
        />
      ) : gym ? (
        <>
          <p className="eyebrow">
            {gym.source === 'TEST'
              ? 'TEST FIXTURE · NOT ACTUAL GOOGLE DATA'
              : 'CURRENT GOOGLE PLACES INFORMATION'}
          </p>
          <h1>{gym.name}</h1>
          <p className="section-copy">{gym.address ?? 'Address not available'}</p>
          {live.center && gym.point && (
            <p>
              {(distanceMeters(live.center, gym.point) / 1000).toFixed(1)} km approximately from
              your selected center (straight line)
            </p>
          )}
          <ProviderAttribution gym={gym} />
          <div className="detail-layout">
            <div>
              <section className="detail-section">
                <h2>Place information</h2>
                <p>
                  {gym.rating === null
                    ? 'Rating not available'
                    : `${gym.rating} · ${gym.reviewCount ?? 'Unknown'} ${gym.source === 'GOOGLE' ? 'Google' : 'fixture'} ratings`}
                </p>
                <p>{gym.businessStatus ?? 'Business status not available'}</p>
                <p>{gym.phone ?? 'Phone not available'}</p>
                {gym.website ? (
                  <a
                    href={gym.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    className="text-link"
                  >
                    Visit gym website ↗
                  </a>
                ) : (
                  <p>Website not available</p>
                )}
                <DirectionsLink gym={gym} />
              </section>
              <section className="detail-section">
                <h2>Opening hours</h2>
                {gym.hours ? (
                  <ul>
                    {gym.hours.map((day) => (
                      <li key={day}>{day}</li>
                    ))}
                  </ul>
                ) : (
                  <p>Opening hours not available.</p>
                )}
                <p>
                  {gym.openNow === null
                    ? 'Current opening status not available.'
                    : gym.openNow
                      ? 'Reported open now.'
                      : 'Reported closed now.'}
                </p>
              </section>
              <section className="detail-section">
                <h2>Photos</h2>
                {photo ? (
                  <figure>
                    <img
                      className="provider-photo"
                      src={photo}
                      alt={`${gym.source === 'GOOGLE' ? 'Google Places photo' : 'Synthetic photo test'} of ${gym.name}`}
                      referrerPolicy="no-referrer"
                      onError={() => {
                        setPhoto(null);
                        setPhotoError(
                          'The provider photo is no longer available. Retrieve current details and retry.',
                        );
                      }}
                    />
                    {gym.photos[0]?.authors.map((author, index) => (
                      <figcaption key={index}>
                        {author.uri ? (
                          <a
                            href={author.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            referrerPolicy="no-referrer"
                          >
                            {author.name}
                          </a>
                        ) : (
                          author.name
                        )}
                      </figcaption>
                    ))}
                  </figure>
                ) : gym.photos.length ? (
                  <>
                    <p>Photos load only when requested and may add provider usage.</p>
                    <Button variant="outline" disabled={photoBusy} onClick={() => void loadPhoto()}>
                      {photoBusy ? 'Loading photo…' : 'Load provider photo'}
                    </Button>
                  </>
                ) : (
                  <p>No photo was returned. Stock imagery is not used as evidence of this gym.</p>
                )}
                {photoError ? <p role="alert">{photoError}</p> : null}
              </section>
              <section className="detail-section owned-facts">
                <h2>FitConnect partner information</h2>
                <p>
                  {gym.partner
                    ? 'Verified ownership · Independent FitConnect record'
                    : 'This is not a verified FitConnect partner.'}
                </p>
                <p>
                  Membership:{' '}
                  {gym.partner ? monthlyPrice(gym.partner.monthlyPriceMinor) : 'Not available'}
                </p>
                <p>Amenities: {gym.partner?.amenities?.join(', ') ?? 'Not available'}</p>
                <p>Equipment: {gym.partner?.equipment?.join(', ') ?? 'Not available'}</p>
                {gym.partner ? (
                  <p>Independent facts last confirmed: {gym.partner.confirmedAt}</p>
                ) : null}
              </section>
              <section className="detail-section">
                <h2>Reviews</h2>
                <p>
                  No individual reviews are requested or reproduced. The rating above, if returned,
                  retains the source shown above; synthetic test values are never real ratings.
                </p>
                {gym.mapsUrl ? (
                  <a
                    className="text-link"
                    href={gym.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                  >
                    View original place on Google Maps ↗
                  </a>
                ) : null}
              </section>
            </div>
            <aside className="detail-actions">
              <p className="eyebrow">NO INVENTORY PROMISE</p>
              <h2>
                Explore before
                <br />
                you commit.
              </h2>
              <p>
                Ownership, membership pricing, facilities and trial inventory are not inferred from
                Google data.
              </p>
              <Button disabled>Trial requests unavailable</Button>
              <Button
                variant="outline"
                onClick={() => comparison.toggle({ id: gym.id, name: gym.name })}
              >
                {comparison.selected.some((item) => item.id === gym.id)
                  ? 'Remove from comparison'
                  : 'Add to comparison'}
              </Button>
              <DirectionsLink gym={gym} />
            </aside>
          </div>
        </>
      ) : null}
    </main>
  );
}
