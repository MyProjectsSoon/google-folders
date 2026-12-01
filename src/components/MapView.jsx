import { useEffect } from 'react';
import { Map, AdvancedMarker, Pin, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';

const PARIS = { lat: 48.8566, lng: 2.3522 };

export default function MapView({ mapId, markers, routes, activeId, highlightRouteId, fitKey, onMarkerClick, onPoiClick }) {
  return (
    <Map
      id="main"
      mapId={mapId}
      defaultCenter={PARIS}
      defaultZoom={13}
      gestureHandling="greedy"
      clickableIcons
      onClick={(e) => {
        // Clicking a Google POI: show our own card instead of Google's info window.
        if (e.detail.placeId) {
          e.stop();
          onPoiClick(e.detail.placeId);
        }
      }}
    >
      {markers.map((p) => (
        <AdvancedMarker
          key={p.id}
          position={{ lat: p.lat, lng: p.lng }}
          title={p.name}
          zIndex={p.id === activeId ? 10 : 1}
          onClick={() => onMarkerClick(p)}
        >
          {p.id === activeId ? (
            <Pin background="#d94f30" borderColor="#9c3420" glyphColor="#fff" scale={1.25} />
          ) : (
            <Pin background="#2f6fde" borderColor="#1d4fa8" glyphColor="#fff" />
          )}
        </AdvancedMarker>
      ))}
      {routes.map((r, i) => (
        <RoutePolyline key={r.id ?? `preview-${i}`} encoded={r.polyline} highlighted={!r.id || r.id === highlightRouteId} />
      ))}
      <FitBounds fitKey={fitKey} markers={markers} routes={routes} />
    </Map>
  );
}

function RoutePolyline({ encoded, highlighted }) {
  const map = useMap('main');
  const geometry = useMapsLibrary('geometry');

  useEffect(() => {
    if (!map || !geometry) return;
    const line = new google.maps.Polyline({
      map,
      path: geometry.encoding.decodePath(encoded),
      strokeColor: highlighted ? '#d94f30' : '#2f6fde',
      strokeOpacity: highlighted ? 0.95 : 0.7,
      strokeWeight: highlighted ? 6 : 4,
      zIndex: highlighted ? 5 : 1,
    });
    return () => line.setMap(null);
  }, [map, geometry, encoded, highlighted]);

  return null;
}

// Fits the map to the current markers and routes whenever fitKey changes.
function FitBounds({ fitKey, markers, routes }) {
  const map = useMap('main');
  const geometry = useMapsLibrary('geometry');

  useEffect(() => {
    if (!map || !geometry || fitKey === 0) return;
    const points = markers.map((p) => ({ lat: p.lat, lng: p.lng }));
    routes.forEach((r) => geometry.encoding.decodePath(r.polyline).forEach((ll) => points.push(ll)));
    if (points.length === 0) return;
    if (points.length === 1) {
      map.panTo(points[0]);
      map.setZoom(16);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, 60);
    // Only refit on explicit requests, not on every marker change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map, geometry]);

  return null;
}
