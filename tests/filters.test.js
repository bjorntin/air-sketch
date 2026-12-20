import test from 'node:test';
import assert from 'node:assert/strict';
import { OneEuroFilter } from '../public/src/filters.js';

test('first sample passes through and reset forgets position and velocity', () => {
  const filter = new OneEuroFilter();
  assert.equal(filter.filter(0.2, 0), 0.2);
  filter.filter(0.9, 25);
  filter.reset();
  const fresh = new OneEuroFilter();
  for (const [value, now] of [[0.1, 0], [0.11, 16], [0.13, 30]]) {
    assert.equal(filter.filter(value, now), fresh.filter(value, now));
  }
});

test('uses a low-passed derivative and actual elapsed seconds to adapt the cutoff', () => {
  const f = new OneEuroFilter({ minCutoff: 1, beta: 4, derivativeCutoff: 2 });
  f.filter(0, 100);
  const alpha = hz => 1 / (1 + 1 / (2 * Math.PI * hz * 0.05));
  const velocity = alpha(2) * 0.1 / 0.05;
  const expected = 0.1 * alpha(1 + 4 * velocity);
  assert.ok(Math.abs(f.filter(0.1, 150) - expected) < 1e-10);
  const decayed = velocity * (1 - alpha(2));
  const next = expected + (0.1 - expected) * alpha(1 + 4 * decayed);
  assert.ok(Math.abs(f.filter(0.1, 200) - next) < 1e-10);
});

test('suppresses small jitter while responding faster to a sweep', () => {
  const f = new OneEuroFilter();
  f.filter(0.5, 0);
  for (let i = 1; i <= 30; i++) {
    const result = f.filter(i % 2 ? 0.508 : 0.492, i * 16);
    assert.ok(Math.abs(result - 0.5) < 0.002);
  }
  assert.ok(f.filter(0.9, 496) > 0.76);
});

test('duplicate and stale timestamps do not corrupt the next result', () => {
  const f = new OneEuroFilter();
  f.filter(0.5, 100);
  assert.equal(f.filter(0.1, 100), 0.5);
  assert.equal(f.filter(0.9, 90), 0.5);
  assert.equal(f.filter(0.5, 120), 0.5);
});
