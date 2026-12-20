// One Euro filter. Timestamps are in milliseconds, cutoffs in Hz.
function alpha(cutoff, dt) {
  const rate = 2 * Math.PI * cutoff * dt;
  return rate / (rate + 1);
}

export class OneEuroFilter {
  constructor({ minCutoff = 1.35, beta = 12, derivativeCutoff = 1 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.derivativeCutoff = derivativeCutoff;
    this.reset();
  }

  reset() {
    this.time = null;
    this.velocity = 0;
  }

  filter(value, time) {
    if (this.time === null) {
      this.time = time;
      this.raw = this.value = value;
      return value;
    }
    const dt = (time - this.time) / 1000;
    if (dt <= 0) return this.value;
    const speed = (value - this.raw) / dt;
    this.velocity += alpha(this.derivativeCutoff, dt) * (speed - this.velocity);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.velocity);
    this.value += alpha(cutoff, dt) * (value - this.value);
    this.time = time;
    this.raw = value;
    return this.value;
  }
}
