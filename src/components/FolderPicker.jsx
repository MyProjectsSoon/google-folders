import { useState } from 'react';
import { descendantIds } from '../store/actions.js';
import { folderPath } from '../store/useStore.js';
import { childrenOf, NameInput } from './FolderTree.jsx';

const ROOT = '__root__';

// Modal for choosing a destination folder, with inline nested folder creation.
export default function FolderPicker({ title, folders, allowRoot, excludeId, containingIds, onCreate, onPick, onClose }) {
  const [selected, setSelected] = useState(allowRoot ? ROOT : null);
  const [creating, setCreating] = useState(false);
  const excluded = new Set(excludeId ? descendantIds(folders, excludeId) : []);
  const parentForNew = selected === ROOT ? null : selected;

  function renderNode(f, depth) {
    if (excluded.has(f.id)) return null;
    const already = containingIds.includes(f.id);
    return (
      <li key={f.id}>
        <button
          className={`pick-row${selected === f.id ? ' on' : ''}`}
          style={{ paddingLeft: depth * 16 + 8 }}
          onClick={() => setSelected(f.id)}
        >
          📁 {f.name} {already && <span className="tag">saved</span>}
        </button>
        <ul>
          {creating && parentForNew === f.id && (
            <li style={{ paddingLeft: (depth + 1) * 16 + 8 }}>{newInput}</li>
          )}
          {childrenOf(folders, f.id).map((k) => renderNode(k, depth + 1))}
        </ul>
      </li>
    );
  }

  const newInput = (
    <NameInput
      placeholder="New folder name"
      onDone={(name) => {
        setSelected(onCreate(name, parentForNew));
        setCreating(false);
      }}
      onCancel={() => setCreating(false)}
    />
  );

  const roots = childrenOf(folders, null);
  const canPick = selected === ROOT ? allowRoot : selected && !containingIds.includes(selected);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h3>{title}</h3>
        <ul className="pick-tree">
          {allowRoot && (
            <li>
              <button className={`pick-row${selected === ROOT ? ' on' : ''}`} onClick={() => setSelected(ROOT)}>
                ⌂ Top level
              </button>
            </li>
          )}
          {creating && parentForNew === null && <li style={{ paddingLeft: 8 }}>{newInput}</li>}
          {roots.map((f) => renderNode(f, 0))}
          {!roots.length && !creating && <li className="empty">No folders yet. Create one below.</li>}
        </ul>
        <p className="muted">
          {selected && selected !== ROOT ? `Selected: ${folderPath(folders, selected)}` : allowRoot ? 'Selected: top level' : 'Pick a folder'}
        </p>
        <div className="actions">
          <button onClick={() => setCreating(true)}>
            + New folder{parentForNew ? ' inside selected' : ''}
          </button>
          <span className="spacer" />
          <button onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!canPick} onClick={() => onPick(selected === ROOT ? null : selected)}>
            {allowRoot ? 'Move here' : 'Save here'}
          </button>
        </div>
      </div>
    </div>
  );
}
