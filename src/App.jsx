import { useMemo, useState } from 'react';
import { APIProvider, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { useStore } from './store/useStore.js';
import { searchNearby, searchText, fetchPlace, MAP_NOT_READY } from './google/places.js';
import MapView from './components/MapView.jsx';
import SearchBar from './components/SearchBar.jsx';
import CategoryChips from './components/CategoryChips.jsx';
import ResultsList from './components/ResultsList.jsx';
import PlaceCard from './components/PlaceCard.jsx';
import FolderTree from './components/FolderTree.jsx';
import FolderContents from './components/FolderContents.jsx';
import FolderPicker from './components/FolderPicker.jsx';
import RouteBuilder from './components/RouteBuilder.jsx';
import ExportImport from './components/ExportImport.jsx';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
// Google's DEMO_MAP_ID works for testing; set your own Map ID for production.
const MAP_ID = import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID';

export default function App() {
  if (!API_KEY) {
    return (
      <div className="no-key">
        <h1>Atlas Folders</h1>
        <p>
          Add your Google Maps API key to get started: copy <code>.env.example</code> to <code>.env</code>, set{' '}
          <code>VITE_GOOGLE_MAPS_API_KEY</code>, then restart <code>npm run dev</code>.
        </p>
        <p>README.md walks through creating a key.</p>
      </div>
    );
  }
  return (
    <APIProvider apiKey={API_KEY}>
      <Main />
    </APIProvider>
  );
}

function Main() {
  const [store, actions] = useStore();
  const map = useMap('main');
  const placesLib = useMapsLibrary('places');

  const [tab, setTab] = useState('explore');
  const [results, setResults] = useState([]);
  const [category, setCategory] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [activePlace, setActivePlace] = useState(null);
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [highlightRouteId, setHighlightRouteId] = useState(null);
  const [picker, setPicker] = useState(null); // { place } | { route, places } | { moveFolderId }
  const [routeDraft, setRouteDraft] = useState(null); // { origin, destination, travelMode, name }
  const [previewRoute, setPreviewRoute] = useState(null);
  const [fitKey, setFitKey] = useState(0);

  async function runSearch(fn, needsMap = true) {
    if (!placesLib || (needsMap && !map)) {
      setError(MAP_NOT_READY);
      return;
    }
    setSearching(true);
    setError(null);
    setTab('explore');
    try {
      const found = await fn();
      setResults(found);
      setActivePlace(null);
      setFitKey((k) => k + 1);
      if (!found.length) setError('No places found here. Try zooming out or moving the map.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSearching(false);
    }
  }

  const onSearch = (query) => {
    setCategory(null);
    runSearch(() => searchText(placesLib, map, query), false);
  };
  const onCategory = (cat) => {
    setCategory(cat.key);
    runSearch(() => searchNearby(placesLib, map, cat.types));
  };

  async function onPoiClick(placeId) {
    if (!placesLib) return;
    try {
      setActivePlace(await fetchPlace(placesLib, placeId));
    } catch (e) {
      setError(e.message);
    }
  }

  const selectedFolder = store.folders[selectedFolderId];

  // What the map shows depends on the tab: search results, or the selected folder.
  const { markers, routes } = useMemo(() => {
    const preview = previewRoute ? [previewRoute] : [];
    if (tab === 'explore') return { markers: results, routes: preview };
    if (!selectedFolder) return { markers: [], routes: preview };
    const folderRoutes = selectedFolder.routeIds.map((id) => store.routes[id]).filter(Boolean);
    const ids = new Set(selectedFolder.placeIds);
    folderRoutes.forEach((r) => ids.add(r.originId).add(r.destinationId));
    return {
      markers: [...ids].map((id) => store.places[id]).filter(Boolean),
      routes: [...folderRoutes, ...preview],
    };
  }, [tab, results, selectedFolder, store, previewRoute]);

  function selectFolder(id) {
    setSelectedFolderId(id);
    setHighlightRouteId(null);
    setFitKey((k) => k + 1);
  }

  function showPlace(p) {
    setActivePlace(p);
    map?.panTo({ lat: p.lat, lng: p.lng });
  }

  const startRoute = (partial) => setRouteDraft((d) => ({ travelMode: 'DRIVE', ...(d ?? {}), ...partial }));

  function closeRouteBuilder() {
    setRouteDraft(null);
    setPreviewRoute(null);
  }

  function handlePick(folderId) {
    if (picker.place) actions.savePlace(folderId, picker.place);
    if (picker.moveFolderId) actions.moveFolder(picker.moveFolderId, folderId);
    if (picker.route) {
      actions.saveRoute(folderId, picker.route, picker.places);
      closeRouteBuilder();
      setTab('folders');
      selectFolder(folderId);
    }
    setPicker(null);
  }

  let pickerTitle = 'Move folder to…';
  if (picker?.place) pickerTitle = `Save "${picker.place.name}" to…`;
  if (picker?.route) pickerTitle = `Save route "${picker.route.name}" to…`;

  return (
    <div className="app">
      <aside className="sidebar">
        <header className="brand">
          <span className="logo">◆</span> Atlas Folders
        </header>
        <SearchBar onSearch={onSearch} busy={searching} />
        <CategoryChips active={category} onPick={onCategory} />

        <nav className="tabs">
          <button className={tab === 'explore' ? 'on' : ''} onClick={() => setTab('explore')}>
            Explore {results.length > 0 && <span className="count">{results.length}</span>}
          </button>
          <button className={tab === 'folders' ? 'on' : ''} onClick={() => setTab('folders')}>
            My Folders
          </button>
        </nav>

        {error && (
          <div className="error" onClick={() => setError(null)} title="Dismiss">
            {error}
          </div>
        )}

        <div className="panel">
          {tab === 'explore' ? (
            <ResultsList
              results={results}
              activeId={activePlace?.id}
              onSelect={showPlace}
              onSave={(p) => setPicker({ place: p })}
            />
          ) : (
            <>
              <FolderTree
                folders={store.folders}
                selectedId={selectedFolderId}
                onSelect={selectFolder}
                actions={actions}
                onMove={(id) => setPicker({ moveFolderId: id })}
                onDeleted={(ids) => ids.includes(selectedFolderId) && setSelectedFolderId(null)}
              />
              {selectedFolder && (
                <FolderContents
                  folder={selectedFolder}
                  store={store}
                  highlightRouteId={highlightRouteId}
                  onSelectPlace={showPlace}
                  onSelectRoute={(r) => setHighlightRouteId(r.id)}
                  onRemovePlace={(id) => actions.removePlace(selectedFolder.id, id)}
                  onRemoveRoute={(id) => actions.removeRoute(selectedFolder.id, id)}
                />
              )}
            </>
          )}
        </div>

        <footer className="toolbar">
          <button onClick={() => startRoute({})}>+ Route</button>
          <ExportImport store={store} onImport={actions.importData} />
        </footer>
      </aside>

      <main className="map-wrap">
        <MapView
          mapId={MAP_ID}
          markers={markers}
          routes={routes}
          activeId={activePlace?.id}
          highlightRouteId={highlightRouteId}
          fitKey={fitKey}
          onMarkerClick={setActivePlace}
          onPoiClick={onPoiClick}
        />
        {activePlace && (
          <PlaceCard
            place={activePlace}
            folders={store.folders}
            onClose={() => setActivePlace(null)}
            onSave={() => setPicker({ place: activePlace })}
            onRouteFrom={() => startRoute({ origin: activePlace })}
            onRouteTo={() => startRoute({ destination: activePlace })}
          />
        )}
        {routeDraft && (
          <RouteBuilder
            draft={routeDraft}
            store={store}
            extraPlaces={results}
            preview={previewRoute}
            onChange={(d) => {
              setRouteDraft(d);
              setPreviewRoute(null);
            }}
            onPreview={(r) => {
              setPreviewRoute(r);
              setFitKey((k) => k + 1);
            }}
            onSave={(route, places) => setPicker({ route, places })}
            onClose={closeRouteBuilder}
          />
        )}
      </main>

      {picker && (
        <FolderPicker
          title={pickerTitle}
          folders={store.folders}
          allowRoot={!!picker.moveFolderId}
          excludeId={picker.moveFolderId}
          containingIds={
            picker.place
              ? Object.values(store.folders)
                  .filter((f) => f.placeIds.includes(picker.place.id))
                  .map((f) => f.id)
              : []
          }
          onCreate={actions.createFolder}
          onPick={handlePick}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
