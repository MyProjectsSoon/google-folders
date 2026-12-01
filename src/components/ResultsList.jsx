export default function ResultsList({ results, activeId, onSelect, onSave }) {
  if (!results.length) {
    return (
      <p className="empty">
        Move the map to an area, then pick a category or search. You can also click any place on the map.
      </p>
    );
  }
  return (
    <ul className="list">
      {results.map((p) => (
        <li key={p.id} className={p.id === activeId ? 'item on' : 'item'} onClick={() => onSelect(p)}>
          <div className="item-main">
            <strong>{p.name}</strong>
            <small>
              {p.rating != null && <span className="rating">★ {p.rating.toFixed(1)}</span>} {p.address}
            </small>
          </div>
          <button
            className="small"
            onClick={(e) => {
              e.stopPropagation();
              onSave(p);
            }}
          >
            Save
          </button>
        </li>
      ))}
    </ul>
  );
}
