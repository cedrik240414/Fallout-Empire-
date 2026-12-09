// ===== Weltgenerierung & Bodenrendering =====
'use strict';
const ROADW = [74, 40, 30, 16, 24]; // Autobahn, Haupt, Straße, Bahn, Nebenstraße

const TEX = {};
function buildTextures() {
  const tex = (w, h, fn) => { const c = makeCanvas(w, h); const g = c.getContext('2d'); fn(g, w, h); return c; };
  const speck = (g, w, h, n, cols, s0, s1) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; const s = s0 + Math.random() * (s1 - s0); g.globalAlpha = 0.25 + Math.random() * 0.5; g.fillRect(Math.random() * w, Math.random() * h, s, s); } g.globalAlpha = 1; };
  const blot = (g, w, h, n, cols, r0, r1, a = 0.2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.globalAlpha = a * Math.random(); const x = Math.random() * w, y = Math.random() * h, r = r0 + Math.random() * (r1 - r0); for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, TAU); g.fill(); } } g.globalAlpha = 1; };
  TEX.grass = tex(256, 256, (g, w, h) => { g.fillStyle = '#5b6b3a'; g.fillRect(0, 0, w, h); blot(g, w, h, 60, ['#6f7d45', '#4c5a2f', '#7a7a48', '#66603a'], 10, 40, 0.35); speck(g, w, h, 2500, ['#7f8f50', '#3e4a24', '#8a8455', '#55642f'], 1, 3); for (let i = 0; i < 400; i++) { g.strokeStyle = Math.random() < 0.5 ? 'rgba(140,150,80,0.35)' : 'rgba(40,55,20,0.35)'; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 3 - 1.5, y - 3 - Math.random() * 3); g.stroke(); } });
  TEX.garden = tex(256, 256, (g, w, h) => { g.fillStyle = '#62703e'; g.fillRect(0, 0, w, h); blot(g, w, h, 50, ['#738246', '#56622f', '#7d7a4a'], 8, 30, 0.35); speck(g, w, h, 2200, ['#859452', '#44502a', '#8d8857'], 1, 3); });
  TEX.dead = tex(256, 256, (g, w, h) => { g.fillStyle = '#5f5a3e'; g.fillRect(0, 0, w, h); blot(g, w, h, 70, ['#6e6a45', '#4d4a33', '#77704a', '#3f4a2a'], 8, 40, 0.4); speck(g, w, h, 2600, ['#827a52', '#3a3626', '#6a7a3a'], 1, 3); });
  TEX.forest = tex(256, 256, (g, w, h) => { g.fillStyle = '#3c4526'; g.fillRect(0, 0, w, h); blot(g, w, h, 80, ['#4a5230', '#2e3519', '#5a4a2a', '#433a22'], 6, 30, 0.45); speck(g, w, h, 3000, ['#6b5a34', '#2a2f16', '#5c6a30', '#7a6a40'], 1, 4); });
  TEX.field = tex(256, 256, (g, w, h) => { g.fillStyle = '#8a7a4a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? 'rgba(60,45,20,0.3)' : 'rgba(160,140,90,0.25)'; g.fillRect(0, y, w, 4); } speck(g, w, h, 1500, ['#6e5c30', '#a89860', '#7a8a40'], 1, 3); });
  TEX.asphalt = tex(256, 256, (g, w, h) => { g.fillStyle = '#3d3e40'; g.fillRect(0, 0, w, h); blot(g, w, h, 40, ['#47484a', '#323335', '#3a3a36'], 10, 40, 0.4); speck(g, w, h, 6000, ['#5a5b5d', '#28292b', '#4c4d4f', '#6a6a66'], 1, 2); for (let i = 0; i < 10; i++) { g.strokeStyle = 'rgba(15,15,15,0.55)'; g.lineWidth = 1; let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += Math.random() * 16 - 8; y += Math.random() * 16 - 8; g.lineTo(x, y); } g.stroke(); } });
  TEX.paving = tex(64, 64, (g, w, h) => { g.fillStyle = '#8b8780'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(50,48,44,0.5)'; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } } speck(g, w, h, 300, ['#9d998f', '#6d6a64', '#7a8a5a'], 1, 2); });
  TEX.cobble = tex(64, 64, (g, w, h) => { g.fillStyle = '#6f6a62'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < w; x += 8) { g.fillStyle = `rgb(${120 + Math.random() * 40 | 0},${114 + Math.random() * 36 | 0},${104 + Math.random() * 30 | 0})`; g.beginPath(); g.roundRect(x + 0.7, y + 0.7, 6.6, 6.6, 2); g.fill(); } });
  TEX.gravel = tex(128, 128, (g, w, h) => { g.fillStyle = '#6d6a63'; g.fillRect(0, 0, w, h); speck(g, w, h, 4000, ['#8a867c', '#4f4c46', '#9b968a', '#5d5a52'], 1, 3); });
  TEX.water = tex(256, 256, (g, w, h) => { g.fillStyle = '#2f4a4a'; g.fillRect(0, 0, w, h); blot(g, w, h, 60, ['#3b5a55', '#26403e', '#455f4a'], 10, 50, 0.4); for (let i = 0; i < 80; i++) { g.strokeStyle = 'rgba(180,210,200,0.12)'; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 2, x + 12, y); g.stroke(); } });
  TEX.ash = tex(256, 256, (g, w, h) => { g.fillStyle = '#2b2a26'; g.fillRect(0, 0, w, h); blot(g, w, h, 60, ['#3a382f', '#1f1e1a', '#40483a'], 10, 50, 0.4); speck(g, w, h, 2000, ['#4a4a3a', '#151510'], 1, 3); });
  TEX.flat = tex(128, 128, (g, w, h) => { g.fillStyle = '#7a7872'; g.fillRect(0, 0, w, h); speck(g, w, h, 3000, ['#8e8b84', '#5e5c57', '#9a978e'], 1, 2); blot(g, w, h, 12, ['#5a5850', '#4c5a3a'], 6, 20, 0.25); });
  TEX.concrete = tex(128, 128, (g, w, h) => { g.fillStyle = '#8f8d86'; g.fillRect(0, 0, w, h); speck(g, w, h, 2500, ['#a3a199', '#72706a'], 1, 2); blot(g, w, h, 10, ['#6a6860'], 8, 24, 0.25); g.strokeStyle = 'rgba(0,0,0,0.15)'; g.strokeRect(0, 0, w, h); });
  for (const k in TEX) TEX[k + 'P'] = null;
}
function pat(ctx, name) { return ctx.createPattern(TEX[name], 'repeat'); }

const WORLD = {
  buildings: [], trees: [], roads: [], segs: [], cars: [], items: [], corpses: [], props: [], decals: [],
  bhash: new SpatialHash(256), thash: new SpatialHash(256), shash: new SpatialHash(256), ihash: null,
  bunker: null, safeR: 420, chunks: new Map(),
};

