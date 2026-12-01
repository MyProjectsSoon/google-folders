import { CATEGORIES } from '../google/places.js';

export default function CategoryChips({ active, onPick }) {
  return (
    <div className="chips">
      {CATEGORIES.map((c) => (
        <button key={c.key} className={c.key === active ? 'chip on' : 'chip'} onClick={() => onPick(c)}>
          {c.label}
        </button>
      ))}
    </div>
  );
}
