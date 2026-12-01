// Routes API (computeRoutes REST endpoint). Returns an encoded polyline.

export const TRAVEL_MODES = [
  { key: 'DRIVE', label: 'Driving', mapsParam: 'driving' },
  { key: 'WALK', label: 'Walking', mapsParam: 'walking' },
  { key: 'BICYCLE', label: 'Cycling', mapsParam: 'bicycling' },
  { key: 'TRANSIT', label: 'Transit', mapsParam: 'transit' },
];

export async function computeRoute(apiKey, origin, destination, travelMode) {
  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline',
    },
    body: JSON.stringify({
      origin: { placeId: origin.id },
      destination: { placeId: destination.id },
      travelMode,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message ?? `Routes API error ${res.status}`);
  const route = data.routes?.[0];
  if (!route) throw new Error('No route found between these places for this travel mode.');
  return {
    originId: origin.id,
    destinationId: destination.id,
    travelMode,
    polyline: route.polyline.encodedPolyline,
    distanceM: route.distanceMeters ?? null,
    durationS: route.duration ? parseInt(route.duration, 10) : null,
  };
}
