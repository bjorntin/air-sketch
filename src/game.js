import { createDeck, mixed } from './words.js';

export class Game {
  #word;
  #nextWord;
  #pausedAt;

  constructor({ seconds = 60, category = mixed } = {}) {
    this.seconds = seconds;
    this.#nextWord = createDeck(category);
    this.score = 0;
    this.round = 1;
    this.phase = 'pass';
  }

  get word() {
    return this.phase === 'reveal' || this.phase === 'end' ? this.#word : '';
  }

  reveal() {
    if (this.phase !== 'pass') return;
    this.#word = this.#nextWord();
    this.phase = 'reveal';
  }

  swap() {
    if (this.phase === 'reveal') this.#word = this.#nextWord();
  }

  hide() {
    if (this.phase === 'reveal') this.phase = 'ready';
  }

  start(now) {
    if (this.phase !== 'ready') return;
    this.deadline = now + this.seconds * 1000;
    this.phase = 'live';
  }

  pause(now) {
    if (this.phase === 'live') this.#pausedAt ??= now;
  }

  resume(now) {
    if (this.#pausedAt === undefined) return;
    this.deadline += now - this.#pausedAt;
    this.#pausedAt = undefined;
  }

  remaining(now) {
    if (this.phase === 'end') return 0;
    if (this.phase !== 'live') return this.seconds;
    return Math.max(0, Math.ceil((this.deadline - (this.#pausedAt ?? now)) / 1000));
  }

  finish(result, now) {
    if (this.phase !== 'live' || this.#pausedAt !== undefined) return;
    if (!this.remaining(now)) result = 'timeout';
    else if (result !== 'correct' && result !== 'skip') return;
    if (result === 'correct') this.score++;
    this.result = result;
    this.phase = 'end';
  }

  next() {
    if (this.phase !== 'end') return;
    this.round++;
    this.result = null;
    this.#word = undefined;
    this.phase = 'pass';
  }
}
