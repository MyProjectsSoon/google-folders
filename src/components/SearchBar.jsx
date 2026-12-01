import { useState } from 'react';

export default function SearchBar({ onSearch, busy }) {
  const [query, setQuery] = useState('');
  return (
    <form
      className="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (query.trim()) onSearch(query.trim());
      }}
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search places, e.g. Paris, Louvre, sushi…"
      />
      <button type="submit" disabled={busy}>
        {busy ? '…' : 'Search'}
      </button>
    </form>
  );
}
