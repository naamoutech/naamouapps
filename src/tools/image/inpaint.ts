// Réparation d'image par propagation depuis les bords (méthode du « fast marching »).
// Les pixels masqués sont reconstruits à partir des pixels intacts voisins, de l'extérieur vers l'intérieur,
// sans inventer de contenu : idéal pour rayures, taches, poussières, petits objets.

class Heap {
  private a: number[] = []; private p: Float32Array;
  constructor(prio: Float32Array) { this.p = prio; }
  get size() { return this.a.length; }
  push(i: number) {
    const a = this.a, p = this.p; a.push(i);
    let c = a.length - 1;
    while (c > 0) { const q = (c - 1) >> 1; if (p[a[q]] <= p[a[c]]) break; [a[q], a[c]] = [a[c], a[q]]; c = q; }
  }
  pop() {
    const a = this.a, p = this.p, top = a[0], last = a.pop()!;
    if (a.length) {
      a[0] = last; let c = 0;
      for (;;) {
        const l = 2 * c + 1, r = l + 1; let m = c;
        if (l < a.length && p[a[l]] < p[a[m]]) m = l;
        if (r < a.length && p[a[r]] < p[a[m]]) m = r;
        if (m === c) break; [a[m], a[c]] = [a[c], a[m]]; c = m;
      }
    }
    return top;
  }
}

const KNOWN = 0, BAND = 1, INSIDE = 2;

/** img : RGBA, mask : 1 = à reconstruire. Modifie img sur place. */
export function inpaint(img: Uint8ClampedArray, mask: Uint8Array, W: number, H: number, radius = 6) {
  // Zone de travail = boîte englobante du masque + marge
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return;
  const m = radius + 2;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, n = w * h;
  const f = new Uint8Array(n), T = new Float32Array(n).fill(1e6);
  const col = new Float32Array(n * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, g = ((y + y0) * W + (x + x0));
    col[i * 3] = img[g * 4]; col[i * 3 + 1] = img[g * 4 + 1]; col[i * 3 + 2] = img[g * 4 + 2];
    if (mask[g]) f[i] = INSIDE; else { f[i] = KNOWN; T[i] = 0; }
  }
  const heap = new Heap(T);
  const nb = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (f[i] !== INSIDE) continue;
    for (const [dx, dy] of nb) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && f[yy * w + xx] === KNOWN) { f[i] = BAND; T[i] = 0; heap.push(i); break; } }
  }
  // les pixels BAND initiaux sont déjà des pixels à remplir : on les reconstruit d'abord
  const solve = (i1: number, j1: number, i2: number, j2: number) => {
    const a = i1 >= 0 && j1 >= 0 && i1 < w && j1 < h ? j1 * w + i1 : -1, b = i2 >= 0 && j2 >= 0 && i2 < w && j2 < h ? j2 * w + i2 : -1;
    const ta = a >= 0 && f[a] !== INSIDE ? T[a] : 1e6, tb = b >= 0 && f[b] !== INSIDE ? T[b] : 1e6;
    if (ta < 1e6 && tb < 1e6) {
      const d = 2 - (ta - tb) * (ta - tb);
      if (d > 0) { const r = Math.sqrt(d), s = (ta + tb - r) / 2; if (s >= ta && s >= tb) return s; const s2 = (ta + tb + r) / 2; if (s2 >= ta && s2 >= tb) return s2; }
    }
    return Math.min(ta, tb) + 1;
  };
  const fill = (x: number, y: number) => {
    const i = y * w + x;
    // gradient de T (direction de propagation)
    const tx = (x + 1 < w && f[i + 1] !== INSIDE ? T[i + 1] : T[i]) - (x > 0 && f[i - 1] !== INSIDE ? T[i - 1] : T[i]);
    const ty = (y + 1 < h && f[i + w] !== INSIDE ? T[i + w] : T[i]) - (y > 0 && f[i - w] !== INSIDE ? T[i - w] : T[i]);
    let r = 0, g = 0, b = 0, sw = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const yy = y + dy; if (yy < 0 || yy >= h) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const xx = x + dx; if (xx < 0 || xx >= w) continue;
        const k = yy * w + xx; if (f[k] === INSIDE || k === i) continue;
        if (f[k] === BAND && T[k] > T[i]) continue;
        const d2 = dx * dx + dy * dy; if (d2 > radius * radius) continue;
        const dist = Math.sqrt(d2);
        const dirW = Math.abs((-dx * tx - dy * ty) / dist) || 1e-6;
        const levW = 1 / (1 + Math.abs(T[k] - T[i]));
        const wgt = (dirW * levW) / (d2 * dist);
        r += col[k * 3] * wgt; g += col[k * 3 + 1] * wgt; b += col[k * 3 + 2] * wgt; sw += wgt;
      }
    }
    if (sw > 0) { col[i * 3] = r / sw; col[i * 3 + 1] = g / sw; col[i * 3 + 2] = b / sw; }
  };
  // reconstruit d'abord la bande initiale
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f[y * w + x] === BAND) fill(x, y);

  while (heap.size) {
    const i = heap.pop();
    if (f[i] === KNOWN && T[i] > 0) continue;
    f[i] = KNOWN;
    const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of nb) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const k = yy * w + xx;
      if (f[k] === KNOWN) continue;
      const t = Math.min(solve(xx - 1, yy, xx, yy - 1), solve(xx + 1, yy, xx, yy - 1), solve(xx - 1, yy, xx, yy + 1), solve(xx + 1, yy, xx, yy + 1));
      if (f[k] === INSIDE) { f[k] = BAND; T[k] = t; fill(xx, yy); heap.push(k); }
      else if (t < T[k]) { T[k] = t; heap.push(k); }
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const g = (y + y0) * W + (x + x0);
    if (!mask[g]) continue;
    const i = y * w + x;
    img[g * 4] = col[i * 3]; img[g * 4 + 1] = col[i * 3 + 1]; img[g * 4 + 2] = col[i * 3 + 2];
  }
}