function inZone(x, y, k) { for (const z of GEO.zones) if ((!k || z.k === k) && pointInPoly(x, y, z.p)) return z; return null; }
function inWater(x, y, pad = 0) { for (const w of GEO.water) { if (pointInPoly(x, y, w.p)) return true; if (pad && polyEdgeDist(x, y, w.p) < pad && pointInPoly(x, y, w.p)) return true; } return false; }
function nearWater(x, y, pad) { for (const w of GEO.water) if (pointInPoly(x, y, w.p) || polyEdgeDist(x, y, w.p) < pad) return true; return false; }
function inForest(x, y) { for (const f of GEO.forest) if (pointInPoly(x, y, f)) return true; return false; }
function inPark(x, y) { for (const p of GEO.parks) if (pointInPoly(x, y, p.p)) return true; return false; }
function inRed(x, y) { return pointInPoly(x, y, GEO.red); }
function inYellow(x, y) { return pointInPoly(x, y, GEO.yellow); }
function roadDist(x, y, rad = 80, skipRail = false) { // Abstand zur nächsten Straßenkante (negativ = auf der Straße)
  let best = 1e9, bs = null;
  for (const s of WORLD.shash.query(x - rad, y - rad, x + rad, y + rad)) { if (skipRail && s.t === 3) continue; const d = Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by)[0]) - s.w / 2; if (d < best) { best = d; bs = s; } }
  return [best, bs];
}

