import { folderPath } from '../store/useStore.js';
import { directionsUrl } from '../google/mapsLink.js';
import { TRAVEL_MODES } from '../google/routes.js';

export default function FolderContents({
  folder,
  store,
  highlightRouteId,
  onSelectPlace,
  onSelectRoute,
  onRemovePlace,
  onRemoveRoute,
}) {
  const places = folder.placeIds.map((id) => store.places[id]).filter(Boolean);
  const routes = folder.routeIds.map((id) => store.routes[id]).filter(Boolean);

  return (
    <section className="contents">
      <h4>{folderPath(store.folders, folder.id)}</h4>
      {!places.length && !routes.length && (
        <p className="empty">Empty folder. Save places from Explore or the map, or add a route.</p>
      )}

      {places.length > 0 && <h5>Places</h5>}
      <ul className="list">
        {places.map((p) => (
          <li key={p.id} className="item" onClick={() => onSelectPlace(p)}>
            <div className="item-main">
              <strong>📍 {p.name}</strong>
              <small>{p.address}</small>
            </div>
            <button
              className="small ghost"
              title="Remove from this folder"
              onClick={(e) => {
                e.stopPropagation();
                onRemovePlace(p.id);
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      {routes.length > 0 && <h5>Routes</h5>}
      <ul className="list">
        {routes.map((r) => {
          const origin = store.places[r.originId];
          const dest = store.places[r.destinationId];
          const mode = TRAVEL_MODES.find((m) => m.key === r.travelMode)?.label;
          return (
            <li key={r.id} className={r.id === highlightRouteId ? 'item on' : 'item'} onClick={() => onSelectRoute(r)}>
              <div className="item-main">
                <strong>🧭 {r.name}</strong>
                <small>
                  {origin?.name} → {dest?.name} · {mode}
                </small>
                {origin && dest && (
                  <a
                    href={directionsUrl(origin, dest, r.travelMode)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Open in Google Maps ↗
                  </a>
                )}
              </div>
              <button
                className="small ghost"
                title="Remove from this folder"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveRoute(r.id);
                }}
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
