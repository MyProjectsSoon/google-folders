# Atlas Folders

A small Google Maps companion app that organises places in **your own folder tree**:

- Browse the Google map and find restaurants, museums, entertainment, cafés, parks, bars and sights in the visible area, or search by text.
- Click any place on the map, or any search result, to save it into nested folders (e.g. `Restaurants / Paris / France / Europe`). The same place can sit in several folders.
- Build A→B routes between places, preview them on the map, save them into folders, and open them in Google Maps.
- Your data lives in this browser (localStorage). Use **Export** and **Import** to back it up or move it to another browser.

There is no sign-in yet.

## Run it

```bash
npm install
cp .env.example .env   # then fill in your key (see below)
npm run dev
```

Open http://localhost:5173.

## Getting a Google Maps API key

1. Go to https://console.cloud.google.com/, create a project, and attach a billing account. Google's free monthly credit easily covers personal testing.
2. Under **APIs & Services → Library**, enable all three:
   - **Maps JavaScript API**
   - **Places API (New)**
   - **Routes API**
3. Under **APIs & Services → Credentials**, choose **Create credentials → API key**. Then restrict the key:
   - Application restrictions: **Websites**, with `http://localhost:5173/*`
   - API restrictions: the three APIs above
4. Put the key in `.env` as `VITE_GOOGLE_MAPS_API_KEY=...` and restart `npm run dev`.
5. Optional: under **Google Maps Platform → Map management**, create a Map ID (JavaScript, Vector) and set `VITE_GOOGLE_MAP_ID`. Without one, the app uses Google's `DEMO_MAP_ID`, which is fine for testing.

## Tests

```bash
npm test
```

This runs the Vitest unit and component tests; no Google key is needed. [TEST_PLAN.md](TEST_PLAN.md) lists every flow and which ones have been verified.

## Deploy (Netlify)

Live URL: _not deployed yet_

`netlify.toml` already sets the build command (`npm run build`) and the publish folder (`dist`).

1. Push this repo to GitHub.
2. In Netlify, choose **Add new site → Import an existing project** and pick the repo. It deploys on every push to `main`.
3. Under **Site configuration → Environment variables**, add `VITE_GOOGLE_MAPS_API_KEY`, plus `VITE_GOOGLE_MAP_ID` if you made one. Then trigger a redeploy.
4. In Google Cloud, add the live URL (e.g. `https://your-site.netlify.app/*`) to the API key's **Website restrictions**. Without this the map won't load.
5. Put the live URL at the top of this section.

The key ends up in the public JavaScript bundle, as with any browser Maps app. The website restriction is what stops others from using it.

## Project layout

| Path | What it does |
| --- | --- |
| `src/App.jsx` | Layout and top-level state |
| `src/store/` | Folder, place and route data (reducer, plus localStorage persistence). Swap it for a backend here later. |
| `src/google/` | Places search, Routes API call, and Google Maps links |
| `src/components/` | Map, search, folder tree, folder picker, route builder, export/import |
