'use strict';
// ===== Paket 3: größere Wälder, Campingplätze, Hochsitze, Gefängnis, Einkaufszentrum, U-Bahn, Kraftwerk, Flughafen =====
const W2 = { camps: [], yards: [], runways: [], ubahn: [] };

// ---------- Wälder: neue Waldgebiete + dichtere bestehende Wälder (eigener Zufall, ändert sonst nichts) ----------
W2.forest = (seed) => {
  const rng = RNG(seed ^ 0x51f0e); const bb = polyBBox(GEO.yellow); const base = GEO.forest.slice(); const add = [];
  const blob = (cx, cy, r) => { const n = 24, pts = [], ph = rng() * 10, ph2 = rng() * 10; for (let i = 0; i < n; i++) { const a = i / n * TAU; const rr = r * (0.78 + 0.16 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 5 + ph2) + rng.range(-0.05, 0.05)); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return pts; };
  const blocked = (x, y, r) => WORLD.safes.some(o => dist(x, y, o.x, o.y) < o.r + r * 0.6 + 200) || (WORLD.bunker && dist(x, y, WORLD.bunker.x, WORLD.bunker.y) < r + 900) || (WORLD.ebase && dist(x, y, WORLD.ebase.x, WORLD.ebase.y) < r + 1200);
  for (let k = 0; k < 2500 && add.length < 11; k++) {
    const ext = add.length < 5; let x, y; const r = rng.range(1000, 2100);
    if (ext) { const f = rng.pick(base); const v = rng.pick(f); const a = rng.range(0, TAU); x = v[0] + Math.cos(a) * r * 0.6; y = v[1] + Math.sin(a) * r * 0.6; }
    else { x = rng.range(bb.x0, bb.x1); y = rng.range(bb.y0, bb.y1); }
    if (!inYellow(x, y) || polyEdgeDist(x, y, GEO.yellow) < 900 || inZone(x, y) || nearWater(x, y, 250) || blocked(x, y, r)) continue;
    if (WORLD.bhash.query(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7).length > 5) continue;
    if (!ext && base.some(f => pointInPoly(x, y, f) || polyEdgeDist(x, y, f) < r + 500)) continue;
    if (add.some(o => dist(o.x, o.y, x, y) < o.r + r)) continue;
    add.push({ x, y, r, p: blob(x, y, r) });
  }
  for (const f of add) GEO.forest.push(f.p);
  W2.newForests = add.length;
  const treeOk = (x, y, r) => { if (!inRed(x, y) || inWater(x, y) || nearWater(x, y, 20) || inZone(x, y)) return false; if (roadDist(x, y, 200)[0] < r * 0.4 + 10) return false; for (const b of WORLD.bhash.query(x - 80, y - 80, x + 80, y + 80)) if (pointInOBB(x, y, b, r * 0.5 + 10)) return false; if (blocked(x, y, 0)) return false; return true; };
  const plant = (tx, ty, r, con) => { const t = { x: tx, y: ty, r, v: rng.int(0, 5), conifer: rng() < con }; t.dead = !inYellow(tx, ty) || rng() < 0.06; WORLD.trees.push(t); WORLD.thash.insert(t, tx - r, ty - r, tx + r, ty + r); return t; };
  let n = 0;
  for (const f of add) { const b = polyBBox(f.p); const con = rng.range(0.15, 0.7); for (let x = b.x0; x < b.x1; x += 118) for (let y = b.y0; y < b.y1; y += 118) { const tx = x + rng.range(-45, 45), ty = y + rng.range(-45, 45); if (!pointInPoly(tx, ty, f.p) || fbm(tx * 0.0009, ty * 0.0009, 7) < 0.24) continue; const r = rng.range(46, 88); if (treeOk(tx, ty, r)) { plant(tx, ty, r, con); n++; } } }
  // bestehende Wälder dichter machen (Lücken zwischen dem alten Raster füllen)
  for (const f of base) { const b = polyBBox(f); for (let x = b.x0 + 70; x < b.x1; x += 140) for (let y = b.y0 + 70; y < b.y1; y += 140) { const tx = x + rng.range(-40, 40), ty = y + rng.range(-40, 40); if (!pointInPoly(tx, ty, f) || fbm(tx * 0.0008, ty * 0.0008, 5) < 0.4) continue; const r = rng.range(44, 80); if (treeOk(tx, ty, r) && !WORLD.thash.query(tx - 50, ty - 50, tx + 50, ty + 50).some(o => dist(o.x, o.y, tx, ty) < 70)) { plant(tx, ty, r, 0.35); n++; } } }
  W2.addedTrees = n;
};