function genWorld(seed) {
  const rng = RNG(seed);
  // Straßen glätten & segmentieren
  const addRoad = (r) => {
    const pts = r.t === 3 || r.t === 0 ? smoothPath(r.p, false, 8) : (r.t === 4 ? r.p : smoothPath(r.p, false, 6));
    const w = ROADW[r.t]; const road = { n: r.n, t: r.t, w, pts, bb: polyBBox(pts) };
    WORLD.roads.push(road);
    for (let i = 0; i < pts.length - 1; i++) { const s = { ax: pts[i][0], ay: pts[i][1], bx: pts[i + 1][0], by: pts[i + 1][1], w, t: r.t, road }; WORLD.segs.push(s); WORLD.shash.insert(s, Math.min(s.ax, s.bx) - w, Math.min(s.ay, s.by) - w, Math.max(s.ax, s.bx) + w, Math.max(s.ay, s.by) + w); }
  };
  GEO.roads.forEach(addRoad);
  // Nebenstraßen-Raster in Wohn-/Gewerbegebieten
  for (const z of GEO.zones) {
    const sp = z.k === 'res' ? 250 : 360; const bb = polyBBox(z.p); const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    const diag = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0) / 2 + sp;
    for (const ang of [z.ang, z.ang + Math.PI / 2]) {
      const ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
      for (let k = -Math.ceil(diag / sp); k <= Math.ceil(diag / sp); k++) {
        const ox = cx + vx * k * sp + vx * rng.range(-30, 30), oy = cy + vy * k * sp + vy * rng.range(-30, 30);
        let run = [];
        const flush = () => { if (run.length > 6) addRoad({ n: z.n, t: 4, p: run.filter((_, i) => i % 3 === 0 || i === run.length - 1) }); run = []; };
        for (let t = -diag; t <= diag; t += 20) {
          const wob = Math.sin(t * 0.004 + k) * 14;
          const x = ox + ux * t + vx * wob, y = oy + uy * t + vy * wob;
          const ok = pointInPoly(x, y, z.p) && !nearWater(x, y, 30) && inRed(x, y) && roadDist(x, y, 60)[0] > 4;
          if (ok) run.push([x, y]); else { if (run.length && roadDist(x, y, 60)[0] <= 4) run.push([x, y]); flush(); }
        }
        flush();
      }
    }
  }
  // POI-Gebäude: an nächste Straße ausrichten und von Fahrbahnen wegschieben
  let bid = 0;
  const addB = (b) => { b.id = bid++; WORLD.buildings.push(b); const r = Math.hypot(b.w, b.h) / 2; WORLD.bhash.insert(b, b.x - r, b.y - r, b.x + r, b.y + r); };
  const overlapsB = (b, pad = 6) => { const r = Math.hypot(b.w, b.h) / 2 + pad; for (const o of WORLD.bhash.query(b.x - r, b.y - r, b.x + r, b.y + r)) if (obbOverlap({ ...b, w: b.w + pad * 2, h: b.h + pad * 2 }, o)) return true; return false; };
  const roadClear = (b, pad) => { const cs = obbCorners(b); cs.push([b.x, b.y]); for (let i = 0; i < 4; i++) cs.push([(cs[i][0] + cs[(i + 1) % 4][0]) / 2, (cs[i][1] + cs[(i + 1) % 4][1]) / 2]); for (const [x, y] of cs) if (roadDist(x, y, 120, false)[0] < pad) return false; return !obbCorners(b).some(([x, y]) => inWater(x, y)); };
  const setDoor = (b, side) => { const c = Math.cos(b.a), s = Math.sin(b.a); const ly = side * b.h / 2; b.door = { x: b.x - s * ly, y: b.y + c * ly, nx: -s * side, ny: c * side }; };
  for (const p of GEO.POI) {
    const b = { x: p.x, y: p.y, w: p.w, h: p.h, a: 0, kind: p.kind, name: p.n, color: p.color, brand: p.brand, poi: true, seed: rng.int(1, 1e9) };
    if (p.kind === 'plaza') { WORLD.plaza = b; continue; }
    const [, s] = roadDist(b.x, b.y, 600, true);
    let side = 1;
    if (s) {
      b.a = Math.atan2(s.by - s.ay, s.bx - s.ax); if (b.a > Math.PI / 2) b.a -= Math.PI; if (b.a < -Math.PI / 2) b.a += Math.PI;
      const nx = -Math.sin(b.a), ny = Math.cos(b.a); const [, , qx, qy] = segDist2(b.x, b.y, s.ax, s.ay, s.bx, s.by);
      side = ((b.x - qx) * nx + (b.y - qy) * ny) >= 0 ? 1 : -1;
      for (let i = 0; i < 40 && !roadClear(b, 10); i++) { b.x += nx * side * 8; b.y += ny * side * 8; }
    }
    for (let i = 0; i < 40 && overlapsB(b, 14); i++) { b.x += Math.cos(b.a) * (i % 2 ? 12 : -12) * (i + 1) * 0.5; b.y += Math.sin(b.a) * (i % 2 ? 12 : -12) * (i + 1) * 0.5; }
    setDoor(b, -side);
    b.roof = 'flat';
    if (p.kind === 'church') b.roof = 'church';
    if (p.kind === 'bunker') { b.roof = 'bunker'; WORLD.bunker = b; }
    addB(b);
  }
  // Wohnhäuser entlang Straßen
  const roofCols = ['#8b3a2e', '#7a3328', '#5c3a30', '#45403d', '#3b3f45', '#6e2f25', '#7d4a33', '#4f4f4f', '#97452f'];
  const FAIL = { zone: 0, road: 0, over: 0, ok: 0 }; WORLD.FAIL = FAIL;
  for (const road of WORLD.roads) {
    if (road.t === 0 || road.t === 3) continue;
    const pts = road.pts; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1]; if (total < 40) continue;
    const at = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const L = cum[i] - cum[i - 1] || 1; const f = clamp((d - cum[i - 1]) / L, 0, 1); const ux = (pts[i][0] - pts[i - 1][0]) / L, uy = (pts[i][1] - pts[i - 1][1]) / L; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, ux, uy]; };
    for (const side of [1, -1]) {
      let t = rng.range(10, 40);
      while (t < total - 30) {
        const [px, py, ux0, uy0] = at(t); const nx = -uy0, ny = ux0;
        const z = inZone(px + nx * side * 60, py + ny * side * 60);
        if (!z) { FAIL.zone++; t += 30; continue; }
        const ind = z.k === 'ind'; const center = z.n === 'Ratingen Mitte' || z.n === 'Ratingen West';
        const apt = !ind && rng() < (center ? 0.5 : 0.16);
        const w = ind ? rng.range(90, 170) : apt ? rng.range(70, 110) : rng.range(40, 58);
        const h = ind ? rng.range(70, 120) : apt ? rng.range(46, 58) : rng.range(36, 48);
        const [qx, qy, ux, uy] = at(t + w / 2); const nnx = -uy, nny = ux; const a = Math.atan2(uy, ux);
        const set = road.w / 2 + 8 + (ind ? rng.range(12, 26) : rng.range(6, 16));
        let placed = false;
        for (let row = 0; row < (ind ? 1 : 2); row++) {
          const off = set + h / 2 + row * (h + rng.range(16, 28));
          const b = { x: qx + nnx * side * off, y: qy + nny * side * off, w, h, a: a + rng.range(-0.03, 0.03), kind: ind ? rng.pick(['industrial', 'industrial', 'garage']) : (apt && row === 0) ? 'apartment' : 'house', zone: z.n, seed: rng.int(1, 1e9) };
          if (b.kind === 'house' && row === 1) { b.w = rng.range(40, 56); b.h = rng.range(36, 46); }
          if (!inRed(b.x, b.y) || !pointInPoly(b.x, b.y, z.p)) { FAIL.zone++; continue; }
          if (!roadClear(b, 3)) { FAIL.road++; continue; }
          if (overlapsB(b, ind ? 10 : 6)) { FAIL.over++; continue; }
          FAIL.ok++; placed = true;
          b.roof = b.kind !== 'house' ? 'flat' : rng() < 0.82 ? 'gable' : 'hip';
          b.roofCol = b.kind === 'house' ? rng.pick(roofCols) : null;
          b.damaged = rng() < 0.12; b.solar = b.kind === 'house' && rng() < 0.12; b.chimney = b.roof !== 'flat' && rng() < 0.6;
          setDoor(b, -side);
          addB(b);
          if (b.kind === 'house' && rng() < 0.45) WORLD.trees.push({ x: b.x + nnx * side * (b.h / 2 + 12) + rng.range(-20, 20), y: b.y + nny * side * (b.h / 2 + 12) + rng.range(-20, 20), r: rng.range(9, 15), v: rng.int(0, 5), small: true });
        }
        t += placed ? w + (ind ? rng.range(20, 40) : rng.range(8, 20)) : 18;
      }
    }
  }
  // Lücken in Wohngebieten mit Hinterhaus-Bebauung füllen
  for (const z of GEO.zones) {
    if (z.k !== 'res') continue; const bb = polyBBox(z.p); const ca = Math.cos(z.ang), sa = Math.sin(z.ang);
    for (let i = 0; i < (bb.x1 - bb.x0) * (bb.y1 - bb.y0) / 2600; i++) {
      const x = rng.range(bb.x0, bb.x1), y = rng.range(bb.y0, bb.y1); if (!pointInPoly(x, y, z.p) || !inRed(x, y)) continue;
      const [d, s] = roadDist(x, y, 160); if (!s || d > 140) continue;
      const a = Math.atan2(s.by - s.ay, s.bx - s.ax); const b = { x, y, w: rng.range(38, 54), h: rng.range(34, 46), a, kind: 'house', zone: z.n, seed: rng.int(1, 1e9) };
      if (!roadClear(b, 8) || overlapsB(b, 8)) continue;
      const nx = -Math.sin(a), ny = Math.cos(a); const [, , qx, qy] = segDist2(x, y, s.ax, s.ay, s.bx, s.by); const side = ((x - qx) * nx + (y - qy) * ny) >= 0 ? 1 : -1;
      b.roof = rng() < 0.82 ? 'gable' : 'hip'; b.roofCol = rng.pick(roofCols); b.damaged = rng() < 0.12; b.solar = rng() < 0.12; b.chimney = rng() < 0.6;
      setDoor(b, -side); addB(b);
    }
  }
  // Bäume: Wald, Parks, Straßenbäume
  const treeOk = (x, y, r) => { if (!inRed(x, y) || inWater(x, y) || nearWater(x, y, 8)) return false; if (roadDist(x, y, 80)[0] < r * 0.5 + 4) return false; for (const b of WORLD.bhash.query(x - 80, y - 80, x + 80, y + 80)) if (pointInOBB(x, y, b, r * 0.6)) return false; return true; };
  for (const f of GEO.forest) { const bb = polyBBox(f); for (let x = bb.x0; x < bb.x1; x += 40) for (let y = bb.y0; y < bb.y1; y += 40) { const tx = x + rng.range(-16, 16), ty = y + rng.range(-16, 16); if (!pointInPoly(tx, ty, f) || fbm(tx * 0.002, ty * 0.002, 5) < 0.33) continue; const r = rng.range(16, 30); if (treeOk(tx, ty, r)) WORLD.trees.push({ x: tx, y: ty, r, v: rng.int(0, 5), conifer: rng() < 0.3 }); } }
  for (const p of GEO.parks) { const bb = polyBBox(p.p); for (let x = bb.x0; x < bb.x1; x += 70) for (let y = bb.y0; y < bb.y1; y += 70) { const tx = x + rng.range(-30, 30), ty = y + rng.range(-30, 30); if (!pointInPoly(tx, ty, p.p) || rng() < 0.45) continue; const r = rng.range(14, 28); if (treeOk(tx, ty, r)) WORLD.trees.push({ x: tx, y: ty, r, v: rng.int(0, 5) }); } }
  // freie Wiese: vereinzelte Bäume/Büsche
  for (let i = 0; i < 4000; i++) { const tx = rng.range(0, GEO.W), ty = rng.range(0, GEO.H); if (inZone(tx, ty) || inForest(tx, ty)) continue; const r = rng.range(10, 24); if (treeOk(tx, ty, r)) WORLD.trees.push({ x: tx, y: ty, r, v: rng.int(0, 5), small: r < 14 }); }
  for (const s of WORLD.segs) if (s.t === 1 && rng() < 0.5) { const sd = rng() < 0.5 ? 1 : -1; const len = Math.hypot(s.bx - s.ax, s.by - s.ay); const nx = -(s.by - s.ay) / len, ny = (s.bx - s.ax) / len; const tx = (s.ax + s.bx) / 2 + nx * sd * (s.w / 2 + 12), ty = (s.ay + s.by) / 2 + ny * sd * (s.w / 2 + 12); if (treeOk(tx, ty, 6)) WORLD.trees.push({ x: tx, y: ty, r: rng.range(12, 18), v: rng.int(0, 5) }); }
  for (const t of WORLD.trees) { t.dead = !inYellow(t.x, t.y) || rng() < 0.08; WORLD.thash.insert(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); }
  // Autos: geparkt, Unfälle, Autobahnstau
  const models = ['golf', 'golf', 'kombi', 'mercedes', 'polo', 'transporter', 'kombi', 'polo'];
  const carCols = ['#8b1e1e', '#1f3a5f', '#d8d4c8', '#2f2f2f', '#5d6a3a', '#a8a8a8', '#c27a1a', '#3a5f7a', '#6a1f4a', '#e0c060', '#1e4d2b'];
  const addCar = (x, y, a, model, opts = {}) => { if (!inYellow(x, y) && !opts.ring) return; if (inWater(x, y)) return; for (const b of WORLD.bhash.query(x - 60, y - 60, x + 60, y + 60)) if (pointInOBB(x, y, b, 20)) return; for (const c of WORLD.cars) if (dist2(c.x, c.y, x, y) < 40 * 40) return; const c = mkCar(x, y, a, model, rng, opts); if (c) WORLD.cars.push(c); };
  for (const s of WORLD.segs) {
    if (s.t === 3) continue; const len = Math.hypot(s.bx - s.ax, s.by - s.ay); if (len < 30) continue;
    const ux = (s.bx - s.ax) / len, uy = (s.by - s.ay) / len, nx = -uy, ny = ux, a = Math.atan2(uy, ux);
    const p = s.t === 0 ? 0.6 : s.t === 1 ? 0.12 : 0.05;
    if (rng() < p) {
      const t = rng.range(0.1, 0.9) * len; const sd = rng() < 0.5 ? 1 : -1;
      const off = s.t === 0 ? sd * rng.range(8, 30) : sd * (s.w / 2 - 8);
      const crash = s.t === 0 || rng() < 0.15;
      addCar(s.ax + ux * t + nx * off, s.ay + uy * t + ny * off, a + (sd < 0 ? Math.PI : 0) + (crash ? rng.range(-0.6, 0.6) : rng.range(-0.05, 0.05)), s.t === 0 && rng() < 0.1 ? 'lkw' : rng.pick(models), { color: rng.pick(carCols), wreck: crash && rng() < 0.35, ring: true });
    }
  }
  // Parkplätze vor Supermärkten etc.
  for (const b of WORLD.buildings) if (b.poi && ['supermarket', 'hardware', 'electronics', 'hospital', 'arena', 'pool', 'gas', 'police', 'fire', 'military', 'garage'].includes(b.kind)) {
    const n = b.kind === 'police' ? 3 : b.kind === 'military' ? 4 : rng.int(1, 4);
    for (let i = 0; i < n; i++) { const off = rng.range(-b.w / 2 + 20, b.w / 2 - 20); const ca = Math.cos(b.a), sa = Math.sin(b.a); const d = 36 + rng.range(0, 30); const x = b.door.x + b.door.nx * d + ca * off, y = b.door.y + b.door.ny * d + sa * off; const model = b.kind === 'police' ? 'polizei' : b.kind === 'military' ? 'wolf' : b.kind === 'fire' ? 'transporter' : rng.pick(models); addCar(x, y, Math.atan2(b.door.ny, b.door.nx) + rng.range(-0.15, 0.15), model, { color: b.kind === 'fire' ? '#b71c1c' : rng.pick(carCols) }); }
  }
  // Leichen & Waffen am Boden
  const placeFree = (pred, tries = 50) => { for (let i = 0; i < tries; i++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!inYellow(x, y) || inWater(x, y)) continue; let bad = false; for (const b of WORLD.bhash.query(x - 90, y - 90, x + 90, y + 90)) if (pointInOBB(x, y, b, 10)) { bad = true; break; } if (bad) continue; if (pred && !pred(x, y)) continue; return [x, y]; } return null; };
  const nearRoad = (x, y) => roadDist(x, y, 120)[0] < 60;
  for (let i = 0; i < 320; i++) { const p = placeFree(nearRoad); if (!p) continue; const kind = rng.pick(['civ', 'civ', 'civ', 'civ', 'police', 'soldier', 'hunter']); WORLD.corpses.push(mkCorpse(p[0], p[1], kind, rng)); }
  // Soldaten am Checkpoint, Polizei an der Wache
  for (const b of WORLD.buildings) { if (b.kind === 'military') for (let i = 0; i < 5; i++) WORLD.corpses.push(mkCorpse(b.door.x + rng.range(-120, 120) + b.door.nx * 70, b.door.y + rng.range(-60, 60) + b.door.ny * 70, 'soldier', rng)); if (b.kind === 'police') for (let i = 0; i < 2; i++) WORLD.corpses.push(mkCorpse(b.door.x + b.door.nx * 50 + rng.range(-50, 50), b.door.y + b.door.ny * 50 + rng.range(-50, 50), 'police', rng)); }
  const groundW = [['messer', 5], ['baseball', 5], ['brechstange', 5], ['machete', 3], ['axt', 1.5], ['glock', 3], ['p99', 2], ['revolver', 1.5], ['shotgun', 1.5], ['mp5', 0.7], ['k98', 0.8], ['ak', 0.5], ['g36', 0.4], ['9mm', 3, 6, 18], ['12g', 2, 4, 10], ['kanister', 2], ['wasser', 2], ['suppe', 2], ['verband', 2]];
  LOOT.ground = groundW;
  for (let i = 0; i < 420; i++) { const p = placeFree(); if (!p) continue; const it = rollLoot('ground', rng, 1)[0]; if (it) WORLD.items.push({ x: p[0], y: p[1], a: rng.range(0, TAU), item: it }); }
  // Bunker-Umgebung: Sandsäcke, Feuertonnen, Scheinwerfer
  const bk = WORLD.bunker; if (bk) {
    for (let i = 0; i < 28; i++) { const ang = i / 28 * TAU; if (Math.abs(angDiff(ang, Math.atan2(bk.door.ny, bk.door.nx))) < 0.25) continue; WORLD.props.push({ t: 'sand', x: bk.x + Math.cos(ang) * 230, y: bk.y + Math.sin(ang) * 230, a: ang + Math.PI / 2 }); }
    for (let i = 0; i < 3; i++) { const ang = Math.atan2(bk.door.ny, bk.door.nx) + (i - 1) * 0.9; WORLD.props.push({ t: 'fire', x: bk.x + Math.cos(ang) * 150, y: bk.y + Math.sin(ang) * 150 }); }
    WORLD.props.push({ t: 'flag', x: bk.door.x + bk.door.nx * 30 + 50, y: bk.door.y + bk.door.ny * 30 });
    // Startauto neben dem Bunker
    WORLD.cars.push(mkCar(bk.door.x + bk.door.nx * 120 + 60, bk.door.y + bk.door.ny * 120, Math.atan2(bk.door.ny, bk.door.nx) + Math.PI / 2, 'golf', rng, { color: '#7a2a1a', fuel: 6 }));
  }
  // Brandfässer & Barrikaden in der Stadt
  for (let i = 0; i < 90; i++) { const p = placeFree(nearRoad); if (p) WORLD.props.push({ t: rng() < 0.3 ? 'fire' : rng() < 0.5 ? 'barrel' : 'barricade', x: p[0], y: p[1], a: rng.range(0, TAU) }); }
  // Strahlungswarnschilder entlang der gelben Grenze
  const Y = GEO.yellow; for (let i = 0; i < Y.length; i++) { const [ax, ay] = Y[i], [bx, by] = Y[(i + 1) % Y.length]; const L = Math.hypot(bx - ax, by - ay); for (let t = 0; t < L; t += 260) WORLD.props.push({ t: 'sign', x: ax + (bx - ax) * t / L, y: ay + (by - ay) * t / L }); }
  WORLD.propHash = new SpatialHash(256); for (const p of WORLD.props) WORLD.propHash.insert(p, p.x - 20, p.y - 20, p.x + 20, p.y + 20);
  WORLD.ihash = new SpatialHash(256); for (const i of WORLD.items) WORLD.ihash.insert(i, i.x, i.y, i.x, i.y);
  WORLD.chash = new SpatialHash(256); for (const c of WORLD.corpses) WORLD.chash.insert(c, c.x, c.y, c.x, c.y);
}

