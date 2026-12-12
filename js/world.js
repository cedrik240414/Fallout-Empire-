// ===== Weltgenerierung & Bodenrendering =====
'use strict';
const ROADW = [400, 250, 200, 120, 170]; // Autobahn, Haupt, Straße, Bahn, Nebenstraße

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
  bhash: new SpatialHash(512), thash: new SpatialHash(512), shash: new SpatialHash(512), ihash: null,
  bunker: null, safeR: 1050, chunks: new Map(), safes: [], ebase: null, ownCar: null, ownSpot: null, heli: null, heliPad: null, heliBase: null,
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
  // exakte Prüfung: berührt irgendeine Straße (inkl. Gehweg) das Gebäude?
  const roadHits = (b, pad) => { const r = Math.hypot(b.w, b.h) / 2 + 120; for (const sg of WORLD.shash.query(b.x - r, b.y - r, b.x + r, b.y + r)) { const L = Math.hypot(sg.bx - sg.ax, sg.by - sg.ay); const n = Math.max(1, Math.ceil(L / 14)); for (let k = 0; k <= n; k++) { const x = sg.ax + (sg.bx - sg.ax) * k / n, y = sg.ay + (sg.by - sg.ay) * k / n; if (pointInOBB(x, y, b, sg.w / 2 + pad)) return true; } } return false; };
  // POI-Gebäude: an nächste Straße ausrichten und von Fahrbahnen wegschieben
  let bid = 0;
  const addB = (b) => { b.id = bid++; WORLD.buildings.push(b); const r = Math.hypot(b.w, b.h) / 2; WORLD.bhash.insert(b, b.x - r, b.y - r, b.x + r, b.y + r); };
  const overlapsB = (b, pad = 6) => { const r = Math.hypot(b.w, b.h) / 2 + pad; for (const o of WORLD.bhash.query(b.x - r, b.y - r, b.x + r, b.y + r)) if (obbOverlap({ ...b, w: b.w + pad * 2, h: b.h + pad * 2 }, o)) return true; return false; };
  const roadClear = (b, pad) => { const cs = obbCorners(b); cs.push([b.x, b.y]); for (let i = 0; i < 4; i++) cs.push([(cs[i][0] + cs[(i + 1) % 4][0]) / 2, (cs[i][1] + cs[(i + 1) % 4][1]) / 2]); for (const [x, y] of cs) if (roadDist(x, y, 300, false)[0] < pad) return false; return !obbCorners(b).some(([x, y]) => inWater(x, y)); };
  const setDoor = (b, side) => { const c = Math.cos(b.a), s = Math.sin(b.a); const ly = side * b.h / 2; b.door = { x: b.x - s * ly, y: b.y + c * ly, nx: -s * side, ny: c * side }; };
  for (const p of GEO.POI) {
    const b = { x: p.x, y: p.y, w: p.w, h: p.h, a: 0, kind: p.kind, name: p.n, color: p.color, brand: p.brand, poi: true, seed: rng.int(1, 1e9) };
    if (p.kind === 'plaza') { WORLD.plaza = b; continue; }
    const [, s] = roadDist(b.x, b.y, 1600, true);
    let side = 1;
    if (s) {
      b.a = Math.atan2(s.by - s.ay, s.bx - s.ax); if (b.a > Math.PI / 2) b.a -= Math.PI; if (b.a < -Math.PI / 2) b.a += Math.PI;
      const nx = -Math.sin(b.a), ny = Math.cos(b.a); const [, , qx, qy] = segDist2(b.x, b.y, s.ax, s.ay, s.bx, s.by);
      side = ((b.x - qx) * nx + (b.y - qy) * ny) >= 0 ? 1 : -1;
    }
    // freien Bauplatz spiralförmig um die echte Position suchen (keine Straße, kein Wasser, kein anderes Gebäude)
    const ok = () => !roadHits(b, 30) && roadClear(b, 24) && !overlapsB(b, 30);
    if (!ok()) { const ox = b.x, oy = b.y; let found = false;
      for (let shrink = 1; shrink >= 0.6 && !found; shrink -= 0.1) { const w0 = p.w * shrink, h0 = p.h * shrink; b.w = w0; b.h = h0;
        for (let r = 40; r <= 2400 && !found; r += 40) for (let k = 0, n = Math.max(8, Math.round(r / 40)); k < n; k++) { const an = k / n * TAU; b.x = ox + Math.cos(an) * r; b.y = oy + Math.sin(an) * r; if (ok()) { found = true; break; } } }
      if (!found) { b.x = ox; b.y = oy; b.w = p.w; b.h = p.h; }
      const [, s2] = roadDist(b.x, b.y, 1600, true); if (s2) { const nx = -Math.sin(b.a), ny = Math.cos(b.a); const [, , qx, qy] = segDist2(b.x, b.y, s2.ax, s2.ay, s2.bx, s2.by); side = ((b.x - qx) * nx + (b.y - qy) * ny) >= 0 ? 1 : -1; }
    }
    setDoor(b, -side);
    b.roof = 'flat';
    if (p.kind === 'church') b.roof = 'church';
    if (p.kind === 'bunker') { b.roof = 'bunker'; WORLD.bunker = b; }
    addB(b);
  }
  // Nebenstraßen-Raster in Wohn-/Gewerbegebieten
  for (const z of GEO.zones) {
    const sp = z.k === 'res' ? 1050 : 1450; const bb = polyBBox(z.p); const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    const diag = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0) / 2 + sp;
    for (const ang of [z.ang, z.ang + Math.PI / 2]) {
      const ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
      for (let k = -Math.ceil(diag / sp); k <= Math.ceil(diag / sp); k++) {
        const ox = cx + vx * k * sp + vx * rng.range(-80, 80), oy = cy + vy * k * sp + vy * rng.range(-80, 80);
        let run = [];
        const flush = () => { if (run.length > 6) addRoad({ n: z.n, t: 4, p: run.filter((_, i) => i % 2 === 0 || i === run.length - 1) }); run = []; };
        for (let t = -diag; t <= diag; t += 50) {
          const wob = Math.sin(t * 0.0015 + k) * 40;
          const x = ox + ux * t + vx * wob, y = oy + uy * t + vy * wob;
          const ok = pointInPoly(x, y, z.p) && !nearWater(x, y, 80) && inRed(x, y) && roadDist(x, y, 160)[0] > 10 && !WORLD.bhash.query(x - 200, y - 200, x + 200, y + 200).some(b => pointInOBB(x, y, b, 150));
          if (ok) run.push([x, y]); else { if (run.length && roadDist(x, y, 160)[0] <= 10 && !WORLD.bhash.query(x - 200, y - 200, x + 200, y + 200).some(b => pointInOBB(x, y, b, 150))) run.push([x, y]); flush(); }
        }
        flush();
      }
    }
  }
  // Wohnhäuser entlang Straßen
  const roofCols = ['#8b3a2e', '#7a3328', '#5c3a30', '#45403d', '#3b3f45', '#6e2f25', '#7d4a33', '#4f4f4f', '#97452f'];
  const FAIL = { zone: 0, road: 0, over: 0, ok: 0 }; WORLD.FAIL = FAIL;
  for (const road of WORLD.roads) {
    if (road.t === 0 || road.t === 3) continue;
    const pts = road.pts; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1]; if (total < 150) continue;
    const at = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const L = cum[i] - cum[i - 1] || 1; const f = clamp((d - cum[i - 1]) / L, 0, 1); const ux = (pts[i][0] - pts[i - 1][0]) / L, uy = (pts[i][1] - pts[i - 1][1]) / L; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, ux, uy]; };
    for (const side of [1, -1]) {
      let t = rng.range(30, 100);
      while (t < total - 80) {
        const [px, py, ux0, uy0] = at(t); const nx = -uy0, ny = ux0;
        const z = inZone(px + nx * side * 200, py + ny * side * 200);
        if (!z) { FAIL.zone++; t += 80; continue; }
        const ind = z.k === 'ind'; const center = z.n === 'Ratingen Mitte' || z.n === 'Ratingen West';
        const apt = !ind && rng() < (center ? 0.5 : 0.16);
        const w = ind ? rng.range(380, 650) : apt ? rng.range(420, 600) : rng.range(260, 340);
        const h = ind ? rng.range(300, 480) : apt ? rng.range(280, 330) : rng.range(230, 290);
        const [qx, qy, ux, uy] = at(t + w / 2); const nnx = -uy, nny = ux; const a = Math.atan2(uy, ux);
        const set = road.w / 2 + 26 + (ind ? rng.range(40, 90) : rng.range(30, 70));
        let placed = false;
        for (let row = 0; row < 1; row++) {
          const off = set + h / 2 + row * (h + rng.range(16, 28));
          const b = { x: qx + nnx * side * off, y: qy + nny * side * off, w, h, a: a + rng.range(-0.03, 0.03), kind: ind ? rng.pick(['industrial', 'industrial', 'garage']) : (apt && row === 0) ? 'apartment' : 'house', zone: z.n, seed: rng.int(1, 1e9) };
          if (b.kind === 'house' && row === 1) { b.w = rng.range(40, 56); b.h = rng.range(36, 46); }
          if (!inRed(b.x, b.y) || !pointInPoly(b.x, b.y, z.p)) { FAIL.zone++; continue; }
          if (!roadClear(b, 14)) { FAIL.road++; continue; } if (roadHits(b, 24)) { FAIL.hits = (FAIL.hits || 0) + 1; continue; }
          if (overlapsB(b, ind ? 30 : 20)) { FAIL.over++; continue; }
          FAIL.ok++; placed = true;
          b.roof = b.kind !== 'house' ? 'flat' : rng() < 0.82 ? 'gable' : 'hip';
          b.roofCol = b.kind === 'house' ? rng.pick(roofCols) : null;
          b.damaged = rng() < 0.12; b.solar = b.kind === 'house' && rng() < 0.12; b.chimney = b.roof !== 'flat' && rng() < 0.6;
          setDoor(b, -side);
          addB(b);
          if (b.kind === 'house' && rng() < 0.45) WORLD.trees.push({ x: b.x + nnx * side * (b.h / 2 + 60) + rng.range(-80, 80), y: b.y + nny * side * (b.h / 2 + 60) + rng.range(-80, 80), r: rng.range(30, 48), v: rng.int(0, 5), small: true });
        }
        t += placed ? w + (ind ? rng.range(60, 120) : rng.range(40, 90)) : 50;
      }
    }
  }
  // Lücken in Wohngebieten mit Hinterhaus-Bebauung füllen
  for (const z of GEO.zones) {
    if (z.k !== 'res') continue; const bb = polyBBox(z.p); const ca = Math.cos(z.ang), sa = Math.sin(z.ang);
    for (let i = 0; i < (bb.x1 - bb.x0) * (bb.y1 - bb.y0) / 1e9; i++) {
      const x = rng.range(bb.x0, bb.x1), y = rng.range(bb.y0, bb.y1); if (!pointInPoly(x, y, z.p) || !inRed(x, y)) continue;
      const [d, s] = roadDist(x, y, 160); if (!s || d > 140) continue;
      const a = Math.atan2(s.by - s.ay, s.bx - s.ax); const b = { x, y, w: rng.range(38, 54), h: rng.range(34, 46), a, kind: 'house', zone: z.n, seed: rng.int(1, 1e9) };
      if (!roadClear(b, 8) || overlapsB(b, 8)) continue;
      const nx = -Math.sin(a), ny = Math.cos(a); const [, , qx, qy] = segDist2(x, y, s.ax, s.ay, s.bx, s.by); const side = ((x - qx) * nx + (y - qy) * ny) >= 0 ? 1 : -1;
      b.roof = rng() < 0.82 ? 'gable' : 'hip'; b.roofCol = rng.pick(roofCols); b.damaged = rng() < 0.12; b.solar = rng() < 0.12; b.chimney = rng() < 0.6;
      setDoor(b, -side); addB(b);
    }
  }
  // Abschluss: alles, was doch noch eine Straße berührt, wird entfernt (POIs bleiben, wurden verschoben)
  { const keep = WORLD.buildings.filter(b => b.poi || !roadHits(b, 18)); WORLD.removedB = WORLD.buildings.length - keep.length; WORLD.buildings = keep; WORLD.bhash = new SpatialHash(512); keep.forEach((b, i) => { b.id = i; const r = Math.hypot(b.w, b.h) / 2; WORLD.bhash.insert(b, b.x - r, b.y - r, b.x + r, b.y + r); }); }
  // Bäume: Wald, Parks, Straßenbäume
  const treeOk = (x, y, r) => { if (!inRed(x, y) || inWater(x, y) || nearWater(x, y, 20)) return false; if (roadDist(x, y, 200)[0] < r * 0.4 + 10) return false; for (const b of WORLD.bhash.query(x - 60, y - 60, x + 60, y + 60)) if (pointInOBB(x, y, b, r * 0.5)) return false; return true; };
  for (const f of GEO.forest) { const bb = polyBBox(f); for (let x = bb.x0; x < bb.x1; x += 140) for (let y = bb.y0; y < bb.y1; y += 140) { const tx = x + rng.range(-50, 50), ty = y + rng.range(-50, 50); if (!pointInPoly(tx, ty, f) || fbm(tx * 0.0008, ty * 0.0008, 5) < 0.33) continue; const r = rng.range(48, 85); if (treeOk(tx, ty, r)) WORLD.trees.push({ x: tx, y: ty, r, v: rng.int(0, 5), conifer: rng() < 0.3 }); } }
  for (const p of GEO.parks) { const bb = polyBBox(p.p); for (let x = bb.x0; x < bb.x1; x += 200) for (let y = bb.y0; y < bb.y1; y += 200) { const tx = x + rng.range(-80, 80), ty = y + rng.range(-80, 80); if (!pointInPoly(tx, ty, p.p) || rng() < 0.45) continue; const r = rng.range(45, 80); if (treeOk(tx, ty, r)) WORLD.trees.push({ x: tx, y: ty, r, v: rng.int(0, 5) }); } }
  // freie Wiese: vereinzelte Bäume/Büsche
  for (let i = 0; i < 9000; i++) { const tx = rng.range(0, GEO.W), ty = rng.range(0, GEO.H); if (inZone(tx, ty) || inForest(tx, ty)) continue; const r = rng.range(30, 70); if (treeOk(tx, ty, r)) WORLD.trees.push({ x: tx, y: ty, r, v: rng.int(0, 5), small: r < 40 }); }
  for (const s of WORLD.segs) if (s.t === 1 && rng() < 0.5) { const sd = rng() < 0.5 ? 1 : -1; const len = Math.hypot(s.bx - s.ax, s.by - s.ay); const nx = -(s.by - s.ay) / len, ny = (s.bx - s.ax) / len; const tx = (s.ax + s.bx) / 2 + nx * sd * (s.w / 2 + 30), ty = (s.ay + s.by) / 2 + ny * sd * (s.w / 2 + 30); if (treeOk(tx, ty, 10)) WORLD.trees.push({ x: tx, y: ty, r: rng.range(40, 60), v: rng.int(0, 5) }); }
  for (const t of WORLD.trees) { t.dead = !inYellow(t.x, t.y) || rng() < 0.08; WORLD.thash.insert(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); }
  // Autos: geparkt, Unfälle, Autobahnstau
  const models = ['golf', 'golf', 'kombi', 'mercedes', 'polo', 'transporter', 'kombi', 'polo'];
  const carCols = ['#8b1e1e', '#1f3a5f', '#d8d4c8', '#2f2f2f', '#5d6a3a', '#a8a8a8', '#c27a1a', '#3a5f7a', '#6a1f4a', '#e0c060', '#1e4d2b'];
  const addCar = (x, y, a, model, opts = {}) => { if (!inYellow(x, y) && !opts.ring) return; if (inWater(x, y)) return; for (const b of WORLD.bhash.query(x - 100, y - 100, x + 100, y + 100)) if (pointInOBB(x, y, b, 70)) return; for (const c of WORLD.cars) if (dist2(c.x, c.y, x, y) < 150 * 150) return; const c = mkCar(x, y, a, model, rng, opts); if (c) WORLD.cars.push(c); };
  for (const s of WORLD.segs) {
    if (s.t === 3) continue; const len = Math.hypot(s.bx - s.ax, s.by - s.ay); if (len < 100) continue;
    const ux = (s.bx - s.ax) / len, uy = (s.by - s.ay) / len, nx = -uy, ny = ux, a = Math.atan2(uy, ux);
    const p = s.t === 0 ? 0.7 : s.t === 1 ? 0.25 : 0.12;
    if (rng() < p) {
      const t = rng.range(0.1, 0.9) * len; const sd = rng() < 0.5 ? 1 : -1;
      const off = s.t === 0 ? sd * rng.range(20, 60) : sd * (s.w / 2 - 22);
      const crash = s.t === 0 || rng() < 0.15;
      addCar(s.ax + ux * t + nx * off, s.ay + uy * t + ny * off, a + (sd < 0 ? Math.PI : 0) + (crash ? rng.range(-0.6, 0.6) : rng.range(-0.05, 0.05)), s.t === 0 && rng() < 0.1 ? 'lkw' : rng.pick(models), { color: rng.pick(carCols), wreck: crash && rng() < 0.35, ring: true });
    }
  }
  // Parkplätze vor Supermärkten etc.
  for (const b of WORLD.buildings) if (b.poi && ['supermarket', 'hardware', 'electronics', 'hospital', 'arena', 'pool', 'gas', 'police', 'fire', 'military', 'garage'].includes(b.kind)) {
    const n = b.kind === 'police' ? 3 : b.kind === 'military' ? 4 : rng.int(1, 4);
    for (let i = 0; i < n; i++) { const off = rng.range(-b.w / 2 + 70, b.w / 2 - 70); const ca = Math.cos(b.a), sa = Math.sin(b.a); const d = 130 + rng.range(0, 120); const x = b.door.x + b.door.nx * d + ca * off, y = b.door.y + b.door.ny * d + sa * off; const model = b.kind === 'police' ? 'polizei' : b.kind === 'military' ? 'wolf' : b.kind === 'fire' ? 'transporter' : rng.pick(models); addCar(x, y, Math.atan2(b.door.ny, b.door.nx) + rng.range(-0.15, 0.15), model, { color: b.kind === 'fire' ? '#b71c1c' : rng.pick(carCols) }); }
  }
  // Leichen & Waffen am Boden
  const placeFree = (pred, tries = 50) => { for (let i = 0; i < tries; i++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!inYellow(x, y) || inWater(x, y)) continue; let bad = false; for (const b of WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40)) if (pointInOBB(x, y, b, 30)) { bad = true; break; } if (bad) continue; if (pred && !pred(x, y)) continue; return [x, y]; } return null; };
  const nearRoad = (x, y) => roadDist(x, y, 300)[0] < 150;
  for (let i = 0; i < 1100; i++) { const p = placeFree(nearRoad); if (!p) continue; const kind = rng.pick(['civ', 'civ', 'civ', 'civ', 'police', 'soldier', 'hunter']); WORLD.corpses.push(mkCorpse(p[0], p[1], kind, rng)); }
  // Soldaten am Checkpoint, Polizei an der Wache
  for (const b of WORLD.buildings) { if (b.kind === 'military') for (let i = 0; i < 5; i++) WORLD.corpses.push(mkCorpse(b.door.x + rng.range(-300, 300) + b.door.nx * 200, b.door.y + rng.range(-150, 150) + b.door.ny * 200, 'soldier', rng)); if (b.kind === 'police') for (let i = 0; i < 2; i++) WORLD.corpses.push(mkCorpse(b.door.x + b.door.nx * 140 + rng.range(-140, 140), b.door.y + b.door.ny * 140 + rng.range(-140, 140), 'police', rng)); }
  const groundW = [['messer', 5], ['baseball', 5], ['brechstange', 5], ['machete', 3], ['axt', 1.5], ['glock', 3], ['p99', 2], ['revolver', 1.5], ['shotgun', 1.5], ['mp5', 0.7], ['k98', 0.8], ['ak', 0.5], ['g36', 0.4], ['9mm', 3, 6, 18], ['12g', 2, 4, 10], ['kanister', 2], ['wasser', 2], ['suppe', 2], ['verband', 2]];
  LOOT.ground = groundW;
  for (let i = 0; i < 1500; i++) { const p = placeFree(); if (!p) continue; const it = rollLoot('ground', rng, 1)[0]; if (it) WORLD.items.push({ x: p[0], y: p[1], a: rng.range(0, TAU), item: it }); }
  // Bunker-Umgebung: Sandsäcke, Feuertonnen, Scheinwerfer
  const bk = WORLD.bunker; if (bk) {
    for (let i = 0; i < 90; i++) { const ang = i / 90 * TAU; if (Math.abs(angDiff(ang, Math.atan2(bk.door.ny, bk.door.nx))) < 0.12) continue; WORLD.props.push({ t: 'sand', x: bk.x + Math.cos(ang) * 760, y: bk.y + Math.sin(ang) * 760, a: ang + Math.PI / 2 }); }
    for (let i = 0; i < 3; i++) { const ang = Math.atan2(bk.door.ny, bk.door.nx) + (i - 1) * 0.9; WORLD.props.push({ t: 'fire', x: bk.x + Math.cos(ang) * 380, y: bk.y + Math.sin(ang) * 380 }); }
    WORLD.props.push({ t: 'flag', x: bk.door.x + bk.door.nx * 90 + 160, y: bk.door.y + bk.door.ny * 90 });
    // Startauto neben dem Bunker
    // Dein eigenes Auto: steht immer vor dem Bunker und lässt sich in der Werkstatt tunen
    const oc = mkCar(bk.door.x + bk.door.nx * 330 + 200, bk.door.y + bk.door.ny * 330, Math.atan2(bk.door.ny, bk.door.nx) + Math.PI / 2, 'golf', rng, { color: '#7a2a1a', fuel: 12 });
    oc.own = true; oc.hp = 100; oc.rust = 0; oc.glass = false; oc.doorsOpen = false; oc.loot = []; oc.searched = true; WORLD.cars.push(oc); WORLD.ownCar = oc; WORLD.ownSpot = { x: oc.x, y: oc.y, a: oc.a };
    WORLD.safes.push({ x: bk.x, y: bk.y, r: WORLD.safeR, n: 'Bunker Volkardey', bunker: true });
  }
  // Feindliche Militärbasis rund um den Bundeswehr-Checkpoint
  const mb = WORLD.buildings.find(b => b.kind === 'military'); if (mb) {
    mb.name = 'Militärbasis (feindlich)'; const R0 = 720; WORLD.ebase = { x: mb.x, y: mb.y, r: R0, n: mb.name };
    const gate = Math.atan2(mb.door.ny, mb.door.nx);
    for (let i = 0; i < 110; i++) { const ang = i / 110 * TAU; if (Math.abs(angDiff(ang, gate)) < 0.1 || Math.abs(angDiff(ang, gate + Math.PI)) < 0.07) continue; const x = mb.x + Math.cos(ang) * R0, y = mb.y + Math.sin(ang) * R0; if (inWater(x, y) || WORLD.bhash.query(x - 30, y - 30, x + 30, y + 30).some(b => pointInOBB(x, y, b, 10))) continue; WORLD.props.push({ t: 'sand', x, y, a: ang + Math.PI / 2 }); }
    for (let i = 0; i < 4; i++) { const ang = gate + Math.PI / 4 + i * Math.PI / 2; WORLD.props.push({ t: 'tower', x: mb.x + Math.cos(ang) * (R0 - 70), y: mb.y + Math.sin(ang) * (R0 - 70), a: ang }); }
    for (const s of [-1, 1]) WORLD.props.push({ t: 'barricade', x: mb.x + Math.cos(gate) * (R0 + 60) + Math.cos(gate + Math.PI / 2) * s * 70, y: mb.y + Math.sin(gate) * (R0 + 60) + Math.sin(gate + Math.PI / 2) * s * 70, a: gate + Math.PI / 2 });
    for (let i = 0; i < 10; i++) { const ang = rng.range(0, TAU), d = rng.range(260, R0 - 120); const x = mb.x + Math.cos(ang) * d, y = mb.y + Math.sin(ang) * d; if (WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40).some(b => pointInOBB(x, y, b, 20))) continue; WORLD.props.push({ t: 'crate', x, y, a: rng.range(0, TAU) }); for (const it of rollLoot('military', rng, rng.int(1, 2))) WORLD.items.push({ x: x + rng.range(-40, 40), y: y + rng.range(-40, 40), a: rng.range(0, TAU), item: it }); }
    for (let i = 0; i < 3; i++) WORLD.props.push({ t: 'fire', x: mb.x + rng.range(-400, 400), y: mb.y + rng.range(-400, 400) });
    // Hubschrauber-Landeplatz mit vollgetanktem Militär-Heli
    const pad = findPad(mb.x, mb.y, [330, 420, 500], gate + Math.PI); if (pad) { clearTrees(pad.x, pad.y, 300); WORLD.heliBase = pad; WORLD.props.push({ t: 'helipad', x: pad.x, y: pad.y, a: pad.a }); WORLD.heli = mkHeli(pad); }
  }
  if (bk) { const pad = findPad(bk.x, bk.y, [440, 520, 600], Math.atan2(bk.door.ny, bk.door.nx) + Math.PI); if (pad) { clearTrees(pad.x, pad.y, 300); WORLD.heliPad = pad; WORLD.props.push({ t: 'helipad', x: pad.x, y: pad.y, a: pad.a }); } }
  // Kleine sichere Außenposten über die ganze Karte verteilt
  { const cand = []; const bb = polyBBox(GEO.yellow);
    for (let x = bb.x0; x < bb.x1; x += 600) for (let y = bb.y0; y < bb.y1; y += 600) { const px = x + rng.range(-200, 200), py = y + rng.range(-200, 200);
      if (!inYellow(px, py) || polyEdgeDist(px, py, GEO.yellow) < 900 || nearWater(px, py, 300)) continue; const rd = roadDist(px, py, 700)[0]; if (rd < 200 || rd > 650) continue;
      if (WORLD.bhash.query(px - 450, py - 450, px + 450, py + 450).some(b => pointInOBB(px, py, b, 330))) continue; cand.push([px, py]); }
    const far = (x, y) => { let m = 1e9; for (const s of WORLD.safes) m = Math.min(m, dist(x, y, s.x, s.y)); if (WORLD.ebase) m = Math.min(m, dist(x, y, WORLD.ebase.x, WORLD.ebase.y) * 1.3); return m; };
    for (let n = 0; n < 6 && cand.length; n++) { let best = null, bd = 0; for (const c of cand) { const d = far(c[0], c[1]); if (d > bd) { bd = d; best = c; } } if (!best || bd < 3500) break;
      const [x, y] = best; let lb = null, ld = 1e9; for (const l of GEO.labels) { const dd = dist(x, y, l.x, l.y); if (dd < ld && !WORLD.safes.some(o => o.n.endsWith(l.t))) { ld = dd; lb = l; } }
      const cxm = (bb.x0 + bb.x1) / 2, cym = (bb.y0 + bb.y1) / 2; const dir = ['Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest', 'Nord', 'Nordost'][Math.round(((Math.atan2(y - cym, x - cxm) + TAU) % TAU) / (TAU / 8)) % 8];
      const nm = 'Außenposten ' + (lb && ld < 9000 ? lb.t : dir);
      for (const t of WORLD.thash.query(x - 360, y - 360, x + 360, y + 360)) if (dist(t.x, t.y, x, y) < 360) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
      const s = { x, y, r: 420, n: nm }; WORLD.safes.push(s);
      for (let i = 0; i < 40; i++) { const ang = i / 40 * TAU; if (i % 20 === 0) continue; WORLD.props.push({ t: 'sand', x: x + Math.cos(ang) * 300, y: y + Math.sin(ang) * 300, a: ang + Math.PI / 2 }); }
      WORLD.props.push({ t: 'tent', x: x - 60, y: y - 40, a: rng.range(0, TAU) }); WORLD.props.push({ t: 'fire', x: x + 70, y: y + 30 }); WORLD.props.push({ t: 'flag', x: x + 130, y: y - 90 }); WORLD.props.push({ t: 'crate', x: x + 20, y: y + 110, a: 0.3 });
    } }
  // Feindliche Militär-Bunker: kleine Stellungen mit Wachen draußen und Beute drinnen
  { WORLD.ebunkers = []; const bb = polyBBox(GEO.yellow); const cand = [];
    for (let x = bb.x0; x < bb.x1; x += 700) for (let y = bb.y0; y < bb.y1; y += 700) { const px = x + rng.range(-250, 250), py = y + rng.range(-250, 250);
      if (!inYellow(px, py) || polyEdgeDist(px, py, GEO.yellow) < 1000 || nearWater(px, py, 400)) continue; const rd = roadDist(px, py, 900)[0]; if (rd < 260 || rd > 850) continue;
      if (WORLD.bhash.query(px - 600, py - 600, px + 600, py + 600).some(o => pointInOBB(px, py, o, 450))) continue; cand.push([px, py]); }
    const far = (x, y) => { let m = 1e9; for (const o of WORLD.safes) m = Math.min(m, dist(x, y, o.x, o.y)); if (WORLD.ebase) m = Math.min(m, dist(x, y, WORLD.ebase.x, WORLD.ebase.y)); for (const o of WORLD.ebunkers) m = Math.min(m, dist(x, y, o.x, o.y)); return m; };
    for (let n = 0; n < 4 && cand.length; n++) { let best = null, bd = 0; for (const c of cand) { const d = far(c[0], c[1]) + rng.range(0, 600); if (d > bd) { bd = d; best = c; } } if (!best || bd < 3000) break;
      const [x, y] = best; let lb = null, ld = 1e9; for (const l of GEO.labels) { const dd = dist(x, y, l.x, l.y); if (dd < ld && !WORLD.ebunkers.some(o => o.n.endsWith(' ' + l.t))) { ld = dd; lb = l; } }
      const b = { x, y, w: 280, h: 200, a: rng.range(-0.6, 0.6), kind: 'ebunker', name: 'Feindbunker ' + (lb ? lb.t : n + 1), poi: true, roof: 'bunker', seed: rng.int(1, 1e9) };
      if (overlapsB(b, 60)) continue; setDoor(b, 1); addB(b);
      for (const t of WORLD.thash.query(x - 560, y - 560, x + 560, y + 560)) if (dist(t.x, t.y, x, y) < 560) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
      for (let i = 0; i < 44; i++) { const ang = i / 44 * TAU; const da = Math.atan2(b.door.ny, b.door.nx); if (Math.abs(angDiff(ang, da)) < 0.48) continue; WORLD.props.push({ t: 'sand', x: x + Math.cos(ang) * 420, y: y + Math.sin(ang) * 420, a: ang + Math.PI / 2 }); }
      for (const s2 of [-1, 1]) WORLD.props.push({ t: 'tower', x: x + Math.cos(b.a) * 330 * s2, y: y + Math.sin(b.a) * 330 * s2, a: b.a });
      for (let i = 0; i < 3; i++) { const ang = Math.atan2(b.door.ny, b.door.nx) + Math.PI + rng.range(-1.6, 1.6); WORLD.props.push({ t: rng() < 0.5 ? 'crate' : 'barricade', x: x + Math.cos(ang) * 260, y: y + Math.sin(ang) * 260, a: rng.range(0, TAU) }); }
      WORLD.ebunkers.push({ x, y, r: 520, n: b.name, b });
      // Militärfahrzeuge im Feindbunker: vollgetankt, gepanzert, mit Beute im Laderaum
      const ca = Math.cos(b.a), sa = Math.sin(b.a), nx = b.door.nx, ny = b.door.ny; const want = n % 2 === 0 ? ['wolf', 'lkw'] : ['wolf'];
      want.forEach((model, j) => { const along = (j ? -1 : 1) * 105, out = model === 'lkw' ? 250 : 215;
        const vx = x + ca * along + nx * out, vy = y + sa * along + ny * out; const veh = mkCar(vx, vy, Math.atan2(ny, nx), model, rng, { color: model === 'lkw' ? '#4b5320' : '#556b2f', fuel: model === 'lkw' ? 80 : 45 });
        Object.assign(veh, { wreck: false, hp: 100, rust: 0, glass: false, doorsOpen: false, mil: true, maxFuel: model === 'lkw' ? 80 : 45, tArm: model === 'lkw' ? 0.35 : 0.5, tSpd: model === 'lkw' ? 0.85 : 1.15, tAcc: model === 'lkw' ? 0.8 : 1.2, tGrip: 1.15, loot: rollLoot('military', rng, rng.int(2, 4)), locked: true });
        WORLD.cars.push(veh); }); } }
  // Überlebende, die man anheuern kann (Begleiter)
  { WORLD.npcs = []; const NAMES = ['Mira', 'Tobi', 'Hakan', 'Svenja', 'Olli', 'Lena', 'Dragan', 'Frieda', 'Kemal', 'Ute'];
    const GUNS = [['glock', 120], ['p99', 130], ['revolver', 160], ['shotgun', 220], ['mp5', 260], ['k98', 280], ['ak', 340], ['g36', 380]];
    const SH = ['#5a3a2a', '#2a4a6a', '#6a2a2a', '#3a5a3a', '#5a5a5a', '#7a6a3a', '#2a2a3a'], PA = ['#2e2e34', '#3a3020', '#1e2a3a', '#4a4a3a'], HA = ['#3a2a1a', '#1a1a1a', '#8a6a3a', '#b0a070', '#6a2a1a'], SK = ['#c99a74', '#e0b48c', '#8a5a3a', '#b88a64'];
    for (let i = 0; i < NAMES.length; i++) { let p = null; for (let k = 0; k < 40 && !p; k++) { const q = placeFree(nearRoad); if (!q) continue; if (WORLD.safes.some(o => dist(q[0], q[1], o.x, o.y) < o.r + 1500)) continue; if (WORLD.ebase && dist(q[0], q[1], WORLD.ebase.x, WORLD.ebase.y) < 2000) continue; if (WORLD.ebunkers.some(o => dist(q[0], q[1], o.x, o.y) < 1500)) continue; if (WORLD.npcs.some(o => dist(q[0], q[1], o.hx, o.hy) < 3000)) continue; p = q; }
      if (!p) continue; const [w, cost] = GUNS[i % GUNS.length];
      WORLD.npcs.push({ id: i, name: NAMES[i], x: p[0], y: p[1], hx: p[0], hy: p[1], a: rng.range(0, TAU), w, w0: w, cost, hp: 100, mode: 'free', ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0,
        look: { skin: rng.pick(SK), shirt: rng.pick(SH), pants: rng.pick(PA), hair: rng.pick(HA), backpack: rng() < 0.6 ? '#5a4a2a' : null, cap: rng() < 0.35, capC: rng.pick(SH), vest: rng() < 0.3 ? '#3a3a2a' : null } }); } }
  // Brandfässer & Barrikaden in der Stadt
  for (let i = 0; i < 340; i++) { const p = placeFree(nearRoad); if (p) WORLD.props.push({ t: rng() < 0.3 ? 'fire' : rng() < 0.5 ? 'barrel' : 'barricade', x: p[0], y: p[1], a: rng.range(0, TAU) }); }
  // Strahlungswarnschilder entlang der gelben Grenze
  const Y = GEO.yellow; for (let i = 0; i < Y.length; i++) { const [ax, ay] = Y[i], [bx, by] = Y[(i + 1) % Y.length]; const L = Math.hypot(bx - ax, by - ay); for (let t = 0; t < L; t += 700) WORLD.props.push({ t: 'sign', x: ax + (bx - ax) * t / L, y: ay + (by - ay) * t / L }); }
  // Bau-Grundstücke: freie Flächen, auf denen Spieler ihre eigene Basis bauen können
  { WORLD.plots = []; const prng = RNG(seed ^ 0x5a17); const bb = polyBBox(GEO.yellow); const cand = []; const PR = 340;
    for (let x = bb.x0; x < bb.x1; x += 500) for (let y = bb.y0; y < bb.y1; y += 500) { const px = x + prng.range(-150, 150), py = y + prng.range(-150, 150);
      if (!inYellow(px, py) || polyEdgeDist(px, py, GEO.yellow) < 1100 || nearWater(px, py, PR + 80)) continue; const rd = roadDist(px, py, 900)[0]; if (rd < PR + 40 || rd > 800) continue;
      if (WORLD.bhash.query(px - 700, py - 700, px + 700, py + 700).some(b => pointInOBB(px, py, b, PR + 60))) continue;
      if (WORLD.cars.some(c => dist2(c.x, c.y, px, py) < (PR + 120) ** 2)) continue; cand.push([px, py]); }
    const far = (x, y) => { let m = 1e9; for (const o of WORLD.safes) m = Math.min(m, dist(x, y, o.x, o.y) - o.r); if (WORLD.ebase) m = Math.min(m, dist(x, y, WORLD.ebase.x, WORLD.ebase.y) - 1400); for (const o of WORLD.ebunkers) m = Math.min(m, dist(x, y, o.x, o.y) - 900); for (const o of WORLD.plots) m = Math.min(m, dist(x, y, o.x, o.y) * 0.5); return m; };
    for (let n = 0; n < 14 && cand.length; n++) { let best = null, bd = 0; for (const c of cand) { const d = far(c[0], c[1]) + prng.range(0, 300); if (d > bd) { bd = d; best = c; } } if (!best || bd < 900) break;
      const [x, y] = best; cand.splice(cand.indexOf(best), 1); let lb = null, ld = 1e9; for (const l of GEO.labels) { const dd = dist(x, y, l.x, l.y); if (dd < ld) { ld = dd; lb = l; } }
      const same = WORLD.plots.filter(o => o.lb === (lb ? lb.t : '')).length; const name = 'Grundstück ' + (lb ? lb.t : 'Ratingen') + (same ? ' ' + (same + 1) : '');
      for (const t of WORLD.thash.query(x - PR - 30, y - PR - 30, x + PR + 30, y + PR + 30)) if (dist(t.x, t.y, x, y) < PR + 30) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
      WORLD.props = WORLD.props.filter(o => dist2(o.x, o.y, x, y) > (PR + 30) ** 2); WORLD.items = WORLD.items.filter(o => dist2(o.x, o.y, x, y) > PR * PR); WORLD.corpses = WORLD.corpses.filter(o => dist2(o.x, o.y, x, y) > PR * PR);
      WORLD.plots.push({ id: WORLD.plots.length, x, y, r: PR, n: name, lb: lb ? lb.t : '' }); }
    // Grundstücke so groß machen, wie der Platz ringsum erlaubt (Mitte bleibt gleich)
    const freeAt = (x, y, R2, pl) => !WORLD.bhash.query(x - R2 - 400, y - R2 - 400, x + R2 + 400, y + R2 + 400).some(b => pointInOBB(x, y, b, R2 + 40)) && roadDist(x, y, R2 + 120)[0] >= R2 + 30 && !nearWater(x, y, R2 + 60) && polyEdgeDist(x, y, GEO.yellow) > R2 + 500
        && !WORLD.plots.some(o => o !== pl && dist(x, y, o.x, o.y) < R2 + o.r + 80) && !WORLD.safes.some(o => dist(x, y, o.x, o.y) < R2 + o.r + 150) && !WORLD.ebunkers.some(o => dist(x, y, o.x, o.y) < R2 + o.r + 300) && !(WORLD.ebase && dist(x, y, WORLD.ebase.x, WORLD.ebase.y) < R2 + 1500)
        && !WORLD.cars.some(c => dist2(c.x, c.y, x, y) < (R2 + 100) ** 2) && inYellow(x, y);
    // zusätzliche große Grundstücke
    { const big = []; for (let x = bb.x0; x < bb.x1; x += 400) for (let y = bb.y0; y < bb.y1; y += 400) { const px = x + prng.range(-120, 120), py = y + prng.range(-120, 120); if (freeAt(px, py, 600, null) && roadDist(px, py, 1300)[0] < 1100) big.push([px, py]); }
      for (let n = 0; n < 6 && big.length; n++) { let best = null, bd = 0; for (const c of big) { let m = 1e9; for (const o of WORLD.plots) m = Math.min(m, dist(c[0], c[1], o.x, o.y)); m += prng.range(0, 400); if (m > bd) { bd = m; best = c; } } if (!best || !freeAt(best[0], best[1], 600, null)) { big.splice(big.indexOf(best), 1); n--; continue; }
        const [x, y] = best; big.splice(big.indexOf(best), 1); let lb = null, ld = 1e9; for (const l of GEO.labels) { const dd = dist(x, y, l.x, l.y); if (dd < ld) { ld = dd; lb = l; } }
        const same = WORLD.plots.filter(o => o.lb === (lb ? lb.t : '')).length; WORLD.plots.push({ id: WORLD.plots.length, x, y, r: 600, n: 'Großes Grundstück ' + (lb ? lb.t : 'Ratingen') + (same ? ' ' + (same + 1) : ''), lb: lb ? lb.t : '', big: true }); } }
    for (const pl of WORLD.plots) { const { x, y } = pl; let r = pl.big ? 600 : PR;
      while (r < 700 && freeAt(x, y, r + 20, pl)) r += 20; pl.r = r;
      for (const t of WORLD.thash.query(x - r - 30, y - r - 30, x + r + 30, y + r + 30)) if (dist(t.x, t.y, x, y) < r + 30) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
      WORLD.props = WORLD.props.filter(o => dist2(o.x, o.y, x, y) > (r + 30) ** 2); WORLD.items = WORLD.items.filter(o => dist2(o.x, o.y, x, y) > r * r); WORLD.corpses = WORLD.corpses.filter(o => dist2(o.x, o.y, x, y) > r * r); } }
  W2.forest(seed); WILD.gen(seed, setDoor, overlapsB); W2.gen(seed, setDoor, overlapsB); XTR.gen(seed); FAC.gen(seed); DET.gen(seed); SYS.gen(seed); SEC.gen(seed);
  WORLD.trees = WORLD.trees.filter(t => !t.gone);
  WORLD.propHash = new SpatialHash(512); for (const p of WORLD.props) { const e = Math.max(40, p.cr || 0); WORLD.propHash.insert(p, p.x - e, p.y - e, p.x + e, p.y + e); }
  WORLD.ihash = new SpatialHash(256); for (const i of WORLD.items) WORLD.ihash.insert(i, i.x, i.y, i.x, i.y);
  WORLD.chash = new SpatialHash(256); for (const c of WORLD.corpses) WORLD.chash.insert(c, c.x, c.y, c.x, c.y);
}

