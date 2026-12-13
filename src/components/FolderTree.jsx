import { useState } from 'react';
import { descendantIds } from '../store/actions.js';

export const childrenOf = (folders, parentId) =>
  Object.values(folders)
    .filter((f) => f.parentId === parentId)
    .sort((a, b) => a.name.localeCompare(b.name));

// Inline text field used for both "new folder" and "rename".
export function NameInput({ initial = '', placeholder = 'Folder name', onDone, onCancel }) {
  const [value, setValue] = useState(initial);
  return (
    <form
      className="name-input"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onDone(value.trim());
        else onCancel();
      }}
    >
      <input
        autoFocus
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onCancel()}
        onBlur={onCancel}
      />
    </form>
  );
}

export default function FolderTree({ folders, selectedId, onSelect, actions, onMove, onDeleted }) {
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [editing, setEditing] = useState(null); // { mode: 'new', parentId } | { mode: 'rename', id }
  const [dropTarget, setDropTarget] = useState(undefined);
  const [draggingId, setDraggingId] = useState(null);

  const toggle = (id) =>
    setCollapsed((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  function create(name, parentId) {
    const id = actions.createFolder(name, parentId);
    setEditing(null);
    if (parentId) setCollapsed((s) => new Set([...s].filter((x) => x !== parentId)));
    onSelect(id);
  }

  function remove(f) {
    const ids = descendantIds(folders, f.id);
    const extra = ids.length > 1 ? ` and its ${ids.length - 1} subfolder(s)` : '';
    if (!confirm(`Delete "${f.name}"${extra}? Saved places and routes in them are removed too.`)) return;
    actions.deleteFolder(f.id);
    onDeleted(ids);
  }

  const dropProps = (targetId) => ({
    onDragOver: (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDropTarget(targetId);
    },
    onDragLeave: () => setDropTarget(undefined),
    onDrop: (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = e.dataTransfer.getData('text/folder-id');
      if (id && id !== targetId) actions.moveFolder(id, targetId);
      setDropTarget(undefined);
      setDraggingId(null);
    },
  });

  function renderNode(f, depth) {
    const kids = childrenOf(folders, f.id);
    const open = !collapsed.has(f.id);
    const count = f.placeIds.length + f.routeIds.length;
    return (
      <li key={f.id}>
        {editing?.mode === 'rename' && editing.id === f.id ? (
          <div style={{ paddingLeft: depth * 16 + 24 }}>
            <NameInput
              initial={f.name}
              onDone={(name) => {
                actions.renameFolder(f.id, name);
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          </div>
        ) : (
          <div
            className={`folder-row${f.id === selectedId ? ' on' : ''}${dropTarget === f.id ? ' drop' : ''}`}
            style={{ paddingLeft: depth * 16 + 4 }}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('text/folder-id', f.id);
              setDraggingId(f.id);
            }}
            onDragEnd={() => {
              setDraggingId(null);
              setDropTarget(undefined);
            }}
            {...dropProps(f.id)}
            onClick={() => onSelect(f.id)}
          >
            <button
              className="caret"
              onClick={(e) => {
                e.stopPropagation();
                toggle(f.id);
              }}
              style={{ visibility: kids.length ? 'visible' : 'hidden' }}
            >
              {open ? '▾' : '▸'}
            </button>
            <span className="folder-name">📁 {f.name}</span>
            {count > 0 && <span className="count">{count}</span>}
            <span className="row-actions" onClick={(e) => e.stopPropagation()}>
              <button title="New subfolder" onClick={() => setEditing({ mode: 'new', parentId: f.id })}>
                +
              </button>
              <button title="Rename" onClick={() => setEditing({ mode: 'rename', id: f.id })}>
                ✎
              </button>
              <button title="Move to…" onClick={() => onMove(f.id)}>
                ⇄
              </button>
              <button title="Delete" onClick={() => remove(f)}>
                🗑
              </button>
            </span>
          </div>
        )}
        {(open || editing?.parentId === f.id) && (
          <ul>
            {editing?.mode === 'new' && editing.parentId === f.id && (
              <li style={{ paddingLeft: (depth + 1) * 16 + 24 }}>
                <NameInput onDone={(name) => create(name, f.id)} onCancel={() => setEditing(null)} />
              </li>
            )}
            {kids.map((k) => renderNode(k, depth + 1))}
          </ul>
        )}
      </li>
    );
  }

  const roots = childrenOf(folders, null);
  return (
    <div className="folder-tree">
      <div className="tree-head">
        <span>Folders</span>
        <button className="small" onClick={() => setEditing({ mode: 'new', parentId: null })}>
          + New folder
        </button>
      </div>
      <ul className="tree" {...dropProps(null)}>
        {editing?.mode === 'new' && editing.parentId === null && (
          <li style={{ paddingLeft: 24 }}>
            <NameInput onDone={(name) => create(name, null)} onCancel={() => setEditing(null)} />
          </li>
        )}
        {roots.map((f) => renderNode(f, 0))}
        {!roots.length && !editing && (
          <li className="empty">No folders yet. Create one, or save a place and make one there.</li>
        )}
      </ul>
      {/* The rows fill the tree completely, so dragging gets its own visible "top level" target. */}
      {draggingId && folders[draggingId]?.parentId != null && (
        <div className={dropTarget === null ? 'root-drop drop' : 'root-drop'} {...dropProps(null)}>
          Drop here to move to the top level
        </div>
      )}
      {roots.length > 0 && !draggingId && (
        <p className="hint">Tip: drag a folder onto another to nest it, or onto the area that appears below to make it top-level.</p>
      )}
    </div>
  );
}
