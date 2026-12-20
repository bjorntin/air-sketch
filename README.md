# Air Sketch

Phone-first, zero-backend Air-Drawing Pictionary Progressive Web App powered by local vendored MediaPipe Hand Landmarker (`@mediapipe/tasks-vision`).

Live app: https://bjorntin.github.io/air-sketch/

## Features

- **Party Mode** (rear camera, portrait-first): secret word privacy guard, free `Skip Word` before the round starts, 45/60/90s timer, 8 themed word packs (`Movies & TV`, `Marvel`, `Disney & Pixar`, `Cartoons & Anime`, `Video Games`, `Singapore & Food`, `Animals`, `Objects & Actions`, plus `All Mixed` — 240 unique prompts), score tracking, pause/resume on backgrounding, and ink-only PNG round export.
- **Solo Test** (front camera, mirrored): instant free-draw canvas for testing gestures and strokes.
- **On-device tracking & security**: 1-Euro smoothing filter, palm-normalized pinch or point gesture detection with hysteresis and 2-frame debounce, 120ms occlusion grace, jump guard, screen wake lock, audio/haptic pen cues, background dim levels, offline service worker caching (`v5`), strict Content-Security-Policy blocking all third-party network requests, and MediaPipe metrics transport stripped to no-ops.

## Run locally

```bash
# Plain HTTP on localhost (camera works on localhost)
python3 scripts/serve.py --port 8000

# Self-signed HTTPS for phone testing over local Wi-Fi
python3 scripts/serve.py --https --port 8443
```

Open the printed LAN `https://` address on a phone connected to the same Wi-Fi (accept the local self-signed certificate warning once in Chrome or Safari to unlock camera access).

## GitHub Pages deployment

The `gh-pages` branch publishes `public/` directly to GitHub Pages. All asset paths are relative (`./...`), so subpath hosting works without a build step.

## Tests

```bash
npm test
```
