// ===== 3D-Grafik (Three.js): Welt, Gebäude, Figuren, Autos, Licht =====
// Koordinaten: Spielwelt (x, y) -> three.js (x, Höhe, z=y). 1 Einheit ≈ 3,2 cm, ein Mensch ist 56 hoch.
'use strict';
const R3 = (() => {
  const glc = document.getElementById('gl');
  const TOUCHDEV = matchMedia('(pointer: coarse)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { document.getElementById('loading').textContent = 'WebGL wird von diesem Browser nicht unterstützt.'; throw e; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCHDEV ? 1.3 : 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
  const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene(), iscene = new THREE.Scene();
  iscene.background = new THREE.Color('#030303');
  const camera = new THREE.PerspectiveCamera(42, 1, 20, 6000);
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---------- Farben & Materialien ----------
  const CC = {}; const rgb = h => CC[h] || (CC[h] = (() => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; })());
  const C = c => typeof c === 'string' ? rgb(c) : c;
  const mix = (a, b, t) => { const x = C(a), y = C(b); return '#' + new THREE.Color(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t).getHexString(); };
  const MC = {}; const lam = (col, o) => { const k = col + (o ? JSON.stringify(o) : ''); return MC[k] || (MC[k] = new THREE.MeshPhongMaterial(Object.assign({ color: col, specular: 0x111111, shininess: 10 }, o || {}))); };
  const PH = { specular: 0x0c0c0c, shininess: 6 };
  const VCM = new THREE.MeshPhongMaterial(Object.assign({ vertexColors: true }, PH));
  const LIGHTOFF = new THREE.MeshLambertMaterial({ vertexColors: true }), LIGHTON = new THREE.MeshBasicMaterial({ vertexColors: true });
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const UP = [0, 1, 0], Q01 = [[0, 0], [1, 0], [1, 1], [0, 1]], Q0 = [0.01, 0.01];

  // ---------- Geometrie-Baukasten (zusammengeführte Meshes) ----------
  const nrm = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-9) return [0, 1, 0]; return [x / l, y / l, z / l]; };
  class GB {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
    get empty() { return !this.p.length; }
    v(p, n, uv, c) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(uv[0], uv[1]); this.c.push(c[0], c[1], c[2]); }
    tri(a, b, c, ua, ub, uc, col, out) { col = C(col); let n = nrm(a, b, c); if (out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; n = [-n[0], -n[1], -n[2]]; } this.v(a, n, ua, col); this.v(b, n, ub, col); this.v(c, n, uc, col); }
    quad(a, b, c, d, uv, col, out) { uv = uv || Q01; this.tri(a, b, c, uv[0], uv[1], uv[2], col, out); this.tri(a, c, d, uv[0], uv[2], uv[3], col, out); }
    box(cx, cz, y0, lx, lz, h, a, col, o = {}) {
      const ca = Math.cos(a), sa = Math.sin(a); const P = (u, v, y) => [cx + ca * u - sa * v, y, cz + sa * u + ca * v];
      const hx = lx / 2, hz = lz / 2, y1 = y0 + h, s = o.uv || 0; const cs = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
      for (let i = 0; i < 4; i++) { const [u0, v0] = cs[i], [u1, v1] = cs[(i + 1) % 4]; const L = Math.hypot(u1 - u0, v1 - v0), mu = (u0 + u1) / 2, mv = (v0 + v1) / 2; this.quad(P(u0, v0, y0), P(u1, v1, y0), P(u1, v1, y1), P(u0, v0, y1), s ? [[0, 0], [L / s, 0], [L / s, h / s], [0, h / s]] : null, (o.sides && o.sides[i]) || o.side || col, [ca * mu - sa * mv, 0, sa * mu + ca * mv]); }
      if (o.top !== false) this.quad(P(-hx, -hz, y1), P(hx, -hz, y1), P(hx, hz, y1), P(-hx, hz, y1), s ? [[0, 0], [lx / s, 0], [lx / s, lz / s], [0, lz / s]] : null, o.topc || col, UP);
      if (o.bottom) this.quad(P(-hx, -hz, y0), P(hx, -hz, y0), P(hx, hz, y0), P(-hx, hz, y0), null, col, [0, -1, 0]);
    }
    cyl(cx, cz, y0, r, h, seg, col, o = {}) {
      const r1 = o.r1 !== undefined ? o.r1 : r;
      for (let i = 0; i < seg; i++) { const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, am = (a0 + a1) / 2; const p = (a, rr, y) => [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr];
        const cc = o.band && i % 2 ? o.band : col; this.quad(p(a0, r, y0), p(a1, r, y0), p(a1, r1, y0 + h), p(a0, r1, y0 + h), null, cc, [Math.cos(am), (r - r1) / h, Math.sin(am)]);
        if (o.top !== false && r1 > 0.01) this.tri([cx, y0 + h, cz], p(a0, r1, y0 + h), p(a1, r1, y0 + h), Q0, Q0, Q0, o.topc || col, UP); }
    }
    wheel(cx, cy, cz, r, wd, seg, col, hub) {
      for (let i = 0; i < seg; i++) { const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, am = (a0 + a1) / 2; const p = (a, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
        this.quad(p(a0, cz - wd / 2), p(a1, cz - wd / 2), p(a1, cz + wd / 2), p(a0, cz + wd / 2), null, col, [Math.cos(am), Math.sin(am), 0]);
        for (const s of [-1, 1]) this.tri([cx, cy, cz + s * wd / 2], p(a0, cz + s * wd / 2), p(a1, cz + s * wd / 2), Q0, Q0, Q0, Math.hypot(Math.cos(am), Math.sin(am)) && hub || col, [0, 0, s]); }
    }
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
    mesh(mat, shadow = true) { if (this.empty) return null; const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
  }
  function mergeG(list) { // [[geometry, matrix]] -> nicht indizierte Geometrie (Position + Normale)
    const parts = list.map(([g, m]) => { const gg = g.index ? g.toNonIndexed() : g.clone(); if (m) gg.applyMatrix4(m); return gg; });
    let n = 0; for (const g of parts) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); r.computeBoundingSphere(); return r;
  }
  const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

  // ---------- Texturen ----------
  const rnd = RNG(77);
  function ctexCanvas(w, h, fn) { const c = makeCanvas(w, h); fn(c.getContext('2d'), w, h); return c; }
  function ctex(w, h, fn, rep = true) { const c = makeCanvas(w, h); const g = c.getContext('2d'); fn(g, w, h); const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; return t; }
  const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = rnd() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
  const grime = (g, w, h, n = 16) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h * 0.6; const gr = g.createLinearGradient(0, y, 0, h); gr.addColorStop(0, 'rgba(45,38,28,0)'); gr.addColorStop(0.3, 'rgba(45,38,28,0.16)'); gr.addColorStop(1, 'rgba(45,38,28,0.05)'); g.fillStyle = gr; g.fillRect(x, y, 2 + rnd() * 7, h - y); } };
  const drawWin = (g, x, y, w, h, st) => {
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 4, y - 4, w + 8, h + 10);
    g.fillStyle = '#e9e6df'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    const gr = g.createLinearGradient(x, y, x + w * 0.6, y + h); gr.addColorStop(0, '#6c7c88'); gr.addColorStop(0.45, '#2a343c'); gr.addColorStop(1, '#141a1f');
    g.fillStyle = st === 4 ? '#0b0b0b' : gr; g.fillRect(x, y, w, h);
    if (st === 3) { g.fillStyle = rnd() < 0.5 ? '#8a6a4a' : '#5a6a7e'; g.fillRect(x + 2, y + 2, w * 0.3, h - 4); g.fillRect(x + w * 0.7 - 2, y + 2, w * 0.3, h - 4); }
    if (st === 1) { g.fillStyle = '#080808'; g.beginPath(); g.moveTo(x + w * rnd(), y + 2); for (let i = 0; i < 7; i++) g.lineTo(x + rnd() * w, y + rnd() * h); g.closePath(); g.fill(); }
    g.fillStyle = '#e9e6df'; g.fillRect(x + w / 2 - 1.5, y, 3, h); g.fillRect(x, y + h * 0.32, w, 3);
    if (st === 2) for (let i = 0; i < 3; i++) { g.save(); g.translate(x + w / 2, y + h * (0.2 + i * 0.3)); g.rotate((rnd() - 0.5) * 0.45); g.fillStyle = ['#8a6a44', '#75573a', '#9a7a50'][i]; g.fillRect(-w * 0.62, -6, w * 1.24, 12); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-w * 0.62, 4, w * 1.24, 2); g.restore(); }
    g.fillStyle = '#bdb9b0'; g.fillRect(x - 6, y + h + 2, w + 12, 5); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 6, y + h + 7, w + 12, 2);
  };
  const facade = (base) => ctex(512, 256, (g, w, h) => { base(g, w, h); for (let f = 0; f < 2; f++) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, f * 128 + 122, w, 5); for (let b = 0; b < 4; b++) { const r = rnd(); drawWin(g, b * 128 + 36, f * 128 + 24, 56, 70, r < 0.5 ? 0 : r < 0.66 ? 1 : r < 0.8 ? 2 : r < 0.9 ? 3 : 4); } } grime(g, w, h); });
  const TX = {};
  function buildTex() {
    TX.plaster = facade((g, w, h) => { g.fillStyle = '#efebe3'; g.fillRect(0, 0, w, h); speck(g, w, h, 6000, 0.07); });
    TX.brick = facade((g, w, h) => { g.fillStyle = '#c9c0b6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < w; x += 16) { const v = rnd(); g.fillStyle = `rgb(${150 + v * 50 | 0},${70 + v * 30 | 0},${50 + v * 20 | 0})`; g.fillRect(x + 1, y + 1, 14, 6); } speck(g, w, h, 2000, 0.08); });
    TX.shop = ctex(512, 256, (g, w, h) => { g.fillStyle = '#e6e4de'; g.fillRect(0, 0, w, h); speck(g, w, h, 4000, 0.06);
      g.fillStyle = '#2b3238'; g.fillRect(0, 34, w, 52); for (let x = 0; x < w; x += 64) { g.fillStyle = '#d8d6d0'; g.fillRect(x, 34, 4, 52); } const gr = g.createLinearGradient(0, 34, 0, 86); gr.addColorStop(0, 'rgba(140,160,175,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 34, w, 52);
      for (let b = 0; b < 4; b++) { const x = b * 128; g.fillStyle = '#3a3f44'; g.fillRect(x + 4, 136, 120, 116); const gg = g.createLinearGradient(x, 140, x + 80, 250); gg.addColorStop(0, '#71838f'); gg.addColorStop(0.5, '#28323a'); gg.addColorStop(1, '#14191d'); g.fillStyle = gg; g.fillRect(x + 8, 140, 112, 104);
        if (rnd() < 0.35) { g.fillStyle = '#060606'; g.beginPath(); g.moveTo(x + 20 + rnd() * 60, 140); for (let i = 0; i < 8; i++) g.lineTo(x + 8 + rnd() * 112, 140 + rnd() * 104); g.fill(); }
        if (rnd() < 0.5) { g.fillStyle = ['#c62828', '#f9a825', '#1565c0', '#2e7d32'][b]; g.fillRect(x + 20 + rnd() * 50, 160 + rnd() * 30, 22, 30); }
        g.fillStyle = '#9a9890'; g.fillRect(x + 4, 244, 120, 12); }
      grime(g, w, h, 10); });
    TX.ind = ctex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 8) { g.fillStyle = x % 16 ? '#dcdcd8' : '#bfc0bc'; g.fillRect(x, 0, 8, h); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 6, 0, 2, h); } g.fillStyle = '#3c4852'; g.fillRect(0, 14, w, 20); for (let x = 0; x < w; x += 32) { g.fillStyle = '#c8c8c4'; g.fillRect(x, 14, 3, 20); } for (let i = 0; i < 18; i++) { const x = rnd() * w; const gr = g.createLinearGradient(0, 30, 0, h); gr.addColorStop(0, 'rgba(120,60,20,0.35)'); gr.addColorStop(1, 'rgba(120,60,20,0)'); g.fillStyle = gr; g.fillRect(x, 30 + rnd() * 80, 3 + rnd() * 5, 150); } g.fillStyle = 'rgba(40,40,30,0.25)'; g.fillRect(0, h - 18, w, 18); });
    TX.concrete = ctex(256, 256, (g, w, h) => { g.fillStyle = '#bdbbb3'; g.fillRect(0, 0, w, h); speck(g, w, h, 6000, 0.1); g.strokeStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let y = 32; y < h; y += 64) for (let x = 24; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); } grime(g, w, h, 20); });
    TX.tile = ctex(256, 256, (g, w, h) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -12 : 0; x < w; x += 24) { const gr = g.createLinearGradient(0, y, 0, y + 32); const v = 0.85 + rnd() * 0.3; gr.addColorStop(0, `rgb(${255 * v | 0},${255 * v | 0},${255 * v | 0})`); gr.addColorStop(1, `rgb(${150 * v | 0},${150 * v | 0},${150 * v | 0})`); g.fillStyle = gr; g.beginPath(); g.roundRect(x + 1, y, 22, 31, [0, 0, 8, 8]); g.fill(); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,90,40,${rnd() * 0.25})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 3 + rnd() * 9, 0, TAU); g.fill(); } speck(g, w, h, 2000, 0.1); });
    TX.gravel = ctex(256, 256, (g, w, h) => { g.fillStyle = '#9c9a94'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, 0.25); for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(40,40,30,${rnd() * 0.15})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 6 + rnd() * 20, 0, TAU); g.fill(); } });
    TX.fence = ctex(64, 64, (g, w, h) => { g.strokeStyle = '#b4b8b8'; g.lineWidth = 2; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } g.fillStyle = '#9a9e9e'; g.fillRect(0, 0, w, 3); });
    const trefoil = (g, x, y, r, col) => { g.fillStyle = col; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - 0.52, a + 0.52); g.closePath(); g.fill(); } g.beginPath(); g.arc(x, y, r * 0.22, 0, TAU); g.fillStyle = '#e8c21a'; g.fill(); g.beginPath(); g.arc(x, y, r * 0.14, 0, TAU); g.fillStyle = col; g.fill(); };
    TX.rad = ctex(128, 128, (g, w, h) => { g.beginPath(); g.moveTo(64, 6); g.lineTo(122, 116); g.lineTo(6, 116); g.closePath(); g.fillStyle = '#111'; g.fill(); g.beginPath(); g.moveTo(64, 18); g.lineTo(111, 108); g.lineTo(17, 108); g.closePath(); g.fillStyle = '#e8c21a'; g.fill(); trefoil(g, 64, 76, 26, '#111'); }, false);
    TX.flag = ctex(128, 80, (g, w, h) => { g.fillStyle = '#e8c21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); trefoil(g, 64, 40, 22, '#1a1a1a'); }, false);
    TX.flame = ctex(64, 128, (g, w, h) => { const gr = g.createRadialGradient(32, 96, 2, 32, 80, 60); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,190,70,0.9)'); gr.addColorStop(0.6, 'rgba(230,80,10,0.5)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(58, 70, 50, 110); g.quadraticCurveTo(32, 128, 14, 110); g.quadraticCurveTo(6, 70, 32, 2); g.fill(); }, false);
    TX.star = ctex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.15, 'rgba(255,240,180,0.8)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,240,0.9)'; g.fillRect(30, 0, 4, 64); g.fillRect(0, 30, 64, 4); }, false);
    TX.dot = ctex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,230,90,1)'); gr.addColorStop(0.35, 'rgba(232,194,26,0.8)'); gr.addColorStop(1, 'rgba(232,194,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false);
  }
  const SIGNC = {};
  function signTex(text, bg, fg) {
    const k = text + bg + fg; if (SIGNC[k]) return SIGNC[k];
    const t = ctex(512, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, w, 10); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, h - 10, w, 10); let fs = 84; g.font = `700 ${fs}px Oswald, Arial Narrow, sans-serif`; while (g.measureText(text).width > w - 40 && fs > 20) { fs -= 4; g.font = `700 ${fs}px Oswald, Arial Narrow, sans-serif`; } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4); speck(g, w, h, 800, 0.15); }, false);
    return SIGNC[k] = new THREE.MeshLambertMaterial({ map: t });
  }
  const MAT = {};
  function buildMats() {
    const tm = (map, o) => new THREE.MeshPhongMaterial(Object.assign({ map, vertexColors: true }, PH, o || {}));
    MAT.plaster = tm(TX.plaster); MAT.brick = tm(TX.brick); MAT.shop = tm(TX.shop); MAT.ind = tm(TX.ind); MAT.concrete = tm(TX.concrete); MAT.tile = tm(TX.tile); MAT.gravel = tm(TX.gravel); MAT.vc = VCM;
    MAT.fence = new THREE.MeshLambertMaterial({ map: TX.fence, alphaTest: 0.5, side: THREE.DoubleSide });
    MAT.rad = new THREE.MeshLambertMaterial({ map: TX.rad, alphaTest: 0.5, side: THREE.DoubleSide });
    MAT.flag = new THREE.MeshLambertMaterial({ map: TX.flag, side: THREE.DoubleSide });
    MAT.water = new THREE.MeshPhongMaterial({ color: '#25393a', specular: '#9aa8a0', shininess: 70, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
  }

  // ---------- Licht ----------
  const hemi = new THREE.HemisphereLight('#d0d8e0', '#4a4434', 0.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 0.9); sun.castShadow = true;
  { const S = TOUCHDEV ? 1024 : 2048; sun.shadow.mapSize.set(S, S); const c = sun.shadow.camera; c.left = -1150; c.right = 1150; c.top = 1150; c.bottom = -1150; c.near = 100; c.far = 5000; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2; }
  scene.add(sun, sun.target);
  const mkSpot = (sh) => { const s = new THREE.SpotLight('#fff4dc', 0, 1200, 0.42, 0.5, 1.2); if (sh) { s.castShadow = true; s.shadow.mapSize.set(512, 512); s.shadow.camera.near = 10; s.shadow.bias = -0.002; } return s; };
  const flash = mkSpot(true); scene.add(flash, flash.target);
  const heads = [mkSpot(false), mkSpot(false)]; heads.forEach(h => { h.angle = 0.5; h.distance = 1100; scene.add(h, h.target); });
  const pglow = new THREE.PointLight('#a8b8ff', 0, 320, 1.5); scene.add(pglow);
  const muzzle = new THREE.PointLight('#ffb060', 0, 600, 2); scene.add(muzzle);
  const fires = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ff8a30', 0, 650, 1.6); scene.add(l); return l; });
  const bunkerL = new THREE.PointLight('#ffd9a0', 0, 1500, 1.3); scene.add(bunkerL);
  // Innenraum
  const ihemi = new THREE.HemisphereLight('#c8ccd0', '#3a3228', 0.3); iscene.add(ihemi);
  const idir = new THREE.DirectionalLight('#f4ecdc', 0.3); idir.castShadow = true; idir.shadow.mapSize.set(1024, 1024); idir.shadow.bias = -0.001; idir.shadow.normalBias = 1; iscene.add(idir, idir.target);
  const iwin = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#dfe8ff', 0, 260, 1.4); iscene.add(l); return l; });
  const ilamp = [0, 1].map(() => { const l = new THREE.PointLight('#ffd8a0', 0, 520, 1.2); iscene.add(l); return l; });
  const iflash = mkSpot(true); iflash.distance = 700; iscene.add(iflash, iflash.target);
  const iglow = new THREE.PointLight('#c8b8a0', 0, 200, 1.5); iscene.add(iglow);
  const imuzzle = new THREE.PointLight('#ffb060', 0, 400, 2); iscene.add(imuzzle);

  // ---------- Boden-Kacheln ----------
  const GCH = new Map(); const GPL = new THREE.PlaneGeometry(CH, CH).rotateX(-Math.PI / 2);
  const groundG = new THREE.Group(); scene.add(groundG);
  function updateGround(cx, cy, R, budget) {
    const need = []; const fid = frameId;
    for (let i = Math.floor((cx - R) / CH); i <= Math.floor((cx + R) / CH); i++) for (let j = Math.floor((cy - R) / CH); j <= Math.floor((cy + R) / CH); j++) {
      if (i < -3 || j < -3 || i * CH > GEO.W + 3 * CH || j * CH > GEO.H + 3 * CH) continue;
      const d = Math.hypot((i + 0.5) * CH - cx, (j + 0.5) * CH - cy); if (d > R + 370) continue;
      const k = i + ',' + j; const e = GCH.get(k); if (e) e.f = fid; else need.push([d, i, j, k]);
    }
    need.sort((a, b) => a[0] - b[0]); const t0 = performance.now(); let n = 0;
    for (const [, i, j, k] of need) { if (n && performance.now() - t0 > budget) break; const cv = makeCanvas(CH, CH); renderChunk(cv.getContext('2d'), i, j); const tex = new THREE.CanvasTexture(cv); tex.anisotropy = ANISO; const m = new THREE.Mesh(GPL, new THREE.MeshPhongMaterial(Object.assign({ map: tex }, PH))); m.position.set((i + 0.5) * CH, 0, (j + 0.5) * CH); m.receiveShadow = true; groundG.add(m); GCH.set(k, { m, f: fid, i, j }); n++; }
    for (const [k, e] of GCH) if (e.f !== fid && Math.hypot((e.i + 0.5) * CH - cx, (e.j + 0.5) * CH - cy) > R + 1200) { groundG.remove(e.m); e.m.material.map.dispose(); e.m.material.dispose(); GCH.delete(k); }
  }

  // ---------- Gebäude ----------
  const WALLC = ['#efe8da', '#e3d6bd', '#d8d2c6', '#eadcc4', '#cfc4b0', '#e6d2b4', '#d9dcd6', '#c9b79c', '#e8dfc8', '#e0cfc0'];
  const SHOPK = new Set(['supermarket', 'drugstore', 'pharmacy', 'bakery', 'kiosk', 'fastfood', 'shop', 'gunshop', 'electronics', 'gas', 'bank', 'hardware']);
  // Paket 3: neue Requisiten (Camping, Hochsitz, Gefängnis, Kraftwerk, Flughafen)
  const W2P = {
    stone: (p, B) => { B(0, 0, 0, 26, 22, 30, '#7a766e'); B(2, 0, 30, 20, 18, 8, '#6a665e'); },
    totem: (p, B) => { B(0, 0, 0, 10, 10, 170, '#3e2a1a'); B(0, 0, 130, 50, 6, 6, '#3e2a1a'); B(0, 0, 150, 22, 18, 22, '#e8e0cc'); B(6, 0, 156, 2, 19, 5, '#1a1a1a'); B(0, 0, 100, 30, 12, 4, '#8b1a1a'); for (const v of [-22, 22]) B(0, v, 112, 3, 3, 18, '#8b1a1a'); },
    ctent: (p, B) => { const c = p.c; B(0, 0, 0, 80, 64, 16, c); for (const s of [-1, 1]) B(0, s * 15, 16, 80, 36, 8, s < 0 ? c : mix(c, '#000000', 0.25)); B(0, 0, 24, 82, 8, 8, mix(c, '#000000', 0.35)); B(42, 0, 0, 4, 30, 22, '#222222'); },
    caravan: (p, B) => { B(0, 0, 14, 170, 70, 70, p.c); B(0, 0, 84, 166, 66, 6, '#cfcfcf'); B(0, 36, 40, 120, 2, 22, '#37474f'); B(0, -36, 40, 120, 2, 22, '#37474f'); B(0, 36, 22, 168, 2, 8, p.s); B(0, -36, 22, 168, 2, 8, p.s); B(-40, 37, 14, 30, 2, 60, '#9e9e9e'); for (const s of [-1, 1]) B(30, s * 30, 0, 26, 10, 26, '#1a1a1a'); B(110, 0, 8, 50, 6, 6, '#555555'); B(130, 0, 0, 6, 6, 14, '#444444'); },
    ptable: (p, B) => { B(0, 0, 26, 80, 40, 5, '#8d6e4a'); for (const s of [-1, 1]) { B(0, s * 34, 14, 80, 14, 4, '#7a5a3a'); B(s * 32, 0, 0, 5, 60, 26, '#6a4a2a', 0); } },
    hochsitz: (p, B) => { for (const [u, v] of [[-22, -22], [22, -22], [22, 22], [-22, 22]]) B(u, v, 0, 6, 6, 190, '#5d4630'); B(0, 0, 180, 66, 66, 6, '#6d5238'); for (const [u, v, w, d] of [[0, -32, 66, 4], [0, 32, 66, 4], [-32, 0, 4, 66], [32, 0, 4, 66]]) B(u, v, 186, w, d, 36, '#7a5c40'); B(0, 0, 250, 76, 76, 6, '#4e3b28'); for (let k = 0; k < 7; k++) B(44, -10 + 0, k * 26, 8, 30, 3, '#5d4630'); B(50, 0, 0, 4, 4, 180, '#5d4630'); },
    pwall: (p, B) => { B(0, 0, 0, 54, 22, 250, '#9e9a92'); B(0, 0, 250, 56, 26, 8, '#7a766e'); B(0, 0, 262, 56, 4, 4, '#555555'); B(0, 0, 272, 56, 4, 4, '#555555'); },
    fence: (p, B) => { B(0, 0, 0, 72, 3, 130, '#8a9396'); B(-36, 0, 0, 5, 5, 140, '#5f6b6e'); },
    ctower: (p, B, r, Gs) => { for (let k = 0; k < 12; k++) { const rr = 150 - Math.sin(k / 11 * Math.PI) * 45 + k * 2; Gs.vc.cyl(p.x, p.y, k * 40, rr, 40, 20, k % 4 === 3 ? '#c8c4bc' : '#d6d2ca', { top: false }); } },
    chimney: (p, B, r, Gs) => { Gs.vc.cyl(p.x, p.y, 0, 30, 520, 14, '#b0aca4', { top: false }); for (const z of [440, 480]) Gs.vc.cyl(p.x, p.y, z, 31, 18, 14, z === 440 ? '#c62828' : '#eeeeee', { top: false }); },
    pylon: (p, B) => { for (const [u, v] of [[-18, -18], [18, -18], [18, 18], [-18, 18]]) B(u * (1 - 0), v, 0, 5, 5, 360, '#7a7f82'); B(0, 0, 300, 10, 140, 6, '#7a7f82'); B(0, 0, 340, 10, 100, 6, '#7a7f82'); for (const v of [-66, 66, -46, 46]) B(0, v, 280, 4, 4, 22, '#cfd8dc'); },
    atower: (p, B, r, Gs) => { Gs.vc.cyl(p.x, p.y, 0, 34, 300, 12, '#e0e0e0', { top: false }); Gs.vc.cyl(p.x, p.y, 300, 62, 46, 12, '#263238'); Gs.vc.cyl(p.x, p.y, 346, 66, 8, 12, '#eceff1'); B(0, 0, 354, 6, 6, 40, '#9e9e9e'); },
    plane: (p, B) => { const k = p.big ? 1.6 : 1; const c = p.c, s = p.s; const z0 = p.wreck ? 0 : 30 * k; const tilt = p.wreck ? 0.12 : 0;
      B(0, 0, z0, 300 * k, 46 * k, 46 * k, c); B(160 * k, 0, z0 + 6 * k, 30 * k, 36 * k, 34 * k, c); B(165 * k, 0, z0 + 28 * k, 18 * k, 34 * k, 10 * k, '#263238'); B(0, 0, z0 + 18 * k, 300 * k, 47 * k, 6 * k, s);
      if (!p.wreck) B(10 * k, 0, z0 + 14 * k, 70 * k, 340 * k, 8 * k, c); else { B(20 * k, -100 * k, 0, 70 * k, 150 * k, 8 * k, c, tilt); B(-20 * k, 160 * k, 0, 70 * k, 90 * k, 8 * k, '#555555', 0.6); }
      B(-140 * k, 0, z0 + 40 * k, 40 * k, 6 * k, 70 * k, s); B(-140 * k, 0, z0 + 30 * k, 40 * k, 120 * k, 6 * k, c);
      if (!p.wreck) { for (const v of [-80, 80]) { B(20 * k, v * k, z0 - 10 * k, 50 * k, 22 * k, 22 * k, '#9e9e9e'); B(20 * k, v * k, 0, 8 * k, 8 * k, z0, '#424242'); } B(120 * k, 0, 0, 8 * k, 8 * k, z0, '#424242'); } },
  };
  function bInfo(b) {
    if (b._3) return b._3; const r = RNG((b.seed || b.id + 1) + 5); let H = 190, tex = 'plaster', tint = r.pick(WALLC), roof = b.roof || 'flat';
    switch (b.kind) {
      case 'house': H = 190; if (r() < 0.3) { tex = 'brick'; tint = r.pick(['#ffffff', '#f0e6e0', '#e8dcd4']); } break;
      case 'apartment': H = 95 * r.int(3, 5) + 10; if (r() < 0.25) { tex = 'brick'; tint = '#f4ece6'; } break;
      case 'industrial': case 'garage': case 'arena': case 'pool': H = b.kind === 'garage' ? 200 : r.range(230, 320); tex = 'ind'; tint = r.pick(['#d8dcd8', '#c8ccd2', '#d8d0c0', '#b8c4b8', '#c0c8d0']); break;
      case 'hardware': H = 285; tex = 'ind'; tint = '#e4e4e0'; break;
      case 'supermarket': case 'electronics': case 'drugstore': case 'gunshop': case 'shop': case 'bakery': case 'pharmacy': case 'bank': H = 190; tex = 'shop'; tint = '#f4f2ec'; break;
      case 'kiosk': case 'fastfood': case 'gas': H = 130; tex = 'shop'; tint = '#f4f2ec'; break;
      case 'hospital': H = 95 * 5 + 10; tint = '#f2f2ee'; break;
      case 'police': case 'office': H = 95 * 3 + 10; if (b.kind === 'police') tint = '#e8ece8'; break;
      case 'school': case 'fire': case 'museum': case 'zoo': H = 95 * 3 + 10; tex = 'brick'; tint = '#f4ece6'; break;
      case 'station': H = 200; tex = 'brick'; tint = '#f0e4dc'; break;
      case 'church': H = 300; tex = 'brick'; tint = '#d8ccb8'; roof = 'church'; break;
      case 'farm': H = 220; tex = 'brick'; roof = 'gable'; break;
      case 'military': H = 200; tex = 'concrete'; tint = '#c8c8b0'; break;
      case 'bunker': H = 150; tex = 'concrete'; tint = '#c6c4ba'; break;
      case 'ebunker': H = 130; tex = 'concrete'; tint = '#8e9180'; break;
      case 'huette': H = 150; tex = 'brick'; tint = r.pick(['#9a7652', '#8a6a48', '#a88560']); roof = 'gable'; break;
      case 'versteck': H = 55; tex = 'concrete'; tint = '#6e735e'; break;
      case 'labor': H = 210; tex = 'concrete'; tint = '#dfe3e0'; break;
      case 'eclipse': H = 70; tex = 'concrete'; tint = '#5a5e66'; break;
      case 'prison': H = 95 * 3 + 10; tex = 'concrete'; tint = '#a8a49a'; break;
      case 'mall': H = 260; tex = 'shop'; tint = '#eef2f6'; break;
      case 'power': H = 340; tex = 'ind'; tint = '#c9c3b5'; break;
      case 'airport': H = 230; tex = 'shop'; tint = '#e8eef2'; break;
      case 'hangar': H = 300; tex = 'ind'; tint = '#b0bec5'; break;
      case 'ubahn': H = 60; tex = 'concrete'; tint = '#9fb3c8'; break;
      case 'camp': H = 150; tex = 'brick'; tint = '#a88560'; roof = 'gable'; break;
    }
    if (b.damaged) tint = mix(tint, '#5a5048', 0.35);
    return b._3 = { H, tex, tint, roof };
  }
  function addBuilding(Gs, b, extra) {
    const inf = bInfo(b); const H = inf.H; const flat = inf.roof === 'flat' || inf.roof === 'bunker'; const Hw = flat ? H + 12 : H;
    const cs = obbCorners(b); const tint = rgb(inf.tint); const wg = Gs[inf.tex];
    const ca = Math.cos(b.a), sa = Math.sin(b.a);
    // Wände
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = cs[i], [x1, y1] = cs[(i + 1) % 4]; const L = Math.hypot(x1 - x0, y1 - y0); const out = [(x0 + x1) / 2 - b.x, 0, (y0 + y1) / 2 - b.y];
      let u1, v1; if (inf.tex === 'ind') { u1 = L / 256; v1 = 1; } else if (inf.tex === 'concrete') { u1 = L / 256; v1 = Hw / 256; } else { u1 = Math.max(1, Math.round(L / 120)) / 4; v1 = Hw / 190; }
      wg.quad([x0, 0, y0], [x1, 0, y1], [x1, Hw, y1], [x0, Hw, y0], [[0, 0], [u1, 0], [u1, v1], [0, v1]], tint, out);
      // Sockel
      Gs.vc.quad([x0 + out[0] * 0.004, 0, y0 + out[2] * 0.004], [x1 + out[0] * 0.004, 0, y1 + out[2] * 0.004], [x1 + out[0] * 0.004, 10, y1 + out[2] * 0.004], [x0 + out[0] * 0.004, 10, y0 + out[2] * 0.004], null, '#6a665e', out);
    }
    const P = (lx, ly, y) => [b.x + ca * lx - sa * ly, y, b.y + sa * lx + ca * ly];
    // Dach
    if (flat) {
      const gv = Gs.gravel; const top = b.damaged ? '#7a7670' : '#b4b0a8';
      gv.quad([cs[0][0], H, cs[0][1]], [cs[1][0], H, cs[1][1]], [cs[2][0], H, cs[2][1]], [cs[3][0], H, cs[3][1]], cs.map(([x, y]) => [x / 150, y / 150]), top, UP);
      const ins = 8; const ci = obbCorners({ x: b.x, y: b.y, w: b.w - ins * 2, h: b.h - ins * 2, a: b.a });
      for (let i = 0; i < 4; i++) { const a0 = cs[i], a1 = cs[(i + 1) % 4], b0 = ci[i], b1 = ci[(i + 1) % 4]; const inw = [b.x - (b0[0] + b1[0]) / 2, 0, b.y - (b0[1] + b1[1]) / 2];
        Gs.vc.quad([b0[0], H, b0[1]], [b1[0], H, b1[1]], [b1[0], Hw, b1[1]], [b0[0], Hw, b0[1]], null, '#8c8981', inw);
        Gs.vc.quad([a0[0], Hw, a0[1]], [a1[0], Hw, a1[1]], [b1[0], Hw, b1[1]], [b0[0], Hw, b0[1]], null, '#a19d95', UP); }
      const r = RNG((b.seed || 1) + 11); const n = Math.min(5, Math.floor(b.w * b.h / 45000));
      for (let i = 0; i < n; i++) { const lx = r.range(-b.w / 2 + 45, b.w / 2 - 45), ly = r.range(-b.h / 2 + 45, b.h / 2 - 45); const p = P(lx, ly, 0); Gs.vc.box(p[0], p[2], H, 44, 32, 24, b.a, '#a6aaac', { topc: '#7e8284' }); }
      if (inf.tex === 'ind') for (let lx = -b.w / 2 + 70; lx < b.w / 2 - 50; lx += 110) { const p = P(lx, 0, 0); Gs.vc.box(p[0], p[2], H, 34, b.h * 0.7, 6, b.a, '#4a5a66', { topc: '#56697a' }); }
      if (inf.roof === 'bunker') { for (const s of [-1, 1]) { const p = P(s * b.w * 0.3, 0, 0); Gs.vc.box(p[0], p[2], H, 30, 30, 40, b.a, '#7a7870'); } }
    } else if (inf.roof === 'gable' || inf.roof === 'hip' || inf.roof === 'church') {
      const along = b.w >= b.h; const hl = (along ? b.w : b.h) / 2, hd = (along ? b.h : b.w) / 2;
      const Q = (l, d, y) => along ? P(l, d, y) : P(d, l, y);
      const o = 14, L = hl + o, D = hd + o, rh = Math.min(hd * 0.8, inf.roof === 'church' ? 240 : 160), Hr = H + rh, He = H - rh * o / hd;
      const rc = inf.roof === 'church' ? '#40454c' : (b.roofCol || '#7a3328'); const tl = Gs.tile;
      const su = 2 * L / 90, sv = Math.hypot(D, Hr - He) / 70;
      const outS = (s) => { const a = Q(0, s, 0), c = Q(0, 0, 0); return [a[0] - c[0], 1, a[2] - c[2]]; };
      const outE = (e) => { const a = Q(e, 0, 0), c = Q(0, 0, 0); return [a[0] - c[0], 1, a[2] - c[2]]; };
      if (inf.roof === 'hip') {
        const Lr = Math.max(1, L - D);
        for (const s of [1, -1]) tl.quad(Q(-L, s * D, He), Q(L, s * D, He), Q(Lr, 0, Hr), Q(-Lr, 0, Hr), [[0, 0], [su, 0], [su * (0.5 + Lr / L / 2), sv], [su * (0.5 - Lr / L / 2), sv]], rc, outS(s));
        for (const e of [1, -1]) tl.tri(Q(e * L, -D, He), Q(e * L, D, He), Q(e * Lr, 0, Hr), [0, 0], [2 * D / 90, 0], [D / 90, sv], rc, outE(e));
      } else {
        for (const s of [1, -1]) tl.quad(Q(-L, s * D, He), Q(L, s * D, He), Q(L, 0, Hr), Q(-L, 0, Hr), [[0, 0], [su, 0], [su, sv], [0, sv]], rc, outS(s));
        for (const e of [1, -1]) { const oe = outE(e); oe[1] = 0; wg.tri(Q(e * hl, -hd, H), Q(e * hl, hd, H), Q(e * hl, 0, Hr), Q0, Q0, Q0, tint, oe); Gs.vc.quad(Q(e * L, -D, He - 1), Q(e * L, 0, Hr - 1), Q(e * L, 0, Hr + 3), Q(e * L, -D, He + 3), null, '#3a3430', oe); Gs.vc.quad(Q(e * L, D, He - 1), Q(e * L, 0, Hr - 1), Q(e * L, 0, Hr + 3), Q(e * L, D, He + 3), null, '#3a3430', oe); }
      }
      if (b.chimney) { const p = Q(hl * 0.45, hd * 0.35, 0); Gs.vc.box(p[0], p[2], H, 22, 22, rh * 0.75 + 30, b.a, '#7a4e3c', { topc: '#2a2420' }); }
      if (b.solar) { const y = d => Hr - (Hr - He) * d / D + 1.6; Gs.vc.quad(Q(-hl * 0.6, D * 0.25, y(D * 0.25)), Q(hl * 0.2, D * 0.25, y(D * 0.25)), Q(hl * 0.2, D * 0.85, y(D * 0.85)), Q(-hl * 0.6, D * 0.85, y(D * 0.85)), null, '#1c2a44', outS(1)); }
      if (inf.roof === 'church') { const ts = Math.min(b.w, b.h) * 0.42; const p = Q(hl - ts / 2, 0, 0); const th = H + 280; const tb = { x: p[0], y: p[2], w: ts, h: ts, a: b.a }; const tc = obbCorners(tb);
        for (let i = 0; i < 4; i++) { const [x0, y0] = tc[i], [x1, y1] = tc[(i + 1) % 4]; wg.quad([x0, 0, y0], [x1, 0, y1], [x1, th, y1], [x0, th, y0], [[0, 0], [0.25, 0], [0.25, th / 190], [0, th / 190]], tint, [(x0 + x1) / 2 - p[0], 0, (y0 + y1) / 2 - p[2]]); Gs.vc.tri([x0, th, y0], [x1, th, y1], [p[0], th + 230, p[2]], Q0, Q0, Q0, '#4d6a5e', [(x0 + x1) / 2 - p[0], 0.5, (y0 + y1) / 2 - p[2]]); }
        Gs.vc.box(p[0], p[2], th + 220, 3, 3, 40, b.a, '#c8a838'); Gs.vc.box(p[0], p[2], th + 245, 3, 22, 3, b.a, '#c8a838'); }
    }
    // Tür
    if (b.door) {
      const d = b.door; const tx = -d.ny, ty = d.nx; const poi = b.poi && b.kind !== 'church'; const big = b.kind === 'garage' || b.kind === 'industrial' || b.kind === 'fire';
      const dw = big ? 150 : poi ? 90 : 46, dh = big ? 140 : poi ? 88 : 80; const dc = big ? '#6e7476' : poi ? '#1b252c' : b.kind === 'bunker' || b.kind === 'ebunker' ? '#3a3f36' : '#4a3424';
      const q = (w, h, off, col) => { const ox = d.x + d.nx * off, oy = d.y + d.ny * off; Gs.vc.quad([ox - tx * w / 2, 0, oy - ty * w / 2], [ox + tx * w / 2, 0, oy + ty * w / 2], [ox + tx * w / 2, h, oy + ty * w / 2], [ox - tx * w / 2, h, oy - ty * w / 2], null, col, [d.nx, 0, d.ny]); };
      q(dw + 10, dh + 6, 1.2, '#d6d2ca'); q(dw, dh, 2, dc);
      if (big) for (let y = 14; y < dh; y += 14) q(dw, 2, 2.6 + y * 0.0001, '#5a6062');
      const da = Math.atan2(d.ny, d.nx);
      if (!big) Gs.vc.box(d.x + d.nx * 12, d.y + d.ny * 12, 0, 22, dw + 24, poi ? 4 : 9, da, '#8e8a82');
      if (b.kind === 'house') Gs.vc.box(d.x + d.nx * 14, d.y + d.ny * 14, dh + 8, 28, dw + 26, 4, da, '#5a5450');
      // Firmenschild / Leuchtreklame
      if (b.poi && b.name && b.kind !== 'plaza') {
        const sh = SHOPK.has(b.kind); const faceH = Hw; const sw = Math.min(sh ? 300 : 260, (Math.abs(Math.cos(b.a) * d.nx + Math.sin(b.a) * d.ny) > 0.7 ? b.h : b.w) * 0.8);
        if (sh) { // Blende in Markenfarbe über die ganze Front
          const fl = (Math.abs(Math.cos(b.a) * d.nx + Math.sin(b.a) * d.ny) > 0.7 ? b.h : b.w); const ox = d.x + d.nx * 1.6, oy = d.y + d.ny * 1.6; const cx0 = b.x + d.nx * (Math.abs(Math.cos(b.a) * d.nx + Math.sin(b.a) * d.ny) > 0.7 ? b.w : b.h) / 2 + d.nx * 1.6, cy0 = b.y + d.ny * (Math.abs(Math.cos(b.a) * d.nx + Math.sin(b.a) * d.ny) > 0.7 ? b.w : b.h) / 2 + d.ny * 1.6;
          Gs.vc.quad([cx0 - tx * fl / 2, faceH - 40, cy0 - ty * fl / 2], [cx0 + tx * fl / 2, faceH - 40, cy0 + ty * fl / 2], [cx0 + tx * fl / 2, faceH, cy0 + ty * fl / 2], [cx0 - tx * fl / 2, faceH, cy0 - ty * fl / 2], null, b.color || '#555', [d.nx, 0, d.ny]); void ox; void oy;
        }
        const sgh = sh ? 34 : 40; const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sgh), signTex(b.name, b.color || '#333', b.brand || '#ffffff'));
        m.position.set(d.x + d.nx * 3, sh ? faceH - 20 : Math.min(faceH - 30, dh + 50), d.y + d.ny * 3); m.rotation.y = Math.atan2(d.nx, d.ny); extra.push(m);
        if (['supermarket', 'hardware', 'gas', 'drugstore', 'electronics', 'fastfood'].includes(b.kind)) { // Werbepylon
          const px = d.x + d.nx * 200 + tx * (sw / 2 + 60), py = d.y + d.ny * 200 + ty * (sw / 2 + 60); if (roadDist(px, py, 200)[0] > 10) { Gs.vc.box(px, py, 0, 12, 12, 250, b.a, '#6a6e70'); Gs.vc.box(px, py, 250, 14, 110, 70, Math.atan2(d.ny, d.nx), b.color || '#555'); const s2 = new THREE.Mesh(new THREE.PlaneGeometry(100, 40), signTex(b.name, b.color || '#333', b.brand || '#fff')); s2.position.set(px + d.nx * 7.5, 285, py + d.ny * 7.5); s2.rotation.y = Math.atan2(d.nx, d.ny); extra.push(s2); }
        }
      }
      // Tankstelle: Dach & Zapfsäulen
      if (b.kind === 'gas') { const cx = d.x + d.nx * 140, cy = d.y + d.ny * 140, cw = Math.max(260, b.w * 0.85), cd = 170;
        for (const s of [-1, 1]) for (const e of [-1, 1]) Gs.vc.box(cx + tx * s * (cw / 2 - 20) + d.nx * e * (cd / 2 - 20), cy + ty * s * (cw / 2 - 20) + d.ny * e * (cd / 2 - 20), 0, 12, 12, 150, da, '#d8d8d8');
        Gs.vc.box(cx, cy, 150, cd, cw, 22, da, '#ececec', { side: b.color || '#c62828' });
        for (let i = -1; i <= 1; i++) { Gs.vc.box(cx + tx * i * 80, cy + ty * i * 80, 0, 24, 40, 10, da, '#9a9890'); Gs.vc.box(cx + tx * i * 80, cy + ty * i * 80, 10, 16, 26, 48, da, '#d6d6d6', { topc: b.color || '#c62828' }); } }
    }
  }

  // ---------- Bäume (instanziert) ----------
  let TG = null;
  function treeGeos() {
    if (TG) return TG;
    const blob = (detail, seed) => { const g = new THREE.IcosahedronGeometry(1, detail); const p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + (hash2(Math.round(x * 40) + 99, Math.round(y * 40) * 7 + Math.round(z * 40) * 13, seed) - 0.5) * 0.3; p.setXYZ(i, x * n, y * n, z * n); const l = Math.hypot(x, y, z); nn.setXYZ(i, x / l, y / l, z / l); } return g; };
    const can = mergeG([[blob(2, 1), M4(0, 0, 0, 1, 0.85, 1)], [blob(1, 2), M4(0.45, 0.2, 0.25, 0.7, 0.65, 0.7)], [blob(1, 3), M4(-0.4, 0.25, -0.3, 0.7, 0.6, 0.7)], [blob(1, 4), M4(-0.1, 0.45, 0.35, 0.6, 0.55, 0.6)], [blob(1, 5), M4(0.2, -0.25, -0.45, 0.6, 0.5, 0.6)]]);
    const con = mergeG([[new THREE.ConeGeometry(1, 0.45, 8), M4(0, 0.28, 0)], [new THREE.ConeGeometry(0.78, 0.4, 8), M4(0, 0.55, 0)], [new THREE.ConeGeometry(0.52, 0.38, 8), M4(0, 0.82, 0)]]);
    const trunk = new THREE.CylinderGeometry(0.55, 1, 1, 6).translate(0, 0.5, 0);
    const dead = mergeG([[new THREE.CylinderGeometry(0.035, 0.07, 1, 5), M4(0, 0.5, 0)], [new THREE.CylinderGeometry(0.015, 0.03, 0.45, 4), M4(0.14, 0.72, 0, 1, 1, 1, 0, 0, -0.9)], [new THREE.CylinderGeometry(0.015, 0.03, 0.4, 4), M4(-0.12, 0.6, 0.05, 1, 1, 1, 0.5, 0, 0.8)], [new THREE.CylinderGeometry(0.012, 0.025, 0.35, 4), M4(0.02, 0.82, -0.12, 1, 1, 1, 0, 0.9, 0)]]);
    return TG = { can, con, trunk, dead, canM: new THREE.MeshLambertMaterial(), conM: new THREE.MeshLambertMaterial(), trunkM: lam('#4a3a2a'), deadM: lam('#3e352c') };
  }
  const LEAF = ['#4f6131', '#5d6b36', '#46572c', '#66683a', '#566238', '#71693a', '#3f522a', '#5f7038'];
  function instanced(geo, mat, list, colors) { if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((mx, i) => { m.setMatrixAt(i, mx); if (colors) m.setColorAt(i, colors[i]); }); m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere && m.computeBoundingSphere(); m.frustumCulled = false; return m; }

  // ---------- Regionen (Gebäude, Bäume, Laternen, Requisiten) ----------
  const RS = 2048; const REG = new Map(); const regG = new Group(); scene.add(regG);
  function Group() { return new THREE.Group(); }
  function buildRegion(i, j) {
    const x0 = i * RS, y0 = j * RS, x1 = x0 + RS, y1 = y0 + RS; const inR = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
    const Gs = { plaster: new GB(), brick: new GB(), shop: new GB(), ind: new GB(), concrete: new GB(), tile: new GB(), gravel: new GB(), vc: new GB(), rad: new GB() };
    const extra = []; const group = new THREE.Group(); const fireL = []; const flags = [];
    for (const b of WORLD.bhash.query(x0, y0, x1, y1)) if (inR(b.x, b.y)) addBuilding(Gs, b, extra);
    // Laternen entlang Straßen
    for (const s of WORLD.shash.query(x0, y0, x1, y1)) { if (s.t !== 1 && s.t !== 2) continue; const L = Math.hypot(s.bx - s.ax, s.by - s.ay); if (L < 1) continue; const ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L;
      for (let t = 120; t < L; t += 560) { const x = s.ax + ux * t, y = s.ay + uy * t; if (!inR(x, y)) continue; const sd = hash2(x | 0, y | 0) < 0.5 ? 1 : -1; const lx = x - uy * sd * (s.w / 2 + 24), ly = y + ux * sd * (s.w / 2 + 24); if (WORLD.bhash.query(lx - 20, ly - 20, lx + 20, ly + 20).some(b => pointInOBB(lx, ly, b, 10))) continue;
        const a = Math.atan2(uy * sd, -ux * sd) ; void a; Gs.vc.box(lx, ly, 0, 4, 4, 190, 0, '#4a4d50'); const hx = lx + uy * sd * 22, hy = ly - ux * sd * 22; Gs.vc.box((lx + hx) / 2, (ly + hy) / 2, 186, 22, 3, 3, Math.atan2(-ux * sd, uy * sd), '#4a4d50'); Gs.vc.box(hx, hy, 182, 18, 10, 5, Math.atan2(-ux * sd, uy * sd), '#2c2e30', { topc: '#3a3c3e' }); const tilt = hash2(lx | 0, ly | 0, 3); if (tilt < 0.07) { /* umgeknickt: nur Stumpf */ } } }
    // Requisiten
    for (const p of WORLD.propHash.query(x0, y0, x1, y1)) { if (!inR(p.x, p.y)) continue; const r = RNG((p.x * 7 + p.y * 13) | 0);
      if (p.t === 'sand') { const cols = ['#a99a70', '#9c8e66', '#b3a47a']; for (let k = -1; k <= 1; k++) { const x = p.x + Math.cos(p.a) * k * 30, y = p.y + Math.sin(p.a) * k * 30; Gs.vc.box(x, y, 0, 30, 22, 14, p.a + r.range(-0.08, 0.08), cols[(k + 1) % 3]); } for (const k of [-0.5, 0.5]) { const x = p.x + Math.cos(p.a) * k * 30, y = p.y + Math.sin(p.a) * k * 30; Gs.vc.box(x, y, 14, 29, 21, 13, p.a + r.range(-0.1, 0.1), cols[r.int(0, 2)]); } }
      else if (p.t === 'barrel' || p.t === 'fire') { const col = p.t === 'fire' ? '#5a3220' : r.pick(['#2f5a7a', '#6a3a20', '#3a5a3a', '#8a7a2a']); Gs.vc.cyl(p.x, p.y, 0, 11, 36, 12, col, { topc: p.t === 'fire' ? '#2a1408' : '#222' }); Gs.vc.cyl(p.x, p.y, 11, 11.4, 2, 12, '#2a2622', { top: false }); Gs.vc.cyl(p.x, p.y, 24, 11.4, 2, 12, '#2a2622', { top: false });
        if (p.t === 'fire') { const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); fl.position.set(p.x, 50, p.y); fl.scale.set(30, 46, 1); group.add(fl); fireL.push({ p, fl }); } }
      else if (p.t === 'barricade') { const ca = Math.cos(p.a), sa = Math.sin(p.a); for (const s of [-1, 1]) Gs.vc.box(p.x + ca * s * 40, p.y + sa * s * 40, 0, 6, 26, 40, p.a, '#5a5a5a'); for (let k = 0; k < 5; k++) { const o = -40 + k * 20; Gs.vc.box(p.x + ca * o, p.y + sa * o, 30, 20, 5, 11, p.a, k % 2 ? '#e8e8e8' : '#c62828'); } }
      else if (p.t === 'sign') { Gs.vc.box(p.x, p.y, 0, 4, 4, 110, 0, '#6a6a6a'); Gs.rad.quad([p.x - 32, 98, p.y + 3], [p.x + 32, 98, p.y + 3], [p.x + 32, 156, p.y + 3], [p.x - 32, 156, p.y + 3], [[0, 0], [1, 0], [1, 1], [0, 1]], '#ffffff', [0, 0, 1]); }
      else if (p.t === 'tower') { // Wachturm
        const ca = Math.cos(p.a), sa = Math.sin(p.a); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) Gs.vc.box(p.x + (u * ca - v * sa) * 34, p.y + (u * sa + v * ca) * 34, 0, 6, 6, 170, p.a, '#5a4a32');
        Gs.vc.box(p.x, p.y, 160, 92, 92, 8, p.a, '#6a5638'); for (const [u, v, w, d] of [[0, -1, 92, 5], [0, 1, 92, 5], [-1, 0, 5, 92], [1, 0, 5, 92]]) Gs.vc.box(p.x + (u * ca - v * sa) * 44, p.y + (u * sa + v * ca) * 44, 168, w, d, 26, p.a, '#7a6440');
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) Gs.vc.box(p.x + (u * ca - v * sa) * 42, p.y + (u * sa + v * ca) * 42, 194, 4, 4, 40, p.a, '#4a3a26'); Gs.vc.box(p.x, p.y, 232, 104, 104, 6, p.a, '#3e4424'); }
      else if (W2P[p.t]) { const ca = Math.cos(p.a), sa = Math.sin(p.a); const B = (u, v, z, w, d, h, col, da = 0) => Gs.vc.box(p.x + ca * u - sa * v, p.y + sa * u + ca * v, z, w, d, h, p.a + da, col); W2P[p.t](p, B, r, Gs); }
      else if (p.t === 'tent') { // Zelt
        const ca = Math.cos(p.a), sa = Math.sin(p.a); Gs.vc.box(p.x, p.y, 0, 120, 86, 34, p.a, '#4b5320'); for (const s of [-1, 1]) Gs.vc.box(p.x - sa * s * 20, p.y + ca * s * 20, 30, 120, 48, 10, p.a, s < 0 ? '#556030' : '#434a1c'); Gs.vc.box(p.x, p.y, 40, 124, 10, 8, p.a, '#3a4018'); Gs.vc.box(p.x + ca * 61, p.y + sa * 61, 0, 2, 34, 28, p.a, '#1e2010'); }
      else if (p.t === 'helipad') { const ca = Math.cos(p.a), sa = Math.sin(p.a); Gs.vc.box(p.x, p.y, 0, 230, 230, 1.5, p.a, '#5e5e58'); for (const s of [-1, 1]) Gs.vc.box(p.x - sa * s * 34, p.y + ca * s * 34, 1.5, 120, 18, 0.8, p.a, '#e8c21a'); Gs.vc.box(p.x, p.y, 1.5, 18, 70, 0.8, p.a, '#e8c21a'); for (let k = 0; k < 4; k++) { const an = p.a + k * Math.PI / 2 + Math.PI / 4; Gs.vc.box(p.x + Math.cos(an) * 150, p.y + Math.sin(an) * 150, 0, 10, 10, 8, 0, '#e8c21a'); } }
      else if (p.t === 'crate') { Gs.vc.box(p.x, p.y, 0, 44, 32, 28, p.a, '#556030'); Gs.vc.box(p.x, p.y, 28, 46, 34, 3, p.a, '#434a22'); }
      else if (p.t === 'flag') { Gs.vc.box(p.x, p.y, 0, 5, 5, 260, 0, '#7a7a7a'); const fm = new THREE.Mesh(new THREE.PlaneGeometry(90, 56).translate(45, 0, 0), MAT.flag); fm.position.set(p.x, 228, p.y); fm.castShadow = true; group.add(fm); flags.push(fm); }
    }
    for (const k in Gs) { const m = Gs[k].mesh(MAT[k], k !== 'rad'); if (m) group.add(m); }
    extra.forEach(m => group.add(m));
    // Bäume
    const tg = treeGeos(); const L = { trunk: [], can: [], canC: [], con: [], conC: [], dead: [] };
    for (const t of WORLD.thash.query(x0, y0, x1, y1)) { if (!inR(t.x, t.y)) continue; const h = hash2(t.x | 0, t.y | 0); const r = t.r; const ry = h * TAU;
      if (t.dead) { L.dead.push(M4(t.x, 0, t.y, r * 3.2, r * 3.6, r * 3.2, ry)); continue; }
      const col = new THREE.Color(LEAF[(h * LEAF.length * 7 | 0) % LEAF.length]).multiplyScalar(0.85 + hash2(t.y | 0, t.x | 0) * 0.3);
      if (t.conifer) { L.trunk.push(M4(t.x, 0, t.y, 4 + r * 0.07, r * 0.9, 4 + r * 0.07, ry)); L.con.push(M4(t.x, r * 0.35, t.y, r * 0.8, r * 3.8, r * 0.8, ry)); L.conC.push(new THREE.Color('#2f4426').multiplyScalar(0.8 + h * 0.4)); }
      else if (t.small) { L.can.push(M4(t.x, r * 0.5, t.y, r * 1.0, r * 0.7, r * 1.0, ry)); L.canC.push(col); }
      else { const th = r * 1.6; L.trunk.push(M4(t.x, 0, t.y, 3 + r * 0.075, th + r * 0.3, 3 + r * 0.075, ry)); L.can.push(M4(t.x, th + r * 0.55, t.y, r * 1.25, r * 1.05, r * 1.25, ry)); L.canC.push(col); }
    }
    for (const m of [instanced(tg.trunk, tg.trunkM, L.trunk), instanced(tg.can, tg.canM, L.can, L.canC), instanced(tg.con, tg.conM, L.con, L.conC), instanced(tg.dead, tg.deadM, L.dead)]) if (m) group.add(m);
    regG.add(group); return { group, fireL, flags, i, j };
  }
  function disposeGroup(g) { g.traverse(o => { if (o.geometry && o.geometry !== BOX && !Object.values(TG || {}).includes(o.geometry)) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); }); }
  function updateRegions(cx, cy, R, budget) {
    const need = []; const fid = frameId;
    for (let i = Math.floor((cx - R) / RS); i <= Math.floor((cx + R) / RS); i++) for (let j = Math.floor((cy - R) / RS); j <= Math.floor((cy + R) / RS); j++) {
      const dx = Math.max(i * RS - cx, 0, cx - (i + 1) * RS), dy = Math.max(j * RS - cy, 0, cy - (j + 1) * RS); const d = Math.hypot(dx, dy); if (d > R) continue;
      const k = i + ',' + j; const e = REG.get(k); if (e) e.f = fid; else need.push([d, i, j, k]);
    }
    need.sort((a, b) => a[0] - b[0]); const t0 = performance.now(); let n = 0;
    for (const [d, i, j, k] of need) { if (n && (performance.now() - t0 > budget) && d > 0) break; const e = buildRegion(i, j); e.f = fid; REG.set(k, e); n++; }
    for (const [k, e] of REG) if (e.f !== fid) { const dx = Math.max(e.i * RS - cx, 0, cx - (e.i + 1) * RS), dy = Math.max(e.j * RS - cy, 0, cy - (e.j + 1) * RS); if (Math.hypot(dx, dy) > R + 1500) { regG.remove(e.group); disposeGroup(e.group); REG.delete(k); } }
  }

  // ---------- Statisches: Zaun, Wasser, Grundfläche ----------
  function buildStatic() {
    const base = new THREE.Mesh(new THREE.PlaneGeometry(400000, 400000).rotateX(-Math.PI / 2), lam('#3a3a30')); base.position.set(GEO.W / 2, -3, GEO.H / 2); base.receiveShadow = true; scene.add(base);
    const posts = new GB(), wire = new GB(); const Y = GEO.yellow;
    for (let i = 0; i < Y.length; i++) { const [ax, ay] = Y[i], [bx, by] = Y[(i + 1) % Y.length]; const L = Math.hypot(bx - ax, by - ay); const n = Math.max(1, Math.round(L / 170)); const ang = Math.atan2(by - ay, bx - ax);
      for (let k = 0; k < n; k++) { const x0 = ax + (bx - ax) * k / n, y0 = ay + (by - ay) * k / n, x1 = ax + (bx - ax) * (k + 1) / n, y1 = ay + (by - ay) * (k + 1) / n; posts.box(x0, y0, 0, 6, 6, 150, ang, '#6e706a'); posts.box(x0, y0, 150, 6, 4, 18, ang, '#6e706a'); const sl = Math.hypot(x1 - x0, y1 - y0) / 48; wire.quad([x0, 0, y0], [x1, 0, y1], [x1, 146, y1], [x0, 146, y0], [[0, 0], [sl, 0], [sl, 146 / 48], [0, 146 / 48]], '#ffffff', [-(y1 - y0), 0, x1 - x0]); for (const hh of [154, 162, 168]) posts.quad([x0, hh, y0], [x1, hh, y1], [x1, hh + 1.5, y1], [x0, hh + 1.5, y0], null, '#55574f', [-(y1 - y0), 0, x1 - x0]); } }
    const pm = posts.mesh(VCM); pm.frustumCulled = false; scene.add(pm); const wm = wire.mesh(MAT.fence, false); wm.frustumCulled = false; scene.add(wm);
    GEO.water.forEach((w, i) => { const p = sm('h' + i, w.p); const sh = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2); const m = new THREE.Mesh(g, MAT.water); m.position.y = 3; m.receiveShadow = true; scene.add(m); });
  }

  // ---------- Figuren ----------
  const EYE = new THREE.MeshBasicMaterial({ color: '#141414' }), EYEZ = new THREE.MeshBasicMaterial({ color: '#d8d090' }), EYEG = new THREE.MeshBasicMaterial({ color: '#b6ff3a' });
  const FLASHM = new THREE.MeshBasicMaterial({ color: '#ff3020' });
  const GLOWM = new THREE.MeshLambertMaterial({ color: '#a8d080', emissive: '#4a7a10' });
  const WPN = {};
  const CYLX = new THREE.CylinderGeometry(0.5, 0.5, 1, 14).rotateZ(-Math.PI / 2);
  const WM = {};
  function wmat() {
    if (WM.met) return WM;
    WM.met = lam('#2b2d30', { shininess: 70, specular: 0x5a5a5a }); WM.dark = lam('#121314', { shininess: 30, specular: 0x222222 });
    WM.poly = lam('#1f2021', { shininess: 14, specular: 0x1a1a1a }); WM.wood = lam('#6b4126', { shininess: 30, specular: 0x2a2218 });
    WM.woodD = lam('#4e2c18', { shininess: 30, specular: 0x2a2218 }); WM.steel = lam('#9a9fa3', { shininess: 55, specular: 0x4a4a4a });
    WM.edge = lam('#c8ccce', { shininess: 80, specular: 0x777777 }); WM.brass = lam('#b8913a', { shininess: 80, specular: 0x7a6a3a });
    WM.green = lam('#3b3f39', { shininess: 16, specular: 0x1a1a1a }); WM.magT = lam('#8e8c78', { shininess: 40, specular: 0x444444, transparent: true, opacity: 0.8 });
    WM.bake = lam('#7a3a1a', { shininess: 35, specular: 0x2a1a10 }); WM.red = lam('#a3161a', { shininess: 45, specular: 0x442222 }); WM.rust = lam('#7c2018', { shininess: 25, specular: 0x221111 });
    WM.tape = lam('#202020', { shininess: 5 }); WM.bat = lam('#c9a77a', { shininess: 40, specular: 0x333028 }); WM.ash = lam('#c79a5a', { shininess: 30, specular: 0x302818 });
    return WM;
  }
  const TINTM = {};
  function weaponMesh(id) {
    const D = ITEMS[id];
    if (D && D.base) {
      const g1 = weaponMesh(D.base); if (!g1) return null; const g0 = new THREE.Group(); g0.add(g1); if (D.sc) g1.scale.setScalar(D.sc);
      if (D.tint) { const tm = TINTM[D.tint] || (TINTM[D.tint] = lam(D.tint, { shininess: 50, specular: 0x333333 })); let i = 0; g0.traverse(m => { if (m.isMesh && (i++ % 3 === 0)) m.material = tm; }); }
      return g0;
    }
    const g = new THREE.Group(); const M = wmat();
    const add = (geo, m, sx, sy, sz, x, y, z, rz = 0, ry = 0, rx = 0) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? lam(m) : m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
    const b = (w, h, d, m, x, y, z, rz = 0, ry = 0, rx = 0) => add(BOX, m, w, h, d, x, y, z, rz, ry, rx);
    const c = (len, dia, m, x, y, z, rz = 0) => add(CYLX, m, len, dia, dia, x, y, z, rz);
    const cone = (len, r0, r1, m, x, y, z, rz = 0) => { const geo = new THREE.CylinderGeometry(r1, r0, len, 12).rotateZ(-Math.PI / 2); return add(geo, m, 1, 1, 1, x, y, z, rz); };
    const guard = (x, y, w, m) => { b(w, 0.55, 1.3, m, x, y, 0); b(0.55, 2.2, 1.3, m, x + w / 2, y + 0.9, 0, 0.25); b(0.45, 1.7, 0.5, M.dark, x - w * 0.15, y + 1.1, 0, 0.25); };
    switch (id) {
      case 'glock': case 'p99': {
        const fr = id === 'p99' ? M.green : M.poly; const sl = id === 'p99' ? M.met : M.dark;
        b(14.6, 3.1, 2.5, sl, 6.2, 3.4, 0); b(1.4, 2.2, 2.2, sl, 13.6, 3.6, 0);                       // Schlitten
        for (let i = 0; i < 5; i++) b(0.25, 2.3, 2.6, M.poly, 0.0 + i * 0.6, 3.4, 0);               // Griffrillen
        b(3.4, 0.2, 1.1, M.brass, 8.4, 4.98, 0); b(2.8, 0.25, 1.3, M.met, 8.4, 5.0, 0);             // Auswurf/Lauf
        c(0.5, 1.2, M.dark, 14.35, 3.3, 0); c(0.55, 0.7, '#050505', 14.45, 3.3, 0);                 // Mündung
        b(0.6, 0.7, 0.45, M.dark, 12.8, 5.2, 0); b(0.7, 0.75, 1.9, M.dark, 0.6, 5.2, 0); b(0.3, 0.25, 0.3, '#e8e8e8', 12.8, 5.5, 0); // Visier
        b(12.6, 1.7, 2.3, fr, 6.0, 1.15, 0); b(4.2, 0.6, 2.0, fr, 10.6, 0.3, 0);                      // Griffstück + Schiene
        b(3.9, 8.4, 2.5, fr, 0.4, -3.1, 0, -0.28); b(4.2, 0.9, 2.8, fr, -0.8, -7.4, 0, -0.28);      // Griff + Magazinboden
        b(0.4, 6.4, 2.6, M.dark, -1.1, -3.1, 0, -0.28); guard(4.6, -1.2, 4.6, fr); break;
      }
      case 'revolver':
        c(11, 1.5, M.steel, 9.6, 3.7, 0); b(9.5, 1.3, 1.4, M.steel, 9.8, 2.7, 0); b(9.5, 0.5, 0.6, M.steel, 9.6, 4.5, 0);     // Lauf + Schiene
        c(4.2, 4.6, M.steel, 2.8, 2.9, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c(4.3, 0.7, '#6a6e70', 2.8, 2.9 + Math.cos(a) * 2.1, Math.sin(a) * 2.1); }
        b(6.6, 4.6, 2.0, M.steel, 2.4, 2.8, 0); b(6.2, 0.9, 1.6, M.steel, 2.8, 5.3, 0); b(0.6, 1.2, 0.5, M.dark, 14.6, 5.0, 0, 0.2);
        b(1.0, 2.2, 0.9, M.dark, -1.3, 5.2, 0, -0.5); b(3.4, 7.6, 2.9, M.wood, -1.4, -2.4, 0, -0.42); b(3.6, 0.5, 3.0, M.steel, -2.9, -5.9, 0, -0.42); guard(3.2, -0.3, 4.2, M.steel); break;
      case 'mp5':
        b(19, 4.0, 3.2, M.dark, 3.5, 2.3, 0); c(14, 2.0, M.dark, 9.5, 4.3, 0);                      // Gehäuse + Spannrohr
        b(9, 4.6, 3.9, M.poly, 13.5, 1.6, 0); for (let i = 0; i < 4; i++) b(1.0, 0.8, 4.0, '#0c0c0c', 11 + i * 1.8, 1.9, 0);
        c(4, 1.3, M.met, 19.5, 2.9, 0); c(1.2, 1.9, M.met, 21.6, 2.9, 0); b(1.1, 3.0, 2.0, M.dark, 17, 5.3, 0); c(1.8, 1.8, M.dark, -3.4, 5.6, 0); // Lauf, Korn, Diopter
        b(2.8, 5.0, 2.0, M.dark, 8.6, -2.3, 0, 0.14); b(2.8, 4.4, 2.0, M.dark, 9.5, -6.6, 0, 0.32); b(3.0, 0.8, 2.3, M.dark, 10.4, -9.0, 0, 0.32); // Magazin gebogen
        b(3.0, 6.8, 2.9, M.poly, 0.2, -2.3, 0, -0.3); guard(3.0, -0.6, 4.4, M.poly);
        b(11, 0.7, 0.6, M.met, -11, 3.4, 1.3); b(11, 0.7, 0.6, M.met, -11, 3.4, -1.3); b(1.4, 5.4, 3.4, M.poly, -16.8, 1.6, 0); break;
      case 'shotgun':
        c(33, 1.9, M.dark, 18, 3.7, 0); c(25, 1.9, M.dark, 14, 1.7, 0); b(0.6, 0.6, 0.6, '#e0e0e0', 34.2, 4.8, 0);   // Lauf, Röhrenmagazin, Perlkorn
        b(10, 5.0, 3.4, M.dark, 1.8, 2.3, 0); b(4, 0.5, 2.6, M.met, 2.6, 4.85, 0); b(2.6, 1.1, 0.3, M.met, 3.0, 2.8, 1.75);   // Gehäuse, Auswurf
        b(11, 3.4, 3.8, M.wood, 18.5, 1.5, 0); for (let i = 0; i < 6; i++) b(0.35, 3.5, 3.9, M.woodD, 14.2 + i * 1.7, 1.5, 0);  // Vorderschaft gerillt
        b(5.6, 3.6, 3.0, M.wood, -4.6, 0.6, 0, -0.28); b(15, 4.4, 3.2, M.wood, -12.4, -0.3, 0, -0.12); b(9, 2.2, 3.1, M.wood, -14, -2.6, 0, -0.2);
        b(1.4, 6.8, 3.4, '#111', -20.4, -1.4, 0, -0.12); guard(0.6, -0.6, 4.4, M.dark); break;
      case 'g36':
        b(25, 6.0, 4.0, M.green, 5, 2.2, 0); for (let i = 0; i < 6; i++) b(1.4, 1.0, 4.1, '#151615', 12.5 + i * 1.9, 2.6, 0);  // Gehäuse, Kühlschlitze
        b(13, 1.6, 2.0, M.green, 5.5, 6.6, 0); b(1.6, 2.2, 1.8, M.green, -0.2, 5.6, 0); b(1.6, 2.2, 1.8, M.green, 11, 5.6, 0); // Tragegriff
        c(4, 2.2, M.dark, 1.2, 8.3, 0); c(0.3, 1.9, '#3a5a8a', 3.3, 8.3, 0); c(2.4, 1.6, M.dark, 9.5, 8.0, 0);              // Optiken
        c(7, 1.2, M.met, 21, 2.6, 0); c(2.6, 1.7, M.dark, 25.6, 2.6, 0);                                                   // Lauf, Mündungsfeuerdämpfer
        b(3.2, 10, 2.6, M.magT, 9, -4.6, 0, 0.12); b(3.4, 0.8, 2.8, M.green, 8.4, -9.6, 0, 0.12);                        // transp. Magazin
        b(3.0, 7.0, 3.0, M.green, -1.8, -2.4, 0, -0.24); guard(1.2, -0.9, 4.2, M.green);
        b(14, 1.5, 2.6, M.green, -14, 3.3, 0); b(12.4, 1.5, 2.6, M.green, -13.2, -0.4, 0, 0.17); b(1.8, 6.2, 2.8, M.green, -20.6, 1.4, 0); break;
      case 'ak':
        b(17, 4.4, 3.2, M.dark, 3, 2.2, 0); c(16, 3.0, M.dark, 3, 4.1, 0); b(1.6, 0.8, 0.5, M.met, 6.5, 3.2, 1.8);        // Gehäuse, Deckel, Ladehebel
        b(10, 3.4, 3.8, M.bake, 16, 1.4, 0); b(7.5, 1.9, 3.0, M.bake, 16.5, 4.2, 0); c(3, 1.6, M.met, 21.5, 4.3, 0);     // Handschutz, Gasrohr
        c(9, 1.2, M.met, 25, 2.7, 0); b(0.9, 3.4, 1.1, M.dark, 27.4, 4.2, 0); c(2.2, 1.7, M.dark, 30.4, 2.7, 0); b(2.2, 1.0, 2.0, M.dark, 9.5, 5.6, 0); // Lauf, Korn, Mündungsbremse, Kimme
        b(3.0, 4.2, 2.3, M.bake, 8.2, -2.5, 0, 0.2); b(3.0, 4.2, 2.3, M.bake, 9.6, -6.3, 0, 0.42); b(3.0, 3.6, 2.3, M.bake, 11.8, -9.6, 0, 0.66); // Bananenmagazin
        b(3.0, 6.4, 2.8, M.bake, -0.6, -2.6, 0, -0.36); guard(2.8, -0.5, 4.2, M.met);
        b(16, 4.2, 3.0, M.bake, -13, 0.4, 0, -0.1); b(10, 2.2, 2.9, M.bake, -15, -1.9, 0, -0.18); b(0.8, 6.2, 3.1, M.met, -21, -0.6, 0, -0.1); break;
      case 'k98':
        b(28, 3.6, 2.9, M.wood, 4, 1.0, 0); b(16, 3.0, 2.7, M.wood, 25, 1.8, 0); b(7, 3.0, 2.6, M.wood, -9, 0.6, 0, -0.16);
        b(14, 5.6, 3.0, M.wood, -18, -0.6, 0, -0.08); b(0.6, 5.8, 3.1, M.met, -25, -1.1, 0, -0.08);                     // Kolben
        c(22, 1.3, M.met, 37, 3.3, 0); c(11, 2.4, M.met, 4, 3.4, 0); b(0.7, 3.6, 3.1, M.met, 23, 2.0, 0); b(0.7, 3.4, 3.0, M.met, 32.5, 2.4, 0);
        b(0.6, 0.6, 4.2, M.met, -0.6, 3.4, 2.2); c(1.3, 1.3, M.met, -0.6, 3.0, 4.4); b(0.6, 1.4, 0.6, M.met, 47.6, 4.3, 0); b(2, 1.0, 1.6, M.met, 14, 4.9, 0);
        b(6, 0.6, 2.6, M.met, 6, -1.1, 0); guard(1.2, -1.0, 4.0, M.met); break;
      case 'messer':
        b(10, 2.2, 0.35, M.steel, 9, 0.4, 0); b(3.2, 1.5, 0.35, M.steel, 15.2, 0.75, 0, -0.32); b(11, 0.45, 0.4, M.edge, 9.6, -0.7, 0, -0.03);
        b(7, 2.4, 1.8, '#1a1a1a', 1, 0, 0); for (const x of [-1, 1, 3]) b(0.5, 0.5, 1.9, M.steel, x, 0, 0); b(0.8, 2.8, 2.0, M.steel, 4.6, 0.1, 0); break;
      case 'baseball':
        cone(30, 0.75, 2.1, M.bat, 14, 0, 0); c(1.0, 2.4, M.bat, -1.4, 0, 0); c(7, 1.65, M.tape, 2.8, 0, 0); break;
      case 'brechstange':
        add(new THREE.CylinderGeometry(0.5, 0.5, 1, 6).rotateZ(-Math.PI / 2), M.rust, 28, 2.0, 2.0, 12, 0, 0);
        b(2.0, 6.0, 2.0, M.rust, 27.8, 2.2, 0, 0.45); b(1.8, 3.4, 1.8, M.rust, 29.6, 5.6, 0, -0.35); b(1.6, 1.2, 0.6, M.met, 30.3, 7.2, 0, -0.35);
        b(4.4, 1.6, 2.2, M.rust, -2.6, -0.6, 0, 0.32); b(1.6, 0.6, 0.6, M.met, -4.7, -1.4, 0.55, 0.32); b(1.6, 0.6, 0.6, M.met, -4.7, -1.4, -0.55, 0.32); break;
      case 'machete':
        b(22, 4.0, 0.45, M.steel, 13, 0.6, 0); b(7, 5.2, 0.45, M.steel, 26, 0.2, 0); b(3, 3.4, 0.45, M.steel, 30.2, 0.9, 0, 0.5);
        b(26, 0.5, 0.5, M.edge, 17.5, -1.6, 0, -0.02); b(24, 0.6, 0.6, '#5a5e60', 15, 2.6, 0);
        b(8, 2.8, 2.4, '#151515', 0, 0, 0); b(0.8, 3.8, 2.6, '#151515', 4.2, 0.2, 0); for (const x of [-2, 1]) b(0.5, 0.5, 2.5, M.steel, x, 0, 0); break;
      case 'axt':
        c(32, 2.6, M.ash, 13, 0, 0); c(5, 2.8, M.tape, -1, 0, 0);
        b(5, 4.2, 2.2, M.red, 27, 0, 0); b(4, 7, 1.3, M.red, 27, -5, 0); b(4.6, 1.2, 1.35, M.edge, 27, -8.9, 0);
        b(2.2, 4.4, 1.4, M.red, 27, 4.2, 0); b(1.2, 3.0, 1.0, M.met, 27, 7.4, 0); break;
      case 'minigun': {
        for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; c(30, 1.3, M.dark, 24, 2.6 + Math.cos(an) * 2.2, Math.sin(an) * 2.2); }
        c(1.6, 6.4, M.met, 38.5, 2.6, 0); c(1.6, 6.4, M.met, 26, 2.6, 0); c(1.6, 6.4, M.met, 13, 2.6, 0); c(4, 2.0, M.met, 40.5, 2.6, 0);
        b(14, 8, 7, M.dark, 2, 2.4, 0); c(5, 4.6, M.met, 9.5, 2.6, 0);
        b(2.2, 9, 2.2, M.dark, -6, 8, 0, 0.5); b(8, 1.8, 2.2, M.dark, -1, 10.8, 0);
        b(8, 7, 9, M.green, 0, -6, 4); b(2.2, 7, 2.2, M.dark, -4, -2.5, 0, -0.3); b(2.2, 5, 2.2, M.dark, 6, -3.5, 0);
        for (let i = 0; i < 5; i++) b(1.1, 1.6, 1.4, M.brass, -2 + i * 1.6, -0.4, 4.6, 0.3);
        break;
      }
      case 'rpg':
        c(40, 3.6, M.green, 6, 2.8, 0); c(3, 4.6, M.dark, -15, 2.8, 0); cone(4, 2.0, 2.6, M.dark, -17.5, 2.8, 0);
        cone(9, 2.0, 4.8, M.green, 31, 2.8, 0); cone(7, 4.8, 0.6, '#3a4018', 39, 2.8, 0); c(2, 1.6, M.dark, 26, 2.8, 0);
        b(12, 1.6, 4.2, M.wood, 4, 4.8, 0); b(2.4, 4.2, 2.4, M.dark, 7, 7, 1.2); c(4, 1.6, M.dark, 7, 9.4, 1.2);
        b(2.8, 6.4, 2.6, M.dark, 0, -2, 0, -0.25); b(2.8, 5.4, 2.6, M.dark, 12, -1.6, 0); guard(1.6, -0.2, 4.0, M.dark); break;
      default: return null;
    }
    return g;
  }
  function hum(look, o = {}) {
    const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const parts = [];
    const bx = (p, w, h, d, col, x, y, z, fl = true) => { if (!col || (typeof col === 'string' && col.startsWith('rgba'))) return null; const m = new THREE.Mesh(BOX, typeof col === 'string' ? lam(col) : col); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; p.add(m); if (fl) { parts.push(m); m.userData.m = m.material; } return m; };
    const skin = look.glow ? GLOWM : lam(look.skin);
    const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(0, 26, 4.6); legR.position.set(0, 26, -4.6);
    const shoe = look.shoes || '#1e1a16', hand = look.gloves || null, hcol = look.hair;
    for (const L of [legL, legR]) { body.add(L); bx(L, 7, 24, 7.4, look.pants, 0, -12, 0); bx(L, 10.5, 4, 7.6, shoe, 1.6, -24, 0, false); }
    bx(body, 9.5, 20, 17, look.shirt, 0, 36.5, 0); bx(body, 9.8, 4, 16, look.pants, 0, 27.5, 0, false);
    if (look.jacket) { bx(body, 10.6, 20.5, 17.6, look.jacket, -0.3, 36.8, 0, false); bx(body, 10.8, 18, 3.4, look.shirt, 0.1, 36, 0, false); bx(body, 4, 3, 18.6, look.jacket, -2, 46.4, 0, false); }
    if (look.dirt) for (let i = 0; i < look.dirt * 3; i++) { const L = i % 3 === 2 ? (i % 2 ? legL : legR) : body; bx(L, L === body ? 10.2 : 7.8, 2 + (i % 2), 2.6 + (i * 1.7) % 3, '#3e3020', i % 2 ? 0.1 : -0.1, L === body ? 30 + (i * 5.3) % 14 : -6 - (i * 4.1) % 14, L === body ? ((i * 6.7) % 13) - 6.5 : 0, false); }
    if (look.blood) look.blood.forEach(([x, y, r], i) => bx(body, 9.8, r * 1.6, r * 1.6, '#4a0606', 0.1 + (i % 2 ? -0.2 : 0.2), 36 + y * 0.6, x, false));
    const head = new THREE.Group(); head.position.set(0, 46.5, 0); body.add(head);
    const fw = look.face === 'schmal' ? 8.2 : look.face === 'rund' ? 9.8 : 9, fx = (fw - 9) / 2;
    bx(head, 4.5, 3, 4.5, skin, 0, 0.5, 0); bx(head, 9 + (look.face === 'rund' ? 0.6 : 0), look.face === 'schmal' ? 10.8 : 10, fw, skin, 0.4, 6.5, 0);
    if (look.face === 'kantig') bx(head, 8, 2.6, 9.6, skin, 0.9, 2.4, 0, false);
    if (look.tat === 'hals') { bx(head, 2.2, 2.6, 0.5, '#26365a', 0.6, 0.6, 2.4, false); bx(head, 1.2, 1.2, 0.5, '#26365a', 1.6, 2.2, 2.45, false); }
    if (!look.helmet) { const hs = look.hs || 'kurz'; const fr = 5 + fx;
      if (hs === 'irokese') bx(head, 8, 4.2, 2.4, hcol, -0.6, 13.2, 0, false);
      else if (hs !== 'glatze') { const big = hs === 'locken' ? 1.2 : 0; bx(head, 10 + big, 3 + big, fw + 1 + big, hcol, -0.2, 12 + big * 0.3, 0, false); bx(head, 3.4 + big, 8 + big, fw + 1 + big, hcol, -4.4 - big * 0.4, 8, 0, false);
        if (hs === 'scheitel') { bx(head, 7, 1.6, 4.4, hcol, 0.6, 13.8, -2.2, false); bx(head, 2.4, 2.6, fw * 0.55, hcol, 4.4, 11, -fw * 0.18, false); }
        if (hs === 'lang') { bx(head, 3, 15, fw + 1, hcol, -4.8, 3.5, 0, false); bx(head, 6, 9, 1.2, hcol, -1.6, 6.5, fw / 2 + 0.4, false); bx(head, 6, 9, 1.2, hcol, -1.6, 6.5, -fw / 2 - 0.4, false); }
        if (hs === 'zopf') { bx(head, 2.6, 2.6, 2.6, hcol, -6.4, 9, 0, false); bx(head, 2.4, 10, 2.4, hcol, -7.2, 3, 0, false); }
        if (hs === 'locken') for (let i = 0; i < 5; i++) bx(head, 2.6, 2.6, 2.6, hcol, -4 + i * 1.8, 14, ((i * 3.7) % 7) - 3.5, false);
        if (hs === 'kurz') bx(head, 2.2, 1.6, fw * 0.8, hcol, 4.2, 11, 0, false); }
      void fr; }
    const ex = 5.0 + (look.face === 'rund' ? 0.3 : 0); const eye = o.zombie ? (look.glow ? EYEG : EYEZ) : (look.eye && /^#[0-9a-fA-F]{6}$/.test(look.eye) ? eyeMat(look.eye) : EYE); bx(head, 1, 1.7, 1.8, eye, ex, 7.5, 2.2, false); bx(head, 1, 1.7, 1.8, eye, ex, 7.5, -2.2, false);
    if (!o.zombie) { if (look.beard === 'stoppeln') bx(head, 0.5, 3.2, fw * 0.8, mixCol(look.skin, hcol, 0.3), ex - 0.1, 3.0, 0, false);
      else if (look.beard === 'schnurr') bx(head, 0.9, 1.1, 4.4, hcol, ex + 0.05, 4.9, 0, false);
      else if (look.beard === 'kinn') { bx(head, 1.2, 3.2, 3.2, hcol, ex - 0.1, 2.4, 0, false); bx(head, 0.9, 1, 4, hcol, ex + 0.05, 4.9, 0, false); }
      else if (look.beard === 'voll') { bx(head, 2, 5.4, fw + 0.4, hcol, ex - 0.7, 3.6, 0, false); bx(head, 0.9, 1.1, 4.4, hcol, ex + 0.1, 5.4, 0, false); }
      const sc = '#b0645a'; if (look.scar === 'wange') bx(head, 0.4, 3.4, 0.8, sc, ex + 0.02, 5.2, 3.2, false); else if (look.scar === 'auge') bx(head, 0.4, 5, 0.8, sc, ex + 0.03, 7.6, -2.2, false); else if (look.scar === 'stirn') bx(head, 0.4, 0.8, 5, sc, ex + 0.02, 10.2, 0.6, false);
      if (look.tat === 'gesicht') { bx(head, 0.4, 1.3, 0.8, '#1a2a4a', ex + 0.02, 5.6, -2.4, false); bx(head, 0.4, 0.8, 0.8, '#1a2a4a', ex + 0.02, 9.6, 3, false); } }
    if (o.zombie) bx(head, 0.8, look.scream ? 4.5 : 2.2, 4, look.spit ? '#9ac020' : '#4a0808', 4.9, look.scream ? 2.6 : 3.5, 0, false);
    if (look.root) { for (let i = 0; i < 5; i++) { const br = bx(body, 2.4, 14 + i * 2, 2.4, '#4a3420', -2, 52 + i, -8 + i * 4, false); if (br) br.rotation.x = (i - 2) * 0.35; } for (let i = 0; i < 6; i++) bx(body, 6, 5, 6, i % 2 ? '#3a5a22' : '#4a6a2a', -2 + (i % 3) * 2, 62 + (i % 2) * 6, -10 + i * 4, false); for (const zz of [-6, 6]) bx(body, 3, 8, 3, '#4a3420', 0, 2, zz, false); }
    if (look.mutant) { for (let i = 0; i < 4; i++) bx(body, 4, 6 + i, 4, '#c8b8a0', -6, 40 + i * 4 - 4, (i % 2 ? 1 : -1) * (3 + i), false); }
    if (look.helmet) { bx(head, 11.5, 5, 11.5, '#3d4422', -0.2, 12, 0, false); bx(head, 12, 1.4, 12, '#353b1d', -0.2, 9.8, 0, false); }
    else if (look.cap) { const cc = look.capC || '#1f3e5a'; bx(head, 10.4, 3.4, 10.4, cc, -0.2, 12.4, 0, false); bx(head, 5, 1, 9, cc, 6.4, 11, 0, false); }
    const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(0, 44, 11.2); armR.position.set(0, 44, -11.2);
    for (const A of [armL, armR]) { body.add(A); bx(A, 5.6, 18, 5.6, look.jacket || look.shirt, 0, -8.5, 0); bx(A, 4.6, 5, 4.6, hand ? lam(hand) : skin, 0, -19.5, 0); if (look.tat === 'arm' && A === armL && !look.jacket) bx(A, 5.8, 4, 5.8, '#26365a', 0, -14, 0, false); }
    if (look.vest) bx(body, 11.2, 16, 18.6, look.vest, 0, 37.5, 0, false);
    let bp = null; if (look.backpack) { bp = new THREE.Group(); bp.position.set(-6, 45, 0); body.add(bp); bx(bp, 7, 16, 13, look.backpack, -2.8, -7.5, 0, false); bx(bp, 5, 4.5, 11, shadeDark(look.backpack), -2.4, -15.5, 0, false); bx(bp, 1.4, 14, 2, '#2a2a2a', 3.4, -6, 4.8, false); bx(bp, 1.4, 14, 2, '#2a2a2a', 3.4, -6, -4.8, false); }
    const wpn = new THREE.Group(); wpn.position.set(0, -21, 0); wpn.rotation.z = -Math.PI / 2; armR.add(wpn);
    root.userData = { body, legL, legR, armL, armR, head, parts, wpn, bp, wid: null, flashed: false };
    if (o.scale) root.scale.setScalar(o.scale);
    root.traverse(m => { if (m.isMesh) m.layers.enable(1); });
    return root;
  }
  const EYEM = new Map(); function eyeMat(c) { if (!EYEM.has(c)) EYEM.set(c, new THREE.MeshBasicMaterial({ color: c })); return EYEM.get(c); }
  function mixCol(a, b, k) { const ok = c => c && /^#[0-9a-fA-F]{6}$/.test(c); if (!ok(a) || !ok(b)) return '#555555'; const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const m = s => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); }
  function shadeDark(c) { if (!c || !/^#[0-9a-fA-F]{6}$/.test(c)) return '#222222'; const n = parseInt(c.slice(1), 16); const f = v => Math.max(0, Math.round(v * 0.62)); return '#' + ((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1); }
  function setWeapon(u, id) { if (u.wid === id) return; u.wid = id; while (u.wpn.children.length) u.wpn.remove(u.wpn.children[0]); if (id) { const w = weaponMesh(id); if (w) { w.traverse(m => m.isMesh && m.layers.enable(1)); u.wpn.add(w); } } }
  // Wildtiere: Reh, Wildschwein, Hase (lokale +x = vorne)
  function animalMesh(z) {
    const root = new THREE.Group(); const parts = []; const u = { parts, legs: [] }; root.userData = u;
    const bx = (p, w, h, d, col, x, y, zz) => { const m = new THREE.Mesh(BOX, lam(col)); m.scale.set(w, h, d); m.position.set(x, y, zz); m.castShadow = true; p.add(m); parts.push(m); m.userData.m = m.material; return m; };
    const f = z.look.fur, k = z.type; const body = new THREE.Group(); root.add(body); u.body = body;
    if (k === 'reh') {
      bx(body, 30, 13, 12, f, 0, 30, 0); bx(body, 6, 5, 9, '#e8dcc8', -15, 31, 0);
      const neck = bx(body, 6, 16, 6, f, 14, 40, 0); neck.rotation.z = -0.45; bx(body, 12, 7, 7, f, 21, 48, 0); bx(body, 4, 4, 5, '#2a1e14', 27, 47, 0);
      bx(body, 2, 6, 2, f, 18, 54, 3.5); bx(body, 2, 6, 2, f, 18, 54, -3.5);
      if (z.x % 2 > 1) { bx(body, 1.5, 9, 1.5, '#d8c8a8', 20, 57, 2.5); bx(body, 1.5, 9, 1.5, '#d8c8a8', 20, 57, -2.5); }
      for (const [x, zz] of [[11, 4], [11, -4], [-11, 4], [-11, -4]]) { const L = new THREE.Group(); L.position.set(x, 25, zz); body.add(L); bx(L, 3, 25, 3, f, 0, -12, 0); bx(L, 3.4, 3, 3.4, '#1e1a16', 0, -24, 0); u.legs.push(L); }
    } else if (k === 'wildschwein') {
      bx(body, 34, 17, 15, f, 0, 22, 0); bx(body, 10, 6, 12, '#2a221a', 4, 32, 0);
      bx(body, 12, 12, 12, f, 20, 21, 0); bx(body, 6, 6, 7, '#5a4a40', 28, 18, 0); bx(body, 2, 4, 1.5, '#e8e0d0', 29, 21, 4); bx(body, 2, 4, 1.5, '#e8e0d0', 29, 21, -4);
      bx(body, 3, 5, 3, f, 16, 29, 5); bx(body, 3, 5, 3, f, 16, 29, -5);
      for (const [x, zz] of [[11, 5], [11, -5], [-11, 5], [-11, -5]]) { const L = new THREE.Group(); L.position.set(x, 14, zz); body.add(L); bx(L, 5, 14, 5, f, 0, -7, 0); u.legs.push(L); }
    } else if (k === 'hund' || k === 'seuchenhund') {
      const sick = k === 'seuchenhund'; bx(body, 24, 10, 9, f, 0, 21, 0); bx(body, 9, 9, 8, f, 14, 27, 0); bx(body, 6, 5, 5, sick ? '#3a2a22' : shadeDark(f), 20, 25, 0); bx(body, 2, 2, 2.4, '#111', 23, 26, 0);
      bx(body, 3, 5, 2, shadeDark(f), 12, 33, 3); bx(body, 3, 5, 2, shadeDark(f), 12, 33, -3); const tail = bx(body, 10, 2.4, 2.4, f, -15, 26, 0); tail.rotation.z = sick ? -0.3 : 0.6; u.tail = tail;
      bx(body, 1.2, 1.4, 1.4, sick ? '#ff3a20' : '#1a1a1a', 18.6, 29, 2.3); bx(body, 1.2, 1.4, 1.4, sick ? '#ff3a20' : '#1a1a1a', 18.6, 29, -2.3);
      if (sick) { for (let i = 0; i < 4; i++) bx(body, 1.4, 6, 9.4, '#cfc4a8', -6 + i * 4, 22, 0); bx(body, 7, 4, 9.4, '#5a0a0a', 4, 18, 0); bx(body, 4, 1.4, 4.6, '#5a0a0a', 21, 23, 0); }
      for (const [x, zz] of [[8, 3], [8, -3], [-8, 3], [-8, -3]]) { const L = new THREE.Group(); L.position.set(x, 17, zz); body.add(L); bx(L, 3, 17, 3, f, 0, -8.5, 0); u.legs.push(L); }
    } else {
      bx(body, 14, 9, 9, f, 0, 9, 0); bx(body, 7, 7, 7, f, 8, 13, 0); bx(body, 2, 9, 2.5, f, 7, 20, 1.6); bx(body, 2, 9, 2.5, f, 7, 20, -1.6); bx(body, 4, 4, 4, '#eeeae0', -8, 11, 0);
      for (const [x, zz] of [[5, 3], [5, -3], [-5, 3], [-5, -3]]) { const L = new THREE.Group(); L.position.set(x, 5, zz); body.add(L); bx(L, 3, 5, 2.5, f, 0, -2.5, 0); u.legs.push(L); }
    }
    return root;
  }
  function poseAnimal(z, u, t) {
    const mv = z.lastX !== undefined && Math.hypot(z.x - z.lastX, z.y - z.lastY) > 0.2; z.lastX = z.x; z.lastY = z.y;
    const s = mv ? Math.sin(z.phase * (z.type === 'hase' ? 0.5 : 0.35)) : 0; if (u.tail) u.tail.rotation.y = Math.sin(t * (z.type === 'hund' ? 9 : 3)) * 0.5; u.legs.forEach((L, i) => { L.rotation.z = s * 0.6 * (i % 2 ? -1 : 1) * (i < 2 ? 1 : -1); });
    u.body.position.y = z.type === 'hase' && mv ? Math.abs(s) * 6 : 0; u.body.rotation.z = !mv && z.type === 'reh' ? Math.sin(t * 0.7 + z.x) * 0.04 - 0.06 : 0;
  }
  function setFlash(u, on) { if (u.flashed === on) return; u.flashed = on; for (const m of u.parts) m.material = on ? FLASHM : m.userData.m; }
  function resetPose(u) { for (const k of ['legL', 'legR', 'armL', 'armR', 'head', 'body']) { u[k].rotation.set(0, 0, 0); } u.body.position.set(0, 0, 0); }
  function poseWalk(u, ph, amt, arms = true) { const s = Math.sin(ph) * amt; u.legL.rotation.z = s * 0.75; u.legR.rotation.z = -s * 0.75; if (arms) { u.armL.rotation.z = -s * 0.55; u.armR.rotation.z = s * 0.55; } u.body.position.y = Math.abs(Math.cos(ph)) * amt * 1.6; }
  function poseZombie(z, u, t) {
    resetPose(u); const sd = z.phase * 0.37 % 10 + (z.seedA || (z.seedA = Math.random() * 10)); const moving = z.state !== 'idle' && !(z.state === 'wander' && z.idle);
    if (z.type === 'crawler') { u.body.rotation.z = -1.42; u.body.position.y = 5; const c = Math.sin(z.phase * 0.5); u.armL.rotation.z = Math.PI * 0.92 + c * 0.45; u.armR.rotation.z = Math.PI * 0.92 - c * 0.45; u.legL.rotation.x = -0.15; u.legR.rotation.x = 0.2; u.head.rotation.z = 0.9; return; }
    if (z.beh === 'sleep' && z.state === 'idle') { u.body.rotation.x = 1.5; u.body.position.y = 4; u.body.position.z = 0; u.armL.rotation.z = 0.3; u.armR.rotation.z = -0.2; u.head.rotation.z = Math.sin(t * 0.6 + sd) * 0.05; return; }
    if (z.feeding && z.state !== 'chase') { u.body.position.y = -14; u.body.rotation.z = -0.75; u.legL.rotation.z = 1.4; u.legR.rotation.z = 1.2; const c = Math.sin(t * 7 + sd); u.armL.rotation.z = 1.9 + c * 0.25; u.armR.rotation.z = 1.8 - c * 0.25; u.head.rotation.z = -0.5 + Math.abs(c) * 0.2; return; }
    if (z.banging && z.state !== 'chase') { const k = Math.max(0, Math.sin(t * 5 + sd)); u.armL.rotation.z = 1.6 + k * 0.9; u.armR.rotation.z = 1.6 + Math.max(0, Math.sin(t * 5 + sd + 1.5)) * 0.9; u.body.rotation.z = -0.25 - k * 0.1; return; }
    if (z.screamA > 0) { u.head.rotation.z = 0.7; u.body.rotation.z = 0.2; u.armL.rotation.z = 0.4; u.armR.rotation.z = 0.4; u.armL.rotation.x = -1; u.armR.rotation.x = 1; return; }
    if (z.leaping > 0) { u.body.position.y = Math.sin((0.5 - z.leaping) / 0.5 * Math.PI) * 22; u.body.rotation.z = -0.6; u.armL.rotation.z = 2.2; u.armR.rotation.z = 2.2; u.legL.rotation.z = -0.6; u.legR.rotation.z = 0.5; return; }
    const run = z.type === 'runner' && z.state === 'chase';
    poseWalk(u, z.phase * 0.5, moving ? (run ? 1 : 0.6) : 0.05, false);
    u.body.rotation.z = run ? -0.38 : -0.16; u.body.rotation.x = Math.sin(sd) * 0.08;
    const sw = Math.sin(t * 1.8 + sd) * 0.14; u.armL.rotation.z = (run ? 1.0 : 1.38) + sw + (run ? -Math.sin(z.phase * 0.5) * 0.5 : 0); u.armR.rotation.z = (run ? 1.0 : 1.25) - sw + (run ? Math.sin(z.phase * 0.5) * 0.5 : 0); u.armL.rotation.y = 0.18; u.armR.rotation.y = -0.12;
    u.head.rotation.x = Math.sin(sd * 3) * 0.35; u.head.rotation.z = -0.15 + Math.sin(t * 1.1 + sd) * 0.1;
    if (z.atk > 0.85) { const k = (z.atk - 0.85) / 0.25; u.armL.rotation.z += k * 0.6; u.armR.rotation.z += k * 0.6; u.body.rotation.z -= k * 0.2; }
  }
  function posePlayer(u, t) {
    resetPose(u); const it = P.weapon; const d = it ? ITEMS[it.id].w : null; setWeapon(u, it ? it.id : null);
    poseWalk(u, P.phase * 0.45, P.moving ? 1 : 0, !d || d.type === 'melee');
    if (!P.moving) u.body.position.y = Math.sin(t * 2) * 0.4;
    if (d && d.type === 'gun') {
      const k = P.kick * 0.05; const rifle = !isPistol(it.id);
      if (P.reloadT > 0) { u.armR.rotation.set(0, -0.3, 0.9); u.armL.rotation.set(0, 0.6, 1.1 + Math.sin(t * 12) * 0.2); }
      else { u.armR.rotation.set(0, rifle ? -0.05 : -0.18, Math.PI / 2 - 0.05 + k); u.armL.rotation.set(0, rifle ? 0.3 : 0.5, Math.PI / 2 - (rifle ? 0.15 : 0.02) + k); u.body.position.x = -P.kick * 0.5; }
    } else if (P.swingT > 0) { const s = 1 - P.swingT / 0.28; if (d) { u.armR.rotation.set(0, lerp(-1.1, 1.0, s), lerp(2.6, 0.9, s)); u.body.rotation.y = lerp(0.45, -0.45, s); } else { u.armR.rotation.set(0, 0.1, 0.3 + Math.sin(s * Math.PI) * 1.4); u.armL.rotation.z = 0.8; } }
    else if (d) { u.armR.rotation.z = 0.35 + (P.moving ? Math.sin(P.phase * 0.45) * 0.3 : 0); }
    if (P.sneak && !G.search) { u.body.position.y -= 9; u.body.rotation.z -= 0.28; u.legL.rotation.z += 0.55; u.legR.rotation.z += 0.55; u.head.rotation.z += 0.2; }
    if (G.search) { u.body.rotation.z = -0.45; u.armL.rotation.z = 0.9 + Math.sin(t * 9) * 0.3; u.armR.rotation.z = 0.9 - Math.sin(t * 9) * 0.3; u.legL.rotation.z = 0.5; u.legR.rotation.z = 0.5; u.body.position.y = -5; }
    if (P.useA) { const k = Math.sin(clamp(1 - P.useA.t / 0.7, 0, 1) * Math.PI); u.armL.rotation.set(0, 0.5 * k, 2.3 * k); u.head.rotation.z = 0.3 * k; }
    if (P.drawT > 0 && d) { const k = P.drawT / 0.35; u.armR.rotation.z -= k * 1.4; }
    if (P.gest) CHR.poseGest(u, P.gest.k, t);
    if (P.carry) { u.armL.rotation.set(0, 0, 2.7); u.body.rotation.z -= 0.15; }
    if (u.bp) u.bp.rotation.z = P.moving ? Math.sin(P.phase * 0.9) * 0.07 : 0;
  }
  const RLOOK = { skin: '#c99a74', shirt: '#4a5a6a', pants: '#2e2e34', hair: '#3a2a1a', backpack: '#5a4a2a' };
  function remoteMesh(r) { const L = Object.assign({}, RLOOK, r.look || {}); for (const k of ['skin', 'shirt', 'pants', 'hair', 'backpack', 'vest', 'capC', 'jacket', 'shoes', 'gloves', 'eye']) if (L[k] && !/^#[0-9a-fA-F]{3,8}$/.test(L[k])) L[k] = RLOOK[k] || null; L.glow = false; const h = hum(L); h.userData.lookKey = JSON.stringify(r.look || 0); return h; }
  function poseRemote(u, r, t) {
    resetPose(u); const d = r.w && ITEMS[r.w] ? ITEMS[r.w].w : null; setWeapon(u, d ? r.w : null);
    poseWalk(u, r.ph * 0.45, r.mv ? (r.sp ? 1.2 : 1) : 0, !d || d.type === 'melee'); if (!r.mv) u.body.position.y = Math.sin(t * 2) * 0.4;
    if (d && d.type === 'gun') { const rifle = !isPistol(r.w); const k = r.kick * 0.2; u.armR.rotation.set(0, rifle ? -0.05 : -0.18, Math.PI / 2 - 0.05 + k); u.armL.rotation.set(0, rifle ? 0.3 : 0.5, Math.PI / 2 - (rifle ? 0.15 : 0.02) + k); }
    else if (d) u.armR.rotation.z = 0.35;
    if (r.sp) u.body.rotation.z = -0.2; if (r.sn) { u.body.position.y -= 9; u.body.rotation.z -= 0.28; u.legL.rotation.z += 0.55; u.legR.rotation.z += 0.55; }
    if (r.ge && typeof CHR !== 'undefined') CHR.poseGest(u, r.ge, t); if (r.cr) { u.armL.rotation.set(0, 0, 2.7); u.body.rotation.z -= 0.15; }
    if (u.bp) u.bp.rotation.z = r.mv ? Math.sin(r.ph * 0.9) * 0.07 : 0;
  }
  function poseDead(u, seed, k) { const r = RNG(seed | 0); const back = r() < 0.5; resetPose(u); u.body.rotation.z = (back ? 1 : -1) * Math.PI / 2 * k; u.body.position.y = 5 * k; u.armL.rotation.x = -r.range(0.3, 1.5) * k; u.armR.rotation.x = r.range(0.3, 1.5) * k; u.armL.rotation.z = r.range(-0.6, 0.6) * k; u.legL.rotation.x = -r.range(0.05, 0.4) * k; u.legR.rotation.x = r.range(0.05, 0.4) * k; u.head.rotation.y = r.range(-0.7, 0.7) * k; }

  // ---------- Autos ----------
  function heliMesh() {
    const g = new THREE.Group(); const ol = lam('#4b5320'), dk = lam('#2a2e1a'), bl = lam('#1a1a1a'), gl = new THREE.MeshPhongMaterial({ color: '#1c2a30', transparent: true, opacity: 0.7, shininess: 90 });
    const bx = (w, h, d, m, x, y, z, p = g) => { const o = new THREE.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    bx(170, 70, 84, ol, 0, 58, 0); bx(60, 56, 76, ol, 112, 52, 0); bx(34, 40, 70, gl, 134, 66, 0); bx(46, 34, 86, gl, 70, 76, 0); bx(30, 50, 86.5, dk, -20, 58, 0);
    bx(86, 26, 56, ol, -16, 104, 0); bx(30, 10, 40, dk, -54, 110, 0); bx(190, 22, 20, ol, -178, 76, 0); bx(36, 64, 6, ol, -266, 102, 0); bx(12, 5, 70, ol, -236, 78, 0);
    for (const s of [-1, 1]) { bx(230, 5, 6, bl, 10, 3, s * 44); bx(6, 30, 5, bl, 60, 18, s * 40); bx(6, 30, 5, bl, -40, 18, s * 40);
      bx(70, 16, 16, dk, 30, 40, s * 58); bx(8, 16, 16, bl, 66, 40, s * 58); bx(14, 6, 6, bl, 20, 40, s * 48); // Raketenbehälter
      bx(50, 5, 5, bl, 82, 30, s * 47); bx(18, 10, 10, dk, 52, 30, s * 47); } // Bord-MG
    bx(4, 14, 4, bl, 0, 120, 0); const rotor = new THREE.Group(); rotor.position.set(0, 128, 0); g.add(rotor); bx(440, 2.5, 18, bl, 0, 0, 0, rotor); bx(18, 2.5, 440, bl, 0, 0, 0, rotor); bx(16, 6, 16, dk, 0, 0, 0, rotor);
    const tr = new THREE.Group(); tr.position.set(-266, 104, 6); g.add(tr); bx(4, 70, 8, bl, 0, 0, 0, tr); bx(4, 8, 70, bl, 0, 0, 0, tr);
    const blur = new THREE.Mesh(new THREE.CircleGeometry(220, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#202020', transparent: true, opacity: 0, depthWrite: false })); blur.position.y = 128; g.add(blur);
    g.userData = { rotor, tr, blur }; return g;
  }
  let HM = null;
  function syncHeli(parent, dt) { const h = WORLD.heli; if (!h || h.dead && !h.wreckShow) { if (HM && HM.parent) HM.parent.remove(HM); return; } if (!HM) HM = heliMesh(); if (HM.parent !== parent) parent.add(HM);
    HM.position.set(h.x, h.alt, h.y); HM.rotation.set(0, -h.a, -clamp(h.spd / 1400, -0.3, 1) * 0.16 + (h.dead ? 0.3 : 0)); const u = HM.userData; u.rotor.rotation.y += h.rot * dt; u.tr.rotation.z += h.rot * dt * 2.3; u.blur.material.opacity = clamp(h.rot / 40, 0, 1) * 0.28; }
  function carMesh(c) {
    const g = new GB(), gl = new GB(); const L = c.w, W = c.h, m = c.model; const r = RNG(c.seed || 1);
    let col = c.color; if (c.wreck) col = mix(mix(col, '#2a1e16', 0.6), '#5a3a22', 0.3); else if (c.rust > 0.4) col = mix(col, '#6a4a30', (c.rust - 0.4) * 0.6);
    const glass = c.wreck || c.glass ? '#0d0d0d' : '#2a3842', dark = '#161616';
    const P = { golf: [30, 0.6, -0.14, 16, 0.84, 0.3, 0.24], polo: [29, 0.62, -0.13, 17, 0.84, 0.36, 0.32], kombi: [30, 0.68, -0.13, 16, 0.86, 0.3, 0.04], mercedes: [28, 0.42, -0.05, 15, 0.82, 0.34, 0.32], polizei: [30, 0.56, -0.1, 16, 0.86, 0.3, 0.2], wolf: [33, 0.6, -0.12, 22, 0.9, 0.06, 0.02], transporter: [34, 0.86, -0.06, 32, 0.94, 0.14, 0.03] }[m] || [30, 0.6, -0.14, 16, 0.84, 0.3, 0.24];
    if (m === 'motorrad') { const chrome = '#9aa0a4';
      g.wheel(L * 0.36, 11, 0, 11, 6, 14, dark, '#8a8e92'); g.wheel(-L * 0.36, 11, 0, 11, 7, 14, dark, '#8a8e92');
      g.box(0, 0, 12, L * 0.5, 8, 9, 0, '#2a2a2a'); g.box(2, 0, 9, 16, 10, 10, 0, '#555'); g.box(6, 0, 21, L * 0.3, 13, 10, 0, col, { topc: mix(col, '#ffffff', 0.2) }); g.box(-L * 0.17, 0, 24, L * 0.32, 11, 5, 0, '#1a1a1a');
      for (const s2 of [-1, 1]) g.box(L * 0.37, s2 * 3.5, 14, 3, 2.4, 22, 0, chrome); g.box(L * 0.33, 0, 36, 4, 32, 2.6, 0, '#222'); g.box(-L * 0.4, 0, 21, 14, 9, 3, 0, col); g.box(-L * 0.2, -6, 9, L * 0.4, 3, 3, 0, chrome);
      gl.box(L * 0.42, 0, 31, 3, 7, 6, 0, '#fff2c0'); gl.box(-L * 0.48, 0, 23, 1.6, 6, 3, 0, '#a01414'); }
    else if (m === 'boot') { const hw = W / 2;
      g.box(-L * 0.08, 0, 0, L * 0.72, W, 14, 0, '#f5f5f5', { topc: '#8d6e4a' }); g.box(L * 0.34, 0, 2, L * 0.16, W * 0.7, 12, 0, '#f5f5f5'); g.box(L * 0.45, 0, 4, L * 0.08, W * 0.36, 10, 0, '#f5f5f5');
      for (const s2 of [-1, 1]) g.box(-L * 0.05, s2 * (hw - 1), 8, L * 0.78, 2, 4, 0, col); g.box(L * 0.05, 0, 14, L * 0.18, W * 0.7, 16, 0, '#eceff1'); g.box(L * 0.12, 0, 22, 4, W * 0.62, 12, 0, glass);
      g.box(-L * 0.25, 0, 14, L * 0.16, W * 0.72, 6, 0, '#5d4037'); g.box(-L * 0.47, 0, 4, 12, 14, 26, 0, '#212121'); g.box(-L * 0.5, 0, -6, 4, 4, 12, 0, '#424242'); gl.box(L * 0.5, 0, 14, 2, 6, 4, 0, '#fff2c0'); gl.box(-L * 0.42, W * 0.3, 16, 2, 3, 3, 0, '#a01414'); }
    else if (m === 'wohnmobil') { const hw = W / 2, dark2 = '#2a2a2a';
      g.box(-L * 0.1, 0, 14, L * 0.78, W, 96, 0, '#f2f2ee', { topc: '#e0e0dc' }); g.box(L * 0.37, 0, 14, L * 0.24, W * 0.96, 50, 0, '#f2f2ee'); g.box(L * 0.42, 0, 34, 2, W * 0.86, 26, 0, glass); g.box(L * 0.28, 0, 70, L * 0.24, W, 40, 0, '#f2f2ee');
      for (const s2 of [-1, 1]) { g.box(-L * 0.1, s2 * (hw + 0.4), 40, L * 0.78, 0.8, 8, 0, col); g.box(-L * 0.1, s2 * (hw + 0.4), 30, L * 0.78, 0.8, 3, 0, mix(col, '#000000', 0.3)); g.box(-L * 0.25, s2 * (hw + 0.5), 58, 40, 0.8, 22, 0, '#263238'); g.box(L * 0.05, s2 * (hw + 0.5), 58, 30, 0.8, 22, 0, '#263238'); g.box(L * 0.4, s2 * (hw * 0.96 + 0.5), 38, 24, 0.8, 18, 0, glass); }
      g.box(-L * 0.1, 0, 110, 40, 30, 8, 0, '#cfd8dc'); g.box(-L * 0.36, 0, 110, 26, 26, 6, 0, '#90a4ae'); g.box(-L / 2 - 1, 0, 30, 2, 50, 50, 0, '#263238');
      for (const [x, s2] of [[L * 0.32, 1], [L * 0.32, -1], [-L * 0.28, 1], [-L * 0.28, -1]]) g.wheel(x, 12, s2 * (hw - 3), 12, 8, 14, dark, '#9e9e9e');
      gl.box(L / 2 + 0.5, W * 0.34, 22, 2, 10, 6, 0, '#fff2c0'); gl.box(L / 2 + 0.5, -W * 0.34, 22, 2, 10, 6, 0, '#fff2c0'); gl.box(-L / 2 - 1.5, W * 0.4, 20, 2, 8, 10, 0, '#a01414'); gl.box(-L / 2 - 1.5, -W * 0.4, 20, 2, 8, 10, 0, '#a01414'); }
    else if (m === 'lkw') { g.box(L / 2 - 40, 0, 14, 78, W, 74, 0, '#d0d0c8'); g.box(L / 2 - 34, 0, 60, 70, W * 0.97, 26, 0, glass, { topc: '#d0d0c8', sides: ['#d0d0c8', glass, '#d0d0c8', '#d0d0c8'] }); g.box(-42, 0, 18, L - 90, W, 110, 0, col, { topc: mix(col, '#ffffff', 0.15) }); g.box(-42, 0, 12, L - 90, W * 0.9, 6, 0, dark); for (const x of [L / 2 - 50, -L / 2 + 50, -L / 2 + 90]) for (const s of [-1, 1]) g.wheel(x, 14, s * (W / 2 - 7), 14, 10, 12, dark, '#555'); gl.box(L / 2 - 1, W * 0.36, 24, 3, 10, 7, 0, '#fff2c0'); gl.box(L / 2 - 1, -W * 0.36, 24, 3, 10, 7, 0, '#fff2c0'); }
    else {
      const [lt, cl, co, ch, cw, rkF, rkR] = P; const hw = W / 2 - 1.5, chrome = '#9aa0a4', trim = '#1c1c1c'; const own = c.own; const rim = r.pick(['#8a8e92', '#8a8e92', '#2a2a2a', '#c9a227', '#d8d8d8']); const roofC = (m === 'polo' || m === 'golf' || m === 'transporter') && r() < 0.3 ? r.pick(['#f2f2ee', '#151515']) : col;
      // Profil-Extrusion (konvexes Seitenprofil x/y, Breite ±z)
      const extrude = (prof, z0, z1, side, edge) => { const cxm = prof.reduce((a, p) => a + p[0], 0) / prof.length, cym = prof.reduce((a, p) => a + p[1], 0) / prof.length;
        for (let i = 1; i < prof.length - 1; i++) for (const [z, o] of [[z0, -1], [z1, 1]]) g.tri([prof[0][0], prof[0][1], z], [prof[i][0], prof[i][1], z], [prof[i + 1][0], prof[i + 1][1], z], Q0, Q0, Q0, typeof side === 'function' ? side(o) : side, [0, 0, o]);
        for (let i = 0; i < prof.length; i++) { const a = prof[i], b = prof[(i + 1) % prof.length]; let nx = b[1] - a[1], ny = -(b[0] - a[0]); const mx = (a[0] + b[0]) / 2 - cxm, my = (a[1] + b[1]) / 2 - cym; if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
          g.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], null, edge ? edge(i, nx, ny) || side : side, [nx, ny, 0]); } };
      const fx = L / 2, rx = -L / 2, tall = m === 'transporter' || m === 'wolf';
      // Karosserie unten: Stoßfänger-Rundung, abfallende Motorhaube
      extrude([[rx + 2, 11], [fx - 2, 11], [fx, 16], [fx - 1, lt - 6], [fx - L * 0.07, lt - (tall ? 1 : 2)], [rx + L * 0.05, lt], [rx, lt - 5], [rx, 15]], -hw, hw, col);
      // Kabine (Glas-Trapez): Frontscheibe, Dach, Heckscheibe
      const cx = L * co, clen = L * cl, cf = cx + clen / 2, cr = cx - clen / 2, rakeF = clen * rkF, rakeR = clen * rkR, cwh = W * cw / 2;
      extrude([[cr, lt], [cf, lt], [cf - rakeF, lt + ch], [cr + rakeR, lt + ch]], -cwh, cwh, glass, (i) => i === 2 ? roofC : null);
      g.box(cx - (rakeF - rakeR) / 2, 0, lt + ch - 0.5, clen - rakeF - rakeR + 2, W * cw + 1, 2.4, 0, m === 'wolf' ? '#4a5230' : roofC);                      // Dachhaut
      for (const s2 of [-1, 1]) { g.box(cx + (rakeR - rakeF) * 0.5, s2 * (cwh - 0.6), lt, 3.2, 1.6, ch, 0, col); // B-Säule
        g.box(cf - rakeF * 0.55, s2 * (cwh + 2.5), lt - 1, 3, 5, 3.5, 0, trim);                                                // Spiegel
        g.box(0, s2 * (hw + 0.3), lt - 9, L * 0.86, 0.8, 1.6, 0, trim);                                                         // Zierleiste
        g.box(L * 0.06, s2 * (hw + 0.4), lt - 4, 3, 0.8, 1, 0, chrome); g.box(-L * 0.12, s2 * (hw + 0.4), lt - 4, 3, 0.8, 1, 0, chrome); } // Türgriffe
      g.box(fx + 0.5, 0, 9, 4, W * 1.0, 8, 0, trim); g.box(rx - 0.5, 0, 9, 4, W * 1.0, 8, 0, trim);                              // Stoßstangen
      g.box(fx + 0.3, 0, 18, 2, W * 0.42, 6, 0, '#0e0e0e');                                                                        // Kühlergrill
      g.box(fx + 2.6, 0, 11, 0.6, 13, 4, 0, '#e8e8e0'); g.box(rx - 2.6, 0, 11, 0.6, 13, 4, 0, '#e8e8e0');                         // Nummernschilder
      if (m === 'polizei') { g.box(0, 0, lt - 12, L * 1.004, W - 2.6, 6, 0, '#1f4a9a', { top: false }); g.box(cx, 0, lt + ch + 1.6, 9, W * 0.62, 3, 0, '#e0e0e0'); gl.box(cx, W * 0.18, lt + ch + 2, 8, W * 0.2, 4, 0, '#2050ff'); gl.box(cx, -W * 0.18, lt + ch + 2, 8, W * 0.2, 4, 0, '#2050ff'); }
      if (m === 'wolf') { g.wheel(rx - 5, 26, 0, 11, 7, 14, dark, '#4a5230'); for (const s2 of [-1, 1]) { g.box(fx + 6, s2 * 14, 8, 3, 3, 22, 0, '#222'); g.box(fx + 6, 0, 26, 3, 34, 3, 0, '#222'); } g.box(fx + 6, 0, 16, 3, 34, 3, 0, '#222'); g.box(fx - L * 0.12, hw + 1, lt + 4, 3, 3, ch + 8, 0, '#1a1a14'); }
      if (m === 'mercedes') { g.box(fx + 0.8, 0, 13, 2.4, W * 0.36, 12, 0, chrome); g.box(fx - 4, 0, lt + 1, 2, 2, 4, 0, chrome); for (const s2 of [-1, 1]) g.box(-L * 0.05, s2 * (hw + 0.5), lt - 2, L * 0.8, 0.6, 1, 0, chrome); g.box(rx + 3, 0, lt + 1.5, 6, W * 0.8, 2, 0, mix(col, '#000000', 0.2)); }
      if (m === 'polo') { gl.box(fx - 0.3, W * 0.3, lt - 7, 2.4, 6, 6, 0, '#fff8d8'); gl.box(fx - 0.3, -W * 0.3, lt - 7, 2.4, 6, 6, 0, '#fff8d8'); }
      if (m === 'golf' && r() < 0.4) g.box(fx + 0.6, 0, 20, 2, W * 0.42, 1.2, 0, '#c62828');
      if (m === 'transporter') { for (const s2 of [-1, 1]) { g.box(-L * 0.12, s2 * (hw + 0.4), lt + ch * 0.45, L * 0.34, 0.6, 1.4, 0, trim); g.box(-L * 0.25, s2 * (hw + 0.3), lt + 4, 1, 0.6, ch - 6, 0, trim); } g.box(fx + 0.7, 0, 24, 1, 9, 9, 0, chrome); }
      // individuelle Extras: jedes Auto sieht anders aus
      if (!c.wreck && m !== 'polizei') { const ex = r();
        if (ex < 0.16 && m !== 'wolf') for (const s2 of [-1, 1]) { g.box(fx - L * 0.2, s2 * 5, lt + 0.2, L * 0.36, 3.5, 0.6, 0, '#f2f2ee'); g.box(cx, s2 * 5, lt + ch + 1.4, clen * 0.6, 3.5, 0.6, 0, '#f2f2ee'); }
        else if (ex < 0.28 && (m === 'golf' || m === 'polo' || m === 'mercedes')) { g.box(rx + 3, 0, lt + 4, 5, W * 0.9, 1.6, 0, mix(col, '#000000', 0.35)); for (const s2 of [-1, 1]) g.box(rx + 4, s2 * W * 0.35, lt + 1, 2, 2, 3, 0, '#222'); }
        else if (ex < 0.4 && m !== 'transporter') g.box(cx - 2, 0, lt + ch + 1.6, clen * 0.55, W * 0.45, 7, 0, r.pick(['#1a1a1a', '#e0e0e0', '#3a4a5a']));
        else if (ex < 0.52) for (const s2 of [-1, 1]) g.box(0, s2 * (hw + 0.5), lt - 14, L * 0.9, 0.6, 3, 0, r.pick(['#f2f2ee', '#c62828', '#1a1a1a', '#e8c21a']));
        else if (ex < 0.6 && m !== 'wolf') { g.box(fx + 5, 0, 14, 3, W * 0.8, 3, 0, '#222'); for (const s2 of [-1, 1]) g.box(fx + 5, s2 * W * 0.3, 10, 3, 3, 14, 0, '#222'); }
        if (r() < 0.25) g.box(fx - L * 0.15, 0, lt + 0.2, L * 0.12, W * 0.5, 0.4, 0, mix(col, '#000000', 0.4)); }
      if (m === 'kombi' || m === 'wolf') for (const s2 of [-1, 1]) g.box(cx - 4, s2 * (cwh - 3), lt + ch + 1.4, clen * 0.8, 1.4, 1.4, 0, chrome); // Dachreling
      for (const [x, s2] of [[L * 0.32, 1], [L * 0.32, -1], [-L * 0.32, 1], [-L * 0.32, -1]]) { if (c.wreck && r() < 0.25) continue; g.wheel(x, m === 'wolf' ? 12 : 10.5, s2 * (hw - 2), m === 'wolf' ? 12 : 10.5, m === 'wolf' ? 9 : 7, 14, dark, c.wreck ? '#4a3a2a' : rim); if (m === 'wolf') g.box(x, s2 * (hw + 0.5), 20, 30, 4, 4, 0, '#1a1a14'); g.box(x, s2 * (hw - 1.2), 17, 25, 1.6, 4, 0, trim); }
      gl.box(fx - 0.5, W * 0.32, lt - 8, 2.4, 9, 4.5, 0, c.wreck ? '#333' : '#fff2c0'); gl.box(fx - 0.5, -W * 0.32, lt - 8, 2.4, 9, 4.5, 0, c.wreck ? '#333' : '#fff2c0');
      gl.box(rx + 0.4, W * 0.34, lt - 9, 2.4, 9, 5, 0, '#a01414'); gl.box(rx + 0.4, -W * 0.34, lt - 9, 2.4, 9, 5, 0, '#a01414');
    }
    if (c.own && !c.wreck && m !== 'motorrad' && m !== 'boot' && typeof tune === 'function' && tune().armor > 0) { const av = tune().armor, hw = W / 2, pc = '#4a4d50';
      g.box(L / 2 + 5, 0, 8, 5, W * 1.04, 18 + av * 4, 0, '#2b2d2f'); for (let k = -2; k <= 2; k++) g.box(L / 2 + 8, k * W * 0.18, 10, 4, 3, 14 + av * 4, 0, '#1e1f20');
      if (av >= 2) for (const s2 of [-1, 1]) g.box(0, s2 * (hw + 1.2), 12, L * 0.7, 1.6, 16, 0, pc); if (av >= 3) { for (const s2 of [-1, 1]) for (let k = 0; k < 4; k++) g.box(-L * 0.25 + k * L * 0.14, s2 * (hw + 2.2), 14, 6, 1.2, 12, 0, '#9e9e9e'); g.box(-L / 2 - 4, 0, 8, 4, W, 14, 0, '#2b2d2f'); } }
    const grp = new THREE.Group(); const bm = g.mesh(VCM); grp.add(bm); const lm = gl.mesh(LIGHTOFF, false); grp.add(lm); grp.userData = { lm, dispose: () => { bm.geometry.dispose(); lm.geometry.dispose(); } };
    if (c.wreck) { grp.userData.tilt = [r.range(-0.05, 0.05), r.range(-0.04, 0.04)]; }
    return grp;
  }

  // ---------- Effekte (je Szene) ----------
  function mkFX(sc) {
    const fx = {};
    fx.pl = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial(), 700); fx.pb = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial(), 400);
    fx.ps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.32, depthWrite: false }), 200);
    fx.dec = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 400);
    for (const k of ['pl', 'pb', 'ps', 'dec']) { const m = fx[k]; m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); sc.add(m); }
    fx.dec.receiveShadow = true;
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 6), 3)); fx.tr = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: '#ffe7a0', transparent: true, opacity: 0.9 })); fx.tr.frustumCulled = false; sc.add(fx.tr);
    fx.ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8c21a', transparent: true, opacity: 0, depthWrite: false })); fx.ring.position.y = 4; sc.add(fx.ring);
    fx.mz = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.star, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: '#ffd080' })); fx.mz.visible = false; sc.add(fx.mz);
    fx.decSig = null; fx.dyn = new THREE.Group(); sc.add(fx.dyn);
    return fx;
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();
  function setInst(m, i, x, y, z, sx, sy, sz, ry, col) { _p.set(x, y, z); _e.set(0, ry, 0); _q.setFromEuler(_e); _s.set(sx, sy, sz); _m.compose(_p, _q, _s); m.setMatrixAt(i, _m); m.setColorAt(i, _c.set(col)); }
  function updateFX(fx, decals, t) {
    let a = 0, b = 0, s = 0;
    for (const p of G.parts) {
      if (p.t === 'blood' && a < 700) setInst(fx.pl, a++, p.x, Math.max(1, 34 * p.life / 0.6), p.y, p.r * 1.6, p.r * 1.6, p.r * 1.6, 0, p.col);
      else if (p.t === 'shell' && a < 700) setInst(fx.pl, a++, p.x, 1.5, p.y, 4, 1.6, 1.6, -p.rot, p.col);
      else if (p.t === 'spark' && b < 400) setInst(fx.pb, b++, p.x, 36, p.y, 2, 2, 2, 0, '#ffd27a');
      else if (p.t === 'ember' && b < 400) setInst(fx.pb, b++, p.x, 44 + (1.2 - p.life) * 90, p.y, 2.4, 2.4, 2.4, 0, p.life > 0.6 ? '#ffb040' : '#ff6a20');
      else if (p.t === 'fsmoke' && s < 200) { const r = (p.r + (2.4 - p.life) * 9) * 1.3; setInst(fx.ps, s++, p.x, (p.z || 0) + 48 + (2.4 - p.life) * 55, p.y, r, r, r, 0, p.life > 1.6 ? '#b4b4b4' : '#d6d6d6'); }
      else if (p.t === 'mud' && s < 200) { const r = p.r * 1.3; setInst(fx.ps, s++, p.x, 6 + (0.8 - p.life) * 30 - (0.8 - p.life) ** 2 * 50, p.y, r, r, r, 0, '#3e2f1e'); }
      else if ((p.t === 'smoke' || p.t === 'dust') && s < 200) { const r = (p.r + (1 - p.life) * 14) * 1.3; setInst(fx.ps, s++, p.x, p.t === 'smoke' ? 38 + (0.8 - p.life) * 40 : 8 + (0.8 - p.life) * 16, p.y, r, r, r, 0, p.t === 'smoke' ? '#c8c8c8' : '#8a7e68'); }
    }
    fx.pl.count = a; fx.pb.count = b; fx.ps.count = s;
    for (const k of ['pl', 'pb', 'ps']) { fx[k].instanceMatrix.needsUpdate = true; if (fx[k].instanceColor) fx[k].instanceColor.needsUpdate = true; }
    const sig = (decals.sig || decals.length) + ':' + (decals.length ? decals[decals.length - 1].s : 0);
    if (sig !== fx.decSig) { fx.decSig = sig; let n = 0; for (const d of decals) { if (n >= 400) break; setInst(fx.dec, n++, d.x, 0.7 + n * 0.001, d.y, d.sx || (d.t === 'pool' ? d.r * 1.4 : d.r * 1.2), 1, d.sz || (d.t === 'pool' ? d.r : d.r * 1.2), d.a, d.col); } fx.dec.count = n; fx.dec.instanceMatrix.needsUpdate = true; if (fx.dec.instanceColor) fx.dec.instanceColor.needsUpdate = true; }
    const ta = fx.tr.geometry.attributes.position; let n = 0; for (const tr of G.tracers) { if (n >= 64) break; ta.setXYZ(n * 2, tr.x0, tr.h0 ?? 38, tr.y0); ta.setXYZ(n * 2 + 1, tr.x1, tr.h1 ?? 38, tr.y1); n++; } fx.tr.geometry.setDrawRange(0, n * 2); ta.needsUpdate = true;
    const nr = G.noiseRing; if (nr && nr.r > 500) { fx.ring.visible = true; const rr = nr.r * (1 - nr.t / 0.6 * 0.5); fx.ring.position.x = nr.x; fx.ring.position.z = nr.y; fx.ring.scale.set(rr, 1, rr); fx.ring.material.opacity = nr.t * 0.45; } else fx.ring.visible = false;
    if (P.flash > 0 && !P.car && !G.fp) { const rifle = P.weapon && !isPistol(P.weapon.id); const l = rifle ? 52 : 34; fx.mz.visible = true; fx.mz.position.set(P.x + Math.cos(P.a) * l, 37, P.y + Math.sin(P.a) * l); const sc = 26 + Math.random() * 16; fx.mz.scale.set(sc, sc, 1); fx.mz.material.rotation = Math.random() * 3; } else fx.mz.visible = false;
  }

  // ---------- Dynamische Objekte ----------
  const MAPS = { z: new Map(), c: new Map(), car: new Map(), it: new Map(), rp: new Map(), farm: new Map(), q: new Map() };
  function cropMesh() { const g = new THREE.Group(); const plants = []; const mGrow = lam('#5a8a3a'); const mRot = lam('#5a4a2a'); const mRipe = { kartoffel: lam('#7a9a3a'), karotte: lam('#e8701a'), kohl: lam('#9ac070'), tomate: lam('#d32f2f') }; const mLeaf = lam('#4a7a2a');
    for (let r = -1; r <= 1; r++) for (let i = 0; i < 5; i++) { const s = new THREE.Group(); const leaf = new THREE.Mesh(BOX, mLeaf); leaf.scale.set(8, 10, 8); leaf.position.y = 5; s.add(leaf); const p = new THREE.Mesh(BOX, mGrow); p.scale.set(6, 6, 6); p.position.y = 11; s.add(p); s.position.set(-38 + i * 19, 0, r * 18); g.add(s); plants.push({ s, p }); }
    g.userData = { plants, mGrow, mRot, mRipe }; return g; }
  function henMesh() { const g = new THREE.Group(); const hens = []; for (let i = 0; i < 4; i++) { const h = new THREE.Group(); const b = new THREE.Mesh(BOX, lam(i % 2 ? '#f4ecd8' : '#a0522d')); b.scale.set(12, 9, 8); b.position.y = 7; h.add(b); const hd = new THREE.Mesh(BOX, lam('#f4ecd8')); hd.scale.set(5, 5, 5); hd.position.set(7, 10, 0); h.add(hd); const cm = new THREE.Mesh(BOX, lam('#d32f2f')); cm.scale.set(2, 3, 1.5); cm.position.set(7, 13.5, 0); h.add(cm); g.add(h); hens.push(h); } g.userData = { hens }; return g; }
  function trailerMesh() { const g = new THREE.Group(); const bx = (w, h, d, col, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(BOX, lam(col)); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); g.add(m); return m; };
    bx(110, 6, 60, '#37474f', -6, 16); bx(110, 30, 4, '#607d8b', -6, 22, 28); bx(110, 30, 4, '#607d8b', -6, 22, -28); bx(4, 30, 60, '#607d8b', -60, 22); bx(4, 30, 60, '#607d8b', 48, 22); bx(100, 4, 56, '#455a64', -6, 52); bx(26, 4, 4, '#263238', 62, 14);
    for (const z of [-32, 32]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 8, 14).rotateX(Math.PI / 2), lam('#1a1a1a')); w.position.set(-6, 12, z); g.add(w); }
    const l = new THREE.Mesh(BOX, lam('#a01414')); l.scale.set(2, 4, 50); l.position.set(-61, 30, 0); g.add(l); return g; }
  // Missionsobjekte (Funkturm, Generator, Waffenkammer, Schiff, Wrack, Strommast, Zelt, Steg, Scheune)
  function questMesh(k) { const g = new THREE.Group(); const bx = (w, h, d, col, x = 0, y = 0, z = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(BOX, lam(col)); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.rotation.z = rz; g.add(m); return m; };
    switch (k) {
      case 'tower': for (const [x, z] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) bx(5, 420, 5, '#8a8a8a', x * 0.6, 0, z * 0.6); for (let h = 40; h < 420; h += 70) { bx(40, 3, 3, '#9a9a9a', 0, h, -18); bx(40, 3, 3, '#9a9a9a', 0, h, 18); bx(3, 3, 40, '#9a9a9a', -18, h, 0); bx(3, 3, 40, '#9a9a9a', 18, h, 0); } bx(10, 30, 10, '#c62828', 0, 420); bx(26, 40, 8, '#dcdcdc', 0, 330, 14); bx(60, 50, 40, '#5a5a52', 60, 0, 40); break;
      case 'gen': bx(70, 50, 40, '#c9a227'); bx(74, 6, 44, '#3a3a3a', 0, 50); bx(20, 20, 3, '#2a2a2a', 20, 18, 21); bx(6, 30, 6, '#3a3a3a', -25, 56); for (const z of [-24, 24]) bx(80, 4, 6, '#3a3a3a', 0, 0, z); break;
      case 'armory': bx(140, 80, 90, '#4b5320'); bx(146, 8, 96, '#3a3f22', 0, 80); bx(40, 60, 4, '#5a5a5a', 0, 0, 46); bx(10, 10, 6, '#c9a227', 14, 30, 48); bx(26, 12, 2, '#eeeeee', 0, 66, 47); break;
      case 'ship': bx(220, 40, 70, '#eeeeee', 0, 0, 0, 0, 0.05); bx(200, 8, 64, '#8d6e4a', 0, 40); bx(60, 40, 50, '#dddddd', -40, 48); bx(50, 8, 30, '#1e3a5a', -40, 70, 0); bx(4, 90, 4, '#9a9a9a', 40, 48); bx(30, 10, 72, '#b71c1c', 100, 0); break;
      case 'wreck': bx(160, 50, 60, '#3d4a2e', 0, 0, 0, 0.3, 0.12); bx(90, 18, 18, '#3d4a2e', -110, 18, -30, 0.5); bx(14, 40, 4, '#2a2a2a', -150, 18, -50, 0.5); bx(260, 4, 10, '#222222', 0, 54, 0, 1.1); bx(220, 4, 10, '#222222', 20, 2, 60, 2.2); bx(50, 30, 50, '#1a1a1a', 30, 0, 50); break;
      case 'mast': bx(10, 300, 10, '#7a6a5a', 0, 0, 0, 0, 1.2); bx(80, 6, 6, '#5a5a5a', -140, 70, 0, 0, 1.2); bx(10, 60, 10, '#7a6a5a'); for (const z of [-40, 0, 40]) bx(4, 4, 4, '#dddddd', -250, 30, z); break;
      case 'tent': { const t = new THREE.Mesh(new THREE.ConeGeometry(70, 80, 4), lam('#556b2f')); t.position.y = 40; t.rotation.y = Math.PI / 4; g.add(t); bx(40, 6, 40, '#2a2a2a', 110, 0, 20); bx(30, 4, 6, '#6a4a2a', 110, 6, 20, 0.6); bx(30, 20, 20, '#7a5a3a', -90, 0, 40); break; }
      case 'bridge': for (let i = 0; i < 9; i++) bx(30, 4, 120, i % 3 === 1 ? '#3a2a1a' : '#8d6e4a', i * 34 - 136, i % 3 === 1 ? -6 : 8, 0, 0, i % 3 === 1 ? 0.3 : 0); for (const z of [-60, 60]) { bx(8, 40, 8, '#6a4a2a', -150, 0, z); bx(8, 40, 8, '#6a4a2a', 150, 0, z); } break;
      case 'barn': bx(180, 90, 120, '#8b2f22'); { const r = new THREE.Mesh(new THREE.ConeGeometry(120, 60, 4), lam('#4a3a2a')); r.position.y = 120; r.rotation.y = Math.PI / 4; r.scale.z = 0.7; g.add(r); } bx(60, 70, 4, '#5a2a1a', 0, 0, 61); for (let i = 0; i < 6; i++) bx(6, 40, 6, '#8d6e4a', 130 + i * 30, 0, 90); bx(150, 4, 4, '#8d6e4a', 205, 30, 90); break;
      case 'altar': bx(90, 40, 50, '#5a554c'); bx(96, 6, 56, '#4a453c', 0, 40); bx(70, 2, 40, '#6b0f0f', 0, 46); for (const x of [-36, 36]) { bx(6, 24, 6, '#e8e0cc', x, 46); bx(4, 6, 4, '#ffb74d', x, 70); } bx(16, 14, 16, '#e8e0cc', 0, 48); bx(4, 4, 16.4, '#1a1a1a', 4, 54); break;
      case 'grave': bx(44, 6, 70, '#5a4632'); bx(40, 4, 60, '#4a3a28', 0, 6); bx(5, 46, 5, '#6d4c2f', 0, 0, -32); bx(26, 5, 5, '#6d4c2f', 0, 30, -32); bx(24, 4, 10, '#3a3a3a', 0, 10, 4, 0.3); bx(10, 3, 10, '#c9a227', 10, 10, -14); for (let i = 0; i < 5; i++) bx(4, 4, 4, ['#c62828', '#fdd835', '#ffffff'][i % 3], -14 + i * 6, 10, 26); break;
      case 'c_post': bx(26, 16, 20, '#8d6e4a'); bx(3, 34, 3, '#555', 0, 16); for (let i = 0; i < 3; i++) bx(12, 8, 1, ['#4fc3f7', '#ffb74d', '#81c784'][i], (i - 1) * 6, 34 + i * 3, 2, 0, (i - 1) * 0.2); break;
      case 'c_zwerg': bx(16, 4, 16, '#6d6d6d'); bx(12, 12, 10, '#1565c0', 0, 4); bx(10, 9, 9, '#f1cfb0', 0, 16); bx(11, 6, 3, '#eeeeee', 0, 13, 4); { const h = new THREE.Mesh(new THREE.ConeGeometry(6, 14, 6), lam('#d32f2f')); h.position.y = 31; g.add(h); } break;
      case 'lok': case 'lokw': { const w = k === 'lokw'; const body = w ? '#5a4a3a' : '#b71c1c'; bx(150, 14, 46, '#222', 0, 6); for (const x of [-55, -20, 20, 55]) for (const z of [-22, 22]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 5, 12), lam('#1a1a1a')); wh.rotation.x = Math.PI / 2; wh.position.set(x, 11, z); g.add(wh); }
        bx(100, 46, 44, body, -15, 20); bx(46, 66, 48, body, 52, 20); bx(48, 4, 50, '#333', 52, 86); bx(2, 20, 30, '#9ad0e8', 76, 56); for (const z of [-25, 25]) bx(30, 18, 1, '#9ad0e8', 52, 56, z); bx(6, 22, 6, '#333', -40, 66); bx(150, 3, 46, w ? '#4a3a2a' : '#f9d71c', 0, 42); bx(4, 8, 30, '#ddd', 77, 30); if (w) for (let i = 0; i < 6; i++) bx(8, 4, 8, '#6a3a1a', -50 + i * 18, 66 + (i % 2) * 2, (i % 3 - 1) * 10); break; }
      case 'wagen': { bx(110, 12, 44, '#222', 0, 6); for (const x of [-38, 38]) for (const z of [-22, 22]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 5, 12), lam('#1a1a1a')); wh.rotation.x = Math.PI / 2; wh.position.set(x, 10, z); g.add(wh); } bx(112, 54, 46, '#5a6a4a', 0, 18); bx(114, 4, 48, '#3a4a2a', 0, 72); for (let i = 0; i < 4; i++) for (const z of [-23.5, 23.5]) bx(16, 14, 1, '#2a3440', -36 + i * 24, 46, z); break; }
      case 'wst': case 'wstw': { const w = k === 'wstw'; bx(4, 110, 4, '#8a8a8a', 0, 0); bx(26, 2, 2, '#aaa', 0, 104); for (const s2 of [-1, 1]) { bx(6, 6, 6, w ? '#555' : '#e0e0e0', s2 * 13, 100); } bx(18, 22, 14, w ? '#6a6a60' : '#eceff1', 8, 20); bx(1, 6, 10, w ? '#333' : '#4caf50', 17.2, 34); const vane = bx(2, 2, 20, '#bbb', 0, 112); vane.rotation.y = 0.6; bx(28, 2, 28, '#5a5a50', 0, 0); break; }
      case 'snd': case 'sndw': { const w = k === 'sndw'; for (const [x, z] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) { const l = bx(3, 330, 3, '#9a9a9a', x * (1 - 0), 0, z); l.rotation.z = x > 0 ? -0.045 : 0.045; l.rotation.x = z > 0 ? 0.045 : -0.045; } for (let h = 40; h < 320; h += 60) { bx(30 - h / 14, 2, 2, '#aaa', 0, h, 15 - h / 28); bx(30 - h / 14, 2, 2, '#aaa', 0, h, -15 + h / 28); } bx(8, 10, 8, w ? '#555' : '#e53935', 0, 330, 0); bx(40, 40, 30, '#7a7a70', 40, 0, 30); bx(1, 8, 12, w ? '#333' : '#4caf50', 60.2, 26, 30); for (const r of [0, 1.6]) { const d2 = bx(20, 20, 3, '#ddd', 0, 250); d2.rotation.y = r; } break; }
      case 'drop': { bx(46, 34, 46, '#4b5320', 0, 0); bx(48, 4, 48, '#3a4018', 0, 30); bx(6, 35, 48, '#3a4018', 0, 0); bx(30, 8, 1, '#e8c21a', 0, 14, 23.6); const ch = new THREE.Mesh(new THREE.ConeGeometry(50, 30, 8, 1, true), new THREE.MeshPhongMaterial({ color: '#e0e0d0', side: THREE.DoubleSide })); ch.position.set(70, 12, 0); ch.rotation.z = 1.4; g.add(ch); break; }
      case 'grab': { bx(40, 6, 22, '#4a3a2a', 0, 0); bx(4, 44, 4, '#5a4030', -14, 0); bx(4, 4, 22, '#5a4030', -14, 30); bx(10, 6, 8, '#c62828', 4, 5); break; }
      case 'hatch': { bx(36, 2, 36, '#3a3d40', 0, 0); bx(30, 3, 30, '#5a5f62', 0, 1); for (let i = 0; i < 4; i++) bx(26, 1, 2, '#2a2d30', 0, 3.4, -10 + i * 7); bx(6, 2, 4, '#e8c21a', 12, 4); break; }
      case 'note': { const st = new THREE.Mesh(BOX, lam('#6a4a2a')); st.scale.set(2.4, 34, 2.4); st.position.y = 17; g.add(st); const pa = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: '#efe6c8' })); pa.scale.set(1, 13, 10); pa.position.set(1.6, 28, 0); pa.rotation.x = 0.08; g.add(pa); const pin = new THREE.Mesh(BOX, lam('#c0392b')); pin.scale.set(1.6, 1.6, 1.6); pin.position.set(2.3, 33.5, 0); g.add(pin); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: '#3a3a6a' })); l.scale.set(0.3, 0.6, 7 - (i % 2) * 2); l.position.set(2.15, 31 - i * 2.4, 0); g.add(l); } break; }
      case 'rbarrel': { const c = new THREE.Mesh(new THREE.CylinderGeometry(14, 13, 40, 14), lam('#2e5a3a')); c.position.y = 20; g.add(c); bx(30, 2, 30, '#1f3a28', 0, 40); bx(4, 4, 4, '#888', 10, 30, 12); const w = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 1, 14), lam('#3a6a8a')); w.position.y = 37; g.add(w); g.userData.water = w; break; }
      case 'cache': bx(34, 4, 28, '#4a3a28'); bx(30, 3, 24, '#3a2e1e', 0, 4); bx(6, 30, 2, '#6d4c2f', 20, 0, -16); bx(18, 4, 2, '#d8d8d8', 20, 22, -15); break;
      default: if (typeof SEC !== 'undefined') SEC.mesh(k, bx, g, lam); break;
      case 'c_platte': bx(26, 16, 20, '#8d6e4a'); bx(22, 22, 2, '#212121', 0, 16, 0, 0, 0.1); bx(8, 8, 2.4, '#c62828', 0, 23, 0, 0, 0.1); break;
    }
    return g; }
  function touch(map, obj, make, parent) { let m = map.get(obj); if (!m) { m = make(obj); if (!m) return null; map.set(obj, m); } if (m.parent !== parent) parent.add(m); m.userData.f = frameId; return m; }
  function sweep(map) { for (const [o, m] of map) if (m.userData.f !== frameId) { if (m.parent) m.parent.remove(m); if (m.userData.dispose) m.userData.dispose(); map.delete(o); } }
  const ITEMPL = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function itemMat(id) { const k = 'item:' + id; if (MC[k]) return MC[k]; const t = new THREE.CanvasTexture(ICON.get(id, 128)); t.anisotropy = ANISO; return MC[k] = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.35 }); }
  function itemMesh(g) { const grp = new THREE.Group(); const d = ITEMS[g.item.id]; const s = d.cat === 'weapon' ? 52 : 30; const m = new THREE.Mesh(ITEMPL, itemMat(g.item.id)); m.scale.set(s, 1, s); m.position.y = 1.3; m.rotation.y = -g.a; grp.add(m); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.star, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); gl.position.set(6, 10, -4); gl.scale.set(16, 16, 1); grp.add(gl); grp.userData = { gl, ph: Math.random() * 6, dispose: () => gl.material.dispose() }; grp.position.set(g.x, 0, g.y); return grp; }
  function corpseMesh(c) { const look = c.look || (c.look = lookFor(c.kind === 'zombie' ? 'civ' : c.kind, RNG(c.seed || 1))); const h = hum(look, { zombie: c.kind === 'zombie', scale: c.scale || 1 }); const u = h.userData; if (c.kind === 'soldier') setWeapon(u, 'g36'); else if (c.kind === 'police') setWeapon(u, 'p99'); else if (c.kind === 'hunter') setWeapon(u, 'k98'); poseDead(u, c.seed || (c.x * 3 + c.y), c.fresh ? 0 : 1); h.position.set(c.x, 0, c.y); h.rotation.y = -c.a; const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.dot, depthWrite: false, transparent: true })); dot.scale.set(14, 14, 1); dot.position.set(0, 26, 0); h.add(dot); u.dot = dot; u.dispose = () => dot.material.dispose(); return h; }

  // ---------- Innenraum ----------
  let curI = null, curFp = null, curRev = -1, IG = null, IT = null; const IFX = { hl: [] };
  const FH = { radio: 28, terminal: 26, bed: 18, nightstand: 22, wardrobe: 64, sofa: 24, table: 24, tv: 30, kitchen: 30, stove: 30, sink: 30, fridge: 60, toilet: 14, bathcab: 40, tub: 18, desk: 24, shelf: 56, cooler: 58, register: 30, locker: 60, gunsafe: 60, crate: 26, pew: 16, altar: 30, plant: 34, hbed: 20, medcab: 52, armory: 24, workbench: 30, carlift: 5, counter: 34, oven: 40, trader: 34, cot: 12, stash: 26, pallet: 12, train: 70, turbine: 64, switch: 40, koffer: 18, planef: 50 };
  const FC = { radio: '#3e4424', terminal: '#4a3a26', bed: '#5a4a3a', wardrobe: '#6b4a2c', sofa: '#4a3a3a', table: '#6a4a2a', tv: '#1a1a1a', kitchen: '#8a6a4a', stove: '#cfcfcf', sink: '#d8d8d8', fridge: '#e0e0e0', toilet: '#e8e8e8', tub: '#e8e8e8', desk: '#6a5038', shelf: '#7a7a7a', cooler: '#c8d0d8', register: '#555555', locker: '#5a6a7a', gunsafe: '#3a3a3a', crate: '#7a6040', pew: '#5a3a20', altar: '#8a7a6a', plant: '#3a5a2a', hbed: '#c8ccd0', medcab: '#d8d8d8', armory: '#4b5320', workbench: '#6a5a4a', counter: '#8a8a8a', oven: '#6a6a6a', trader: '#5a4a32', cot: '#4b5320', stash: '#6a5a3a', pallet: '#9a7a50', train: '#b0bec5', turbine: '#5d6d7e', switch: '#37474f', koffer: '#6a1b9a', planef: '#eceff1' };
  const HLM = new THREE.LineBasicMaterial({ color: '#e8c21a', transparent: true, opacity: 0.6 });
  function buildInterior(I) {
    if (IG) { iscene.remove(IG); disposeGroup(IG); IT && IT.dispose(); }
    IG = new THREE.Group(); IFX.hl = []; curI = I; curFp = G.fp; if (!I.doors) DET.prep(I); curRev = I.rev; const W = I.W * T, H = I.H * T;
    if (!I.cv) I.cv = renderInteriorBase(I); IT = new THREE.CanvasTexture(I.cv); IT.anisotropy = ANISO; IT._cv = I.cv;
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial(Object.assign({ map: IT }, PH))); fm.position.set(W / 2, 0, H / 2); fm.receiveShadow = true; IG.add(fm);
    const wallc = I.wallc || { house: '#d8cfc0', apartment: '#d0c8b8', bunker: '#7d7a72', church: '#cfc4b0', military: '#8a8a72', industrial: '#9a9a94', garage: '#9a9a94' }[I.b.kind] || '#d6d6cc';
    const g = new GB(), top = new GB(); const WH = G.fp ? 90 : 64; const win = new Set(I.windows.map(([x, y]) => x + ',' + y));
    const isW = (x, y) => x >= 0 && y >= 0 && x < I.W && y < I.H && I.grid[y][x] === 1;
    for (let y = 0; y < I.H; y++) for (let x = 0; x < I.W; x++) { if (I.grid[y][x] !== 1) continue; const wcell = win.has(x + ',' + y); const x0 = x * T, z0 = y * T, x1 = x0 + T, z1 = z0 + T; const col = mix(wallc, '#000000', hash2(x, y, 5) * 0.08);
      const segs = wcell ? [[0, 22], [WH - 6, WH]] : [[0, WH]];
      for (const [h0, h1] of segs) { if (!isW(x, y - 1) || wcell) g.quad([x0, h0, z0], [x1, h0, z0], [x1, h1, z0], [x0, h1, z0], null, col, [0, 0, -1]); if (!isW(x, y + 1) || wcell) g.quad([x0, h0, z1], [x1, h0, z1], [x1, h1, z1], [x0, h1, z1], null, col, [0, 0, 1]); if (!isW(x - 1, y) || wcell) g.quad([x0, h0, z0], [x0, h0, z1], [x0, h1, z1], [x0, h1, z0], null, col, [-1, 0, 0]); if (!isW(x + 1, y) || wcell) g.quad([x1, h0, z0], [x1, h0, z1], [x1, h1, z1], [x1, h1, z0], null, col, [1, 0, 0]); top.quad([x0, h1, z0], [x1, h1, z0], [x1, h1, z1], [x0, h1, z1], null, '#1e1c19', UP); }
      const wi = wcell ? I.windows.findIndex(w => w[0] === x && w[1] === y) : -1; const ws = wi >= 0 && I.wst ? I.wst[wi] : 0;
      if (wcell) { const hz = y === 0 || y === I.H - 1;
        if (ws === 2) for (const k of [0, 1, 2, 3]) g.box(x0 + T / 2 + (hz ? 0 : (x === 0 ? 4 : -4)), z0 + T / 2 + (hz ? (y === 0 ? 4 : -4) : 0), 23 + k * (WH - 30) / 4, hz ? T + 6 : 3, hz ? 3 : T + 6, (WH - 30) / 4 - 2, 0, ['#7d5e3a', '#8d6e4a', '#9d7e5a', '#86673f'][k]);
        if (ws !== 2 && I.cur) { const cz = hz ? (y === 0 ? z0 + T - 3 : z0 + 3) : z0 + T / 2, cx = hz ? x0 + T / 2 : (x === 0 ? x0 + T - 3 : x0 + 3); g.box(cx, cz, 22, hz ? T : 1.5, hz ? 1.5 : T, WH - 28, 0, '#6a3a3a'); }
        if (ws === 1) { g.box(x0 + 4, z0 + T / 2, 22, hz ? 6 : 2, hz ? 2 : 6, 12, 0, '#a8c8d8'); }
      }
      if (wcell && ws === 0) { const hz = y === 0 || y === I.H - 1; const gm = new THREE.Mesh(new THREE.PlaneGeometry(T, WH - 28), new THREE.MeshLambertMaterial({ color: '#9cc0d8', transparent: true, opacity: 0.3, emissive: '#203040', depthWrite: false, side: THREE.DoubleSide })); gm.position.set(x0 + T / 2, 22 + (WH - 28) / 2, z0 + T / 2); if (!hz) gm.rotation.y = Math.PI / 2; IG.add(gm); }
    }
    if (G.fp) { const cm = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial(Object.assign({ color: I.b.kind === 'bunker' ? '#4a4842' : '#5e5a52' }, PH))); cm.position.set(W / 2, WH, H / 2); IG.add(cm); }
    // Tür
    { const x0 = I.doorX * T, z0 = (I.H - 1) * T; g.box(x0 + 2, z0 + T / 2, 0, 4, T, WH, 0, '#5a4030'); g.box(x0 + T - 2, z0 + T / 2, 0, 4, T, WH, 0, '#5a4030'); g.box(x0 + T / 2, z0 + T / 2, 0.2, T - 4, T, 0.6, 0, '#3a2a1a'); }
    // Zimmertüren (Etappe 4) + Lichtschalter
    if (!I.doors) DET.prep(I);
    for (const d of I.doors) { const b = DET.dbox(d); const hz = d.v === 0; const L = 2 * T - 4, col = '#6b4a2c';
      if (d.broken) { g.box(b.x - 8, b.y + 6, 0, hz ? 26 : 4, hz ? 4 : 26, 3, 0.4, '#5a3a20'); g.box(b.x + 10, b.y - 4, 0, hz ? 20 : 4, hz ? 4 : 20, 3, -0.7, '#5a3a20'); continue; }
      if (!d.open) { g.box(b.x, b.y, 0, hz ? L : 4, hz ? 4 : L, WH - 8, 0, d.locked ? '#523720' : col); g.box(b.x + (hz ? L / 2 - 8 : 3), b.y + (hz ? 3 : L / 2 - 8), 34, 2, 2, 2, 0, '#c9a227'); }
      else { const hx = hz ? d.x * T + 3 : b.x, hy = hz ? b.y : d.y * T + 3; g.box(hz ? hx : hx + L / 2 - 2, hz ? hy + L / 2 - 2 : hy, 0, hz ? 4 : L, hz ? L : 4, WH - 8, 0, col); } }
    if (!I.safe && !['bunker', 'ebunker'].includes(I.b.kind)) { const [sx, sy] = DET.swPos(I); g.box(sx, (I.H - 1) * T - 1, 38, 6, 2, 9, 0, I.lit ? '#f5f0c0' : '#d8d4c8'); }
    // Möbel
    const ft = new GB(), fs = new GB();
    for (const f of I.furn) { const h = FH[f.type] || 28; const x0 = f.x * T + 2, z0 = f.y * T + 2, x1 = (f.x + f.w) * T - 2, z1 = (f.y + f.h) * T - 2; const uv = (x, z) => [x / W, 1 - z / H]; const c = FC[f.type] || '#6b5a48';
      ft.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [uv(x0, z0), uv(x1, z0), uv(x1, z1), uv(x0, z1)], '#ffffff', UP);
      fs.box((x0 + x1) / 2, (z0 + z1) / 2, 0, x1 - x0, z1 - z0, h, 0, c, { top: false, sides: [shade(c, -0.15), c, shade(c, 0.05), c] });
      if (f.loot && f.type !== 'stash') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(x1 - x0 + 2, h + 2, z1 - z0 + 2)), HLM); e.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); IG.add(e); IFX.hl.push([f, e]); } }
    for (const [gb, mat] of [[g, VCM], [top, VCM], [fs, VCM], [ft, new THREE.MeshPhongMaterial(Object.assign({ map: IT }, PH))]]) { const m = gb.mesh(mat); if (m) IG.add(m); }
    for (const f of I.furn) if (f.type === 'radio') { // Funkgerät mit Antenne und Lämpchen
      const grp = new THREE.Group(); grp.position.set((f.x + f.w / 2) * T, FH.radio, (f.y + f.h / 2) * T); IG.add(grp);
      const bx = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(BOX, lam(col)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; grp.add(m); return m; };
      bx(20, 10, 9, '#3a3f2a', -18, 5, 0); bx(16, 4, 0.6, '#1a1a1a', -18, 7, 4.6); bx(0.8, 34, 0.8, '#222', -26, 17, -2); bx(7, 2, 5, '#2a2a2a', 14, 1, 3); bx(3, 3, 3, '#e8c21a', -24, 3, 4.8);
      const pl = new THREE.PointLight('#ffb040', 0.5, 120, 2); pl.position.set(-18, 12, 14); grp.add(pl); }
    for (const f of I.furn) if (f.type === 'terminal') { // Computer mit leuchtendem Bildschirm
      const cx = (f.x + f.w / 2) * T, cz = (f.y + f.h / 2) * T, y0 = FH.terminal; const grp = new THREE.Group(); grp.position.set(cx, y0, cz); IG.add(grp);
      const box = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(BOX, lam(col)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; grp.add(m); return m; };
      box(6, 1.2, 5, '#222', 0, 0.6, -2); box(2, 6, 2, '#222', 0, 3.5, -3); box(24, 15, 2.4, '#1c1c1c', 0, 13, -3.4); box(20, 1, 7, '#2a2a2a', 0, 0.5, 6); box(3, 1.2, 4, '#333', 13, 0.6, 6);
      if (!MC.termTex) MC.termTex = new THREE.CanvasTexture(ctexCanvas(256, 160, (g2, w, h) => { g2.fillStyle = '#031a08'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#3aff7a'; g2.font = 'bold 22px monospace'; g2.fillText('FALLOUT EMPIRE OS', 12, 32); g2.font = '16px monospace'; ['> RANGLISTE', '> AUFTRÄGE', '> SPEICHERN', '> HAUPTMENÜ', '_'].forEach((t, i) => g2.fillText(t, 16, 62 + i * 22)); for (let y = 0; y < h; y += 3) { g2.fillStyle = 'rgba(0,0,0,0.25)'; g2.fillRect(0, y, w, 1); } }));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(21.5, 12.5), new THREE.MeshBasicMaterial({ map: MC.termTex })); scr.position.set(0, 13, -2.1); grp.add(scr);
      const pl = new THREE.PointLight('#3aff7a', 0.6, 140, 2); pl.position.set(0, 14, 10); grp.add(pl);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry((f.w) * T - 2, y0 + 2, f.h * T - 2)), HLM); e.position.set(cx, y0 / 2, cz); IG.add(e); IFX.hl.push([f, e]);
      }
    // Lichtquellen
    const wl = I.windows.slice().sort((a, b) => hash2(a[0], a[1]) - hash2(b[0], b[1])); iwin.forEach((l, i) => { const w = wl[i]; if (w) { const [x, y] = w; l.position.set((x + 0.5) * T + (x === 0 ? 40 : x === I.W - 1 ? -40 : 0), 50, (y + 0.5) * T + (y === 0 ? 40 : y === I.H - 1 ? -40 : 0)); l.userData.on = 1; } else l.userData.on = 0; });
    ilamp.forEach((l, i) => l.position.set(W * (0.3 + i * 0.4), G.fp ? 80 : 90, H * 0.45));
    idir.position.set(W * 0.7, 700, H + 300); idir.target.position.set(W / 2, 0, H / 2); const sc = idir.shadow.camera; const ext = Math.max(W, H); sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 10; sc.far = 2000; sc.updateProjectionMatrix();
    if (I.safe) { const k = hum({ skin: '#c99a74', shirt: '#5a4a2a', pants: '#3a3020', hair: '#8a8a8a', cap: true, capC: '#4b5320', vest: '#4a4a32' }); k.position.set(7 * T, 0, 1.6 * T); k.rotation.y = -Math.PI / 2; IG.add(k); IFX.kalle = k; const j = hum({ skin: '#e0b090', shirt: '#4b5320', pants: '#2e3322', hair: '#6a3a1a', vest: '#38402a' }); j.position.set(12 * T, 0, 1.6 * T); j.rotation.y = -Math.PI / 2; IG.add(j); IFX.jana = j; } else { IFX.kalle = null; IFX.jana = null; }
    iscene.add(IG);
  }

  // ---------- Ego-Sicht: Waffe/Hände im Bild, Himmel ----------
  const vmScene = new THREE.Scene(); const vmCam = new THREE.PerspectiveCamera(60, 1, 0.5, 300);
  const vmHemi = new THREE.HemisphereLight('#ffffff', '#606060', 0.7), vmDir = new THREE.DirectionalLight('#fff4e0', 0.6); vmDir.position.set(0.4, 1, 0.6); vmScene.add(vmHemi, vmDir);
  const VM = new THREE.Group(); vmScene.add(VM); let vmKey = ''; const VMP = {};
  const vmFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: '#ffd080' })); vmFlash.visible = false;
  function buildVM() {
    while (VM.children.length) VM.remove(VM.children[0]); VMP.H = null; VMP.grip = null; VMP.use = null;
    const it = P.weapon; const id = it ? it.id : null; const d = id ? ITEMS[id].w : null; const gun = d && d.type === 'gun'; const rifle = gun && !isPistol(id);
    const sleeve = lam(P.look.jacket || P.look.shirt), skin = lam(P.look.gloves || P.look.skin);
    const bx = (par, w, h, dd, m, x, y, z, rx = 0, ry = 0) => { const o = new THREE.Mesh(BOX, m); o.scale.set(w, h, dd); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); par.add(o); return o; };
    const right = new THREE.Group(), left = new THREE.Group(), hold = new THREE.Group(); VM.add(right, left); VMP.right = right; VMP.left = left; VMP.hold = hold;
    if (gun) {
      const w = weaponMesh(id); w.rotation.y = Math.PI / 2; w.scale.setScalar(rifle ? 0.42 : 0.5); hold.add(w);
      hold.position.set(rifle ? 6 : 6.5, rifle ? -6.4 : -6.8, rifle ? -19 : -22); hold.rotation.set(0.04, rifle ? 0.07 : 0.16, 0); right.add(hold); const H = hold.position;
      bx(right, 2.6, 2.6, 3, skin, H.x, H.y - 2.2, H.z + 0.6); bx(right, 3.4, 3.4, 22, sleeve, H.x + 2.2, H.y - 4.6, H.z + 12.5, 0.22, -0.12);
      const lx = H.x - (rifle ? 0.6 : 1.6), ly = H.y - (rifle ? 1.4 : 2.6), lz = H.z - (rifle ? 6.5 : -0.6);
      bx(left, 2.6, 2.6, 3, skin, lx, ly, lz); bx(left, 3.4, 3.4, 24, sleeve, lx - 5, ly - 3.5, lz + 12, 0.2, 0.42);
      vmFlash.material.map = TX.star; vmFlash.position.set(H.x - (rifle ? 1.2 : 0), H.y + 1.2, H.z - (rifle ? 15 : 8.5)); VM.add(vmFlash); VMP.flashS = rifle ? 1.4 : 1; VMP.H = H.clone(); VMP.rot = hold.rotation.y; VMP.rifle = rifle;
    } else if (id) {
      const w = weaponMesh(id); w.scale.setScalar(0.5); hold.add(w); hold.position.set(0, 0, 0); hold.rotation.set(-0.75, 0, 1.85); const grip = new THREE.Group(); grip.position.set(8, -10.5, -20); grip.add(hold); right.add(grip); VMP.grip = grip;
      bx(grip, 3, 3, 3, skin, 0, -0.6, 0.6); bx(right, 3.6, 3.6, 22, sleeve, 10.5, -13, -8, 0.35, -0.2);
    } else {
      for (const [g, s] of [[right, 1], [left, -1]]) { bx(g, 3.6, 3.6, 4.2, skin, s * 7, -8, -20); bx(g, 3.6, 3.6, 22, sleeve, s * 9, -11, -8, 0.3, -s * 0.15); }
    }
    VM.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  }
  function updateVM(t, day, interior) {
    const it = P.weapon; const key = (it ? it.id : '') + '|' + P.look.shirt + '|' + P.look.skin + '|' + P.look.jacket + '|' + P.look.gloves; if (key !== vmKey) { vmKey = key; buildVM(); }
    const d = it ? ITEMS[it.id].w : null; const mov = P.moving ? 1 : 0; const ph = P.phase * 0.45;
    VM.position.set(Math.sin(ph) * 0.9 * mov, -Math.abs(Math.cos(ph)) * 0.9 * mov + Math.sin(t * 1.8) * 0.25 - (G.search ? 14 : 0), P.kick * 0.9);
    VM.rotation.set(P.kick * 0.035 + (P.reloadT > 0 ? -0.55 : 0), 0, (P.reloadT > 0 ? 0.35 : 0));
    VMP.right.position.set(0, 0, 0); VMP.right.rotation.set(0, 0, 0); VMP.left.position.set(0, 0, 0);
    const ak = P.aimK || 0, sk = P.sprintK || 0;
    if (VMP.H && ak > 0.001) { VM.position.x = VM.position.x * (1 - ak) - VMP.H.x * ak; VM.position.y = VM.position.y * (1 - ak * 0.8) + (-(VMP.rifle ? 3.0 : 3.3) - VMP.H.y) * ak; VM.position.z += (VMP.rifle ? 3 : 4) * ak; VMP.hold.rotation.y = VMP.rot * (1 - ak); } else if (VMP.H) VMP.hold.rotation.y = VMP.rot;
    if (sk > 0.001) { VM.rotation.y += 0.55 * sk; VM.rotation.x -= 0.35 * sk; VM.position.y -= 2.5 * sk; VM.position.x += 1.5 * sk; }
    if (P.swingT > 0) { const s = 1 - P.swingT / 0.28; if (d && VMP.grip) { VMP.right.rotation.set(-0.3 + Math.sin(s * Math.PI) * 0.5, lerp(-0.5, 0.7, s), lerp(-0.7, 1.0, s)); VMP.right.position.set(lerp(4, -10, s), lerp(4, -2, s), -Math.sin(s * Math.PI) * 8); } else if (!d) { VMP.right.position.z = -Math.sin(s * Math.PI) * 14; VMP.right.position.x = -Math.sin(s * Math.PI) * 4; } }
    if (P.drawT > 0) { const k = P.drawT / 0.35; VM.position.y -= k * 14; VM.rotation.x += k * 0.9; }
    if (P.useA) { const k = Math.sin(clamp(1 - P.useA.t / 0.7, 0, 1) * Math.PI); if (!VMP.use || VMP.useId !== P.useA.id) { if (VMP.use) VM.remove(VMP.use); const cat = ITEMS[P.useA.id] ? ITEMS[P.useA.id].cat : 'food'; VMP.use = new THREE.Mesh(BOX, lam(cat === 'drink' ? '#4a90c0' : cat === 'med' ? '#e8e8e8' : '#c9a227')); VMP.use.scale.set(3.4, 5, 3.4); VMP.use.frustumCulled = false; VMP.useId = P.useA.id; VM.add(VMP.use); } VMP.use.visible = true; VMP.use.position.set(-6 + k * 4, -14 + k * 9, -18 + k * 4); VMP.use.rotation.set(k * 0.8, 0, 0.3); VMP.left.position.set(k * 3, k * 6, k * 3); }
    else if (VMP.use) VMP.use.visible = false;
    vmFlash.visible = P.flash > 0 && !!(d && d.type === 'gun'); if (vmFlash.visible) { const k = (4.5 + Math.random() * 3) * (VMP.flashS || 1); vmFlash.scale.set(k, k, 1); vmFlash.material.rotation = Math.random() * 3; }
    const lampB = P.lamp ? 0.25 : 0; const base = interior ? (G.I.safe ? 0.6 : 0.2 + day * 0.35) : 0.18 + day * 0.6; vmHemi.intensity = base + lampB + (P.flash > 0 ? 0.6 : 0); vmDir.intensity = base * 0.8;
  }
  const skyGeo = new THREE.SphereGeometry(4500, 24, 12); { const c = []; const p = skyGeo.attributes.position; for (let i = 0; i < p.count; i++) { const h = clamp(p.getY(i) / 4500, 0, 1); c.push(1 - h * 0.35, 1 - h * 0.25, 1 - h * 0.05); } skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const skyM = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); skyM.renderOrder = -1; skyM.frustumCulled = false; scene.add(skyM);

  // ---------- Hauptschleife ----------
  let chYaw = null, chCar = null; let frameId = 0, FXW = null, FXI = null, PM = null, PMkey = '', inited = false, lastT = performance.now();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -36), _w = new THREE.Vector3(), _v = new THREE.Vector3();
  function init() {
    buildTex(); buildMats(); buildStatic(); FXW = mkFX(scene); FXI = mkFX(iscene); inited = true;
  }
  function playerMesh(parent) { const key = JSON.stringify(P.look); if (!PM || PMkey !== key) { if (PM && PM.parent) PM.parent.remove(PM); PM = hum(P.look); PMkey = key; } if (PM.parent !== parent) parent.add(PM); return PM; }
  const skyDay = new THREE.Color('#b8b6a0'), skyNight = new THREE.Color('#06080e'), skyDusk = new THREE.Color('#c07a4a'), radC = new THREE.Color('#7a9a2a'), sky = new THREE.Color();
  function render() {
    if (!inited) return; renderer.info.reset(); frameId++; const now = performance.now(); const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; const t = now / 1000;
    const world = G.scene === 'world'; const sc = world ? scene : iscene; const fx = world ? FXW : FXI;
    const dk = darkness(); const day = clamp((0.86 - dk) / 0.81, 0, 1); const lamp = P.lamp && !P.car;
    // Kamera
    const cam = G.cam; const fp = G.fp; const fov = fp ? (P.car ? 62 : Math.round((72 - 30 * (P.aimK || 0)) * 4) / 4) : 42; if (camera.fov !== fov) { camera.fov = fov; camera.near = fp ? 2 : 20; camera.updateProjectionMatrix(); }
    let lcx = cam.x, lcy = cam.y - 300;
    if (fp) {
      let x = P.x, y = P.y, yaw = P.a, eye = 52 + (P.moving ? Math.abs(Math.sin(P.phase * 0.45)) * 1.4 : 0) - (G.search ? 20 : 0) - (P.sneak ? 15 : 0) - DET.eyeDrop() + (P.jz || 0) + (P.bz || 0);
      if (P.car) { const c = P.car, ca = Math.cos(c.a), sa = Math.sin(c.a); x = c.x - ca * c.w * 0.08 + sa * c.h * 0.22; y = c.y - sa * c.w * 0.08 - ca * c.h * 0.22; eye = c.model === 'lkw' ? 98 : c.model === 'transporter' ? 58 : c.model === 'wolf' ? 50 : 41; yaw = c.a + P.carLook; }
      const sh = cam.shake * 0.004; const pit = (P.pitch || 0) + (sh ? (Math.random() - 0.5) * sh : 0) + (P.car ? 0 : P.kick * 0.006); yaw += sh ? (Math.random() - 0.5) * sh : 0;
      if (P.car) { // Verfolgerkamera: von schräg oben hinter dem Auto
        const c = P.car; if (chCar !== c || chYaw === null) { chYaw = c.a; chCar = c; } chYaw += angDiff(chYaw, c.a) * Math.min(1, dt * 2.6);
        const yw = chYaw + P.carLook, spd = Math.hypot(c.vx || 0, c.vy || 0); const hl = c.heli, back = hl ? 430 + spd * 0.06 : c.w * 1.05 + 105 + spd * 0.05, up = hl ? 170 + (c.alt || 0) : 78 + c.w * 0.18 + (c.model === 'lkw' ? 50 : 0);
        x = c.x - Math.cos(yw) * back; y = c.y - Math.sin(yw) * back; camera.position.set(x + (sh ? (Math.random() - 0.5) * 6 : 0), up, y);
        camera.lookAt(c.x + Math.cos(yw) * (hl ? 420 : 230), hl ? 60 + (c.alt || 0) * 0.55 : 34, c.y + Math.sin(yw) * (hl ? 420 : 230)); lcx = c.x; lcy = c.y;
      } else { chYaw = null;
      camera.position.set(x, eye, y); camera.lookAt(x + Math.cos(yaw) * Math.cos(pit) * 100, eye + Math.sin(pit) * 100, y + Math.sin(yaw) * Math.cos(pit) * 100); lcx = x; lcy = y; }
      skyM.position.set(x, 0, y);
    } else {
      const zoom = cam.zoom || 1; const pitch = world ? 1.06 : 1.12; const dist = (world ? 880 : 700) / zoom;
      const sh = cam.shake * 1.6; const sx = sh ? (Math.random() - 0.5) * sh : 0, sz = sh ? (Math.random() - 0.5) * sh : 0;
      camera.position.set(cam.x + sx, Math.sin(pitch) * dist, cam.y + Math.cos(pitch) * dist + sz); camera.lookAt(cam.x + sx, 18, cam.y + sz);
    }
    camera.updateMatrixWorld(); skyM.visible = fp && world;
    const wdyn = fx.dyn;
    if (world) {
      updateGround(lcx, lcy, fp ? 2500 : 1750, 9); updateRegions(lcx, lcy, fp ? 3200 : 2700, 12);
      // Himmel, Nebel, Licht
      sky.copy(skyNight).lerp(skyDay, day); const dusk = day > 0.05 && day < 0.75 ? Math.sin((day - 0.05) / 0.7 * Math.PI) * 0.35 : 0; sky.lerp(skyDusk, dusk);
      sky.multiplyScalar(1 - G.weather.rain * 0.35); { const fg = Math.max(G.weather.fog || 0, G.weather.snow || 0); if (fg > 0.01) sky.lerp(new THREE.Color(0.72, 0.74, 0.76).multiplyScalar(0.25 + day * 0.75), fg * 0.6); } const rn = G.radNear !== undefined ? clamp(1 - G.radNear / 1600, 0, 1) : 0; sky.lerp(radC, rn * 0.55 * (0.4 + day * 0.6));
      if (typeof EV !== 'undefined' && EV.is('blood') && day < 0.5) sky.lerp(new THREE.Color(0.45, 0.04, 0.03), 0.65 * (1 - day * 2));
      scene.background = sky; if (!scene.fog) scene.fog = new THREE.Fog(sky, 1000, 3000); scene.fog.color.copy(sky);
      if (fp && !P.car) { scene.fog.near = 150 + day * 450 - G.weather.rain * 150 - rn * 150; scene.fog.far = 1100 + day * 1500 - G.weather.rain * 600 - rn * 500; { const fg = Math.max(G.weather.fog || 0, (G.weather.snow || 0) * 0.8); if (fg > 0.01) { scene.fog.near *= 1 - fg * 0.75; scene.fog.far *= 1 - fg * 0.68; } } skyM.material.color.copy(sky); } else { scene.fog.near = 1150 + day * 700 - G.weather.rain * 300 - rn * 500; scene.fog.far = 2300 + day * 1500 - G.weather.rain * 600 - rn * 900; { const fg = Math.max(G.weather.fog || 0, (G.weather.snow || 0) * 0.8); if (fg > 0.01) { scene.fog.near *= 1 - fg * 0.6; scene.fog.far *= 1 - fg * 0.5; } } }
      hemi.intensity = 0.14 + day * 0.5 + (P.nv ? 0.85 * (1 - day) : 0); hemi.color.set('#9fb0d0').lerp(new THREE.Color('#e0e4e8'), day); hemi.groundColor.set('#1a1a1a').lerp(new THREE.Color('#5a5440'), day);
      const hh = (G.time / 60 - 6) / 14; const sa = clamp(hh, 0, 1) * Math.PI;
      if (day > 0.02) { sun.color.set('#ffe6c0').lerp(new THREE.Color('#fff6e6'), Math.sin(sa)); sun.intensity = 0.15 + day * 0.75 * (1 - G.weather.rain * 0.5); sun.position.set(cam.x + Math.cos(sa) * 900, 350 + Math.sin(sa) * 1300, cam.y + 700); }
      else { sun.color.set('#7088c0'); sun.intensity = 0.16; sun.position.set(cam.x - 500, 1400, cam.y + 500); }
      sun.target.position.set(cam.x, 0, cam.y); sun.target.updateMatrixWorld();
      // Lampen
      if (fp && lamp) setSpotFP(flash, 2.4); else setSpot(flash, lamp, P.x, P.y, P.a, 2.4);
      const car = P.car; for (let k = 0; k < 2; k++) { const on = car && car.fuel > 0 && !car.wreck; const s = k ? 1 : -1; if (on) { const ca = Math.cos(car.a), sa2 = Math.sin(car.a); const hx = car.x + ca * car.w / 2 - sa2 * s * car.h * 0.3, hy = car.y + sa2 * car.w / 2 + ca * s * car.h * 0.3; heads[k].position.set(hx, 22, hy); heads[k].target.position.set(hx + ca * 600, 0, hy + sa2 * 600); heads[k].target.updateMatrixWorld(); heads[k].intensity = 1.6 * (1 - day * 0.7); } else heads[k].intensity = 0; }
      pglow.position.set(P.x, 70, P.y); pglow.intensity = (1 - day) * 0.6;
      muzzle.position.set(P.x + Math.cos(P.a) * 40, 40, P.y + Math.sin(P.a) * 40); muzzle.intensity = P.flash > 0 ? 3 : 0;
      const fl = []; for (const e of REG.values()) for (const f of e.fireL) { const d = dist2(f.p.x, f.p.y, cam.x, cam.y); fl.push([d, f]); const k = 0.85 + Math.sin(t * 13 + f.p.x) * 0.1 + Math.sin(t * 7.3 + f.p.y) * 0.08; f.fl.scale.set(30 * k, 48 * (0.9 + Math.sin(t * 9 + f.p.x) * 0.12), 1); f.fl.material.rotation = Math.sin(t * 3 + f.p.y) * 0.08; }
      fl.sort((a, b) => a[0] - b[0]); fires.forEach((l, i) => { const f = fl[i]; if (f && f[0] < 2200 * 2200) { l.position.set(f[1].p.x, 60, f[1].p.y); l.intensity = (1.1 + Math.sin(t * 17 + i) * 0.15 + Math.sin(t * 6.1 + i * 2) * 0.1) * (0.35 + (1 - day) * 0.9); } else l.intensity = 0; });
      for (const e of REG.values()) for (const f of e.flags) f.rotation.y = Math.sin(t * 1.3) * 0.35 + Math.sin(t * 3.1) * 0.08;
      const bk = WORLD.bunker; if (bk) { bunkerL.position.set(bk.x, 380, bk.y); bunkerL.intensity = (1 - day) * 0.9; }
      // Autos
      syncHeli(wdyn, dt);
      for (const c of WORLD.cars) { if (c.hidden || Math.abs(c.x - cam.x) > 2300 || Math.abs(c.y - cam.y) > 2300) continue; if (c.meshDirty) { const om = MAPS.car.get(c); if (om) { if (om.parent) om.parent.remove(om); MAPS.car.delete(c); } c.meshDirty = false; } const m = touch(MAPS.car, c, carMesh, wdyn); m.position.set(c.x, 0, c.y); m.rotation.set(0, -c.a, 0); if (m.userData.tilt) { m.rotation.x = m.userData.tilt[0]; m.rotation.z = m.userData.tilt[1]; m.position.y = -2; } m.userData.lm.material = (c === P.car && c.fuel > 0 && day < 0.7) ? LIGHTON : LIGHTOFF; }
      // Leichen & Gegenstände
      for (const c of WORLD.chash.query(cam.x - 1900, cam.y - 1900, cam.x + 1900, cam.y + 1900)) syncCorpse(c, wdyn, dt, t);
      for (const g of WORLD.ihash.query(cam.x - 1700, cam.y - 1700, cam.x + 1700, cam.y + 1700)) syncItem(g, wdyn, t);
      for (const z of G.zombies) syncZombie(z, wdyn, t);
      if (G.scene === 'world') { // Pflanzen auf Beeten und Hühner am Stall
        for (const v of FARM.visuals()) { if (Math.abs(v.x - cam.x) > 2000 || Math.abs(v.y - cam.y) > 2000) continue; const m = touch(MAPS.farm, v.key, () => cropMesh(), wdyn); m.position.set(v.x, 8 + v.lv * 120, v.y); m.rotation.y = -v.a; const u = m.userData;
          const k = 0.15 + v.k * 0.85; u.plants.forEach(o => { o.s.scale.set(k, k * (v.crop === 'tomate' ? 1.6 : v.crop === 'kohl' ? 0.8 : 1.1), k); o.p.material = v.rot ? u.mRot : v.k >= 1 ? u.mRipe[v.crop] : u.mGrow; }); }
        { const T = VEH.tr(); if (T && Math.abs(T.x - cam.x) < 2600 && Math.abs(T.y - cam.y) < 2600) { const m = touch(MAPS.q, T, trailerMesh, wdyn); m.position.set(T.x, 0, T.y); m.rotation.y = -T.a; } }
        for (const o of QST.objs().concat(XTR.objs(), DET.objs(), CHR.objs(), SYS.objs(), SEC.objs())) { if (Math.abs(o.x - cam.x) > 2600 || Math.abs(o.y - cam.y) > 2600) continue; const m = touch(MAPS.q, o.key, () => questMesh(o.k), wdyn); m.position.set(o.x, 0, o.y); if (o.a) m.rotation.y = -o.a; }
        for (const c of FARM.chickens()) { if (Math.abs(c.x - cam.x) > 2000 || Math.abs(c.y - cam.y) > 2000) continue; const m = touch(MAPS.farm, c.key + 'h', () => henMesh(), wdyn); m.position.set(c.x, 0, c.y); m.rotation.y = -c.a; m.userData.hens.forEach((h, i) => { const ph = t * 0.4 + i * 2.1; h.position.set(-80 + Math.sin(ph) * 14, 0, Math.cos(ph * 1.3) * 26); h.rotation.y = ph * 2; h.children[1].position.y = 10 + Math.abs(Math.sin(t * 6 + i)) * 1.5; }); } }
      for (const d of SYS.pets()) { if (Math.abs(d.x - cam.x) > 2400 || Math.abs(d.y - cam.y) > 2400) continue; const m = touch(MAPS.z, d, animalMesh, wdyn); m.position.set(d.x, 0, d.y); m.rotation.y = -d.a; poseAnimal(d, m.userData, t); }
      for (const n of WILD.walkers()) { if (Math.abs(n.x - cam.x) > 2600 || Math.abs(n.y - cam.y) > 2600) continue; const m = touch(MAPS.rp, n, remoteMesh, wdyn); if (!m) continue; m.position.set(n.x, n.sleep ? 8 : 0, n.y); m.rotation.y = -n.a; m.rotation.z = n.sleep ? 1.5 : 0; if (n.sc) m.scale.setScalar(n.sc); poseRemote(m.userData, n, t); }
      for (const n of WORLD.npcs || []) { if (n.hidden || Math.abs(n.x - cam.x) > 2600 || Math.abs(n.y - cam.y) > 2600) continue; const m = touch(MAPS.rp, n, remoteMesh, wdyn); if (!m) continue; m.position.set(n.x, n.inCar ? (n.alt || 0) + 4 : 0, n.y); m.rotation.y = -n.a; m.rotation.z = n.sleep ? 1.5 : 0; if (n.sleep) m.position.y = 14; poseRemote(m.userData, n, t); if (n.inCar) { const u = m.userData; u.legL.rotation.z = -1.5; u.legR.rotation.z = -1.5; u.body.position.y = -14; } }
      if (typeof NET !== 'undefined') for (const r of NET.players.values()) { if (r.in || r.car >= 0 || r.rd || r.x === undefined || Math.abs(r.x - cam.x) > 2600 || Math.abs(r.y - cam.y) > 2600) continue; { const o = MAPS.rp.get(r); if (o && o.userData.lookKey !== JSON.stringify(r.look || 0)) { if (o.parent) o.parent.remove(o); MAPS.rp.delete(r); } } const m = touch(MAPS.rp, r, remoteMesh, wdyn); if (!m) continue; m.position.set(r.x, r.z || 0, r.y); m.rotation.y = -r.a; poseRemote(m.userData, r, t); m.rotation.z = 0; { const cb = CHR.carriedBy(r.id); if (cb) { const c = cb === 'me' ? P : cb; m.position.set(c.x + Math.cos(c.a) * 2, 40, c.y + Math.sin(c.a) * 2); m.rotation.y = -c.a + Math.PI / 2; m.rotation.z = 1.5; } m.visible = !(cb === 'me' && fp); } }
    } else {
      const I = G.I; if (I !== curI || curFp !== G.fp || (I.doors && I.rev !== curRev)) buildInterior(I);
      if (!I.cv) { I.cv = renderInteriorBase(I); }
      if (IT._cv !== I.cv) { IT.image = I.cv; IT._cv = I.cv; IT.needsUpdate = true; }
      if (G.worldPos) { updateGround(G.I.b.door.x, G.I.b.door.y - 300, 1750, 4); updateRegions(G.I.b.door.x, G.I.b.door.y - 300, 2700, 4); }
      const light = I.safe ? 1 : DET.light(I); ihemi.intensity = 0.1 + day * 0.22 + light * 0.25 + (P.nv ? 0.7 : 0); idir.intensity = day * 0.35 + light * 0.15;
      iwin.forEach(l => l.intensity = l.userData.on ? (0.05 + day * 0.85) * (I.cur ? 0.12 : 1) : 0); ilamp.forEach((l, i) => l.intensity = light ? 0.85 + Math.sin(t * 20 + i * 3) * 0.02 : 0);
      if (fp && lamp) setSpotFP(iflash, 2.2); else setSpot(iflash, lamp, P.x, P.y, P.a, 2.2); iglow.position.set(P.x, 60, P.y); iglow.intensity = 0.25;
      imuzzle.position.set(P.x + Math.cos(P.a) * 30, 40, P.y + Math.sin(P.a) * 30); imuzzle.intensity = P.flash > 0 ? 2.5 : 0;
      HLM.opacity = 0.3 + Math.sin(t * 3) * 0.25; for (const [f, e] of IFX.hl) e.visible = !f.searched;
      if (IFX.kalle) { const u = IFX.kalle.userData; resetPose(u); u.body.position.y = Math.sin(t * 1.6) * 0.5; u.head.rotation.y = Math.sin(t * 0.5) * 0.4 + clamp(Math.atan2(P.x - 7 * T, P.y - 1.6 * T) * 0.3, -0.5, 0.5); u.armR.rotation.z = 0.5; }
      if (IFX.jana) { const u = IFX.jana.userData; resetPose(u); u.body.position.y = Math.sin(t * 1.3 + 1) * 0.4; u.head.rotation.y = clamp(Math.atan2(P.x - 12 * T, P.y - 1.6 * T) * 0.3, -0.5, 0.5); u.armL.rotation.x = -0.6 + Math.sin(t * 2) * 0.05; }
      for (const c of (I.corpses || [])) syncCorpse(c, wdyn, dt, t);
      for (const g of I.items) syncItem(g, wdyn, t);
      for (const o of SYS.objsI().concat(SEC.objsI())) { const m = touch(MAPS.q, o.key, () => questMesh(o.k), wdyn); m.position.set(o.x, 0, o.y); m.rotation.y = -(o.a || 0); }
      for (const z of I.zombies) syncZombie(z, wdyn, t);
    }
    // Spieler
    if (!P.car) { const pm = playerMesh(wdyn); pm.visible = !fp && !SYS.onTrain(); pm.position.set(P.x, (P.jz || 0) + (P.bz || 0) + (P.ride ? 22 : 0), P.y); pm.rotation.y = -P.a; posePlayer(pm.userData, t); pm.rotation.z = 0; if (P.carried) { const c = NET.players.get(P.carried); if (c) { pm.position.set(c.x + Math.cos(c.a) * 2, 40, c.y + Math.sin(c.a) * 2); pm.rotation.y = -c.a + Math.PI / 2; pm.rotation.z = 1.5; } } if (P.pose === 'lie') { pm.rotation.z = 1.45; pm.position.y += 7; } else if (P.pose === 'sit') { const u = pm.userData; u.legL.rotation.z = -1.5; u.legR.rotation.z = -1.5; u.body.position.y = -14; } setFlash(pm.userData, (G.hurtT || 0) > 0.3); }
    else if (PM) PM.visible = false;
    sweep(MAPS.z); sweep(MAPS.c); sweep(MAPS.car); sweep(MAPS.it); sweep(MAPS.rp); sweep(MAPS.farm); sweep(MAPS.q);
    updateFX(fx, world ? DET.decals(G.decals) : (G.I.decals2 || []), t);
    // Zeichnen + Röntgen-Umriss verdeckter Figuren
    camera.layers.set(0); renderer.autoClear = true; renderer.render(sc, camera);
    if (fp) { if (!P.car) { updateVM(t, day, !world); vmCam.aspect = camera.aspect; vmCam.updateProjectionMatrix(); renderer.autoClear = false; renderer.clearDepth(); renderer.render(vmScene, vmCam); renderer.autoClear = true; } return; }
    const bg = sc.background; sc.background = null; sc.overrideMaterial = XRAY; camera.layers.set(1); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    renderer.render(sc, camera); sc.overrideMaterial = null; sc.background = bg; camera.layers.set(0); renderer.autoClear = true; renderer.shadowMap.autoUpdate = true;
  }
  const XRAY = new THREE.MeshBasicMaterial({ color: '#d8c070', transparent: true, opacity: 0.28, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false });
  const _d = new THREE.Vector3();
  function setSpotFP(s, inten) { camera.getWorldDirection(_d); s.position.copy(camera.position).addScaledVector(_d, 4); s.position.y -= 6; s.target.position.copy(camera.position).addScaledVector(_d, 500); s.target.updateMatrixWorld(); s.intensity = inten; }
  function setSpot(s, on, x, y, a, inten) { if (!on) { s.intensity = 0; return; } s.position.set(x + Math.cos(a) * 16, 66, y + Math.sin(a) * 16); s.target.position.set(x + Math.cos(a) * 420, 0, y + Math.sin(a) * 420); s.target.updateMatrixWorld(); s.intensity = inten; }
  function syncZombie(z, parent, t) {
    if (!z.alive) return; if (Math.abs(z.x - G.cam.x) > 2200 || Math.abs(z.y - G.cam.y) > 2200) return;
    const m = touch(MAPS.z, z, z => z.T.animal || z.T.dog ? animalMesh(z) : hum(z.look, { zombie: !z.T.human, scale: z.T.scale }), parent); m.position.set(z.x, 0, z.y); m.rotation.y = -z.a; m.visible = !z.ghost || Math.sin(t * 7 + z.x) > -0.55;
    if (z.T.human) { const mv = z.lastX !== undefined && Math.hypot(z.x - z.lastX, z.y - z.lastY) > 0.3; z.lastX = z.x; z.lastY = z.y; poseRemote(m.userData, { w: z.gun, ph: z.phase * 2.2, mv, sp: false, kick: z.kick || 0, sn: false }, t); } else if (z.T.animal || z.T.dog) poseAnimal(z, m.userData, t); else poseZombie(z, m.userData, t); setFlash(m.userData, z.flash > 0.4);
  }
  function syncCorpse(c, parent, dt, t) { const m = touch(MAPS.c, c, corpseMesh, parent); if (c.fresh) { c.fresh = Math.max(0, c.fresh - dt * 2.2); const k = 1 - c.fresh; poseDead(m.userData, c.seed || (c.x * 3 + c.y), k * k); } if (c.rot !== undefined && c.rot < CORPSE_SINK) { m.position.y = -16 * (1 - Math.max(0, c.rot) / CORPSE_SINK); } const dot = m.userData.dot; dot.visible = !c.searched || c.loot.length > 0; if (dot.visible) dot.material.opacity = (0.45 + Math.sin(t * 3.2 + c.x) * 0.35) * (c.searched ? 0.45 : 1); }
  function syncItem(g, parent, t) { const m = touch(MAPS.it, g, itemMesh, parent); m.position.set(g.x, g.z || 0, g.y); const u = m.userData; const k = (Math.sin(t * 2.4 + u.ph) + 1) / 2; u.gl.material.opacity = k > 0.7 ? (k - 0.7) * 3.3 : 0; u.gl.material.rotation = t; }
  function toScreen(x, y, h) { _v.set(x, h, y).project(camera); if (_v.z > 1) return null; return [(_v.x + 1) / 2 * innerWidth, (1 - _v.y) / 2 * innerHeight]; }
  function mouseWorld(mx, my, h = 36) { ray.setFromCamera({ x: mx / innerWidth * 2 - 1, y: -(my / innerHeight * 2 - 1) }, camera); plane.constant = -h; const p = ray.ray.intersectPlane(plane, _w); return p ? { x: p.x, y: p.z } : null; }
  function stats() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, regions: REG.size, chunks: GCH.size, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures }; }
  // Charakter-Vorschau (Editor): eigene kleine Szene, in ein 2D-Canvas kopiert
  let pv = null;
  function preview(cv, look, t) {
    if (!renderer || !cv) return; const w = cv.width, h = cv.height;
    if (!pv) { pv = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, w / h, 1, 2000), key: '', mesh: null }; pv.scene.background = new THREE.Color('#23241d'); const hl = new THREE.HemisphereLight('#ffffff', '#4a4a40', 0.75), dl = new THREE.DirectionalLight('#fff2e0', 0.7); dl.position.set(80, 120, 90); pv.scene.add(hl, dl); const fl = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 2, 24), lam('#3a3b30')); fl.position.y = -1; pv.scene.add(fl); }
    if (!pv.rt || pv.rt.width !== w || pv.rt.height !== h) { if (pv.rt) pv.rt.dispose(); pv.rt = new THREE.WebGLRenderTarget(w, h); pv.buf = new Uint8Array(w * h * 4); pv.img = new ImageData(w, h); }
    const k = JSON.stringify(look); if (k !== pv.key) { if (pv.mesh) pv.scene.remove(pv.mesh); pv.mesh = hum(look); pv.scene.add(pv.mesh); pv.key = k; }
    const u = pv.mesh.userData; resetPose(u); u.body.position.y = Math.sin(t * 2) * 0.4; u.armL.rotation.z = Math.sin(t * 1.3) * 0.08; pv.mesh.rotation.y = Math.sin(t * 0.6) * 0.9 - Math.PI / 2 + 0.3 + (pv.rotY || 0);
    if (P.gest) (typeof CHR !== 'undefined') && CHR.poseGest(u, P.gest.k, t);
    pv.cam.aspect = w / h; pv.cam.position.set(0, 36, 150); pv.cam.lookAt(0, 31, 0); pv.cam.updateProjectionMatrix();
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(pv.rt); renderer.clear(); renderer.render(pv.scene, pv.cam); renderer.readRenderTargetPixels(pv.rt, 0, 0, w, h, pv.buf); renderer.setRenderTarget(old);
    const d = pv.img.data, row = w * 4; for (let y = 0; y < h; y++) d.set(pv.buf.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    cv.getContext('2d').putImageData(pv.img, 0, 0);
  }
  return { init, render, toScreen, mouseWorld, stats, renderer, scene, preview };
})();