// ---------- Neue Orte & Gebäude ----------
W2.gen = (seed, setDoor, overlapsB) => {
  const rng = RNG(seed ^ 0x2b77d); let bid = WORLD.buildings.reduce((m, b) => Math.max(m, b.id), 0) + 1;
  const clearT = (x, y, r) => { for (const t of WORLD.thash.query(x - r, y - r, x + r, y + r)) if (dist(t.x, t.y, x, y) < r) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; } };
  const add = (b, side = 1) => { if (overlapsB(b, 40)) return false; b.id = bid++; setDoor(b, side); WORLD.buildings.push(b); const r = Math.hypot(b.w, b.h) / 2; WORLD.bhash.insert(b, b.x - r, b.y - r, b.x + r, b.y + r); clearT(b.x, b.y, r + 40); clearT(b.door.x + b.door.nx * 70, b.door.y + b.door.ny * 70, 100); return true; };
  const label = (x, y) => { let lb = null, ld = 1e9; for (const l of GEO.labels) { const d = dist(x, y, l.x, l.y); if (d < ld) { ld = d; lb = l; } } return lb ? lb.t : 'Ratingen'; };
  const taken = []; // reservierte Flächen
  const free = (x, y, r, opt = {}) => inYellow(x, y) && polyEdgeDist(x, y, GEO.yellow) > r + 500 && !inWater(x, y) && !nearWater(x, y, opt.water ?? r * 0.6)
    && !WORLD.plots.some(o => dist(x, y, o.x, o.y) < o.r + r + 150) && !WORLD.safes.some(o => dist(x, y, o.x, o.y) < o.r + r + 300) && !WORLD.ebunkers.some(o => dist(x, y, o.x, o.y) < o.r + r + 300)
    && !(WORLD.ebase && dist(x, y, WORLD.ebase.x, WORLD.ebase.y) < r + 1600) && !taken.some(o => dist(x, y, o.x, o.y) < o.r + r + 400)
    && !WORLD.bhash.query(x - r - 100, y - r - 100, x + r + 100, y + r + 100).some(b => pointInOBB(x, y, b, r)) && roadDist(x, y, r + 60)[0] > (opt.road ?? r * 0.8);
  const find = (r, pred, opt, tries = 3000) => { for (let i = 0; i < tries; i++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (pred && !pred(x, y)) continue; if (free(x, y, r, opt)) { taken.push({ x, y, r }); return [x, y]; } } return null; };
  const roadAngle = (x, y) => { const [, s] = roadDist(x, y, 3000); return s ? Math.atan2(s.by - s.ay, s.bx - s.ax) : rng.range(0, TAU); };
  const CR = { ctent: 30, caravan: 44, ptable: 22, hochsitz: 26, pwall: 30, fence: 36, ctower: 150, chimney: 34, pylon: 22, atower: 38, plane: 0 };
  const prop = (t, x, y, a, extra) => { const p = Object.assign({ t, x, y, a: a || 0, cr: CR[t] }, extra || {}); WORLD.props.push(p); return p; };
  const ring = (cx, cy, w, h, a, step, t, gapSide) => { const ca = Math.cos(a), sa = Math.sin(a); const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    for (let s = 0; s < 4; s++) { const [ax, ay] = pts[s], [bx, by] = pts[(s + 1) % 4]; const L = Math.hypot(bx - ax, by - ay); for (let d = step / 2; d < L; d += step) { const u = ax + (bx - ax) * d / L, v = ay + (by - ay) * d / L; if (s === gapSide && Math.abs(u) < 110) continue; prop(t, cx + u * ca - v * sa, cy + u * sa + v * ca, a + Math.atan2(by - ay, bx - ax)); } } };

  // Hochsitze bei den Jagdhütten
  for (const h of WORLD.huts || []) for (let i = 0; i < 2; i++) { for (let k = 0; k < 12; k++) { const a = rng.range(0, TAU), d = rng.range(220, 520); const x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d; if (!inForest(x, y) || roadDist(x, y, 100)[0] < 60) continue; clearT(x, y, 60); prop('hochsitz', x, y, rng.range(0, TAU)); break; } }

  // Campingplätze
  W2.camps = [];
  for (let n = 0; n < 7; n++) { const p = find(460, (x, y) => !inForest(x, y) && (GEO.forest.some(f => polyEdgeDist(x, y, f) < 700) || nearWater(x, y, 900)) && roadDist(x, y, 1400)[0] < 1200, { water: 120, road: 480 }); if (!p) continue;
    const [x, y] = p; clearT(x, y, 480); const nm0 = 'Campingplatz ' + label(x, y); const same = W2.camps.filter(o => o.n.startsWith(nm0)).length; const c = { x, y, r: 440, n: nm0 + (same ? ' ' + (same + 1) : '') }; W2.camps.push(c);
    const ra = rng.range(0, TAU); const rb = { x: x + Math.cos(ra) * 330, y: y + Math.sin(ra) * 330, w: 96, h: 64, a: ra + Math.PI / 2, kind: 'camp', roof: 'gable', seed: rng.int(1, 1e9), name: c.n + ' · Rezeption', poi: true };
    add(rb, 1);
    const TC = ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#ef6c00', '#00838f'];
    for (let i = 0; i < 9; i++) { const a = rng.range(0, TAU), d = rng.range(60, 360); const tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d; if (dist(tx, ty, rb.x, rb.y) < 120) continue; prop('ctent', tx, ty, rng.range(0, TAU), { c: rng.pick(TC) }); }
    for (let i = 0; i < 4; i++) { const a = ra + Math.PI + (i - 1.5) * 0.55, d = rng.range(200, 330); prop('caravan', x + Math.cos(a) * d, y + Math.sin(a) * d, a + Math.PI / 2 + rng.range(-0.3, 0.3), { c: rng.pick(['#eeeeee', '#e8e0c8', '#dfe6ea']), s: rng.pick(['#1565c0', '#2e7d32', '#c62828', '#6d4c41']) }); }
    for (let i = 0; i < 2; i++) prop('fire', x + rng.range(-120, 120), y + rng.range(-120, 120));
    for (let i = 0; i < 3; i++) prop('ptable', x + rng.range(-250, 250), y + rng.range(-250, 250), rng.range(0, TAU));
    for (let i = 0; i < 6; i++) { const it = rollLoot('camp', rng, 1)[0]; if (it) WORLD.items.push({ x: x + rng.range(-320, 320), y: y + rng.range(-320, 320), a: rng.range(0, TAU), item: it }); }
    for (let i = 0; i < 3; i++) WORLD.corpses.push(mkCorpse(x + rng.range(-300, 300), y + rng.range(-300, 300), rng.pick(['civ', 'civ', 'hunter']), rng));
  }

  // Gefängnis
  { const p = find(700, (x, y) => !inZone(x, y) && roadDist(x, y, 2000)[0] < 1600); if (p) { const [x, y] = p; const a = roadAngle(x, y); clearT(x, y, 760);
    const b = { x, y, w: 520, h: 360, a, kind: 'prison', roof: 'flat', poi: true, seed: rng.int(1, 1e9), name: 'JVA Ratingen', color: '#5d4037', brand: '#ffffff' };
    if (add(b, 1)) { WORLD.prison = b; W2.yards.push({ x, y, w: 1180, h: 1000, a, c: 'concrete' }); ring(x, y, 1160, 980, a, 52, 'pwall', 2);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const ca = Math.cos(a), sa = Math.sin(a); prop('tower', x + (u * 560 * ca - v * 470 * sa), y + (u * 560 * sa + v * 470 * ca), a); }
      for (let i = 0; i < 4; i++) WORLD.corpses.push(mkCorpse(x + rng.range(-500, 500), y + rng.range(-420, 420), rng.pick(['police', 'civ']), rng)); } } }

  // Einkaufszentrum
  { const p = find(620, (x, y) => roadDist(x, y, 1500)[0] < 900, { road: 380 }); if (p) { const [x, y] = p; const a = roadAngle(x, y); clearT(x, y, 700);
    const b = { x, y, w: 640, h: 420, a, kind: 'mall', roof: 'flat', poi: true, seed: rng.int(1, 1e9), name: 'Einkaufszentrum ' + label(x, y), color: '#0d47a1', brand: '#ffd600' };
    if (add(b, 1)) { WORLD.mall = b; const ca = Math.cos(a), sa = Math.sin(a); const dx = b.door.nx, dy = b.door.ny; W2.yards.push({ x: x + dx * 330, y: y + dy * 330, w: 640, h: 220, a, c: 'park' });
      for (let i = 0; i < 6; i++) { const u = rng.range(-280, 280); prop(rng() < 0.5 ? 'barrel' : 'barricade', x + dx * rng.range(260, 400) + ca * u, y + dy * rng.range(260, 400) + sa * u, rng.range(0, TAU)); } } } }

  // Kraftwerk
  { const p = find(650, (x, y) => !inZone(x, y) || inZone(x, y, 'ind')); if (p) { const [x, y] = p; const a = roadAngle(x, y); clearT(x, y, 760);
    const b = { x, y, w: 480, h: 320, a, kind: 'power', roof: 'flat', poi: true, seed: rng.int(1, 1e9), name: 'Kraftwerk ' + label(x, y), color: '#f9a825', brand: '#1a1a1a' };
    if (add(b, 1)) { WORLD.power = b; const ca = Math.cos(a), sa = Math.sin(a); W2.yards.push({ x, y, w: 1200, h: 900, a, c: 'gravel' });
      for (const s of [-1, 1]) prop('ctower', x - b.door.nx * 400 + ca * s * 300, y - b.door.ny * 400 + sa * s * 300, 0);
      prop('chimney', x + ca * 300 + b.door.nx * 60, y + sa * 300 + b.door.ny * 60, 0); ring(x, y, 1180, 880, a, 70, 'fence', 2);
      for (let i = 0; i < 5; i++) prop('pylon', x + ca * (700 + i * 520), y + sa * (700 + i * 520), a); } } }

  // Flughafen: Landebahn, Terminal, Hangar, Tower, Flugzeuge
  { let done = false;
    for (const L of [3000, 2400, 1900]) { if (done) break;
      for (let i = 0; i < 2500 && !done; i++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!inYellow(x, y) || inZone(x, y)) continue; const a = rng() < 0.5 ? rng.range(-0.3, 0.3) : rng.range(0, TAU);
        const ca = Math.cos(a), sa = Math.sin(a); let ok = true;
        for (let u = -L / 2 - 200; u <= L / 2 + 200 && ok; u += 150) for (let v = -200; v <= 900 && ok; v += 150) { const px = x + u * ca - v * sa, py = y + u * sa + v * ca;
          if (!inYellow(px, py) || polyEdgeDist(px, py, GEO.yellow) < 300 || inWater(px, py) || nearWater(px, py, 60) || roadDist(px, py, 140)[0] < 40 || WORLD.bhash.query(px - 60, py - 60, px + 60, py + 60).some(b => pointInOBB(px, py, b, 50))
            || WORLD.plots.some(o => dist(px, py, o.x, o.y) < o.r + 200) || WORLD.safes.some(o => dist(px, py, o.x, o.y) < o.r + 200) || WORLD.ebunkers.some(o => dist(px, py, o.x, o.y) < o.r + 200) || taken.some(o => dist(px, py, o.x, o.y) < o.r + 200) || (WORLD.ebase && dist(px, py, WORLD.ebase.x, WORLD.ebase.y) < 1500)) ok = false; }
        if (!ok) continue; done = true; taken.push({ x, y, r: L / 2 });
        const R = { x, y, L, w: 240, a }; W2.runways.push(R); for (let u = -L / 2 - 200; u <= L / 2 + 200; u += 150) for (let v = -250; v <= 950; v += 150) clearT(x + u * ca - v * sa, y + u * sa + v * ca, 130);
        const tx = x - sa * 640 - ca * L * 0.12, ty = y + ca * 640 - sa * L * 0.12; const term = { x: tx, y: ty, w: 600, h: 240, a, kind: 'airport', roof: 'flat', poi: true, seed: rng.int(1, 1e9), name: 'Flughafen ' + label(x, y), color: '#eceff1', brand: '#0d47a1' };
        add(term, 1); WORLD.airport = term; const hx = x - sa * 600 + ca * L * 0.3, hy = y + ca * 600 + sa * L * 0.3; const hang = { x: hx, y: hy, w: 380, h: 300, a, kind: 'hangar', roof: 'flat', poi: true, seed: rng.int(1, 1e9), name: 'Flughafen · Hangar', color: '#607d8b', brand: '#ffffff' }; add(hang, -1); WORLD.hangar = hang;
        W2.yards.push({ x: x - sa * 400, y: y + ca * 400, w: L * 0.8, h: 260, a, c: 'apron' });
        prop('atower', x - sa * 520 + ca * L * 0.05, y + ca * 520 + sa * L * 0.05, a);
        prop('plane', x - sa * 420 - ca * L * 0.3, y + ca * 420 - sa * L * 0.3, a + 0.5, { c: '#eceff1', s: '#c62828', big: true });
        prop('plane', hx + sa * 300, hy - ca * 300, a + Math.PI / 2, { c: '#f5f5f5', s: '#1565c0' });
        prop('plane', x + ca * L * 0.38, y + sa * L * 0.38 + 30, a + 0.25, { c: '#9e9e9e', s: '#424242', wreck: true });
        for (let i = 0; i < 8; i++) { const u = rng.range(-L / 2, L / 2); prop(rng() < 0.6 ? 'barrel' : 'crate', x + u * ca - 250 * sa + rng.range(-60, 60), y + u * sa + 250 * ca + rng.range(-60, 60), rng.range(0, TAU)); }
        for (let i = 0; i < 5; i++) WORLD.corpses.push(mkCorpse(x + rng.range(-L / 3, L / 3) * ca - sa * rng.range(300, 700), y + rng.range(-L / 3, L / 3) * sa + ca * rng.range(300, 700), rng.pick(['civ', 'soldier']), rng));
      } } }

  // U-Bahn-Eingänge: an den Bahnhöfen, am Einkaufszentrum und am Flughafen
  W2.ubahn = []; const near = WORLD.buildings.filter(b => b.kind === 'station').concat([WORLD.mall, WORLD.airport].filter(Boolean));
  for (const t of near) { for (let k = 0; k < 200; k++) { const a = rng.range(0, TAU), d = rng.range(Math.hypot(t.w, t.h) / 2 + 80, Math.hypot(t.w, t.h) / 2 + 420); const x = t.door.x + Math.cos(a) * d, y = t.door.y + Math.sin(a) * d;
      if (!inYellow(x, y) || inWater(x, y) || roadDist(x, y, 120)[0] < 30) continue; const b = { x, y, w: 80, h: 56, a: rng.range(0, TAU), kind: 'ubahn', roof: 'bunker', poi: true, seed: rng.int(1, 1e9), name: 'U-Bahn ' + (t.kind === 'station' ? t.name.replace('Bahnhof ', '') : t.kind === 'mall' ? 'Einkaufszentrum' : 'Flughafen'), color: '#1565c0', brand: '#ffffff' };
      if (add(b, 1)) { W2.ubahn.push(b); break; } } }
};

