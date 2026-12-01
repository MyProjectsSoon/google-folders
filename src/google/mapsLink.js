import { TRAVEL_MODES } from './routes.js';

// Directions link that opens in Google Maps (web or app).
export function directionsUrl(origin, destination, travelMode) {
  const mode = TRAVEL_MODES.find((m) => m.key === travelMode)?.mapsParam ?? 'driving';
  const params = new URLSearchParams({
    api: '1',
    origin: origin.name,
    origin_place_id: origin.id,
    destination: destination.name,
    destination_place_id: destination.id,
    travelmode: mode,
  });
  return `https://www.google.com/maps/dir/?${params}`;
}