function findPad(cx, cy, radii, a0) {
  for (const r of radii) for (let k = 0; k < 24; k++) { const ang = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26; const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
    if (!inYellow(x, y) || inWater(x, y) || nearWater(x, y, 150)) continue; if (WORLD.bhash.query(x - 260, y - 260, x + 260, y + 260).some(b => pointInOBB(x, y, b, 200))) continue; if (roadDist(x, y, 200)[0] < 130) continue; return { x, y, a: ang + Math.PI }; }
  return null;
}
function clearTrees(x, y, r) { for (const t of WORLD.thash.query(x - r, y - r, x + r, y + r)) if (dist(t.x, t.y, x, y) < r) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; } }
function mkHeli(p) { return { model: 'heli', heli: true, x: p.x, y: p.y, a: p.a, vx: 0, vy: 0, av: 0, spd: 0, w: 300, h: 80, alt: 0, vz: 0, fuel: 400, maxFuel: 400, hp: 100, rockets: 8, maxRockets: 8, rot: 0, mgT: 0, rkT: 0, dead: false, seed: 77, color: '#4b5320', loot: [], searched: true }; }
function mkCar(x, y, a, model, rng, o = {}) {
  const dims = { golf: [130, 56], polo: [120, 54], kombi: [148, 57], mercedes: [152, 58], transporter: [155, 62], polizei: [142, 57], wolf: [140, 60], lkw: [300, 78], motorrad: [84, 26], boot: [150, 56], wohnmobil: [215, 74] }[model];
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
  for (const c of GEO.creeks) { const p = sm('c' + c.n, c.p); if (!vis(polyBBox(p))) continue; linePath(g, p); g.strokeStyle = '#3a4a2a'; g.lineWidth = 44; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#3d5a5a'; g.lineWidth = 26; g.stroke(); }
  // Gewässer
  GEO.water.forEach((w, i) => { const p = sm('h' + i, w.p); if (!vis(polyBBox(p))) return; polyPath(g, p); g.strokeStyle = '#6b6248'; g.lineWidth = 50; g.stroke(); g.strokeStyle = '#4a5a3a'; g.lineWidth = 22; g.stroke(); g.fillStyle = pat(g, 'water'); g.fill(); const bb = polyBBox(p); const gr = g.createRadialGradient((bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2, 10, (bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2, Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0) / 2); gr.addColorStop(0, 'rgba(10,25,30,0.5)'); gr.addColorStop(1, 'rgba(60,90,80,0.1)'); g.fillStyle = gr; g.fill(); });
  // Marktplatz
  if (WORLD.plaza) { const p = WORLD.plaza; g.save(); g.translate(p.x, p.y); g.fillStyle = pat(g, 'cobble'); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
  // Straßen (zuerst Gehwege, dann Fahrbahn, dann Markierungen)
  const rs = WORLD.roads.filter(r => vis(r.bb)).sort((a, b) => (b.t === 4 ? 5 : b.t) - (a.t === 4 ? 5 : a.t));
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of rs) { if (r.t === 3 || r.t === 0) continue; linePath(g, r.pts); g.strokeStyle = pat(g, 'paving'); g.lineWidth = r.w + 70; g.stroke(); }
  for (const r of rs) if (r.t === 0) { linePath(g, r.pts); g.strokeStyle = '#5a5a4a'; g.lineWidth = r.w + 60; g.stroke(); }
  for (const r of rs) if (r.t === 3) { linePath(g, r.pts); g.strokeStyle = pat(g, 'gravel'); g.lineWidth = r.w + 24; g.stroke(); g.setLineDash([10, 22]); g.strokeStyle = '#4a3a2a'; g.lineWidth = r.w * 0.8; g.stroke(); g.setLineDash([]); for (const o of [-24, 24]) { g.save(); g.strokeStyle = '#8a8a8a'; g.lineWidth = 5; g.beginPath(); const pts = r.pts; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; const x = pts[i][0] + nx * o, y = pts[i][1] + ny * o; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); } }
  for (const r of rs) { if (r.t === 3) continue; linePath(g, r.pts); g.strokeStyle = pat(g, 'asphalt'); g.lineWidth = r.w; g.stroke(); }
  for (const r of rs) {
    if (r.t === 3 || r.t === 4) continue; linePath(g, r.pts);
    if (r.t === 0) { g.strokeStyle = '#777'; g.lineWidth = 18; g.stroke(); g.strokeStyle = '#aaa'; g.lineWidth = 6; g.stroke(); g.setLineDash([110, 160]); g.strokeStyle = 'rgba(220,220,210,0.55)'; g.lineWidth = 5; for (const o of [-100, 100]) { g.beginPath(); offsetPath(g, r.pts, o); g.stroke(); } g.setLineDash([]); g.strokeStyle = 'rgba(230,230,220,0.6)'; for (const o of [-185, 185]) { g.beginPath(); offsetPath(g, r.pts, o); g.stroke(); } }
    else { g.setLineDash(r.t === 1 ? [90, 90] : [70, 100]); g.strokeStyle = 'rgba(225,225,210,0.55)'; g.lineWidth = 5; g.stroke(); g.setLineDash([]); }
  }
  // Risse, Ölflecken, Müll
  for (let i = 0; i < 26; i++) { const x = X0 + hash2(cx, cy, i) * CH, y = Y0 + hash2(cy, cx, i + 99) * CH; const [d] = roadDist(x, y, 40); const h = hash2(i, cx * 7 + cy, 3);
    if (d < 0) { if (h < 0.4) { g.strokeStyle = 'rgba(15,15,15,0.6)'; g.lineWidth = 1; g.beginPath(); let px = x, py = y; g.moveTo(px, py); for (let k = 0; k < 7; k++) { px += hash2(i, k, 1) * 20 - 10; py += hash2(k, i, 2) * 20 - 10; g.lineTo(px, py); } g.stroke(); } else if (h < 0.6) { g.fillStyle = 'rgba(10,10,15,0.35)'; g.beginPath(); g.ellipse(x, y, 10 + h * 10, 6 + h * 6, h * 6, 0, TAU); g.fill(); } else if (h < 0.7) { g.fillStyle = 'rgba(70,60,40,0.5)'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); } }
    else if (h < 0.3) { g.fillStyle = ['#ccc', '#8a5a2a', '#3a5a8a', '#ddd'][(h * 40 | 0) % 4]; g.globalAlpha = 0.7; g.fillRect(x, y, 3 + h * 6, 2 + h * 3); g.globalAlpha = 1; } }
  // Gebäude
  const bs = WORLD.bhash.query(X0 - 50, Y0 - 50, X1 + 50, Y1 + 50);
  for (const b of bs) drawBuildingFoot(g, b);
  for (const b of bs) drawParking(g, b);
  W2.ground(g, vis);
  // Sperrzone (zwischen gelb und rot) und Außenbereich
  g.save(); polyPath(g, GEO.yellow); g.rect(X1 + 10, Y0 - 10, -(CH + 20), CH + 20); g.clip('evenodd');
  g.fillStyle = 'rgba(95,120,25,0.30)'; g.fillRect(X0, Y0, CH, CH);
  for (let y = Y0; y < Y1; y += 24) for (let x = X0; x < X1; x += 24) { const n = fbm(x * 0.004, y * 0.004, 9); g.fillStyle = `rgba(${60 + n * 80 | 0},${90 + n * 90 | 0},20,${0.12 + n * 0.25})`; g.fillRect(x, y, 24, 24); }
  g.restore();
  g.save(); polyPath(g, GEO.red); g.rect(X1 + 10, Y0 - 10, -(CH + 20), CH + 20); g.clip('evenodd'); g.fillStyle = pat(g, 'ash'); g.fillRect(X0, Y0, CH, CH); g.fillStyle = 'rgba(40,60,10,0.45)'; g.fillRect(X0, Y0, CH, CH); g.restore();
  // Absperrung (gelb-schwarz) entlang der gelben Grenze
  polyPath(g, GEO.yellow); g.lineWidth = 20; g.strokeStyle = '#1a1a1a'; g.stroke(); g.setLineDash([30, 30]); g.strokeStyle = '#e8c21a'; g.lineWidth = 14; g.stroke(); g.setLineDash([]);
  polyPath(g, GEO.red); g.lineWidth = 6; g.strokeStyle = 'rgba(160,20,20,0.6)'; g.stroke();
  g.restore();
}
function offsetPath(g, pts, o) { for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const x = pts[i][0] - (b[1] - a[1]) / L * o, y = pts[i][1] + (b[0] - a[0]) / L * o; i ? g.lineTo(x, y) : g.moveTo(x, y); } }

