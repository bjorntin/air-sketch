import test from 'node:test';
import assert from 'node:assert/strict';
import { Gesture } from '../public/src/gesture.js';

const square = { width: 400, height: 400, videoWidth: 400, videoHeight: 400 };
function hand({ x = 0.5, palm = 0.2, gap = 0.2, extension = 0.5, curl = 1 } = {}) {
  const at = distance => ({ x, y: 0.8 - distance * palm });
  const points = Array.from({ length: 21 }, () => at(1));
  points[0] = at(0);
  points[6] = at(1.5);
  points[8] = at(1.5 + extension);
  points[4] = { ...points[8], x: x - gap * palm };
  for (const i of [12, 16, 20]) points[i] = at(curl);
  return points;
}

test('pinch uses a palm-relative gap, hysteresis and two consecutive frames both ways', () => {
  for (const palm of [0.1, 0.25]) {
    const g = new Gesture();
    const gaps = [0.28, 0.26, 0.3, 0.26, 0.26, 0.35, 0.37, 0.34, 0.39, 0.39, 0.32];
    assert.deepEqual(gaps.map((gap, i) => g.update(hand({ palm, gap }), i * 20, square).drawing),
      [false, false, false, false, true, true, true, true, true, false, false]);
  }
});

test('pinch follows the midpoint and point follows index tip, including mirror and cover crop', () => {
  const g = new Gesture();
  const frame = { ...square, height: 300, videoWidth: 800, videoHeight: 300, mirrored: true };
  const input = hand({ x: 0.6, gap: 0.5 });
  const { point } = g.update(input, 0, frame);
  assert.ok(Math.abs(point.x - 0.4) < 1e-9);
  assert.equal(point.y, input[8].y);
  g.reset('point');
  assert.ok(Math.abs(g.update(input, 16, frame).point.x - 0.3) < 1e-9);
});

test('portrait keeps the full width of a landscape camera feed aligned with the ink', () => {
  const g = new Gesture('point');
  const frame = { width: 360, height: 800, videoWidth: 1280, videoHeight: 720 };
  const { point } = g.update(hand({ x: 0.1 }), 0, frame);
  assert.ok(Math.abs(point.x - 0.1) < 1e-9);
  assert.ok(Math.abs(point.y - (0.5 - 0.1 * 202.5 / 800)) < 1e-9);
});

test('point requires clear extension, keeps a bent index in the hysteresis band, then lifts', () => {
  const g = new Gesture('point');
  const extensions = [0.24, 0.24, 0.5, 0.5, 0.24, 0.24, 0.1, 0.1];
  assert.deepEqual(extensions.map((extension, i) => g.update(hand({ extension }), i * 16, square).drawing),
    [false, false, false, true, true, true, true, false]);
});

test('point checks each curled finger and debounces open-hand release', () => {
  for (const tip of [12, 16, 20]) {
    const g = new Gesture('point');
    const curls = [1.45, 1.45, 1, 1, 1.45, 1.45, 1.8, 1, 1.8, 1.8];
    const result = curls.map((curl, i) => {
      const input = hand();
      input[tip] = hand({ curl })[tip];
      return g.update(input, i * 30, square).drawing;
    });
    assert.deepEqual(result, [false, false, false, true, true, true, true, true, true, false]);
  }
});

test('missing frames break debounce, preserve a stroke through 120ms, then lift and reset', () => {
  const g = new Gesture();
  const down = time => g.update(hand(), time, square).drawing;
  assert.equal(down(0), false);
  g.update(null, 20, square);
  assert.equal(down(40), false);
  assert.equal(down(60), true);
  assert.deepEqual(g.update([], 180, square), { point: null, drawing: true });
  assert.equal(down(180), true);
  assert.equal(g.update(null, 301, square).drawing, false);
  assert.equal(down(320), false);
  assert.equal(down(340), true);
  g.update(null, 380, square);
  assert.equal(down(470), false);
});

test('jump guard uses raw screen distance before filtering, resets and starts a fresh stroke', () => {
  const g = new Gesture();
  const frame = { ...square, width: 300, height: 400, videoWidth: 300 };
  const sample = (x, time) => g.update(hand({ x }), time, frame);
  sample(0.1, 0);
  assert.equal(sample(0.1, 16).drawing, true);
  assert.equal(sample(0.46, 32).drawing, true); // 108 of 500 pixels
  const jump = sample(0.84, 48); // 114 of 500 pixels
  assert.equal(jump.drawing, false);
  assert.ok(Math.abs(jump.point.x - 0.82) < 1e-9);
  assert.equal(sample(0.84, 64).drawing, true);
});

test('switching gestures lifts, clears filtering and requires two new frames', () => {
  const g = new Gesture();
  g.update(hand(), 0, square);
  g.update(hand(), 16, square);
  g.reset('point');
  assert.equal(g.update(hand(), 32, square).drawing, false);
  assert.equal(g.update(hand(), 48, square).drawing, true);
});
