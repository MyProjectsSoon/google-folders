import { useRef } from 'react';
import { isValidData } from '../store/useStore.js';

export default function ExportImport({ store, onImport }) {
  const fileRef = useRef(null);

  function exportJson() {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atlas-folders-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importJson(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!isValidData(data)) throw new Error('not an Atlas Folders export');
      if (confirm('Replace all current folders, places and routes with this file?')) onImport(data);
    } catch (err) {
      alert(`Could not import: ${err.message}`);
    }
  }

  return (
    <>
      <button onClick={exportJson}>Export</button>
      <button onClick={() => fileRef.current.click()}>Import</button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importJson} />
    </>
  );
}