function mkCar(x, y, a, model, rng, o = {}) {
  const dims = { golf: [44, 21], polo: [40, 20], kombi: [50, 22], mercedes: [52, 23], transporter: [52, 25], polizei: [48, 22], wolf: [46, 24], lkw: [96, 30] }[model];
  return { x, y, a, vx: 0, vy: 0, av: 0, spd: 0, model, w: dims[0], h: dims[1], color: o.color || '#888', fuel: o.fuel ?? (rng() < 0.55 ? 0 : Math.round(rng.range(1, 18))), maxFuel: 45, hp: o.wreck ? 0 : rng.range(40, 100), wreck: !!o.wreck || model === 'lkw', rust: rng.range(0, 0.8), seed: rng.int(1, 1e9), glass: rng() < 0.3, doorsOpen: rng() < 0.2, searched: false, loot: rollLoot('car', rng, rng.int(0, 3)) };
}
function mkCorpse(x, y, kind, rng) {
  const table = { civ: 'corpse_civ', police: 'corpse_police', soldier: 'corpse_soldier', hunter: 'corpse_hunter' }[kind];
  return { x, y, a: rng.range(0, TAU), kind, loot: rollLoot(table, rng, rng.int(1, 4)), seed: rng.int(1, 1e9), searched: false, look: lookFor(kind, rng) };
}
function lookFor(kind, rng) {
  const skins = ['#e0b896', '#c99a74', '#a8764e', '#7a5233', '#f1cfb0'];
  const shirt = { civ: rng.pick(['#3b5b8a', '#8a3b3b', '#5a5a5a', '#2e5a3a', '#c8b48a', '#6a3a6a', '#d9d9d9']), police: '#1f3e5a', soldier: '#4b5320', hunter: '#5d4a2a' }[kind] || '#555';
  const pants = { police: '#1b2a3a', soldier: '#4b5320', hunter: '#3d3a2a' }[kind] || rng.pick(['#2a3550', '#3a3a3a', '#4a3a2a', '#1e2a4a']);
  const hair = rng.pick(['#2a1a0a', '#5a3a1a', '#1a1a1a', '#b08a4a', '#8a8a8a', '#7a2a0a']);
  return { skin: skins[rng.int(0, skins.length - 1)], shirt, pants, hair, helmet: kind === 'soldier', cap: kind === 'police' || (kind === 'hunter' && rng() < 0.6) };
}