function drawBuildingFoot(g, b) { // Sockel/Gehweg um Gebäude
  g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-b.w / 2 - 8, -b.h / 2 - 8, b.w + 16, b.h + 16); g.fillStyle = pat(g, 'paving'); g.fillRect(-b.w / 2 - 6, -b.h / 2 - 6, b.w + 12, b.h + 12); g.restore();
}
function drawParking(g, b) {
  if (!b.door) return;
  // Weg zur Tür
  g.save(); g.translate(b.door.x, b.door.y); g.rotate(Math.atan2(b.door.ny, b.door.nx) - Math.PI / 2); g.fillStyle = pat(g, 'paving'); g.fillRect(-22, 0, 44, b.poi ? 60 : 110); g.restore();
  if (!b.poi || !['supermarket', 'hardware', 'electronics', 'gas', 'arena', 'pool', 'hospital', 'police', 'fire', 'military', 'garage', 'fastfood', 'station'].includes(b.kind)) return;
  g.save(); g.translate(b.door.x, b.door.y); g.rotate(Math.atan2(b.door.ny, b.door.nx) - Math.PI / 2);
  const d = b.kind === 'gas' ? 380 : 300; g.fillStyle = pat(g, 'asphalt'); g.fillRect(-b.w / 2 - 30, 0, b.w + 60, d);
  g.strokeStyle = 'rgba(230,230,220,0.55)'; g.lineWidth = 3; if (b.kind !== 'gas') for (let x = -b.w / 2; x <= b.w / 2; x += 80) { g.beginPath(); g.moveTo(x, 90); g.lineTo(x, 250); g.stroke(); }
  g.restore();
}
