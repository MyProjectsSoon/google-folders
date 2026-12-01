import { folderPath } from '../store/useStore.js';

export default function PlaceCard({ place, folders, onClose, onSave, onRouteFrom, onRouteTo }) {
  const savedIn = Object.values(folders).filter((f) => f.placeIds.includes(place.id));
  return (
    <div className="card place-card">
      <button className="close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <h3>{place.name}</h3>
      <p className="muted">{place.address}</p>
      {place.rating != null && <p className="rating">★ {place.rating.toFixed(1)}</p>}
      {savedIn.length > 0 && (
        <p className="saved-in">
          Saved in:{' '}
          {savedIn.map((f) => (
            <span key={f.id} className="tag">
              {folderPath(folders, f.id)}
            </span>
          ))}
        </p>
      )}
      <div className="actions">
        <button className="primary" onClick={onSave}>
          Save to folder
        </button>
        <button onClick={onRouteFrom}>Route from</button>
        <button onClick={onRouteTo}>Route to</button>
        <a className="button" href={place.mapsUrl} target="_blank" rel="noreferrer">
          Google Maps ↗
        </a>
      </div>
    </div>
  );
}
