import { describe, it, expect, beforeEach } from 'vitest';
import { reducer, emptyState, descendantIds } from './actions.js';

const louvre = { id: 'L', name: 'Louvre' };
const eiffel = { id: 'E', name: 'Eiffel Tower' };

let s;
const d = (action) => (s = reducer(s, action));

beforeEach(() => {
  s = emptyState;
  d({ type: 'createFolder', id: 'eu', name: 'Europe', parentId: null });
  d({ type: 'createFolder', id: 'fr', name: 'France', parentId: 'eu' });
  d({ type: 'createFolder', id: 'pa', name: 'Paris', parentId: 'fr' });
  d({ type: 'createFolder', id: 'trip', name: 'Trip', parentId: null });
});

describe('folders', () => {
  it('nests folders to any depth', () => {
    expect(s.folders.pa.parentId).toBe('fr');
    expect(descendantIds(s.folders, 'eu').sort()).toEqual(['eu', 'fr', 'pa']);
  });

  it('renames a folder', () => {
    d({ type: 'renameFolder', id: 'pa', name: 'Paris 2027' });
    expect(s.folders.pa.name).toBe('Paris 2027');
  });

  it('moves a folder, including to the top level', () => {
    d({ type: 'moveFolder', id: 'pa', parentId: 'trip' });
    expect(s.folders.pa.parentId).toBe('trip');
    d({ type: 'moveFolder', id: 'pa', parentId: null });
    expect(s.folders.pa.parentId).toBeNull();
  });

  it('refuses to move a folder into its own subtree', () => {
    d({ type: 'moveFolder', id: 'eu', parentId: 'pa' });
    d({ type: 'moveFolder', id: 'eu', parentId: 'eu' });
    expect(s.folders.eu.parentId).toBeNull();
  });

  it('deletes a folder with all its subfolders', () => {
    d({ type: 'deleteFolder', id: 'eu' });
    expect(Object.keys(s.folders)).toEqual(['trip']);
  });

  it('ignores actions on unknown folders', () => {
    const before = s;
    d({ type: 'renameFolder', id: 'nope', name: 'x' });
    expect(s).toBe(before);
  });
});

describe('places', () => {
  it('saves one place into several folders without duplicating it', () => {
    d({ type: 'savePlace', folderId: 'pa', place: louvre });
    d({ type: 'savePlace', folderId: 'trip', place: louvre });
    d({ type: 'savePlace', folderId: 'pa', place: louvre });
    expect(s.folders.pa.placeIds).toEqual(['L']);
    expect(s.folders.trip.placeIds).toEqual(['L']);
    expect(Object.keys(s.places)).toEqual(['L']);
  });

  it('keeps a place while another folder still holds it, then removes it', () => {
    d({ type: 'savePlace', folderId: 'pa', place: louvre });
    d({ type: 'savePlace', folderId: 'trip', place: louvre });
    d({ type: 'removePlace', folderId: 'pa', placeId: 'L' });
    expect(s.places.L).toBeDefined();
    d({ type: 'removePlace', folderId: 'trip', placeId: 'L' });
    expect(s.places).toEqual({});
  });

  it('drops places of a deleted folder', () => {
    d({ type: 'savePlace', folderId: 'pa', place: louvre });
    d({ type: 'deleteFolder', id: 'fr' });
    expect(s.places).toEqual({});
  });
});

describe('routes', () => {
  const route = { id: 'r1', name: 'Louvre → Eiffel', originId: 'L', destinationId: 'E', travelMode: 'WALK', polyline: 'abc' };

  it('saves a route and its endpoint places', () => {
    d({ type: 'saveRoute', folderId: 'trip', route, places: { L: louvre, E: eiffel } });
    expect(s.folders.trip.routeIds).toEqual(['r1']);
    expect(Object.keys(s.places).sort()).toEqual(['E', 'L']);
  });

  it('keeps endpoint places while the route exists, even if no folder holds them', () => {
    d({ type: 'savePlace', folderId: 'pa', place: louvre });
    d({ type: 'saveRoute', folderId: 'trip', route, places: { L: louvre, E: eiffel } });
    d({ type: 'deleteFolder', id: 'eu' });
    expect(s.places.L).toBeDefined();
    d({ type: 'removeRoute', folderId: 'trip', routeId: 'r1' });
    expect(s.routes).toEqual({});
    expect(s.places).toEqual({});
  });
});

describe('import', () => {
  it('replaces all data', () => {
    const data = { folders: {}, places: { L: louvre }, routes: {} };
    d({ type: 'importData', data });
    expect(s).toEqual(data);
  });
});
