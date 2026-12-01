// The single data-access module. Swap localStorage for a server here later.
import { useEffect, useMemo, useReducer } from 'react';
import { emptyState, newId, reducer } from './actions.js';

const KEY = 'atlas-folders-v1';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...emptyState, ...JSON.parse(raw) } : emptyState;
  } catch {
    return emptyState;
  }
}

export function isValidData(data) {
  return data && typeof data === 'object' && ['folders', 'places', 'routes'].every((k) => typeof data[k] === 'object');
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [state]);

  const actions = useMemo(
    () => ({
      createFolder: (name, parentId = null) => {
        const id = newId();
        dispatch({ type: 'createFolder', id, name, parentId });
        return id;
      },
      renameFolder: (id, name) => dispatch({ type: 'renameFolder', id, name }),
      moveFolder: (id, parentId) => dispatch({ type: 'moveFolder', id, parentId }),
      deleteFolder: (id) => dispatch({ type: 'deleteFolder', id }),
      savePlace: (folderId, place) => dispatch({ type: 'savePlace', folderId, place }),
      removePlace: (folderId, placeId) => dispatch({ type: 'removePlace', folderId, placeId }),
      saveRoute: (folderId, route, places) =>
        dispatch({ type: 'saveRoute', folderId, route: { ...route, id: newId() }, places }),
      removeRoute: (folderId, routeId) => dispatch({ type: 'removeRoute', folderId, routeId }),
      importData: (data) => dispatch({ type: 'importData', data }),
    }),
    []
  );

  return [state, actions];
}

// "Europe / France / Paris" style path for a folder.
export function folderPath(folders, id) {
  const parts = [];
  for (let f = folders[id]; f; f = folders[f.parentId]) parts.unshift(f.name);
  return parts.join(' / ');
}
