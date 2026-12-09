// ===== Hilfsfunktionen: Zufall, Mathe, Geometrie, Rauschen =====
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const dist2 = (ax, ay, bx, by) => (bx - ax) * (bx - ax) + (by - ay) * (by - ay);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// deterministischer Zufall (mulberry32)
function RNG(seed) {
  let s = seed >>> 0;
  const f = () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + f() * (b - a);
  f.int = (a, b) => Math.floor(a + f() * (b - a + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}
const R = RNG(Date.now() & 0xffffffff); // Laufzeit-Zufall
function hash2(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, s = 0, oct = 4) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += vnoise(x * f, y * f, s + i * 17) * a; f *= 2; a *= 0.5; } return v; }

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function polyBBox(poly) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; }
function segDist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = clamp(t, 0, 1);
  const x = ax + t * dx, y = ay + t * dy; return [(px - x) * (px - x) + (py - y) * (py - y), t, x, y];
}
// Abstand Punkt zum Polygonrand
function polyEdgeDist(x, y, poly) { let m = 1e18; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const d = segDist2(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1])[0]; if (d < m) m = d; } return Math.sqrt(m); }
// Glatte Kurve (Catmull-Rom) aus Polygon/Linie
function smoothPath(pts, closed, steps = 6) {
  const out = []; const n = pts.length;
  const g = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
// gedrehtes Rechteck: Kreis-Kollision -> Push-Vektor
function circleOBB(cx, cy, r, b) {
  const c = Math.cos(-b.a), s = Math.sin(-b.a);
  const lx = (cx - b.x) * c - (cy - b.y) * s, ly = (cx - b.x) * s + (cy - b.y) * c;
  const hw = b.w / 2, hh = b.h / 2;
  const qx = clamp(lx, -hw, hw), qy = clamp(ly, -hh, hh);
  let dx = lx - qx, dy = ly - qy; let d = Math.hypot(dx, dy);
  if (d >= r) return null;
  if (d === 0) { // Mittelpunkt innen
    const ox = hw - Math.abs(lx), oy = hh - Math.abs(ly);
    if (ox < oy) { dx = Math.sign(lx) || 1; dy = 0; d = -ox; } else { dx = 0; dy = Math.sign(ly) || 1; d = -oy; }
    const push = r - d; const c2 = Math.cos(b.a), s2 = Math.sin(b.a);
    return [(dx * c2 - dy * s2) * push, (dx * s2 + dy * c2) * push];
  }
  const push = (r - d) / d; const c2 = Math.cos(b.a), s2 = Math.sin(b.a);
  return [(dx * c2 - dy * s2) * push, (dx * s2 + dy * c2) * push];
}
function pointInOBB(x, y, b, pad = 0) {
  const c = Math.cos(-b.a), s = Math.sin(-b.a);
  const lx = (x - b.x) * c - (y - b.y) * s, ly = (x - b.x) * s + (y - b.y) * c;
  return Math.abs(lx) <= b.w / 2 + pad && Math.abs(ly) <= b.h / 2 + pad;
}
function obbCorners(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a), hw = b.w / 2, hh = b.h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [b.x + x * c - y * s, b.y + x * s + y * c]);
}
function obbOverlap(a, b) { // SAT
  const ca = obbCorners(a), cb = obbCorners(b);
  for (const box of [a, b]) for (const ang of [box.a, box.a + Math.PI / 2]) {
    const ax = Math.cos(ang), ay = Math.sin(ang);
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of ca) { const d = p[0] * ax + p[1] * ay; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
    for (const p of cb) { const d = p[0] * ax + p[1] * ay; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
}
// Strahl gegen OBB -> Distanz oder Infinity
function rayOBB(ox, oy, dx, dy, b) {
  const c = Math.cos(-b.a), s = Math.sin(-b.a);
  const lx = (ox - b.x) * c - (oy - b.y) * s, ly = (ox - b.x) * s + (oy - b.y) * c;
  const ldx = dx * c - dy * s, ldy = dx * s + dy * c;
  let t0 = -Infinity, t1 = Infinity; const hw = b.w / 2, hh = b.h / 2;
  for (const [o, d, h] of [[lx, ldx, hw], [ly, ldy, hh]]) {
    if (Math.abs(d) < 1e-9) { if (o < -h || o > h) return Infinity; }
    else { let ta = (-h - o) / d, tb = (h - o) / d; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return Infinity; }
  }
  if (t1 < 0) return Infinity; return Math.max(0, t0);
}

class SpatialHash {
  constructor(cell) { this.cell = cell; this.map = new Map(); }
  key(cx, cy) { return cx * 100003 + cy; }
  insert(o, x0, y0, x1, y1) {
    const c = this.cell;
    for (let cx = Math.floor(x0 / c); cx <= Math.floor(x1 / c); cx++) for (let cy = Math.floor(y0 / c); cy <= Math.floor(y1 / c); cy++) {
      const k = this.key(cx, cy); let a = this.map.get(k); if (!a) this.map.set(k, a = []); a.push(o);
    }
  }
  remove(o, x0, y0, x1, y1) {
    const c = this.cell;
    for (let cx = Math.floor(x0 / c); cx <= Math.floor(x1 / c); cx++) for (let cy = Math.floor(y0 / c); cy <= Math.floor(y1 / c); cy++) {
      const a = this.map.get(this.key(cx, cy)); if (a) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); }
    }
  }
  query(x0, y0, x1, y1, out = []) {
    const c = this.cell; const seen = new Set();
    for (let cx = Math.floor(x0 / c); cx <= Math.floor(x1 / c); cx++) for (let cy = Math.floor(y0 / c); cy <= Math.floor(y1 / c); cy++) {
      const a = this.map.get(this.key(cx, cy)); if (!a) continue;
      for (const o of a) if (!seen.has(o)) { seen.add(o); out.push(o); }
    }
    return out;
  }
}

function shade(hex, f) { // f<0 dunkler, f>0 heller
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  let r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
