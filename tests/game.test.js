import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/src/game.js';
import { packs } from '../public/src/words.js';

test('only drawer reveal and round end show the chosen word', () => {
  const game = new Game({ category: 'Animals' });
  assert.equal(game.phase, 'pass');
  assert.equal(game.word, '');
  game.reveal();
  const first = game.word;
  assert.ok(packs.Animals.includes(first));
  game.swap();
  const chosen = game.word;
  assert.notEqual(chosen, first);
  game.hide();
  assert.equal(game.phase, 'ready');
  assert.equal(game.word, '');
  assert.ok(!JSON.stringify(game).includes(chosen));
  game.start(1000);
  assert.equal(game.phase, 'live');
  assert.equal(game.word, '');
  game.finish('correct', 5000);
  assert.equal(game.phase, 'end');
  assert.equal(game.word, chosen);
  game.next();
  assert.equal(game.phase, 'pass');
  assert.equal(game.word, '');
  game.reveal();
  assert.ok(![first, chosen].includes(game.word));
});

test('invalid actions cannot bypass privacy, replace a hidden word, or reset the clock', () => {
  const game = new Game();
  game.swap();
  game.hide();
  game.start(0);
  game.finish('correct', 0);
  game.next();
  assert.equal(game.phase, 'pass');
  assert.equal(game.score, 0);
  game.reveal();
  const word = game.word;
  game.reveal();
  game.start(0);
  assert.equal(game.word, word);
  game.hide();
  game.swap();
  game.reveal();
  assert.equal(game.word, '');
  game.start(100);
  game.start(10100);
  game.finish('timeout', 10100);
  assert.equal(game.phase, 'live');
  assert.equal(game.remaining(10100), 50);
  game.finish('skip', 10200);
  assert.equal(game.word, word);
});

test('correct scores once and score carries across skips and timeouts', () => {
  const game = new Game();
  for (const [index, result] of ['correct', 'skip', 'timeout', 'correct'].entries()) {
    assert.equal(game.round, index + 1);
    game.reveal();
    game.hide();
    game.start(0);
    game.finish(result, result === 'timeout' ? 60000 : 2000);
    game.finish('correct', 3000);
    assert.equal(game.result, result);
    assert.equal(game.score, index === 3 ? 2 : 1);
    game.next();
  }
});

test('deadline wins a late Got It even without a timer callback', () => {
  for (const seconds of [45, 60, 90]) {
    const game = new Game({ seconds });
    game.reveal();
    game.hide();
    assert.equal(game.remaining(100000), seconds);
    game.start(500);
    const deadline = 500 + seconds * 1000;
    assert.equal(game.remaining(deadline - 1), 1);
    assert.equal(game.remaining(deadline), 0);
    game.finish('correct', deadline);
    assert.equal(game.result, 'timeout');
    assert.equal(game.score, 0);
    assert.equal(game.remaining(deadline + 1), 0);
  }
});

test('free skips and repeated camera interruptions preserve the round, deadline and score', () => {
  const game = new Game({ seconds: 45 });
  game.reveal();
  game.swap();
  game.swap();
  assert.equal(game.round, 1);
  assert.equal(game.score, 0);
  const word = game.word;
  game.hide();
  game.start(1000);
  game.pause(3500);
  game.pause(5500);
  game.finish('correct', 6000);
  assert.equal(game.score, 0);
  assert.equal(game.remaining(100000), 43);
  assert.equal(game.word, '');
  game.resume(100000);
  game.resume(101000);
  assert.equal(game.remaining(142499), 1);
  game.finish('correct', 142499);
  assert.equal(game.score, 1);
  assert.equal(game.word, word);
});
