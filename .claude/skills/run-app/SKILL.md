---
name: run-app
description: Start the google-folders (Atlas Folders) dev server and open it in the browser to check a change in the real app. Use when asked to run, start, preview or screenshot the app.
---

# Run the app

1. If `node_modules/` is missing, run `npm install`.
2. Check that `.env` exists and has `VITE_GOOGLE_MAPS_API_KEY`. Without it the app only shows the "add your API key" screen; folder features can still be checked, the map, search and routes cannot. Never print the key.
3. Start the dev server with `preview_start` using the `atlas-folders` entry in `.claude/launch.json` (it runs `npm run dev` on port 5173). Don't start it from a plain shell.
4. Check the screen with `read_page` / `get_page_text`, and take a screenshot for visual layout.
5. For the phone layout, use `resize_window` preset `mobile`, then reset it to `desktop`.
6. Test data lives in localStorage key `atlas-folders-v1`. Clear only what you created, and only in the preview browser.
7. Stop the server with `preview_stop` when done.
