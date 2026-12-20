# Air Sketch

Phone-first, zero-backend Air-Drawing Pictionary Progressive Web App powered by vendored MediaPipe Hand Landmarker (`@mediapipe/tasks-vision`).

Live app: https://bjorntin.github.io/air-sketch/

## Features

- **Party Mode** (rear camera): secret word reveal privacy guard, 45/60/90s timer, 7 themed word packs (`Movies & TV`, `Wedding Night`, `Cartoons & Anime`, `Video Games`, `Singapore & Food`, `Animals`, `Objects & Actions`, plus `All Mixed`), score tracking, and clean PNG round export.
- **Solo Test** (front camera, mirrored): instant free-draw canvas for testing gestures and strokes.
- **On-device tracking**: 1-Euro smoothing filter, palm-normalized pinch or point gesture detection with hysteresis and 2-frame debounce, 120ms occlusion grace, jump guard, audio pen cues, background dim levels, and offline service worker caching.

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