// ---------- Innenräume ----------
W2.SIZES = { prison: [32, 24], mall: [36, 26], ubahn: [22, 10], tunnel: [44, 8], power: [28, 18], airport: [34, 16], hangar: [26, 18], camp: [12, 9] };
W2.interior = (I, kind, rng, place, along, wallV, wallH) => {
  const { W, H } = I; const zomb = (n, types, x0 = 1, y0 = 1, x1 = W - 2, y1 = H - 5) => { for (let i = 0; i < n; i++) for (let k = 0; k < 30; k++) { const x = rng.int(x0, x1), y = rng.int(y0, y1); if (I.grid[y][x] === 0 && !I.furn.some(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h)) { I.zombies.push(mkZombie(x * T + T / 2, y * T + T / 2, rng.pick(types), rng)); break; } } };
  const dossier = (ch, x, y) => { const o = place('dossier', x, y); if (o) o.ch = ch; };
  if (kind === 'prison') {
    I.floor = 'concrete'; I.light = 0.15;
    // Zellentrakte oben und unten, Gang in der Mitte, Wachraum rechts, Sondertrakt links
    const cx0 = 7, cx1 = W - 9; wallH(5, cx0, cx1, -9); wallH(H - 9, cx0, cx1, -9); wallV(cx0 - 1, 1, H - 2, (H / 2 | 0) - 1); wallV(cx1 + 1, 1, H - 2, (H / 2 | 0) - 1);
    for (let x = cx0; x <= cx1; x += 4) { wallV(x + 3, 1, 4, -9); wallV(x + 3, H - 8, H - 2, -9); I.grid[5][x + 1] = 0; I.grid[H - 9][x + 1] = 0; if (x + 2 <= cx1) { place('cot', x, 1); place('toilet', x + 2, 1); place('cot', x, H - 4); place('toilet', x + 2, H - 2); } }
    I.grid[H - 1][I.doorX] = 2; for (let y = H - 8; y < H - 1; y++) I.grid[y][I.doorX] = 0; for (let y = H - 8; y < H - 1; y++) I.grid[y][I.doorX + 1] = 0;
    // Wachraum
    for (let y = 2; y < H - 3; y += 2) place('locker', W - 2, y, 0, 'locker_police'); place('desk', cx1 + 3, 3, 0, 'desk'); place('gunsafe', cx1 + 3, H - 4, 0, 'gunsafe');
    // Sondertrakt (Geheimnis)
    place('armory', 1, 2, 0, 'prison'); place('gunsafe', 1, H - 4, 0, 'stash'); place('desk', 2, (H / 2 | 0) + 2, 0, 'desk'); dossier(12, 3, 1);
    for (const f of I.furn) if (f.type === 'gunsafe' || f.type === 'armory') f.locked = true;
    zomb(10, ['haeftling', 'haeftling', 'haeftling', 'brute'], cx0, 1, cx1, H - 2); zomb(3, ['polizist', 'haeftling'], cx1 + 2, 1, W - 3, H - 4); zomb(2, ['brute', 'haeftling'], 1, 1, cx0 - 2, H - 4);
  } else if (kind === 'mall') {
    I.floor = 'shop'; I.light = 0.3;
    const sw = 8; for (const [x0, y0, t] of [[1, 1, 'food'], [1 + sw + 1, 1, 'cloth'], [W - sw - 1, 1, 'elec'], [W - 2 * sw - 2, 1, 'drug']]) { wallV(x0 + sw, 1, 7, -9); wallH(8, x0, x0 + sw - 1, x0 + 3);
      if (t === 'food') { for (let y = 2; y < 7; y += 2) place('shelf', x0 + 1, y, 0, 'shelf_food'); place('cooler', x0 + 5, 2, 0, 'shelf_drink'); }
      if (t === 'cloth') { for (let y = 2; y < 7; y += 2) { place('wardrobe', x0 + 1, y, 0, 'mall_clothes'); place('wardrobe', x0 + 4, y, 0, 'mall_clothes'); } }
      if (t === 'elec') { for (let y = 2; y < 7; y += 2) place('shelf', x0 + 1, y, 0, 'electronics'); place('register', x0 + 5, 6); }
      if (t === 'drug') { for (let y = 2; y < 7; y += 2) place('shelf', x0 + 1, y, 0, 'shelf_drug'); }
    }
    // Food-Court und Sportladen unten
    for (let x = 4; x < W - 6; x += 6) place('table', x, 12); place('counter', 3, 16, 0, 'fastfood'); place('counter', 8, 16, 0, 'bakery'); place('counter', W - 12, 16, 0, 'fastfood');
    wallH(H - 7, W - 12, W - 2, W - 8); place('gunsafe', W - 3, H - 6, 0, 'gunshop'); place('shelf', W - 10, H - 5, 0, 'mall_sport'); place('shelf', W - 6, H - 5, 0, 'mall_sport'); place('plant', 14, 12); place('plant', 22, 12);
    zomb(16, ['walker', 'walker', 'runner', 'brute', 'schreier', 'blaehling', 'polizist']);
  } else if (kind === 'ubahn') {
    I.floor = 'tile2'; I.light = 0.25; place('train', 1, 1); for (let x = 3; x < W - 3; x += 5) place('pew', x, 5); place('register', W - 4, H - 3, 0, 'register'); zomb(rng.int(2, 4), ['walker', 'crawler', 'runner'], 1, 4, W - 2, H - 3);
  } else if (kind === 'tunnel') {
    I.floor = 'concrete'; I.light = 0.04; I.doorX = W - 3; for (let x = 1; x < W - 1; x++) I.grid[H - 1][x] = 1; I.grid[H - 1][I.doorX] = 2;
    for (let i = 0; i < 8; i++) place(rng.pick(['crate', 'pallet']), rng.int(5, W - 6), rng.int(1, H - 3), 0, rng() < 0.5 ? 'tools' : 'ground');
    place('train', rng.int(8, W - 22), 1); zomb(rng.int(7, 10), ['walker', 'crawler', 'runner', 'springer', 'walker'], 5, 1, W - 4, H - 2);
  } else if (kind === 'power') {
    I.floor = 'concrete'; I.light = 0.12; for (let x = 2; x < W - 8; x += 6) place('turbine', x, 3); wallV(W - 7, 1, H - 2, H - 5); place('switch', W - 5, 1); place('desk', W - 5, 4, 0, 'desk'); place('workbench', W - 5, 7, 0, 'garage'); for (let x = 2; x < W - 8; x += 4) place('crate', x, H - 4, 0, 'tools');
    zomb(7, ['bauarbeiter', 'bauarbeiter', 'walker', 'brute', 'glow']);
  } else if (kind === 'airport') {
    I.floor = 'tile2'; I.light = 0.3; for (let x = 2; x < W - 4; x += 5) place('counter', x, 3, 0, 'luggage'); for (let x = 2; x < W - 3; x += 4) for (let y = 7; y < H - 4; y += 3) place('koffer', x, y, 0, 'luggage');
    place('locker', 1, H - 4, 0, 'locker_police'); place('locker', 2, H - 4, 0, 'locker_police'); place('shelf', W - 5, H - 5, 0, 'dutyfree'); place('shelf', W - 9, H - 5, 0, 'dutyfree');
    zomb(11, ['walker', 'walker', 'runner', 'polizist', 'patient', 'schreier']);
  } else if (kind === 'hangar') {
    I.floor = 'concrete'; I.light = 0.15; place('planef', 6, 4); place('armory', 1, 1, 0, 'airport'); place('gunsafe', W - 2, 1, 0, 'airport'); place('workbench', 1, H - 4, 0, 'garage'); place('workbench', W - 3, H - 4, 0, 'garage'); dossier(13, W - 4, 1);
    for (const f of I.furn) if (f.type === 'armory' || f.type === 'gunsafe') f.locked = true; zomb(5, ['soldier', 'soldier', 'walker', 'brute'], 1, 1, W - 2, H - 3);
  } else if (kind === 'camp') {
    I.floor = 'wood'; place('shelf', 1, 1, 0, 'shelf_food'); place('fridge', W - 2, 1); place('desk', 4, 4, 0, 'desk'); place('wardrobe', W - 3, H - 4, 0, 'camp'); place('register', 2, H - 4, 0, 'register'); zomb(rng.int(0, 2), ['walker', 'crawler']);
  }
};
W2.has = (kind) => !!W2.SIZES[kind];

