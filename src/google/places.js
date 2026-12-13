// Places API (New) through the Maps JS `places` library.

export const CATEGORIES = [
  { key: 'restaurants', label: 'Restaurants', types: ['restaurant'] },
  { key: 'museums', label: 'Museums', types: ['museum', 'art_gallery'] },
  {
    key: 'entertainment',
    label: 'Entertainment',
    types: ['movie_theater', 'amusement_park', 'night_club', 'performing_arts_theater', 'bowling_alley'],
  },
  { key: 'cafes', label: 'Cafés', types: ['cafe'] },
  { key: 'parks', label: 'Parks', types: ['park'] },
  { key: 'bars', label: 'Bars', types: ['bar'] },
  { key: 'sights', label: 'Sights', types: ['tourist_attraction'] },
];

const FIELDS = ['id', 'displayName', 'formattedAddress', 'location', 'types', 'rating', 'googleMapsURI'];
const MAX_RADIUS_M = 50000;

// Convert a google.maps.places.Place into the plain object we store.
export function toPlace(p) {
  return {
    id: p.id,
    name: p.displayName ?? 'Unnamed place',
    address: p.formattedAddress ?? '',
    lat: p.location.lat(),
    lng: p.location.lng(),
    types: p.types ?? [],
    rating: p.rating ?? null,
    mapsUrl: p.googleMapsURI ?? `https://www.google.com/maps/place/?q=place_id:${p.id}`,
  };
}

function distanceM(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat() - a.lat());
  const dLng = rad(b.lng() - a.lng());
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat())) * Math.cos(rad(b.lat())) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const MAP_NOT_READY = "The map hasn't loaded, so there's no area to search. Check the map, then try again.";

export async function searchNearby(placesLib, map, types) {
  const center = map.getCenter();
  // Without a center (the map failed or hasn't loaded) Google rejects the request with a raw error.
  if (!center) throw new Error(MAP_NOT_READY);
  const bounds = map.getBounds();
  const radius = bounds ? Math.min(MAX_RADIUS_M, distanceM(center, bounds.getNorthEast())) : 3000;
  const { places } = await placesLib.Place.searchNearby({
    fields: FIELDS,
    locationRestriction: { center, radius },
    includedTypes: types,
    maxResultCount: 20,
    rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
  });
  return places.map(toPlace);
}

export async function searchText(placesLib, map, query) {
  // Text search still works without a map; it just isn't biased to the visible area.
  const bias = map?.getBounds() ?? map?.getCenter();
  const { places } = await placesLib.Place.searchByText({
    textQuery: query,
    fields: FIELDS,
    ...(bias ? { locationBias: bias } : {}),
    maxResultCount: 20,
  });
  return places.map(toPlace);
}

export async function fetchPlace(placesLib, id) {
  const place = new placesLib.Place({ id });
  await place.fetchFields({ fields: FIELDS });
  return toPlace(place);
}
