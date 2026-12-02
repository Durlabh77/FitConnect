/** Deterministic synthetic HTTP responses. This fetcher NEVER uses the network. */
export const fixturePlaces = [
  {
    id: 'fixture-north',
    displayName: { text: 'North Gym — HTTP TEST' },
    formattedAddress: 'Synthetic north locality, India',
    location: { latitude: 28.192, longitude: 76.617 },
    types: ['gym', 'fitness_center'],
    businessStatus: 'OPERATIONAL',
    rating: 4.6,
    userRatingCount: 21,
    currentOpeningHours: {
      openNow: true,
      weekdayDescriptions: ['Monday: 6:00 AM – 10:00 PM (fixture)'],
    },
    regularOpeningHours: { weekdayDescriptions: ['Monday: 6:00 AM – 10:00 PM (fixture)'] },
    nationalPhoneNumber: '000-TEST-ONLY',
    websiteUri: 'https://example.invalid/test-gym',
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query_place_id=fixture-north&query=test',
    attributions: [
      { provider: 'Synthetic test attribution', uri: 'https://example.invalid/attribution' },
    ],
    photos: [
      {
        name: 'places/fixture-north/photos/test-photo',
        authorAttributions: [
          {
            displayName: 'Synthetic test author',
            uri: 'https://www.google.com/maps/contrib/test-fixture',
          },
        ],
      },
    ],
  },
  {
    id: 'fixture-south',
    displayName: { text: 'South Gym — HTTP TEST' },
    formattedAddress: 'Synthetic south locality, India',
    location: { latitude: 28.185, longitude: 76.611 },
    types: ['gym'],
    businessStatus: 'OPERATIONAL',
    rating: 4.1,
    userRatingCount: 9,
    currentOpeningHours: { openNow: false },
  },
  {
    id: 'fixture-west',
    displayName: { text: 'West Gym — HTTP TEST' },
    location: { latitude: 28.19, longitude: 76.6 },
    types: ['fitness_center', 'gym'],
  },
  {
    id: 'fixture-east',
    displayName: { text: 'East Gym — HTTP TEST' },
    location: { latitude: 28.19, longitude: 76.63 },
    types: ['gym'],
    rating: 4.8,
    userRatingCount: 5,
    currentOpeningHours: { openNow: true },
  },
];
export function fixtureGoogleFetch(): typeof fetch {
  return async (input, init) => {
    const url = new URL(String(input));
    if (!['maps.googleapis.com', 'places.googleapis.com'].includes(url.hostname))
      throw new Error('Unapproved fixture host');
    if (url.pathname.endsWith('/geocode/json')) {
      const query = url.searchParams.get('address') ?? '';
      if (query.toLowerCase().includes('empty'))
        return Response.json({ status: 'ZERO_RESULTS', results: [] });
      const candidate = {
        place_id: 'fixture-area',
        formatted_address: 'Rewari, Haryana, India — TEST AREA',
        address_components: [{ short_name: 'IN', types: ['country'] }],
        geometry: { location: { lat: 28.19, lng: 76.61 }, location_type: 'APPROXIMATE' },
      };
      return Response.json({
        status: 'OK',
        results: query.toLowerCase().includes('ambiguous')
          ? [
              candidate,
              {
                ...candidate,
                place_id: 'fixture-area-two',
                formatted_address: 'Another synthetic area — TEST',
              },
            ]
          : [candidate],
      });
    }
    if (url.pathname.endsWith('/media'))
      return Response.json({
        photoUri: 'https://lh3.googleusercontent.com/fitconnect-test-only-image',
      });
    if (url.pathname.endsWith('places:searchNearby')) {
      const body = JSON.parse(String(init?.body)) as {
        locationRestriction?: { circle?: { center?: { latitude?: number } } };
      };
      return Response.json({
        places: body.locationRestriction?.circle?.center?.latitude === 0 ? [] : fixturePlaces,
      });
    }
    if (url.pathname.endsWith('places:searchText')) {
      const body = JSON.parse(String(init?.body)) as { textQuery: string; pageToken?: string };
      if (body.textQuery.includes('quota'))
        return Response.json(
          { error: { message: 'private quota response' } },
          { status: 429, headers: { 'Retry-After': '1' } },
        );
      if (body.textQuery.includes('offline'))
        return Response.json({ error: { message: 'private error response' } }, { status: 503 });
      if (body.textQuery.includes('empty')) return Response.json({});
      return Response.json({
        places: body.pageToken
          ? [fixturePlaces[2], fixturePlaces[3]]
          : [fixturePlaces[0], fixturePlaces[1]],
        ...(body.pageToken ? {} : { nextPageToken: 'fixture-next-page' }),
      });
    }
    const id = url.pathname.split('/').at(-1);
    const place = fixturePlaces.find((p) => p.id === id);
    return place
      ? Response.json(place)
      : Response.json({ error: { message: 'private missing place' } }, { status: 404 });
  };
}