// ---------- Interaktion: U-Bahn fahren, Kraftwerk einschalten ----------
W2.powerOn = () => !!G.powerOn;
W2.powered = (pl) => !!(G.powerOn && WORLD.power && pl);
W2.furnIt = (f) => {
  if (f.type === 'train') { if (G.I.b.kind === 'tunnel') return { t: 'locked', label: 'Ein liegengebliebener Zug – hier geht es nicht weiter.' }; return { t: 'subway', label: G.powerOn ? '[E] U-Bahn fahren (Strom läuft)' : '[E] U-Bahn: kein Strom – zu Fuß durch den Tunnel gehen' }; }
  if (f.type === 'switch') return G.powerOn ? { t: 'locked', label: '⚡ Das Kraftwerk läuft – Strom für die ganze Stadt.' } : { t: 'power', label: '[E] Kraftwerk wieder anfahren (Werkzeug, 2× Panzertape, voller Kanister)' };
  return null;
};
W2.subwayMenu = () => {
  const cur = G.I.b; const list = W2.ubahn.filter(b => b !== cur);
  UI.info('U-Bahn · ' + cur.name, `<p class="muted">${G.powerOn ? 'Das Kraftwerk liefert Strom – die Züge fahren. Wähle dein Ziel.' : 'Kein Strom: Die Züge stehen still. Du kannst zu Fuß durch den dunklen Tunnel gehen – dort lauern Zombies. Repariere das Kraftwerk, damit die Bahn wieder fährt.'}</p>
    <div class="mbtn" style="flex-wrap:wrap">${list.map(b => `<button class="btn" onclick="W2.go(${b.id})">${G.powerOn ? '🚇' : '🔦'} ${escH(b.name.replace('U-Bahn ', ''))} · ${Math.round(dist(cur.x, cur.y, b.x, b.y) * 0.032)} m</button>`).join(' ')}</div>`);
};
W2.go = (id) => {
  const dest = W2.ubahn.find(b => b.id === id); const cur = G.scene === 'interior' && G.I.b; if (!dest || !cur) return; UI.close(); P.x = dest.door.x + dest.door.nx * 18; P.y = dest.door.y + dest.door.ny * 18;
  if (G.powerOn) { G.I = null; G.scene = 'world'; P.x = dest.door.x + dest.door.nx * 18; P.y = dest.door.y + dest.door.ny * 18; enterBuilding(dest); msg('🚇 Du fährst mit der U-Bahn nach ' + dest.name.replace('U-Bahn ', '') + '.', 'good'); return; }
  const tid = 900000 + Math.min(cur.id, dest.id) * 1000 + Math.max(cur.id, dest.id) % 1000;
  const tb = { id: tid, x: dest.x, y: dest.y, w: 80, h: 56, a: dest.a, kind: 'tunnel', seed: (cur.seed ^ dest.seed) >>> 0, door: dest.door, name: 'U-Bahn-Tunnel → ' + dest.name.replace('U-Bahn ', '') };
  G.I = null; G.scene = 'world'; enterBuilding(tb); P.x = 2 * T; P.y = (G.I.H / 2) * T; P.a = 0; msg('🔦 Dunkler Tunnel … Der Ausgang ist am anderen Ende (rechts).', 'warn');
};
W2.repairPower = () => {
  if (G.powerOn) return; const need = [['werkzeug', 1], ['klebeband', 2], ['kanister', 1]]; const miss = need.filter(([id, n]) => invCount(id) < n).map(([id, n]) => (n > 1 ? n + '× ' : '') + ITEMS[id].n);
  if (miss.length) { msg('Für das Kraftwerk fehlt dir: ' + miss.join(', '), 'warn'); AUDIO.S.empty(); return; }
  if (G.I.zombies.some(z => z.alive)) { msg('Erst alle Zombies im Kraftwerk erledigen!', 'warn'); return; }
  invTake('klebeband', 2); invTake('kanister', 1); G.powerOn = true; P.caps += 500; AUDIO.S.crash(); G.cam.shake = 5; save(true);
  msg('⚡ Das Kraftwerk läuft wieder! Strom für die ganze Stadt: Basen brauchen keinen Generator mehr, die U-Bahn fährt. +500 D-Mark', 'good');
};
W2.mapMarks = () => { const out = []; const mk = (b, t, l, c) => b && out.push({ x: b.x, y: b.y, t, l: l || b.name, c });
  mk(WORLD.prison, '⛓', 'Gefängnis', '#bcaaa4'); mk(WORLD.mall, '🛒', 'Einkaufszentrum', '#90caf9'); mk(WORLD.power, '⚡', 'Kraftwerk' + (G.powerOn ? ' (läuft)' : ''), G.powerOn ? '#ffeb3b' : '#9e9e9e'); mk(WORLD.airport, '✈', 'Flughafen', '#e0e0e0');
  for (const b of W2.ubahn) mk(b, 'U', b.name, '#64b5f6'); for (const c of W2.camps) out.push({ x: c.x, y: c.y, t: '⛺', l: c.n, c: '#a5d6a7' }); return out; };
