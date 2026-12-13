// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, renderHook, act } from '@testing-library/react';
import FolderPicker from './FolderPicker.jsx';
import FolderTree from './FolderTree.jsx';
import { useStore } from '../store/useStore.js';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const folders = {
  eu: { id: 'eu', name: 'Europe', parentId: null, placeIds: [], routeIds: [] },
  fr: { id: 'fr', name: 'France', parentId: 'eu', placeIds: ['L'], routeIds: [] },
};

function typeAndEnter(text) {
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest('form'));
}

describe('FolderPicker', () => {
  it('saves into the chosen folder', () => {
    const onPick = vi.fn();
    render(<FolderPicker title="Save" folders={folders} containingIds={[]} onCreate={vi.fn()} onPick={onPick} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText(/France/));
    fireEvent.click(screen.getByText('Save here'));
    expect(onPick).toHaveBeenCalledWith('fr');
  });

  it('creates a new folder inside the selected one and selects it', () => {
    const onCreate = vi.fn().mockReturnValue('new');
    const onPick = vi.fn();
    render(<FolderPicker title="Save" folders={folders} containingIds={[]} onCreate={onCreate} onPick={onPick} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText(/Europe/));
    fireEvent.click(screen.getByText(/New folder inside selected/));
    typeAndEnter('Italy');
    expect(onCreate).toHaveBeenCalledWith('Italy', 'eu');
    fireEvent.click(screen.getByText('Save here'));
    expect(onPick).toHaveBeenCalledWith('new');
  });

  it('marks folders that already hold the place and blocks saving there again', () => {
    render(<FolderPicker title="Save" folders={folders} containingIds={['fr']} onCreate={vi.fn()} onPick={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('saved')).toBeTruthy();
    fireEvent.click(screen.getByText(/France/));
    expect(screen.getByText('Save here').disabled).toBe(true);
  });

  it('when moving, hides the folder itself and its subfolders and offers top level', () => {
    const onPick = vi.fn();
    render(<FolderPicker title="Move" folders={folders} allowRoot excludeId="eu" containingIds={[]} onCreate={vi.fn()} onPick={onPick} onClose={vi.fn()} />);
    expect(screen.queryByText(/Europe/)).toBeNull();
    expect(screen.queryByText(/France/)).toBeNull();
    fireEvent.click(screen.getByText('Move here'));
    expect(onPick).toHaveBeenCalledWith(null);
  });
});

describe('FolderTree with the real store', () => {
  function setup() {
    const hook = renderHook(() => useStore());
    const props = { selectedId: null, onSelect: vi.fn(), onMove: vi.fn(), onDeleted: vi.fn() };
    const view = render(<FolderTree folders={hook.result.current[0].folders} actions={hook.result.current[1]} {...props} />);
    const rerender = () =>
      view.rerender(<FolderTree folders={hook.result.current[0].folders} actions={hook.result.current[1]} {...props} />);
    return { hook, props, rerender };
  }

  it('shows the empty state', () => {
    setup();
    expect(screen.getByText(/No folders yet/)).toBeTruthy();
  });

  it('creates a top-level folder and a nested subfolder', () => {
    const { hook, rerender } = setup();
    fireEvent.click(screen.getByText('+ New folder'));
    act(() => typeAndEnter('Europe'));
    rerender();
    fireEvent.click(screen.getByTitle('New subfolder'));
    act(() => typeAndEnter('France'));
    rerender();

    const all = Object.values(hook.result.current[0].folders);
    const eu = all.find((f) => f.name === 'Europe');
    expect(all.find((f) => f.name === 'France').parentId).toBe(eu.id);
    expect(screen.getByText(/France/)).toBeTruthy();
  });

  it('deletes only after confirmation', () => {
    const { hook, props, rerender } = setup();
    act(() => {
      hook.result.current[1].createFolder('Museums');
    });
    rerender();

    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByTitle('Delete'));
    expect(Object.keys(hook.result.current[0].folders)).toHaveLength(1);
    act(() => fireEvent.click(screen.getByTitle('Delete')));
    expect(hook.result.current[0].folders).toEqual({});
    expect(props.onDeleted).toHaveBeenCalled();
  });

  it('dragging a subfolder shows a top-level drop zone that moves it to the top', () => {
    const { hook, rerender } = setup();
    let euId;
    act(() => {
      euId = hook.result.current[1].createFolder('Europe');
      hook.result.current[1].createFolder('France', euId);
    });
    rerender();
    expect(screen.queryByText(/Drop here to move to the top level/)).toBeNull();

    const data = {};
    const dataTransfer = { setData: (k, v) => (data[k] = v), getData: (k) => data[k] };
    const franceRow = screen.getByText(/France/).closest('[draggable]');
    fireEvent.dragStart(franceRow, { dataTransfer });
    const zone = screen.getByText(/Drop here to move to the top level/);
    fireEvent.dragOver(zone, { dataTransfer });
    act(() => fireEvent.drop(zone, { dataTransfer }));
    rerender();

    const france = Object.values(hook.result.current[0].folders).find((f) => f.name === 'France');
    expect(france.parentId).toBeNull();
    expect(screen.queryByText(/Drop here to move to the top level/)).toBeNull();
  });

  it('does not offer the top-level zone when dragging a folder that is already top level', () => {
    const { hook, rerender } = setup();
    act(() => {
      hook.result.current[1].createFolder('Europe');
    });
    rerender();
    fireEvent.dragStart(screen.getByText(/Europe/).closest('[draggable]'), { dataTransfer: { setData() {} } });
    expect(screen.queryByText(/Drop here to move to the top level/)).toBeNull();
  });
});
