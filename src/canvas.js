function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export class Ink {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.strokes = [];
    this.resize();
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.ctx.scale(ratio, ratio);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.glow = 9 * ratio;
    this.redraw();
  }

  // Draw only the new section. Keep normalized samples to replay after undo or rotation.
  segment({ points, color }, i, end = false) {
    const a = points[Math.max(0, i - 2)];
    const b = points[Math.max(0, i - 1)];
    const c = points[i];
    const from = end ? midpoint(b, c) : midpoint(a, b);
    const to = end ? c : midpoint(b, c);
    const control = end ? c : b;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(from.x * this.width, from.y * this.height);
    ctx.quadraticCurveTo(control.x * this.width, control.y * this.height,
      to.x * this.width, to.y * this.height);
    ctx.lineWidth = end ? 2.5 : Math.min(5.5, 3.2 + i * 0.6);
    ctx.shadowColor = ctx.strokeStyle = color;
    ctx.shadowBlur = this.glow;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth *= 0.44;
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.stroke();
  }

  add(point, color) {
    if (!this.current) {
      this.current = { points: [], color };
      this.strokes.push(this.current);
    }
    const points = this.current.points;
    const prev = points.at(-1);
    if (prev && Math.hypot((point.x - prev.x) * this.width, (point.y - prev.y) * this.height) < 0.7) return;
    points.push(point);
    this.segment(this.current, points.length - 1);
  }

  end() {
    if (!this.current) return;
    this.segment(this.current, this.current.points.length - 1, true);
    this.current = null;
  }

  redraw() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    for (const stroke of this.strokes) {
      stroke.points.forEach((_, i) => this.segment(stroke, i));
      if (stroke !== this.current) this.segment(stroke, stroke.points.length - 1, true);
    }
  }

  undo() {
    this.current = null;
    this.strokes.pop();
    this.redraw();
  }

  clear() {
    this.current = null;
    this.strokes = [];
    this.redraw();
  }

  // Composite the ink alone. Camera frames and controls never enter the export.
  snapshot() {
    const output = document.createElement('canvas');
    output.width = this.canvas.width;
    output.height = this.canvas.height;
    const ctx = output.getContext('2d');
    ctx.fillStyle = '#0c0d19';
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.drawImage(this.canvas, 0, 0);
    return output.toDataURL('image/png');
  }
}
