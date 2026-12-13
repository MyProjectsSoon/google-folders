# google-folders (UI name: "Atlas Folders")

A single-page React app that uses the Google map to find places (restaurants, museums, entertainment…) and saves them into the user's **own nested folder tree**, separate from Google's saved lists. A→B routes between places can be previewed on the map, saved into folders, and opened in Google Maps. No sign-in; data lives in the browser's localStorage.

## Commands
- `npm install`
- `npm run dev`: dev server on http://localhost:5181 (also in `.claude/launch.json` as `atlas-folders`). The port is fixed (`strictPort`) because other local projects use 5173, and the API key's website restriction depends on it.
- `npm test`: Vitest unit and component tests (no Google key needed)
- `npm run build`: production build to `dist/`

Node is 20.18 on this machine. Stay on Vite 6 and Vitest 3, because Vite 7+ needs Node 20.19+.

## Environment
Copy `.env.example` to `.env`. `.env` is git-ignored; never commit it.
- `VITE_GOOGLE_MAPS_API_KEY`: required. The key needs Maps JavaScript API, Places API (New) and Routes API. Without it the app shows an "add your API key" screen.
- `VITE_GOOGLE_MAP_ID`: optional. Falls back to `DEMO_MAP_ID`.

## Layout
- `src/App.jsx`: `APIProvider`, layout, and all UI state (tab, search results, selected folder, picker, route draft)
- `src/store/actions.js`: pure reducer plus `descendantIds`; `src/store/useStore.js`: hook with localStorage persistence (key `atlas-folders-v1`), plus `folderPath`
- `src/google/`: `places.js` (Places API (New) via the JS `Place` class, plus the `CATEGORIES` chip list), `routes.js` (Routes API `computeRoutes` REST call), `mapsLink.js` (Google Maps directions URL)
- `src/components/`: one component per file (MapView, FolderTree, FolderPicker, FolderContents, RouteBuilder, PlaceCard…)

## Conventions
- All data access goes through `useStore`. To add a backend later, change only that module.
- State shape is `{ folders, places, routes }`. Places and routes are stored once and referenced by ID from `folder.placeIds` / `folder.routeIds`, so one item can live in several folders. Removing a reference garbage-collects places and routes nothing uses any more; route endpoints count as used.
- `moveFolder` refuses to move a folder into its own subtree.
- Use Routes API, not the legacy Directions API, which new Google projects can't enable. Routes store their encoded polyline so redrawing costs no API call.
- Map instance id is `main`; use `useMap('main')` anywhere inside `APIProvider`.
- Plain JavaScript and JSX, no TypeScript. Styling is one `src/styles.css` with CSS variables and a dark-mode block.

## Testing
Tests sit next to the code as `*.test.js(x)`. Google APIs are faked in tests; flows that need a real key are tracked in `TEST_PLAN.md`.

## Deployment
Netlify (`netlify.toml`): build `npm run build`, publish `dist`. Set `VITE_GOOGLE_MAPS_API_KEY` in Netlify, and add the live URL to the key's website restrictions in Google Cloud. The steps are in README.md.
