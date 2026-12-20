import assert from 'node:assert/strict';
import test from 'node:test';
import { HandLandmarker } from '../public/mediapipe/vision_bundle.mjs';
import { Tracker } from '../public/src/tracker.js';

const turn = () => new Promise(resolve => setImmediate(resolve));
const noop = () => {};

function stream() {
  const track = { stopped: false, stop() { this.stopped = true; }, getSettings: () => ({}) };
  return { track, getTracks: () => [track], getVideoTracks: () => [track] };
}

// Each test file runs in its own process. Keep camera permissions and the model offline.
globalThis.window = Object.assign(new EventTarget(), { isSecureContext: true, scrollTo: noop });
globalThis.matchMedia = () => ({ matches: true });
globalThis.cancelAnimationFrame = globalThis.requestAnimationFrame = noop;
navigator.mediaDevices = {};

test('portrait constraints fall back once, denied permission does not, and late streams stop', async () => {
  const requests = [];
  const errors = [];
  const video = { classList: { toggle: noop }, play() { throw Error('Playback failed'); } };
  const tracker = new Tracker(video, noop, title => errors.push(title));
  const camera = stream();
  navigator.mediaDevices.getUserMedia = async options => {
    requests.push(options);
    if (requests.length === 1) throw new DOMException('', 'OverconstrainedError');
    return camera;
  };
  await tracker.start('environment');
  const { width, height, aspectRatio } = requests[0].video;
  assert.deepEqual([width.ideal, height.ideal, aspectRatio.ideal], [720, 1280, 9 / 16]);
  assert.deepEqual(requests[1], { audio: false, video: { facingMode: 'environment' } });
  assert.ok(camera.track.stopped);
  assert.equal(video.srcObject, null);

  navigator.mediaDevices.getUserMedia = async options => {
    requests.push(options);
    throw new DOMException('', 'NotAllowedError');
  };
  await tracker.start('user');
  assert.equal(requests.length, 3);
  assert.deepEqual(errors, ['Camera unavailable', 'Camera access blocked']);

  const late = stream();
  navigator.mediaDevices.getUserMedia = async () => late;
  const opening = tracker.start('user');
  tracker.stop();
  await opening;
  assert.ok(late.track.stopped);
  assert.equal(video.srcObject, null);
});

test('party waits for detection, recovers after backgrounding and exports only ink', async t => {
  const draws = [], cameras = [], locks = [];
  const context = { clearRect: noop, scale: noop, fillRect: noop, drawImage: image => draws.push(image) };
  const element = () => ({
    children: [], append(child) { this.children.push(child); this.firstChild = this.children[0]; },
    setAttribute: noop, removeAttribute: noop, classList: { toggle: noop, remove: noop },
    style: { setProperty: noop }, add: noop, play: noop, readyState: 2, currentTime: 0,
    clientWidth: 390, clientHeight: 844, getContext: () => context,
    toDataURL: type => 'data:' + type + ';base64,AA==',
  });
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  globalThis.document = Object.assign(new EventTarget(), {
    getElementById: get, querySelectorAll: () => [], createElement: element, hidden: false,
  });
  globalThis.Option = class {};
  navigator.mediaDevices.getUserMedia = async options => {
    const camera = stream();
    cameras.push({ ...camera, options });
    return camera;
  };
  navigator.wakeLock = { async request(type) {
    const lock = { type, release() { this.released = true; } };
    locks.push(lock);
    return lock;
  } };
  t.mock.method(HandLandmarker, 'createFromOptions', async () => ({ detectForVideo: () => ({ landmarks: [] }) }));
  await import('../public/app.js');
  const form = new FormData();
  form.set('seconds', '60');
  form.set('category', 'Animals');
  form.set('gesture', 'pinch');
  globalThis.FormData = class { constructor() { return form; } };
  get('settings').onsubmit({ preventDefault: noop });
  get('reveal').onclick();
  const first = get('word').textContent;
  get('swap').onclick();
  const chosen = get('word').textContent;
  assert.notEqual(first, chosen);
  assert.equal(cameras.length, 0);
  get('hide').onclick();
  assert.equal(get('word').textContent, '');
  assert.equal(get('start').disabled, true);
  assert.equal(cameras[0].options.video.facingMode, 'environment');
  assert.equal(cameras[0].options.audio, false);
  await turn();
  assert.equal(get('start').textContent, 'Start Round');
  assert.equal(get('start').disabled, false);
  get('start').onclick();
  t.after(() => { window.confirm = () => true; get('exit').onclick(); });
  window.confirm = () => false;
  get('exit').onclick();
  assert.equal(cameras[0].track.stopped, false);

  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('pagehide'));
  await turn();
  assert.ok(cameras[0].track.stopped && locks[0].released);
  assert.equal(get('correct').disabled, true);
  document.hidden = false;
  window.dispatchEvent(new Event('pageshow'));
  document.dispatchEvent(new Event('visibilitychange'));
  await turn();
  assert.equal(cameras.length, 2);
  assert.deepEqual(locks.map(l => l.type), ['screen', 'screen']);
  assert.equal(get('correct').disabled, false);
  get('correct').onclick();
  await turn();
  assert.ok(cameras[1].track.stopped && locks[1].released);
  assert.equal(get('answer').textContent, chosen);
  assert.equal(get('tally').textContent, 'Score 1 / 1');
  assert.deepEqual(draws, [get('ink')]);
  assert.match(get('save').href, /^data:image\/png;/);
});
