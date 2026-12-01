import { useState } from 'react';
import { computeRoute, TRAVEL_MODES } from '../google/routes.js';
import { directionsUrl } from '../google/mapsLink.js';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// A→B route: pick two places, preview the line on the map, then save to a folder.
export default function RouteBuilder({ draft, store, extraPlaces, preview, onChange, onPreview, onSave, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Choices: saved places, current search results, and whatever the draft already holds.
  const options = {};
  for (const p of [...Object.values(store.places), ...extraPlaces, draft.origin, draft.destination]) {
    if (p) options[p.id] = p;
  }
  const sorted = Object.values(options).sort((a, b) => a.name.localeCompare(b.name));
  const { origin, destination, travelMode } = draft;
  const name = draft.name ?? (origin && destination ? `${origin.name} → ${destination.name}` : '');

  const set = (patch) => {
    setError(null);
    onChange({ ...draft, ...patch });
  };

  async function runPreview() {
    setBusy(true);
    setError(null);
    try {
      onPreview(await computeRoute(API_KEY, origin, destination, travelMode));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const ready = origin && destination && origin.id !== destination.id;

  return (
    <div className="card route-builder">
      <button className="close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <h3>New route</h3>
      {!sorted.length && <p className="muted">Save or search for some places first, then pick them here.</p>}
      <label>
        From
        <select value={origin?.id ?? ''} onChange={(e) => set({ origin: options[e.target.value], name: undefined })}>
          <option value="">Choose a place…</option>
          {sorted.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        To
        <select
          value={destination?.id ?? ''}
          onChange={(e) => set({ destination: options[e.target.value], name: undefined })}
        >
          <option value="">Choose a place…</option>
          {sorted.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Travel mode
        <select value={travelMode} onChange={(e) => set({ travelMode: e.target.value })}>
          {TRAVEL_MODES.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Name
        <input value={name} onChange={(e) => onChange({ ...draft, name: e.target.value })} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button disabled={!ready || busy} onClick={runPreview}>
          {busy ? 'Loading…' : 'Preview on map'}
        </button>
        {ready && (
          <a className="button" href={directionsUrl(origin, destination, travelMode)} target="_blank" rel="noreferrer">
            Google Maps ↗
          </a>
        )}
        <button
          className="primary"
          disabled={!preview || !name.trim()}
          onClick={() => onSave({ ...preview, name: name.trim() }, { [origin.id]: origin, [destination.id]: destination })}
        >
          Save to folder
        </button>
      </div>
    </div>
  );
}
