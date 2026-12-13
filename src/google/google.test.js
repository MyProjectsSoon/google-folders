import { describe, it, expect, vi, afterEach } from 'vitest';
import { directionsUrl } from './mapsLink.js';
import { computeRoute } from './routes.js';
import { toPlace, searchNearby, searchText, CATEGORIES, MAP_NOT_READY } from './places.js';

const louvre = { id: 'L1', name: 'Louvre' };
const eiffel = { id: 'E1', name: 'Eiffel Tower' };
const latLng = (lat, lng) => ({ lat: () => lat, lng: () => lng });

afterEach(() => vi.unstubAllGlobals());

describe('directionsUrl', () => {
  it('builds a Google Maps directions link with place ids and travel mode', () => {
    const url = new URL(directionsUrl(louvre, eiffel, 'WALK'));
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/');
    expect(url.searchParams.get('origin_place_id')).toBe('L1');
    expect(url.searchParams.get('destination_place_id')).toBe('E1');
    expect(url.searchParams.get('travelmode')).toBe('walking');
  });

  it('defaults to driving for an unknown mode', () => {
    expect(new URL(directionsUrl(louvre, eiffel, 'BOAT')).searchParams.get('travelmode')).toBe('driving');
  });
});

describe('computeRoute', () => {
  it('returns the encoded polyline, distance and duration', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ routes: [{ distanceMeters: 3200, duration: '2400s', polyline: { encodedPolyline: 'abc' } }] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const r = await computeRoute('KEY', louvre, eiffel, 'WALK');
    expect(r).toEqual({ originId: 'L1', destinationId: 'E1', travelMode: 'WALK', polyline: 'abc', distanceM: 3200, durationS: 2400 });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['X-Goog-Api-Key']).toBe('KEY');
    expect(JSON.parse(init.body)).toEqual({ origin: { placeId: 'L1' }, destination: { placeId: 'E1' }, travelMode: 'WALK' });
  });

  it('surfaces API errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403, json: async () => ({ error: { message: 'API not enabled' } }) }));
    await expect(computeRoute('KEY', louvre, eiffel, 'DRIVE')).rejects.toThrow('API not enabled');
  });

  it('reports when no route exists', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }));
    await expect(computeRoute('KEY', louvre, eiffel, 'TRANSIT')).rejects.toThrow(/No route found/);
  });
});

describe('places', () => {
  it('converts a Place into the stored shape', () => {
    const p = toPlace({ id: 'X', displayName: 'Café', formattedAddress: '1 Rue', location: latLng(48.8, 2.3), types: ['cafe'], rating: 4.5 });
    expect(p).toMatchObject({ id: 'X', name: 'Café', address: '1 Rue', lat: 48.8, lng: 2.3, types: ['cafe'], rating: 4.5 });
    expect(p.mapsUrl).toContain('place_id:X');
  });

  it('every category chip has at least one place type', () => {
    for (const c of CATEGORIES) expect(c.types.length).toBeGreaterThan(0);
  });

  it('searches nearby with the viewport radius, capped at 50 km', async () => {
    const searchNearbyMock = vi.fn().mockResolvedValue({ places: [] });
    const placesLib = { Place: { searchNearby: searchNearbyMock }, SearchNearbyRankPreference: { POPULARITY: 'POP' } };
    const map = { getCenter: () => latLng(48.85, 2.35), getBounds: () => ({ getNorthEast: () => latLng(55, 10) }) };

    await searchNearby(placesLib, map, ['museum']);
    const req = searchNearbyMock.mock.calls[0][0];
    expect(req.locationRestriction.radius).toBe(50000);
    expect(req.includedTypes).toEqual(['museum']);
  });

  it('refuses a nearby search with a clear message when the map has no center', async () => {
    const searchNearbyMock = vi.fn();
    const placesLib = { Place: { searchNearby: searchNearbyMock }, SearchNearbyRankPreference: { POPULARITY: 'POP' } };
    const map = { getCenter: () => undefined, getBounds: () => undefined };

    await expect(searchNearby(placesLib, map, ['museum'])).rejects.toThrow(MAP_NOT_READY);
    expect(searchNearbyMock).not.toHaveBeenCalled();
  });

  it('text search works without a map, just without a location bias', async () => {
    const searchByText = vi.fn().mockResolvedValue({ places: [] });
    await searchText({ Place: { searchByText } }, undefined, 'Louvre');
    expect(searchByText.mock.calls[0][0]).not.toHaveProperty('locationBias');
  });
});