// ===================== Boden-Chunks =====================
const CH = 512;
function getChunk(cx, cy) {
  const k = cx * 1000 + cy; let c = WORLD.chunks.get(k);
  if (c) { c.used = performance.now(); return c.cv; }
  const cv = makeCanvas(CH, CH); renderChunk(cv.getContext('2d'), cx, cy);
  WORLD.chunks.set(k, { cv, used: performance.now() });
  if (WORLD.chunks.size > 70) { let old = null, ot = 1e18; for (const [kk, v] of WORLD.chunks) if (v.used < ot) { ot = v.used; old = kk; } WORLD.chunks.delete(old); }
  return cv;
}
function polyPath(g, poly) { g.beginPath(); g.moveTo(poly[0][0], poly[0][1]); for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0], poly[i][1]); g.closePath(); }
function linePath(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); }
const SMOOTH = {};
function sm(key, poly) { if (!SMOOTH[key]) SMOOTH[key] = smoothPath(poly, true, 5); return SMOOTH[key]; }

function renderChunk(g, cx, cy) {
  const X0 = cx * CH, Y0 = cy * CH, X1 = X0 + CH, Y1 = Y0 + CH;
  g.save(); g.translate(-X0, -Y0);
  const vis = bb => !(bb.x1 < X0 - 80 || bb.x0 > X1 + 80 || bb.y1 < Y0 - 80 || bb.y0 > Y1 + 80);
  g.fillStyle = pat(g, 'grass'); g.fillRect(X0, Y0, CH, CH);
  // großflächige Farbvariation
  for (let y = Y0; y < Y1; y += 32) for (let x = X0; x < X1; x += 32) { const n = fbm(x * 0.0015, y * 0.0015, 2); g.fillStyle = n > 0.55 ? `rgba(120,110,60,${(n - 0.55) * 0.8})` : `rgba(20,40,10,${(0.55 - n) * 0.35})`; g.fillRect(x, y, 32, 32); }
  for (const z of GEO.zones) { const p = sm('z' + z.n, z.p); if (!vis(polyBBox(p))) continue; polyPath(g, p); g.fillStyle = pat(g, z.k === 'ind' ? 'gravel' : 'garden'); g.globalAlpha = z.k === 'ind' ? 0.75 : 0.85; g.fill(); g.globalAlpha = 1; }
  GEO.fields.forEach((f, i) => { const p = sm('f' + i, f); if (!vis(polyBBox(p))) return; polyPath(g, p); g.save(); g.fillStyle = pat(g, 'field'); g.translate(0, 0); g.fill(); g.restore(); g.strokeStyle = 'rgba(60,50,20,0.5)'; g.lineWidth = 3; g.stroke(); });
  GEO.parks.forEach((pk, i) => { const p = sm('p' + i, pk.p); if (!vis(polyBBox(p))) return; polyPath(g, p); g.fillStyle = 'rgba(70,95,40,0.55)'; g.fill(); });
  GEO.forest.forEach((f, i) => { const p = sm('w' + i, f); if (!vis(polyBBox(p))) return; polyPath(g, p); g.fillStyle = pat(g, 'forest'); g.fill(); });
  // Bäche
  for (const c of GEO.creeks) { const p = sm('c' + c.n, c.p); if (!vis(polyBBox(p))) continue; linePath(g, p); g.strokeStyle = '#3a4a2a'; g.lineWidth = 16; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#3d5a5a'; g.lineWidth = 9; g.stroke(); }
  // Gewässer
  GEO.water.forEach((w, i) => { const p = sm('h' + i, w.p); if (!vis(polyBBox(p))) return; polyPath(g, p); g.strokeStyle = '#6b6248'; g.lineWidth = 18; g.stroke(); g.strokeStyle = '#4a5a3a'; g.lineWidth = 8; g.stroke(); g.fillStyle = pat(g, 'water'); g.fill(); const bb = polyBBox(p); const gr = g.createRadialGradient((bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2, 10, (bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2, Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0) / 2); gr.addColorStop(0, 'rgba(10,25,30,0.5)'); gr.addColorStop(1, 'rgba(60,90,80,0.1)'); g.fillStyle = gr; g.fill(); });
  // Marktplatz
  if (WORLD.plaza) { const p = WORLD.plaza; g.save(); g.translate(p.x, p.y); g.fillStyle = pat(g, 'cobble'); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
  // Straßen (zuerst Gehwege, dann Fahrbahn, dann Markierungen)
  const rs = WORLD.roads.filter(r => vis(r.bb)).sort((a, b) => (b.t === 4 ? 5 : b.t) - (a.t === 4 ? 5 : a.t));
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of rs) { if (r.t === 3 || r.t === 0) continue; linePath(g, r.pts); g.strokeStyle = pat(g, 'paving'); g.lineWidth = r.w + 14; g.stroke(); }
  for (const r of rs) if (r.t === 0) { linePath(g, r.pts); g.strokeStyle = '#5a5a4a'; g.lineWidth = r.w + 16; g.stroke(); }
  for (const r of rs) if (r.t === 3) { linePath(g, r.pts); g.strokeStyle = pat(g, 'gravel'); g.lineWidth = r.w + 10; g.stroke(); g.setLineDash([3, 6]); g.strokeStyle = '#4a3a2a'; g.lineWidth = r.w; g.stroke(); g.setLineDash([]); for (const o of [-4, 4]) { g.save(); g.strokeStyle = '#8a8a8a'; g.lineWidth = 1.5; g.beginPath(); const pts = r.pts; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; const x = pts[i][0] + nx * o, y = pts[i][1] + ny * o; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); } }
  for (const r of rs) { if (r.t === 3) continue; linePath(g, r.pts); g.strokeStyle = pat(g, 'asphalt'); g.lineWidth = r.w; g.stroke(); }
  for (const r of rs) {
    if (r.t === 3 || r.t === 4) continue; linePath(g, r.pts);
    if (r.t === 0) { g.strokeStyle = '#777'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#aaa'; g.lineWidth = 1.5; g.stroke(); g.setLineDash([16, 22]); g.strokeStyle = 'rgba(220,220,210,0.55)'; g.lineWidth = 1.5; for (const o of [-18, 18]) { g.beginPath(); offsetPath(g, r.pts, o); g.stroke(); } g.setLineDash([]); g.strokeStyle = 'rgba(230,230,220,0.6)'; for (const o of [-34, 34]) { g.beginPath(); offsetPath(g, r.pts, o); g.stroke(); } }
    else { g.setLineDash(r.t === 1 ? [14, 14] : [10, 16]); g.strokeStyle = 'rgba(225,225,210,0.55)'; g.lineWidth = 1.6; g.stroke(); g.setLineDash([]); }
  }
  // Risse, Ölflecken, Müll
  for (let i = 0; i < 26; i++) { const x = X0 + hash2(cx, cy, i) * CH, y = Y0 + hash2(cy, cx, i + 99) * CH; const [d] = roadDist(x, y, 40); const h = hash2(i, cx * 7 + cy, 3);
    if (d < 0) { if (h < 0.4) { g.strokeStyle = 'rgba(15,15,15,0.6)'; g.lineWidth = 1; g.beginPath(); let px = x, py = y; g.moveTo(px, py); for (let k = 0; k < 7; k++) { px += hash2(i, k, 1) * 20 - 10; py += hash2(k, i, 2) * 20 - 10; g.lineTo(px, py); } g.stroke(); } else if (h < 0.6) { g.fillStyle = 'rgba(10,10,15,0.35)'; g.beginPath(); g.ellipse(x, y, 10 + h * 10, 6 + h * 6, h * 6, 0, TAU); g.fill(); } else if (h < 0.7) { g.fillStyle = 'rgba(70,60,40,0.5)'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); } }
    else if (h < 0.3) { g.fillStyle = ['#ccc', '#8a5a2a', '#3a5a8a', '#ddd'][(h * 40 | 0) % 4]; g.globalAlpha = 0.7; g.fillRect(x, y, 3 + h * 6, 2 + h * 3); g.globalAlpha = 1; } }
  // Gebäude
  const bs = WORLD.bhash.query(X0 - 200, Y0 - 200, X1 + 200, Y1 + 200);
  for (const b of bs) drawBuildingShadow(g, b);
  for (const b of bs) drawParking(g, b);
  for (const b of bs) drawBuilding(g, b);
  // Sperrzone (zwischen gelb und rot) und Außenbereich
  g.save(); polyPath(g, GEO.yellow); g.rect(X1 + 10, Y0 - 10, -(CH + 20), CH + 20); g.clip('evenodd');
  g.fillStyle = 'rgba(95,120,25,0.30)'; g.fillRect(X0, Y0, CH, CH);
  for (let y = Y0; y < Y1; y += 24) for (let x = X0; x < X1; x += 24) { const n = fbm(x * 0.004, y * 0.004, 9); g.fillStyle = `rgba(${60 + n * 80 | 0},${90 + n * 90 | 0},20,${0.12 + n * 0.25})`; g.fillRect(x, y, 24, 24); }
  g.restore();
  g.save(); polyPath(g, GEO.red); g.rect(X1 + 10, Y0 - 10, -(CH + 20), CH + 20); g.clip('evenodd'); g.fillStyle = pat(g, 'ash'); g.fillRect(X0, Y0, CH, CH); g.fillStyle = 'rgba(40,60,10,0.45)'; g.fillRect(X0, Y0, CH, CH); g.restore();
  // Absperrung (gelb-schwarz) entlang der gelben Grenze
  polyPath(g, GEO.yellow); g.lineWidth = 9; g.strokeStyle = '#1a1a1a'; g.stroke(); g.setLineDash([14, 14]); g.strokeStyle = '#e8c21a'; g.lineWidth = 7; g.stroke(); g.setLineDash([]);
  polyPath(g, GEO.red); g.lineWidth = 6; g.strokeStyle = 'rgba(160,20,20,0.6)'; g.stroke();
  g.restore();
}
function offsetPath(g, pts, o) { for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const x = pts[i][0] - (b[1] - a[1]) / L * o, y = pts[i][1] + (b[0] - a[0]) / L * o; i ? g.lineTo(x, y) : g.moveTo(x, y); } }

