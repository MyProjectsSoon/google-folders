// Pure reducer for folders, places and routes. Places and routes are stored
// once and referenced by id from folders, so one item can live in many folders.

export const emptyState = { folders: {}, places: {}, routes: {} };

export const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export function descendantIds(folders, id) {
  const ids = [id];
  for (let i = 0; i < ids.length; i++) {
    for (const f of Object.values(folders)) if (f.parentId === ids[i]) ids.push(f.id);
  }
  return ids;
}

// Remove routes no folder holds, then places no folder or route references.
function collectGarbage(state) {
  const usedRoutes = new Set();
  const usedPlaces = new Set();
  for (const f of Object.values(state.folders)) {
    f.routeIds.forEach((r) => usedRoutes.add(r));
    f.placeIds.forEach((p) => usedPlaces.add(p));
  }
  const routes = {};
  for (const r of Object.values(state.routes)) {
    if (!usedRoutes.has(r.id)) continue;
    routes[r.id] = r;
    usedPlaces.add(r.originId);
    usedPlaces.add(r.destinationId);
  }
  const places = {};
  for (const p of Object.values(state.places)) if (usedPlaces.has(p.id)) places[p.id] = p;
  return { ...state, routes, places };
}

function updateFolder(state, id, fn) {
  const f = state.folders[id];
  if (!f) return state;
  return { ...state, folders: { ...state.folders, [id]: fn(f) } };
}

export function reducer(state, action) {
  switch (action.type) {
    case 'createFolder': {
      const { id, name, parentId } = action;
      const folder = { id, name, parentId: parentId ?? null, placeIds: [], routeIds: [], createdAt: Date.now() };
      return { ...state, folders: { ...state.folders, [id]: folder } };
    }
    case 'renameFolder':
      return updateFolder(state, action.id, (f) => ({ ...f, name: action.name }));
    case 'moveFolder': {
      // Refuse to move a folder into itself or one of its own subfolders.
      if (action.parentId && descendantIds(state.folders, action.id).includes(action.parentId)) return state;
      return updateFolder(state, action.id, (f) => ({ ...f, parentId: action.parentId ?? null }));
    }
    case 'deleteFolder': {
      const doomed = new Set(descendantIds(state.folders, action.id));
      const folders = {};
      for (const f of Object.values(state.folders)) if (!doomed.has(f.id)) folders[f.id] = f;
      return collectGarbage({ ...state, folders });
    }
    case 'savePlace': {
      const { folderId, place } = action;
      const next = { ...state, places: { ...state.places, [place.id]: place } };
      return updateFolder(next, folderId, (f) =>
        f.placeIds.includes(place.id) ? f : { ...f, placeIds: [...f.placeIds, place.id] }
      );
    }
    case 'removePlace':
      return collectGarbage(
        updateFolder(state, action.folderId, (f) => ({ ...f, placeIds: f.placeIds.filter((p) => p !== action.placeId) }))
      );
    case 'saveRoute': {
      const { folderId, route, places } = action;
      const next = {
        ...state,
        places: { ...state.places, ...places },
        routes: { ...state.routes, [route.id]: route },
      };
      return updateFolder(next, folderId, (f) => ({ ...f, routeIds: [...f.routeIds, route.id] }));
    }
    case 'removeRoute':
      return collectGarbage(
        updateFolder(state, action.folderId, (f) => ({ ...f, routeIds: f.routeIds.filter((r) => r !== action.routeId) }))
      );
    case 'importData':
      return { ...emptyState, ...action.data };
    default:
      return state;
  }
}
