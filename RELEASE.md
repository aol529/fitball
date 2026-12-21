# Fitball website · G and H
21 December 2026 · Build 883fcbf42350f48f

## Choosing a package
Fitball-Release.zip contains the built site. Extract the contents directly into the web root, keeping the fonts directory. To preview locally run `python3 -m http.server 8000` from the extracted folder and open http://localhost:8000. Use HTTPS for an installed site. Load it once with a connection before testing offline.

Fitball-Source.zip contains the editable project and the GitHub Pages workflow. Use Node.js 20 or newer. Run `node build.mjs` and then `node tests/check.mjs` at the project root. Neither command requires package installation. The build replaces _site, so edit src and public. Run `python3 -m http.server 8000 --directory _site` for local preview. GitHub Pages uses GitHub Actions as the publishing source. The workflow builds and checks the site on main and only publishes _site.

## Maintenance
- src/page.html contains the HTML and the loading order. The build inserts scripts and styles at the @@ markers. Files under src/match share one private scope. They are ordered source sections, not independent ES modules.
- src/match/rules.js, preferences.js and equipment.js define exercises and choices. src/timing.js handles clock parsing and block selection. src/match includes the clock, voice, events, keys, interactive ball, score, reports, history and live controls.
- src/progress.js calculates records and trends. src/studio.js and src/pictures.js manage layouts and media. src/styles holds the ordered stylesheets. public holds the manifest, icons, logo and fonts.
- The service worker cache label depends on the site contents. Add any new offline assets to src/worker.js. The source package includes the original game notes for reference.
- Browser storage keys are unchanged. Keep the same browser profile and origin (scheme, hostname and port) for existing history. Clearing site data removes it. A local preview has separate storage from the live site.

## Checks performed
- Build syntax, asset paths, manifest icons, duplicate HTML IDs, six block boundaries, stoppage time, invalid clock input, 25-day streak, ties, missing durations and stopped-match exclusion passed. Repeat with tests/check.mjs.
- Embedded Chromium checks covered phone, landscape and desktop layouts, including 320 × 640, 390 × 844, 844 × 390 and 1280 × 800. The narrow Rules tables now stack. Checked ball preview, pause, keyboard nudges, both halves, event cancellation and replacement, report classification, deletion and progress.
- Checked Coach and Vertical framing. Camera, speech and custom restoration were exercised with simulated inputs.
- A localhost server at a subpath served the site to an isolated browser profile. Once the worker controlled the page, the server was set to disconnect further site requests. Reloading index.html with a query string restored a paused match, history and six ball panels. The embedded browser crashed on some preliminary reruns using shared profile directories. The isolated-profile run passed.
- Changes include clearer live timer wording, suppressing the regular set during an event replacement, removing a stray control on Live exit, keyboard handling and small-screen Rules layout.

## Still to verify
Physical Android and iOS browsers, sound and vibration, actual camera and screen capture, OBS output, background behaviour over 90 minutes, and the hosted deployment. No live site or Android package was changed.
