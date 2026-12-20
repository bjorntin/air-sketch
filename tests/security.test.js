import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { sep } from 'node:path';
import { FilesetResolver } from '../public/mediapipe/vision_bundle.mjs';

const root = new URL('../public/', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const files = readdirSync(root, { recursive: true })
  .map(path => './' + path.replaceAll(sep, '/'))
  .filter(path => statSync(new URL(path, root)).isFile());
const html = read('index.html');

test('CSP precedes resources and allows only local assets, WASM and image/media previews', () => {
  const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/i);
  assert.ok(meta && meta.index < html.search(/<(?:link|script)\b/i));
  assert.deepEqual(meta[1].split(';').map(d => d.trim()).filter(Boolean).sort(), [
    "default-src 'none'", "form-action 'none'", "base-uri 'none'",
    "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self'", "connect-src 'self'",
    "worker-src 'self'", "manifest-src 'self'", "img-src 'self' data:", "media-src 'self' blob:",
  ].sort());
});

test('DOM IDs are unique and all app lookups resolve', () => {
  const ids = [...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of read('app.js').matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(id), id);
});

test('application has no HTML or code sinks, arbitrary links, uploads or persistent user storage', () => {
  for (const path of files.filter(p => p === './app.js' || p.startsWith('./src/') && p.endsWith('.js'))) {
    const source = read(path);
    assert.doesNotMatch(source, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|srcdoc|eval|Function|createContextualFragment)\b|document\.write(?:ln)?\s*\(/, path);
    assert.doesNotMatch(source, /\b(?:localStorage|sessionStorage|indexedDB|fetch|sendBeacon|XMLHttpRequest|WebSocket)\b/, path);
    const otherLinks = source.replaceAll(".setAttribute('href', audio.enabled ? '#ic-sound' : '#ic-mute')", '')
      .replaceAll('.href = ink.snapshot();', '');
    assert.doesNotMatch(otherLinks, /\bhref\s*=|\[['"]href['"]\]\s*=|setAttribute\(\s*['"]href/i, path);
  }
  assert.match(read('src/canvas.js'), /return output\.toDataURL\('image\/png'\)/);
});

test('MediaPipe loads the local WASM pair without remote endpoints or string compilation', async () => {
  const paths = await FilesetResolver.forVisionTasks('./mediapipe/wasm');
  for (const path of [paths.wasmLoaderPath, paths.wasmBinaryPath]) assert.ok(files.includes(path), path);
  for (const path of files.filter(p => p.startsWith('./mediapipe/') && p.endsWith('js'))) {
    const code = read(path).replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /https?:\/\/|\b(?:eval|Function)\s*\(|\bsendBeacon\b/, path);
  }
});

test('v4 installation caches exactly the app shell and every runtime asset', async t => {
  const scope = 'https://example.test/air-sketch/';
  let install, assets;
  globalThis.self = {
    registration: { scope },
    addEventListener(type, listener) { if (type === 'install') install = listener; },
    skipWaiting() {},
  };
  globalThis.caches = {
    async open(name) {
      assert.equal(name, 'air-sketch-' + scope + '-v4');
      return { addAll(paths) { assets = paths; } };
    },
  };
  t.after(() => { delete globalThis.self; delete globalThis.caches; });
  await import('../public/sw.js');
  let done;
  install({ waitUntil(promise) { done = promise; } });
  await done;
  const expected = files.filter(path => !['./.nojekyll', './sw.js'].includes(path));
  assert.deepEqual([...assets].sort(), ['./', ...expected].sort());
});