// Bodenflächen: Landebahn, Höfe, Campingplätze
W2.ground = (g, vis) => {
  for (const y of W2.yards) { const r = Math.hypot(y.w, y.h) / 2; if (!vis({ x0: y.x - r, y0: y.y - r, x1: y.x + r, y1: y.y + r })) continue; g.save(); g.translate(y.x, y.y); g.rotate(y.a); g.fillStyle = pat(g, y.c === 'concrete' || y.c === 'apron' ? 'asphalt' : y.c === 'park' ? 'asphalt' : 'gravel'); g.globalAlpha = y.c === 'gravel' ? 0.8 : 1; g.fillRect(-y.w / 2, -y.h / 2, y.w, y.h); g.globalAlpha = 1;
    if (y.c === 'park') { g.strokeStyle = 'rgba(230,230,220,0.6)'; g.lineWidth = 4; for (let u = -y.w / 2 + 40; u < y.w / 2 - 20; u += 60) { g.beginPath(); g.moveTo(u, -y.h / 2 + 20); g.lineTo(u, -10); g.moveTo(u, 10); g.lineTo(u, y.h / 2 - 20); g.stroke(); } }
    g.restore(); }
  for (const c of W2.camps) { if (!vis({ x0: c.x - c.r, y0: c.y - c.r, x1: c.x + c.r, y1: c.y + c.r })) continue; g.beginPath(); g.arc(c.x, c.y, c.r, 0, TAU); g.fillStyle = 'rgba(110,140,60,0.55)'; g.fill(); g.strokeStyle = pat(g, 'gravel'); g.lineWidth = 40; g.beginPath(); g.arc(c.x, c.y, c.r * 0.6, 0, TAU); g.stroke(); }
  for (const R of W2.runways) { const r = R.L / 2 + 300; if (!vis({ x0: R.x - r, y0: R.y - r, x1: R.x + r, y1: R.y + r })) continue; g.save(); g.translate(R.x, R.y); g.rotate(R.a); g.fillStyle = pat(g, 'asphalt'); g.fillRect(-R.L / 2, -R.w / 2, R.L, R.w);
    g.fillStyle = 'rgba(240,240,230,0.85)'; for (let u = -R.L / 2 + 160; u < R.L / 2 - 160; u += 140) g.fillRect(u, -4, 70, 8); for (const s of [-1, 1]) { for (let k = -4; k <= 4; k++) g.fillRect(s * (R.L / 2 - 90) - 30, k * 22 - 6, 60, 12); g.fillRect(-R.L / 2 + 10, s * (R.w / 2 - 12) - 3, R.L - 20, 6); }
    g.fillStyle = 'rgba(255,214,0,0.7)'; g.fillRect(-R.L * 0.4, R.w / 2, 10, 400); g.restore(); }
};
W2.save = () => ({ pw: G.powerOn ? 1 : 0 });
W2.load = (d) => { G.powerOn = !!(d && d.pw); };
W2.reset = () => { G.powerOn = false; };
