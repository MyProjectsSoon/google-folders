// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useStore, folderPath, isValidData } from './useStore.js';

const KEY = 'atlas-folders-v1';

beforeEach(() => localStorage.clear());

describe('useStore', () => {
  it('starts empty and persists changes to localStorage', () => {
    const { result } = renderHook(() => useStore());
    expect(result.current[0].folders).toEqual({});

    let id;
    act(() => {
      id = result.current[1].createFolder('Europe');
    });
    expect(JSON.parse(localStorage.getItem(KEY)).folders[id].name).toBe('Europe');
  });

  it('loads saved data on start (survives a reload)', () => {
    const first = renderHook(() => useStore());
    act(() => {
      first.result.current[1].createFolder('Museums');
    });
    first.unmount();

    const second = renderHook(() => useStore());
    expect(Object.values(second.result.current[0].folders).map((f) => f.name)).toEqual(['Museums']);
  });

  it('falls back to empty data when storage is corrupt', () => {
    localStorage.setItem(KEY, '{not json');
    const { result } = renderHook(() => useStore());
    expect(result.current[0]).toEqual({ folders: {}, places: {}, routes: {} });
  });

  it('gives saved routes a fresh id', () => {
    const { result } = renderHook(() => useStore());
    let folderId;
    act(() => {
      folderId = result.current[1].createFolder('Trip');
    });
    act(() => {
      result.current[1].saveRoute(folderId, { originId: 'A', destinationId: 'B', polyline: 'x' }, { A: { id: 'A' }, B: { id: 'B' } });
    });
    const [routeId] = result.current[0].folders[folderId].routeIds;
    expect(result.current[0].routes[routeId].id).toBe(routeId);
  });
});

describe('helpers', () => {
  it('builds a folder path', () => {
    const folders = {
      eu: { id: 'eu', name: 'Europe', parentId: null },
      fr: { id: 'fr', name: 'France', parentId: 'eu' },
    };
    expect(folderPath(folders, 'fr')).toBe('Europe / France');
  });

  it('validates import files', () => {
    expect(isValidData({ folders: {}, places: {}, routes: {} })).toBe(true);
    expect(isValidData({ folders: {} })).toBe(false);
    expect(isValidData(null)).toBeFalsy();
  });
});
