import type { ExternalGym } from '@fitconnect/shared';
export function ProviderAttribution({ gym }: { gym: ExternalGym }) {
  return (
    <div className="provider-attribution">
      {gym.source === 'TEST' ? (
        <strong>TEST FIXTURE · Not real Google data</strong>
      ) : (
        <img
          className="google-maps-attribution-logo"
          src="/images/google-maps-attribution-white.svg"
          alt="Google Maps"
        />
      )}
      <span>
        Retrieved{' '}
        {new Date(gym.fetchedAt).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </span>
      {gym.attributions.map((credit, index) =>
        credit.uri ? (
          <a
            key={index}
            href={credit.uri}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            {credit.name}
          </a>
        ) : (
          <span key={index}>{credit.name}</span>
        ),
      )}
    </div>
  );
}
export function DirectionsLink({ gym }: { gym: ExternalGym }) {
  if (gym.source === 'TEST')
    return <span className="small-print">Directions unavailable for synthetic test records</span>;
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', gym.name);
  url.searchParams.set('destination_place_id', gym.placeId);
  return (
    <a
      className="text-link"
      href={url.toString()}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
    >
      Directions on Google Maps ↗
    </a>
  );
}