function drawBuildingShadow(g, b) {
  const hgt = b.kind === 'house' ? 9 : b.kind === 'apartment' ? 16 : b.kind === 'church' ? 22 : b.poi ? 12 : 12;
  g.save(); g.translate(b.x + hgt * 0.8, b.y + hgt); g.rotate(b.a); g.fillStyle = 'rgba(0,0,0,0.38)'; g.filter = 'blur(3px)'; g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); g.filter = 'none'; g.restore();
}
function drawParking(g, b) {
  if (!b.poi || !b.door || !['supermarket', 'hardware', 'electronics', 'gas', 'arena', 'pool', 'hospital', 'police', 'fire', 'military', 'garage', 'fastfood', 'station'].includes(b.kind)) return;
  g.save(); g.translate(b.door.x, b.door.y); g.rotate(Math.atan2(b.door.ny, b.door.nx) - Math.PI / 2);
  const d = b.kind === 'gas' ? 100 : 90; g.fillStyle = pat(g, 'asphalt'); g.fillRect(-b.w / 2 - 10, 0, b.w + 20, d);
  g.strokeStyle = 'rgba(230,230,220,0.5)'; g.lineWidth = 1.5; if (b.kind !== 'gas') for (let x = -b.w / 2; x <= b.w / 2; x += 26) { g.beginPath(); g.moveTo(x, 30); g.lineTo(x, 80); g.stroke(); }
  if (b.kind === 'gas') { // Tankstellendach mit Zapfsäulen
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-b.w / 2 + 14, 26, b.w - 20, 62);
    for (let i = 0; i < 3; i++) { const x = -b.w / 2 + 30 + i * (b.w - 50) / 2; g.fillStyle = '#ccc'; g.fillRect(x - 5, 50, 10, 16); g.fillStyle = b.color; g.fillRect(x - 5, 50, 10, 5); }
    g.fillStyle = 'rgba(235,235,230,0.85)'; g.fillRect(-b.w / 2 + 8, 20, b.w - 16, 60); g.fillStyle = b.color; g.fillRect(-b.w / 2 + 8, 20, b.w - 16, 6); g.fillRect(-b.w / 2 + 8, 74, b.w - 16, 6);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-b.w / 2 + 30, 40, 20, 12);
  }
  g.restore();
}
function drawBuilding(g, b) {
  const rng = RNG(b.seed);
  g.save(); g.translate(b.x, b.y); g.rotate(b.a);
  const w = b.w, h = b.h, hw = w / 2, hh = h / 2;
  if (b.roof === 'gable' || b.roof === 'hip') {
    // Wände sichtbar als dünner Rand
    g.fillStyle = '#6a625a'; g.fillRect(-hw - 1, -hh - 1, w + 2, h + 2);
    const base = b.roofCol; const lit = shade(base, 0.12), dark = shade(base, -0.35);
    const ridgeAlongX = w >= h;
    const tile = (x, y, ww, hh2, col, rows) => { g.fillStyle = col; g.fillRect(x, y, ww, hh2); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; if (rows) for (let yy = y + 4; yy < y + hh2; yy += 4) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + ww, yy); g.stroke(); } else for (let xx = x + 4; xx < x + ww; xx += 4) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + hh2); g.stroke(); } };
    if (b.roof === 'gable') {
      if (ridgeAlongX) { tile(-hw, -hh, w, hh, lit, true); tile(-hw, 0, w, hh, dark, true); g.fillStyle = shade(base, 0.35); g.fillRect(-hw, -1, w, 2); }
      else { tile(-hw, -hh, hw, h, lit, false); tile(0, -hh, hw, h, dark, false); g.fillStyle = shade(base, 0.35); g.fillRect(-1, -hh, 2, h); }
    } else {
      const r = Math.min(hw, hh); const cols = [lit, shade(base, -0.1), dark, shade(base, -0.2)];
      const pts = ridgeAlongX ? [[-hw + r, 0], [hw - r, 0]] : [[0, -hh + r], [0, hh - r]];
      const C = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
      const faces = ridgeAlongX ? [[C[0], C[1], pts[1], pts[0]], [C[1], C[2], pts[1]], [C[2], C[3], pts[0], pts[1]], [C[3], C[0], pts[0]]] : [[C[0], C[1], pts[0]], [C[1], C[2], pts[1], pts[0]], [C[2], C[3], pts[1]], [C[3], C[0], pts[0], pts[1]]];
      faces.forEach((f, i) => { polyPath(g, f); g.fillStyle = cols[i]; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.stroke(); });
    }
    if (b.solar) { g.fillStyle = '#1a2a44'; const sx = ridgeAlongX ? -hw * 0.6 : 3, sy = ridgeAlongX ? -hh + 3 : -hh * 0.6; const sw = ridgeAlongX ? w * 0.6 : hw - 6, sh = ridgeAlongX ? hh - 6 : h * 0.6; g.fillRect(sx, sy, sw, sh); g.strokeStyle = 'rgba(150,170,200,0.4)'; g.lineWidth = 0.6; for (let x = sx; x < sx + sw; x += 6) { g.beginPath(); g.moveTo(x, sy); g.lineTo(x, sy + sh); g.stroke(); } }
    if (b.chimney) { const cx = rng.range(-hw * 0.6, hw * 0.6), cy = rng.range(-hh * 0.6, hh * 0.6); g.fillStyle = '#6e3a2a'; g.fillRect(cx - 3, cy - 3, 7, 7); g.fillStyle = '#222'; g.fillRect(cx - 1.5, cy - 1.5, 4, 4); }
    g.fillStyle = 'rgba(70,90,40,0.25)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(rng.range(-hw, hw), rng.range(-hh, hh), rng.range(3, 8), 0, TAU); g.fill(); }
  } else if (b.roof === 'church') {
    g.fillStyle = '#5a4a42'; g.fillRect(-hw, -hh * 0.7, w, h * 1.4 - 10);
    g.fillStyle = shade('#6a4a3a', 0.1); g.fillRect(-hw, -hh * 0.7, hw, h * 1.4 - 10); g.fillStyle = shade('#6a4a3a', -0.3); g.fillRect(0, -hh * 0.7, hw, h * 1.4 - 10);
    g.fillStyle = '#4a3a34'; g.fillRect(-hw - 12, -hh * 0.2, w + 24, h * 0.3);
    g.fillStyle = '#3a4f4a'; g.beginPath(); g.moveTo(-18, hh - 2); g.lineTo(18, hh - 2); g.lineTo(18, hh - 38); g.lineTo(-18, hh - 38); g.fill(); g.fillStyle = '#56756a'; g.beginPath(); g.moveTo(-18, hh - 2); g.lineTo(0, hh - 20); g.lineTo(-18, hh - 38); g.fill();
    g.strokeStyle = '#c9a227'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, hh - 28); g.lineTo(0, hh - 12); g.moveTo(-5, hh - 23); g.lineTo(5, hh - 23); g.stroke();
  } else if (b.roof === 'bunker') {
    const gr = g.createRadialGradient(0, 0, 10, 0, 0, hw); gr.addColorStop(0, '#7b8070'); gr.addColorStop(1, '#4a4f40'); g.fillStyle = gr; g.beginPath(); g.roundRect(-hw, -hh, w, h, 18); g.fill();
    g.fillStyle = pat(g, 'concrete'); g.globalAlpha = 0.5; g.beginPath(); g.roundRect(-hw, -hh, w, h, 18); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#3d4436'; g.beginPath(); g.arc(-hw * 0.4, -hh * 0.2, 12, 0, TAU); g.fill(); g.fillStyle = '#5a5f50'; g.beginPath(); g.arc(-hw * 0.4, -hh * 0.2, 9, 0, TAU); g.fill();
    g.fillStyle = '#e8c21a'; g.beginPath(); g.arc(hw * 0.35, hh * 0.1, 12, 0, TAU); g.fill(); g.fillStyle = '#111'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(hw * 0.35, hh * 0.1); g.arc(hw * 0.35, hh * 0.1, 11, i * TAU / 3 - 0.5, i * TAU / 3 + 0.5); g.fill(); } g.fillStyle = '#e8c21a'; g.beginPath(); g.arc(hw * 0.35, hh * 0.1, 3, 0, TAU); g.fill();
    g.fillStyle = '#ddd'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('UNTERSCHLUPF', 0, -hh + 16);
  } else {
    const base = b.poi && b.kind !== 'gas' ? '#7d7b75' : rng.pick(['#7a7872', '#6e6c66', '#85827a', '#5f6366']);
    g.fillStyle = shade(base, -0.35); g.fillRect(-hw, -hh, w, h);
    g.fillStyle = pat(g, 'flat'); g.fillRect(-hw + 3, -hh + 3, w - 6, h - 6);
    g.fillStyle = shade(base, 0.15); g.globalAlpha = 0.25; g.fillRect(-hw + 3, -hh + 3, w - 6, h - 6); g.globalAlpha = 1;
    if (b.kind === 'industrial' || b.kind === 'garage') { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; for (let x = -hw + 8; x < hw; x += 8) { g.beginPath(); g.moveTo(x, -hh + 3); g.lineTo(x, hh - 3); g.stroke(); } g.fillStyle = 'rgba(180,200,210,0.35)'; for (let i = 0; i < Math.floor(w / 40); i++) g.fillRect(-hw + 14 + i * 40, -hh + 10, 10, h - 20); }
    const n = Math.floor(w * h / 2500); for (let i = 0; i < n; i++) { const x = rng.range(-hw + 10, hw - 18), y = rng.range(-hh + 10, hh - 18); g.fillStyle = '#9a9a96'; g.fillRect(x, y, 10, 8); g.fillStyle = '#555'; g.beginPath(); g.arc(x + 5, y + 4, 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 10, y + 2, 3, 8); }
    if (b.poi && b.brand !== undefined) { // Marken-Streifen + Name
      g.fillStyle = b.color; g.fillRect(-hw, -hh, w, 9); g.fillRect(-hw, hh - 9, w, 9);
      const fs = clamp(Math.min(w / (b.name.length * 0.62), h * 0.3), 9, 30);
      g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(b.name).width + 14; g.fillStyle = b.color; g.fillRect(-tw / 2, -fs * 0.75, tw, fs * 1.5);
      g.fillStyle = b.brand; g.fillText(b.name, 0, 1);
    } else if (b.poi) { g.fillStyle = b.color || '#777'; g.globalAlpha = 0.5; g.fillRect(-hw, -hh, w, h); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.name, 0, 0, w - 8); }
    if (b.kind === 'hospital') { g.fillStyle = '#fff'; g.fillRect(-14, -hh + 14, 28, 28); g.fillStyle = '#c62828'; g.fillRect(-4, -hh + 18, 8, 20); g.fillRect(-10, -hh + 24, 20, 8); }
  }
  if (b.damaged) { g.fillStyle = '#1a1512'; g.beginPath(); const dx = rng.range(-hw * 0.5, hw * 0.5), dy = rng.range(-hh * 0.4, hh * 0.4); g.moveTo(dx - 8, dy - 4); g.lineTo(dx + 6, dy - 8); g.lineTo(dx + 10, dy + 5); g.lineTo(dx - 4, dy + 8); g.fill(); g.strokeStyle = '#5a3a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx - 8, dy); g.lineTo(dx + 9, dy); g.stroke(); }
  g.restore();
  // Tür
  if (b.door) { g.save(); g.translate(b.door.x, b.door.y); g.rotate(Math.atan2(b.door.ny, b.door.nx)); g.fillStyle = '#3a2412'; g.fillRect(-2, -7, 5, 14); g.fillStyle = '#7a5a3a'; g.fillRect(2, -8, 3, 16); g.fillStyle = 'rgba(255,200,80,0.25)'; g.fillRect(4, -6, 5, 12); g.restore(); }
}

