import { OneEuroFilter } from './filters.js';

const GRACE_MS = 120;
const MAX_JUMP = 0.22;

function isDrawing(hand, mode, down, aspect) {
  const distance = (a, b) => Math.hypot((hand[a].x - hand[b].x) * aspect, hand[a].y - hand[b].y);
  const palm = distance(0, 9);
  if (palm < 1e-5) return false;
  if (mode === 'pinch') {
    const gap = distance(4, 8) / palm;
    return down ? gap <= 0.52 : gap < 0.38;
  }
  const extension = (distance(0, 8) - distance(0, 6)) / palm;
  return extension > (down ? 0.16 : 0.32)
    && [12, 16, 20].every(tip => distance(0, tip) / palm < (down ? 1.55 : 1.35));
}

// Match the preview's portrait letterboxing, landscape crop and front camera reflection.
function project(hand, mode, frame) {
  const { width, height, videoWidth, videoHeight, mirrored } = frame;
  const fit = height >= width ? Math.min : Math.max;
  const scale = fit(width / videoWidth, height / videoHeight);
  let { x, y } = hand[8];
  if (mode === 'pinch') {
    x = (x + hand[4].x) / 2;
    y = (y + hand[4].y) / 2;
  }
  return {
    x: 0.5 + (x - 0.5) * (mirrored ? -1 : 1) * videoWidth * scale / width,
    y: 0.5 + (y - 0.5) * videoHeight * scale / height,
  };
}

export class Gesture {
  constructor(mode = 'pinch') {
    this.x = new OneEuroFilter();
    this.y = new OneEuroFilter();
    this.reset(mode);
  }

  reset(mode = this.mode) {
    this.mode = mode;
    this.down = false;
    this.pending = 0;
    this.previous = null;
    this.missing = false;
    this.x.reset();
    this.y.reset();
  }

  update(hand, time, frame) {
    if (!hand?.length) {
      this.pending = 0;
      this.missing = true;
      if (time - this.lastSeen > GRACE_MS) this.reset();
      return { point: null, drawing: this.down };
    }

    const { width, height, videoWidth, videoHeight } = frame;
    const raw = project(hand, this.mode, frame);
    if (this.previous) {
      const jump = Math.hypot((raw.x - this.previous.x) * width, (raw.y - this.previous.y) * height);
      if (jump > MAX_JUMP * Math.hypot(width, height)
          || (this.missing && time - this.lastSeen > GRACE_MS)) {
        this.reset();
      }
    }
    this.previous = raw;
    this.lastSeen = time;
    this.missing = false;
    const desired = isDrawing(hand, this.mode, this.down, videoWidth / videoHeight);
    this.pending = desired === this.down ? 0 : this.pending + 1;
    if (this.pending === 2) {
      this.down = desired;
      this.pending = 0;
    }
    const point = { x: this.x.filter(raw.x, time), y: this.y.filter(raw.y, time) };
    return { point, drawing: this.down };
  }
}
