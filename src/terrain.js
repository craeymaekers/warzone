import { TAU, INK, makeCanvas, rnd } from './util.js';

/**
 * Destructible terrain. The picture lives in `canvas` (at `S` pixels per world unit)
 * and collisions use `mask`, one byte per world unit. Every hole is cut from both.
 */
export class Terrain {
  constructor(w, h, S) {
    this.w = w;
    this.h = h;
    this.S = S;
    this.canvas = makeCanvas(w * S, h * S);
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(S, S);
    this.mask = new Uint8Array(w * h);
    this.rim = 'rgba(36,19,43,.85)';
    this.scorch = 'rgba(40,20,30,.35)';
  }

  /** Rebuild the collision mask from whatever is currently painted. */
  readMask() {
    const { w, h } = this;
    const small = makeCanvas(w, h);
    const c = small.getContext('2d', { willReadFrequently: true });
    c.drawImage(this.canvas, 0, 0, w, h);
    const d = c.getImageData(0, 0, w, h).data;
    for (let i = 0; i < this.mask.length; i++) this.mask[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  }

  solid(x, y) {
    x |= 0;
    y |= 0;
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.mask[y * this.w + x] === 1;
  }

  /** Does a circle touch ground? Samples the rim and centre. */
  circleHits(x, y, r) {
    if (this.solid(x, y)) return true;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      if (this.solid(x + Math.cos(a) * r, y + Math.sin(a) * r)) return true;
    }
    return false;
  }

  /** Outward surface normal near a point, or null when nothing solid is close. */
  normal(x, y, r) {
    let nx = 0;
    let ny = 0;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const cx = Math.cos(a);
      const cy = Math.sin(a);
      for (const k of [0.6, 1, 1.3]) {
        if (this.solid(x + cx * r * k, y + cy * r * k)) {
          nx -= cx;
          ny -= cy;
        }
      }
    }
    const l = Math.hypot(nx, ny);
    return l < 0.01 ? null : { x: nx / l, y: ny / l };
  }

  /** First solid y at or below `y`, or -1. */
  groundBelow(x, y) {
    for (let yy = Math.max(0, y | 0); yy < this.h; yy++) if (this.solid(x, yy)) return yy;
    return -1;
  }

  carve(x, y, r) {
    const { w, h, mask, ctx } = this;
    const x0 = Math.max(0, Math.floor(x - r));
    const x1 = Math.min(w - 1, Math.ceil(x + r));
    const y0 = Math.max(0, Math.floor(y - r));
    const y1 = Math.min(h - 1, Math.ceil(y + r));
    let removed = 0;
    for (let yy = y0; yy <= y1; yy++) {
      for (let xx = x0; xx <= x1; xx++) {
        const i = yy * w + xx;
        if (mask[i] && (xx - x) ** 2 + (yy - y) ** 2 <= r * r) {
          mask[i] = 0;
          removed++;
        }
      }
    }
    if (!removed) return 0;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.beginPath();
    ctx.arc(x, y, r + 11, 0, TAU);
    ctx.fillStyle = this.scorch;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r + 3.5, 0, TAU);
    ctx.fillStyle = this.rim;
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();
    return removed;
  }

  /** Paint new solid material (used by the popsicle stick). */
  add(x, y, size, paint) {
    const c = makeCanvas(size * 2, size * 2);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(size, size);
    paint(g);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const ox = Math.round(x) - size;
    const oy = Math.round(y) - size;
    for (let j = 0; j < c.height; j++) {
      for (let i = 0; i < c.width; i++) {
        const X = ox + i;
        const Y = oy + j;
        if (d[(j * c.width + i) * 4 + 3] > 127 && X >= 0 && Y >= 0 && X < this.w && Y < this.h) {
          this.mask[Y * this.w + X] = 1;
        }
      }
    }
    this.ctx.save();
    this.ctx.translate(ox + size, oy + size);
    paint(this.ctx);
    this.ctx.restore();
  }

  /** Goo that sticks to whatever is left standing. */
  splat(x, y, r, color) {
    const c = this.ctx;
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    for (let i = 0; i < 5; i++) {
      const a = rnd() * TAU;
      const d = r * rnd.range(0.8, 1.9);
      c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rnd.range(0.2, 0.45), 0, TAU);
    }
    c.fill();
    c.restore();
  }
}

export { INK };