// ===================== Baum-Sprites =====================
const TREESPR = [];
function buildTreeSprites() {
  for (let v = 0; v < 12; v++) {
    const conifer = v >= 6 && v < 9, dead = v >= 9; const S = 96; const cv = makeCanvas(S, S); const g = cv.getContext('2d'); const r = RNG(v * 77 + 3);
    g.translate(S / 2, S / 2);
    if (dead) { g.strokeStyle = '#3a3026'; g.lineCap = 'round'; const br = (x, y, a, l, w) => { if (l < 4) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); br(x2, y2, a + r.range(-0.7, -0.2), l * 0.65, w * 0.6); br(x2, y2, a + r.range(0.2, 0.7), l * 0.6, w * 0.6); }; for (let i = 0; i < 5; i++) br(0, 0, i * TAU / 5 + r.range(-0.3, 0.3), 16, 3.5); g.fillStyle = '#3a3026'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); TREESPR.push(cv); continue; }
    const hues = [['#3f5a24', '#557a2e', '#6d9440'], ['#4a5a22', '#66762c', '#8a9640'], ['#35501f', '#4a6a2a', '#67883a'], ['#5a5a20', '#7a7a2c', '#9a9640'], ['#3a4f2a', '#4f6a38', '#6a8a4a'], ['#6a4a1a', '#8a6a24', '#aa8a30']][v % 6];
    if (conifer) { for (let k = 0; k < 3; k++) { const rad = 40 - k * 11; g.fillStyle = [hues[0], hues[1], hues[2]][k]; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = (i % 2 ? rad * 0.72 : rad) * r.range(0.9, 1.05); g.lineTo(Math.cos(a) * rr - k * 2, Math.sin(a) * rr - k * 2); } g.closePath(); g.fill(); } g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); TREESPR.push(cv); continue; }
    for (let k = 0; k < 22; k++) { const a = r.range(0, TAU), d = r.range(0, 24), rad = r.range(10, 18); const x = Math.cos(a) * d, y = Math.sin(a) * d; const gr = g.createRadialGradient(x - rad * 0.4, y - rad * 0.4, 1, x, y, rad); gr.addColorStop(0, hues[2]); gr.addColorStop(0.6, hues[1]); gr.addColorStop(1, hues[0]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }
    for (let k = 0; k < 120; k++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,200,0.12)' : 'rgba(0,30,0,0.18)'; const a = r.range(0, TAU), d = r.range(0, 36); g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2, 2); }
    TREESPR.push(cv);
  }
}
