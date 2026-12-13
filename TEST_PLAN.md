# Test plan

Tick an item only after it has actually been checked, and note the date and how.

- **Automated** items are checked by `npm test` (Vitest; the Google APIs are faked).
- **Manual** items are checked in the browser with `npm run dev`. Items marked 🔑 need a real Google key in `.env`.

Last automated run: 2026-12-13, `npm test` → 4 files, **37 passed**, 0 failed.

## 1. Folders
- [x] Create nested folders to any depth, e.g. Europe > France > Paris (automated: `actions.test.js`, `folders.test.jsx`)
- [x] Rename a folder (automated)
- [x] Move a folder, including to the top level (automated; manual 2026-10-28 with "Move to…")
- [x] A folder can't be moved into its own subtree, and the picker hides those targets (automated)
- [x] Deleting asks for confirmation and removes subfolders (automated)
- [x] Empty state: "No folders yet" (automated)
- [x] Drag a folder onto another folder, or onto the "Drop here to move to the top level" zone that appears while dragging a subfolder (automated: `folders.test.jsx`; manual 2026-12-13 with browser drag events, since the test browser can't do a real mouse drag)

## 2. Saving places
- [x] The same place can be saved in several folders, with no duplicates within a folder (automated)
- [x] The picker creates a new folder inside the selected one and saves there (automated)
- [x] The picker marks folders that already hold the place and blocks saving there again (automated)
- [x] Removing a place from its last folder cleans it up; a place used by a route is kept (automated)
- [ ] 🔑 Save a search result, a map marker, and a clicked Google POI; the place card lists every folder it's in (manual 2026-12-13: search result and clicked POI saved, card lists the folder; saving from a map marker not yet checked)

## 3. Finding places
- [x] Category chips each map to Google place types; nearby search radius is capped at 50 km (automated, faked Places API)
- [x] 🔑 Museums chip over Paris lists the Louvre and others, as markers and as a list (manual 2026-12-13: 20 results)
- [x] 🔑 Text search, e.g. "sushi" or "Louvre", pans the map to the results (manual 2026-12-13 with "Eiffel Tower")
- [x] 🔑 Empty result shows the "No places found here" message (manual 2026-12-13)
- [x] Category search while the map hasn't loaded shows a plain "map hasn't loaded" message instead of a raw Google error (automated: `google.test.js`)

## 4. Routes
- [x] Routes API request is built correctly; polyline, distance and duration are parsed (automated, faked fetch)
- [x] API errors and "no route" are shown to the user (automated)
- [x] "Open in Google Maps" link has the right place IDs and travel mode (automated)
- [x] 🔑 Louvre → Eiffel Tower route previews on the map, saves to a folder, and stays highlighted when selected (manual 2026-12-13, walking; redraws after reload)

## 5. Persistence and backup
- [x] Data persists to localStorage and survives a reload (automated)
- [x] Corrupt storage falls back to empty data instead of crashing (automated)
- [x] Import rejects files that aren't Atlas Folders exports (automated: `isValidData`)
- [x] Export, clear the data, import again: everything comes back (manual 2026-12-10: export captured in the page instead of downloaded, then imported through the file input)

## 6. App shell
- [x] With no API key, the "add your API key" screen shows instead of a blank map (manual 2026-10-28)
- [x] Phone width (375px): sidebar becomes a bottom sheet with the map above (manual 2026-10-28)
- [x] Production build succeeds: `npm run build` (2026-12-13)
- [x] 🔑 No console errors during the flows above (manual 2026-12-13)
- [ ] Deployed site loads and the map works on the live URL (after deployment)
