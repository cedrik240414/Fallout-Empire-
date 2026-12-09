// ===== Spiellogik =====
'use strict';
ITEMS.caps = { id: 'caps', n: 'Kronkorken', cat: 'caps', stack: 999, v: 1 };
for (const [t, w, a, b] of [['zombie', 4, 1, 6], ['corpse_civ', 4, 2, 12], ['corpse_police', 2, 3, 10], ['corpse_soldier', 2, 5, 20], ['corpse_hunter', 2, 2, 10], ['register', 8, 4, 25], ['night', 3, 2, 10], ['desk', 3, 1, 8], ['car', 3, 1, 8], ['wardrobe', 2, 2, 8]]) LOOT[t].push(['caps', w, a, b]);
{ const og = ICON.get; ICON.get = (id, s = 64) => { if (id !== 'caps') return og(id, s); const k = 'caps@' + s; const cv = makeCanvas(s, s); const c = cv.getContext('2d'); c.scale(s / 64, s / 64); for (const [x, y] of [[22, 28], [40, 24], [32, 42]]) { const g = c.createRadialGradient(x - 3, y - 3, 1, x, y, 12); g.addColorStop(0, '#f0f0f0'); g.addColorStop(1, '#777'); c.fillStyle = '#555'; c.beginPath(); for (let i = 0; i < 21; i++) { const a = i / 21 * TAU, r = i % 2 ? 11 : 12.5; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.fillStyle = g; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.fillStyle = '#b71c1c'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); } return cv; }; const ou = ICON.url; ICON.url = id => id === 'caps' ? ICON.get('caps', 96).toDataURL() : ou(id); }

const SEED = 4088; // fester Seed => gleiche Stadt bei jedem Spielstart
const cv = document.getElementById('game'); const ctx = cv.getContext('2d');
const light = makeCanvas(10, 10); const lctx = light.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
function resize() { DPR = Math.min(window.devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; light.width = Math.ceil(VW / 2); light.height = Math.ceil(VH / 2); }
addEventListener('resize', resize); resize();

const G = {
  mode: 'title', scene: 'world', I: null, time: 8 * 60, day: 1, zombies: [], parts: [], decals: [], tracers: [], pending: [], msgs: [],
  cam: { x: 0, y: 0, zoom: 1.35, shake: 0 }, panel: null, search: null, weather: { rain: 0, target: 0, t: 60 }, stepT: 0, autosave: 60,
  stats: { kills: 0, looted: 0 },
};
const P = { x: 0, y: 0, a: 0, hp: 100, food: 80, water: 80, stam: 100, rad: 0, bleed: 0, inv: [], backpack: null, armor: null, weapon: null, caps: 40, car: null, lamp: false, battery: 100, phase: 0, swing: 0, swingT: 0, fireT: 0, reloadT: 0, kick: 0, flash: 0, moving: false, look: { skin: '#e0b896', shirt: '#5a5a3a', pants: '#3a3a30', hair: '#3a2a1a', backpack: null } };
const BASE_SLOTS = 10;
const cap = () => BASE_SLOTS + (P.backpack ? ITEMS[P.backpack.id].slots : 0);

// ---------- Meldungen ----------
function msg(t, cls = '') { const el = document.createElement('div'); el.textContent = t; if (cls) el.className = cls; const box = document.getElementById('msgs'); box.appendChild(el); while (box.children.length > 6) box.firstChild.remove(); setTimeout(() => el.remove(), 6200); }

// ---------- Inventar ----------
function invAdd(it) {
  if (it.id === 'caps') { P.caps += it.q; return true; }
  const d = ITEMS[it.id];
  if (d.stack > 1) for (const s of P.inv) if (s && s.id === it.id && s.q < d.stack) { const m = Math.min(d.stack - s.q, it.q); s.q += m; it.q -= m; if (it.q <= 0) return true; }
  while (P.inv.length < cap()) P.inv.push(null);
  const i = P.inv.findIndex(s => !s); if (i < 0 || i >= cap()) return false;
  P.inv[i] = it; return true;
}
function invCount(id) { return P.inv.reduce((s, it) => s + (it && it.id === id ? it.q : 0), 0); }
function invTake(id, n) { let left = n; for (let i = 0; i < P.inv.length && left > 0; i++) { const s = P.inv[i]; if (s && s.id === id) { const m = Math.min(s.q, left); s.q -= m; left -= m; if (s.q <= 0) { if (P.weapon === s) P.weapon = null; P.inv[i] = null; } } } return n - left; }
function invRemove(it) { const i = P.inv.indexOf(it); if (i >= 0) P.inv[i] = null; if (P.weapon === it) P.weapon = null; }
function dropItem(it, x = P.x, y = P.y) {
  invRemove(it); const e = { x: x + R.range(-12, 12), y: y + R.range(-12, 12), a: R.range(0, TAU), item: it };
  if (G.scene === 'interior') G.I.items.push(e); else { WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); }
}
function fitInventory() { // nach Rucksackwechsel überzählige Sachen fallen lassen
  const c = cap(); const keep = P.inv.filter(Boolean); const over = [];
  P.inv = []; for (const it of keep) { if (P.inv.length < c) P.inv.push(it); else over.push(it); }
  for (const it of over) { P.inv.push(it); dropItem(it); msg(ITEMS[it.id].n + ' fallen gelassen (kein Platz)', 'warn'); }
  while (P.inv.length < c) P.inv.push(null); P.inv.length = c;
}
function useItem(it) {
  const d = ITEMS[it.id];
  if (d.cat === 'weapon') { P.weapon = P.weapon === it ? null : it; msg(P.weapon ? d.n + ' ausgerüstet' : 'Waffe weggesteckt'); return; }
  if (d.cat === 'backpack') { const old = P.backpack; invRemove(it); P.backpack = it; if (old) { if (!invAdd(old)) { P.inv.push(old); dropItem(old); } } fitInventory(); P.look.backpack = { turnbeutel: '#1565c0', schulrucksack: '#7b1fa2', wanderrucksack: '#2e7d32', militaerrucksack: '#556b2f' }[it.id]; msg(d.n + ' angelegt: ' + cap() + ' Plätze', 'good'); return; }
  if (d.cat === 'armor') { const old = P.armor; invRemove(it); P.armor = it; if (old && !invAdd(old)) { P.inv.push(old); dropItem(old); } P.look.vest = it.id === 'weste' ? '#263238' : '#5b6236'; msg(d.n + ' angelegt', 'good'); return; }
  if (d.cat === 'food' || d.cat === 'drink' || d.cat === 'med') {
    if (d.food) P.food = clamp(P.food + d.food, 0, 100); if (d.water) P.water = clamp(P.water + d.water, 0, 100);
    if (d.hp) P.hp = clamp(P.hp + d.hp, 0, 100); if (d.rad) P.rad = clamp(P.rad + d.rad, 0, 100); if (d.stam) P.stam = 100; if (d.bleed) P.bleed = 0;
    (d.cat === 'drink' ? AUDIO.S.drink : AUDIO.S.eat)(); msg(d.n + ' verbraucht'); it.q--; if (it.q <= 0) invRemove(it); return;
  }
  if (d.cat === 'fuel') { const c = P.car || nearestCar(60); if (!c) { msg('Kein Auto in der Nähe zum Tanken', 'warn'); return; } if (c.wreck) { msg('Das Wrack fährt nie wieder.', 'warn'); return; } const add = Math.min(it.fuel, c.maxFuel - c.fuel); c.fuel += add; invRemove(it); invAdd(mkItem('leerkanister')); msg(`${add.toFixed(0)} L getankt – Tank: ${c.fuel.toFixed(0)} L`, 'good'); AUDIO.S.drink(); return; }
  if (d.repair) { const c = P.car || nearestCar(60); if (!c || c.wreck) { msg('Kein reparierbares Auto in der Nähe', 'warn'); return; } c.hp = Math.min(100, c.hp + d.repair); it.q--; if (it.q <= 0) invRemove(it); msg('Auto repariert: ' + (c.hp | 0) + '%', 'good'); return; }
  if (d.battery) { P.battery = Math.min(100, P.battery + d.battery); it.q--; if (it.q <= 0) invRemove(it); msg('Taschenlampe geladen: ' + (P.battery | 0) + '%', 'good'); return; }
  msg('Das kann man nur verkaufen.');
}

// ---------- Lärm ----------
function noise(x, y, r, scene = G.scene) {
  const list = scene === 'interior' ? G.I.zombies : G.zombies;
  for (const z of list) { if (!z.alive) continue; const d = dist(x, y, z.x, z.y); if (d < r && z.state !== 'chase') { z.state = 'investigate'; z.tx = x + R.range(-60, 60) * d / r; z.ty = y + R.range(-60, 60) * d / r; z.inv = 10; } }
  if (scene === 'interior' && r > 300) { const b = G.I.b; for (const z of G.zombies) if (z.alive && dist(b.door.x, b.door.y, z.x, z.y) < r * 0.7 && z.state !== 'chase') { z.state = 'investigate'; z.tx = b.door.x + b.door.nx * 20; z.ty = b.door.y + b.door.ny * 20; z.inv = 15; z.doorOf = b; } }
  G.noiseRing = { x, y, r, t: 0.6 };
}

// ---------- Welt-Kollision ----------
function collideWorld(o, r, isCar) {
  let px = 0, py = 0;
  for (const b of WORLD.bhash.query(o.x - 100, o.y - 100, o.x + 100, o.y + 100)) { const p = circleOBB(o.x + px, o.y + py, r, b); if (p) { px += p[0]; py += p[1]; } }
  for (const t of WORLD.thash.query(o.x - 40, o.y - 40, o.x + 40, o.y + 40)) { if (t.small) continue; const tr = t.r * 0.28 + r; const d = dist(o.x + px, o.y + py, t.x, t.y); if (d < tr && d > 0) { px += (o.x + px - t.x) / d * (tr - d); py += (o.y + py - t.y) / d * (tr - d); } }
  if (!isCar) for (const c of WORLD.cars) { if (c === P.car || Math.abs(c.x - o.x) > 80 || Math.abs(c.y - o.y) > 80) continue; const p = circleOBB(o.x + px, o.y + py, r, c); if (p) { px += p[0]; py += p[1]; } }
  for (const p of WORLD.propHash.query(o.x - 30, o.y - 30, o.x + 30, o.y + 30)) { if (p.t === 'sign' || p.t === 'flag') continue; const pr = (p.t === 'sand' ? 14 : 9) + r; const d = dist(o.x + px, o.y + py, p.x, p.y); if (d < pr && d > 0) { px += (o.x + px - p.x) / d * (pr - d); py += (o.y + py - p.y) / d * (pr - d); } }
  return [px, py];
}
function moveWorld(o, dx, dy, r, isPlayer) {
  const nx = o.x + dx, ny = o.y + dy;
  if (inWater(nx, ny)) { if (!inWater(o.x + dx, o.y)) { o.x += dx; } else if (!inWater(o.x, o.y + dy)) { o.y += dy; } return; }
  if (!inYellow(nx, ny)) { if (isPlayer) { radBorder(); } return; }
  o.x = nx; o.y = ny; const [px, py] = collideWorld(o, r); o.x += px; o.y += py;
}
let radWarnT = 0;
function radBorder() { if (radWarnT <= 0) { msg('☢ Sperrzone! Die Strahlung jenseits der Absperrung ist tödlich.', 'warn'); radWarnT = 4; } P.rad = Math.min(100, P.rad + 0.15); AUDIO.S.geiger(3); }
function nearestCar(r) { let best = null, bd = r; for (const c of WORLD.cars) { const d = dist(P.x, P.y, c.x, c.y) - Math.max(c.w, c.h) / 2; if (d < bd) { bd = d; best = c; } } return best; }

// ---------- Zeit, Licht ----------
function darkness() { const h = G.time / 60; let d; if (h < 5) d = 0.86; else if (h < 7.5) d = lerp(0.86, 0.05, (h - 5) / 2.5); else if (h < 19) d = 0.05; else if (h < 21.5) d = lerp(0.05, 0.86, (h - 19) / 2.5); else d = 0.86; return d; }
function timeStr() { const h = Math.floor(G.time / 60) % 24, m = Math.floor(G.time % 60); return `Tag ${G.day} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }

// ---------- Zombies spawnen ----------
function zoneDensity(x, y) { const z = inZone(x, y); if (z) return z.k === 'res' ? (z.n === 'Ratingen Mitte' ? 1.4 : 1) : 0.75; if (inForest(x, y)) return 0.25; return 0.4; }
function spawnZombies(dt) {
  if (G.scene !== 'world') return;
  const bk = WORLD.bunker; const near = G.zombies.filter(z => z.alive && dist2(z.x, z.y, P.x, P.y) < 1500 * 1500).length;
  const night = darkness() > 0.5 ? 1.4 : 1;
  const want = Math.min(70, Math.round((12 + 20 * zoneDensity(P.x, P.y)) * night * (1 + (G.day - 1) * 0.08)));
  G.spawnT = (G.spawnT || 0) - dt; if (near >= want || G.spawnT > 0) return; G.spawnT = near < want * 0.5 ? 0.1 : 0.6;
  for (let k = 0; k < 3; k++) {
    const ang = R.range(0, TAU), d = R.range(Math.max(VW, VH) / G.cam.zoom * 0.65 + 60, 1300);
    const x = P.x + Math.cos(ang) * d, y = P.y + Math.sin(ang) * d;
    if (!inYellow(x, y) || inWater(x, y)) continue; if (bk && dist(x, y, bk.x, bk.y) < WORLD.safeR + 500) continue;
    if (WORLD.bhash.query(x - 60, y - 60, x + 60, y + 60).some(b => pointInOBB(x, y, b, 10))) continue;
    const edge = polyEdgeDist(x, y, GEO.yellow) < 700; const r = R();
    let t = r < 0.58 ? 'walker' : r < 0.71 ? 'runner' : r < 0.79 ? 'crawler' : r < 0.85 ? 'brute' : r < 0.93 ? 'glow' : 'soldier';
    if (edge && R() < 0.35) t = 'glow';
    if (night > 1 && t === 'walker' && R() < 0.25) t = 'runner';
    const z = mkZombie(x, y, t); if (R() < 0.4) { z.state = 'wander'; } G.zombies.push(z); break;
  }
}

// ---------- Kampf ----------
function hitZombie(z, dmg, ax, ay, knock, list) {
  const arm = z.T.armor || 0; z.hp -= dmg * (1 - arm); z.flash = 1; z.state = 'chase'; z.kx += ax * knock; z.ky += ay * knock;
  bloodBurst(z.x, z.y, ax, ay, z.type === 'glow' ? '#7aa030' : '#6a0a0a', 8);
  if (z.hp <= 0 && z.alive) {
    z.alive = false; z.deadT = 0; G.stats.kills++; AUDIO.S.splat();
    const corpse = { x: z.x, y: z.y, a: Math.atan2(ay, ax), kind: 'zombie', zt: z.type, look: z.look, scale: z.T.scale, loot: rollLoot('zombie', R, R.int(0, 2)), searched: false, fresh: 1 };
    if (G.scene === 'interior') { G.I.corpses = G.I.corpses || []; G.I.corpses.push(corpse); } else { WORLD.corpses.push(corpse); WORLD.chash.insert(corpse, corpse.x, corpse.y, corpse.x, corpse.y); }
    addDecal(z.x, z.y, 'pool', z.type === 'glow' ? '#4a6a10' : '#4a0606', 16 * z.T.scale);
  }
}
function bloodBurst(x, y, ax, ay, col, n) { for (let i = 0; i < n; i++) { const s = R.range(40, 200), a = Math.atan2(ay, ax) + R.range(-0.7, 0.7); G.parts.push({ t: 'blood', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: R.range(0.25, 0.6), col, r: R.range(1, 2.5) }); } }
function addDecal(x, y, t, col, r) { const list = G.scene === 'interior' ? (G.I.decals2 = G.I.decals2 || []) : G.decals; list.push({ x, y, t, col, r, s: R.int(1, 1e6), a: R.range(0, TAU) }); if (list.length > 350) list.shift(); }

function fire() {
  const it = P.weapon; const d = it ? ITEMS[it.id].w : null;
  if (P.fireT > 0 || P.reloadT > 0) return;
  if (!d || d.type === 'melee') { // Nahkampf (Fäuste oder Waffe)
    const w = d || { dmg: 9, rate: 2.2, range: 26, arc: 0.9, noise: 20, knock: 50 };
    if (P.stam < 8) return; P.stam -= 8 + (d ? 4 : 0); P.fireT = 1 / w.rate; P.swingT = 0.28; AUDIO.S.swing();
    setTimeout(() => { const list = G.scene === 'interior' ? G.I.zombies : G.zombies; let hit = false; for (const z of list) { if (!z.alive) continue; const dd = dist(P.x, P.y, z.x, z.y); if (dd > w.range + 10 * z.T.scale) continue; if (Math.abs(angDiff(P.a, Math.atan2(z.y - P.y, z.x - P.x))) > w.arc) continue; const ax = Math.cos(P.a), ay = Math.sin(P.a); hitZombie(z, w.dmg * R.range(0.85, 1.15), ax, ay, w.knock / (z.T.scale * z.T.scale), list); hit = true; } if (hit) { AUDIO.S.hit(); G.cam.shake = 3; } noise(P.x, P.y, w.noise); }, 120);
    return;
  }
  if (it.ammo <= 0) { AUDIO.S.empty(); P.fireT = 0.25; if (invCount(d.ammo) > 0) reload(); else msg('Keine Munition: ' + ITEMS[d.ammo].n, 'warn'); return; }
  it.ammo--; P.fireT = 1 / d.rate; P.kick = 4; P.flash = 0.06; G.cam.shake = Math.max(G.cam.shake, 2 + d.recoil * 20);
  AUDIO.S.shot(it.id); noise(P.x, P.y, d.noise);
  const mx = P.x + Math.cos(P.a) * 22, my = P.y + Math.sin(P.a) * 22;
  for (let k = 0; k < (d.pellets || 1); k++) shootRay(mx, my, P.a + R.range(-d.spread, d.spread) * (P.moving ? 1.5 : 1), d);
  // Hülse
  G.parts.push({ t: 'shell', x: P.x + Math.cos(P.a + 1.6) * 6, y: P.y + Math.sin(P.a + 1.6) * 6, vx: Math.cos(P.a + 1.6) * R.range(60, 110), vy: Math.sin(P.a + 1.6) * R.range(60, 110), life: 3, rot: R.range(0, 6), col: it.id === 'shotgun' ? '#b71c1c' : '#c9a227' });
  G.parts.push({ t: 'smoke', x: mx, y: my, vx: Math.cos(P.a) * 20, vy: Math.sin(P.a) * 20, life: 0.8, r: 4 });
  P.a += R.range(-d.recoil, d.recoil);
}
function shootRay(ox, oy, a, d) {
  const dx = Math.cos(a), dy = Math.sin(a); let maxT = d.range; let pierce = d.pierce || 1;
  // Wände
  if (G.scene === 'world') {
    for (const b of WORLD.bhash.query(Math.min(ox, ox + dx * maxT) - 10, Math.min(oy, oy + dy * maxT) - 10, Math.max(ox, ox + dx * maxT) + 10, Math.max(oy, oy + dy * maxT) + 10)) { const t = rayOBB(ox, oy, dx, dy, b); if (t < maxT) maxT = t; }
    for (const c of WORLD.cars) { if (Math.abs(c.x - ox) > maxT + 60 || Math.abs(c.y - oy) > maxT + 60) continue; const t = rayOBB(ox, oy, dx, dy, c); if (t < maxT) { maxT = t; } }
  } else { for (let t = 0; t < maxT; t += 8) { const x = ox + dx * t, y = oy + dy * t; const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= G.I.W || ty >= G.I.H || G.I.grid[ty][tx] === 1) { maxT = t; break; } } }
  const list = G.scene === 'interior' ? G.I.zombies : G.zombies;
  const hits = [];
  for (const z of list) { if (!z.alive) continue; const rr = 9 * z.T.scale; const fx = z.x - ox, fy = z.y - oy; const t = fx * dx + fy * dy; if (t < 0 || t > maxT) continue; const px = fx - dx * t, py = fy - dy * t; if (px * px + py * py < rr * rr) hits.push([t, z]); }
  hits.sort((a, b) => a[0] - b[0]);
  let end = maxT;
  for (const [t, z] of hits) { const fall = clamp(1 - t / d.range * 0.4, 0.5, 1); hitZombie(z, d.dmg * fall * R.range(0.9, 1.1), dx, dy, 60, list); if (--pierce <= 0) { end = t; break; } }
  if (end === maxT) for (let i = 0; i < 4; i++) G.parts.push({ t: 'spark', x: ox + dx * maxT, y: oy + dy * maxT, vx: R.range(-80, 80) - dx * 60, vy: R.range(-80, 80) - dy * 60, life: R.range(0.1, 0.3) });
  G.tracers.push({ x0: ox, y0: oy, x1: ox + dx * end, y1: oy + dy * end, life: 0.07 });
}
function reload() {
  const it = P.weapon; if (!it) return; const d = ITEMS[it.id].w; if (d.type !== 'gun' || P.reloadT > 0) return;
  const need = d.mag - it.ammo; if (need <= 0) return; const have = invCount(d.ammo); if (!have) { msg('Keine ' + ITEMS[d.ammo].n, 'warn'); return; }
  P.reloadT = d.reload; AUDIO.S.reload(); noise(P.x, P.y, 60);
  P.reloadDone = () => { const got = invTake(d.ammo, need); it.ammo += got; };
}

// ---------- Interaktion ----------
function findInteract() {
  if (P.car) return { t: 'exitcar', label: '[F] Aussteigen' };
  if (G.scene === 'interior') {
    const I = G.I;
    const dx = (I.doorX + 0.5) * T, dy = (I.H - 1) * T; if (dist(P.x, P.y, dx, dy) < 40) return { t: 'exit', label: '[E] Gebäude verlassen' };
    let best = null, bd = 48;
    for (const f of I.furn) { const cx = clamp(P.x, f.x * T, (f.x + f.w) * T), cy = clamp(P.y, f.y * T, (f.y + f.h) * T); const d = dist(P.x, P.y, cx, cy); if (d < bd) { if (f.type === 'trader') { best = { t: 'shop', label: '[E] Mit Kalle handeln' }; bd = d; } else if (f.type === 'cot' && I.safe) { best = { t: 'sleep', label: '[E] Schlafen bis zum Morgen (speichert)' }; bd = d; } else if (f.type === 'stash') { best = { t: 'stash', f, label: '[E] Vorratskiste öffnen' }; bd = d; } else if (f.loot) { best = { t: 'search', f, label: f.searched ? `[E] ${f.n} (durchsucht${f.loot.length ? ', ' + f.loot.length + ' übrig' : ''})` : `[E halten] ${f.n} durchsuchen`, dur: f.searched ? 0 : 1.3 }; bd = d; } } }
    for (const c of (I.corpses || [])) { const d = dist(P.x, P.y, c.x, c.y); if (d < 30 && d < bd) { best = { t: 'corpse', c, label: c.searched ? '[E] Leiche (durchsucht)' : '[E halten] Leiche durchsuchen', dur: c.searched ? 0 : 1.5 }; bd = d; } }
    for (const g of I.items) { const d = dist(P.x, P.y, g.x, g.y); if (d < 30 && d < bd + 10) { best = { t: 'pickup', g, label: '[E] Aufheben: ' + ITEMS[g.item.id].n + (g.item.q > 1 ? ' ×' + g.item.q : '') }; bd = d; } }
    return best;
  }
  let best = null, bd = 40;
  for (const g of WORLD.ihash.query(P.x - 40, P.y - 40, P.x + 40, P.y + 40)) { const d = dist(P.x, P.y, g.x, g.y); if (d < bd) { best = { t: 'pickup', g, label: '[E] Aufheben: ' + ITEMS[g.item.id].n + (g.item.q > 1 ? ' ×' + g.item.q : '') }; bd = d; } }
  if (best) return best;
  for (const c of WORLD.chash.query(P.x - 40, P.y - 40, P.x + 40, P.y + 40)) { const d = dist(P.x, P.y, c.x, c.y); if (d < 30) return { t: 'corpse', c, label: c.searched ? `[E] Leiche (durchsucht${c.loot.length ? ', ' + c.loot.length + ' übrig' : ''})` : '[E halten] Leiche durchsuchen', dur: c.searched ? 0 : 1.5 }; }
  for (const b of WORLD.bhash.query(P.x - 60, P.y - 60, P.x + 60, P.y + 60)) { if (b.door && dist(P.x, P.y, b.door.x, b.door.y) < 30) { return { t: 'enter', b, label: '[E] Betreten: ' + (b.name || { house: 'Wohnhaus', apartment: 'Mehrfamilienhaus', industrial: 'Lagerhalle', garage: 'Werkstatt' }[b.kind] || 'Gebäude') }; } }
  const c = nearestCar(22); if (c) { if (c.wreck) return { t: 'carloot', c, label: c.searched ? '[E] Wrack (durchsucht)' : '[E halten] Wrack durchsuchen', dur: c.searched ? 0 : 1.4 }; return { t: 'car', c, label: `[F] Einsteigen (${c.fuel.toFixed(0)} L Benzin)` + (c.searched ? (c.loot.length ? ' · [E] Kofferraum' : '') : ' · [E halten] Auto durchsuchen'), dur: c.searched ? 0 : 1.4 }; }
  return null;
}
function interact(it, hold) {
  if (!it) return;
  switch (it.t) {
    case 'pickup': { const tgt = it.g; const ok = invAdd(tgt.item); if (ok) { AUDIO.S.pickup(); msg('Aufgehoben: ' + ITEMS[tgt.item.id].n, 'good'); if (G.scene === 'interior') G.I.items.splice(G.I.items.indexOf(tgt), 1); else { WORLD.items.splice(WORLD.items.indexOf(tgt), 1); WORLD.ihash.remove(tgt, tgt.x, tgt.y, tgt.x, tgt.y); } if (ITEMS[tgt.item.id].cat === 'weapon' && !P.weapon) P.weapon = tgt.item; } else msg('Inventar voll! Ein Rucksack schafft Platz.', 'warn'); break; }
    case 'enter': enterBuilding(it.b); break;
    case 'exit': exitBuilding(); break;
    case 'car': enterCar(it.c); break;
    case 'exitcar': exitCar(); break;
    case 'shop': UI.open('shop'); break;
    case 'stash': if (!it.f.loot) it.f.loot = []; UI.openLoot(it.f.loot, 'Vorratskiste', true); break;
    case 'sleep': sleep(); break;
  }
}
function startSearch(it) {
  const target = it.f || it.c; const title = it.t === 'corpse' ? 'Leiche' : it.t === 'carloot' || it.t === 'car' ? 'Auto' : it.f.n;
  if (target.searched) { UI.openLoot(target.loot, title); return; }
  G.search = { target, t: 0, dur: it.dur, title }; AUDIO.S.search();
}
function finishSearch() { const s = G.search; G.search = null; s.target.searched = true; G.stats.looted++; noise(P.x, P.y, 50); if (G.I && G.I.furn.includes(s.target)) G.I.cv = null; UI.openLoot(s.target.loot, s.title); }

// ---------- Gebäude ----------
function enterBuilding(b) {
  const I = genInterior(b); G.scene = 'interior'; G.I = I; G.worldPos = { x: P.x, y: P.y };
  P.x = (I.doorX + 0.5) * T; P.y = (I.H - 1.6) * T; P.a = -Math.PI / 2; AUDIO.S.door(); fade();
  msg(b.name || 'Gebäude betreten');
  // Verfolger kommen nach
  for (const z of G.zombies) if (z.alive && z.state === 'chase' && dist(z.x, z.y, b.door.x, b.door.y) < 380) { z.alive = false; z.gone = true; G.pending.push({ z, t: dist(z.x, z.y, b.door.x, b.door.y) / z.spd + R.range(1, 3), to: 'interior', b }); }
  G.zombies = G.zombies.filter(z => z.alive || z.deadT !== undefined);
  if (b.kind === 'bunker') { msg('Sicher. Hier können dir keine Zombies folgen.', 'good'); G.pending = G.pending.filter(p => p.to !== 'interior'); }
}
function exitBuilding() {
  const b = G.I.b; G.scene = 'world'; P.x = b.door.x + b.door.nx * 18; P.y = b.door.y + b.door.ny * 18; P.a = Math.atan2(b.door.ny, b.door.nx); AUDIO.S.door(); fade();
  const I = G.I;
  for (const z of I.zombies) if (z.alive && z.state === 'chase') { z.alive = false; z.gone = true; G.pending.push({ z, t: dist(z.x, z.y, P.x, P.y) / z.spd * 0.3 + R.range(1, 2.5), to: 'world', b }); }
  I.zombies = I.zombies.filter(z => !z.gone);
  G.I = null; if (b.kind === 'bunker') save(true);
}
function updatePending(dt) {
  for (const p of G.pending) p.t -= dt;
  for (const p of G.pending.filter(p => p.t <= 0)) {
    const z = p.z; z.alive = true; z.gone = false; z.state = 'chase';
    if (p.to === 'interior') { if (G.scene === 'interior' && G.I.b === p.b) { z.x = (G.I.doorX + 0.5) * T; z.y = (G.I.H - 1.5) * T; G.I.zombies.push(z); msg('Etwas kommt durch die Tür!', 'warn'); AUDIO.S.door(); } else { z.x = p.b.door.x + p.b.door.nx * 30; z.y = p.b.door.y + p.b.door.ny * 30; G.zombies.push(z); } }
    else { z.x = p.b.door.x + p.b.door.nx * 20; z.y = p.b.door.y + p.b.door.ny * 20; if (G.scene === 'world') G.zombies.push(z); else G.I.zombies.push(z), z.x = (G.I.doorX + 0.5) * T, z.y = (G.I.H - 1.5) * T; }
  }
  G.pending = G.pending.filter(p => p.t > 0);
}
let fadeT = 0; function fade() { fadeT = 0.4; G.cam.x = P.x; G.cam.y = P.y; }
function sleep() { const h = G.time / 60; const add = h < 7 ? (7 - h) * 60 : (24 - h + 7) * 60; G.time = 7 * 60; G.day++; P.food = Math.max(5, P.food - add / 18); P.water = Math.max(5, P.water - add / 14); P.hp = Math.min(100, P.hp + 50); P.stam = 100; G.zombies = []; msg('Du hast geschlafen. Tag ' + G.day + ' beginnt.', 'good'); fade(); save(); }

// ---------- Autos ----------
function enterCar(c) { if (c.wreck) return; P.car = c; c.lights = darkness() > 0.4; msg(c.fuel > 0 ? `Motor läuft. Tank: ${c.fuel.toFixed(1)} L` : 'Tank leer – du brauchst einen Benzinkanister.', c.fuel > 0 ? '' : 'warn'); if (c.fuel > 0) { AUDIO.S.start(); noise(c.x, c.y, 400); } G.cam.targetZoom = 0.95; }
function exitCar() { const c = P.car; P.car = null; AUDIO.setEngine(false); const sx = -Math.sin(c.a), sy = Math.cos(c.a); for (const s of [-1, 1]) { const x = c.x + sx * s * (c.h / 2 + 12), y = c.y + sy * s * (c.h / 2 + 12); if (inYellow(x, y) && !inWater(x, y) && !WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40).some(b => pointInOBB(x, y, b, 8))) { P.x = x; P.y = y; break; } } G.cam.targetZoom = 1.35; }
function updateCar(c, dt, inp) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  let fwd = c.vx * fx + c.vy * fy, side = -c.vx * fy + c.vy * fx;
  const canDrive = c.fuel > 0 && c.hp > 0;
  let thr = canDrive ? inp.y * -1 : 0; c.brake = inp.y > 0 && fwd > 5;
  const acc = 260, maxF = 520 * (0.6 + c.hp / 250), maxR = 140;
  if (thr > 0) fwd += acc * thr * dt * (1 - fwd / maxF); else if (thr < 0) fwd += (fwd > 10 ? -520 : -acc * 0.6) * dt * -thr;
  if (fwd < -maxR) fwd = -maxR;
  fwd *= Math.pow(inp.hand ? 0.3 : 0.55, dt); side *= Math.pow(inp.hand ? 0.5 : 0.002, dt);
  const steer = inp.x * clamp(Math.abs(fwd) / 120, 0, 1) * (fwd >= 0 ? 1 : -1) * 2.4 / (1 + Math.abs(fwd) / 500);
  c.a += steer * dt;
  const nfx = Math.cos(c.a), nfy = Math.sin(c.a);
  c.vx = nfx * fwd - nfy * side; c.vy = nfy * fwd + nfx * side;
  const ox = c.x, oy = c.y; c.x += c.vx * dt; c.y += c.vy * dt;
  // Kollision: drei Kreise entlang der Längsachse
  let hit = false, imp = 0;
  if (!inYellow(c.x, c.y) || inWater(c.x, c.y)) { c.x = ox; c.y = oy; hit = true; imp = Math.abs(fwd); if (!inYellow(c.x + c.vx * 0.1, c.y + c.vy * 0.1)) radBorder(); }
  else for (const o of [-c.w * 0.32, 0, c.w * 0.32]) { const pt = { x: c.x + nfx * o, y: c.y + nfy * o }; const [px, py] = collideWorld(pt, c.h / 2, true); if (px || py) { c.x += px; c.y += py; hit = true; imp = Math.max(imp, Math.abs(c.vx * px + c.vy * py) / (Math.hypot(px, py) || 1)); } }
  for (const o of WORLD.cars) { if (o === c || Math.abs(o.x - c.x) > 90 || Math.abs(o.y - c.y) > 90) continue; if (obbOverlap(c, o)) { const d = dist(c.x, c.y, o.x, o.y) || 1; c.x += (c.x - o.x) / d * 3; c.y += (c.y - o.y) / d * 3; hit = true; imp = Math.max(imp, Math.abs(fwd)); if (!o.wreck) { o.vx += c.vx * 0.3; o.vy += c.vy * 0.3; } } }
  if (hit) { if (imp > 140) { c.hp -= imp / 25; AUDIO.S.crash(); G.cam.shake = 6; noise(c.x, c.y, 500); if (imp > 300) P.hp -= imp / 60; } c.vx *= 0.35; c.vy *= 0.35; if (c.hp <= 0) { c.hp = 0; msg('Motorschaden! Repariere mit Werkzeug oder Panzertape.', 'warn'); } }
  // Zombies überfahren
  const spd = Math.hypot(c.vx, c.vy);
  if (spd > 60) for (const z of G.zombies) { if (!z.alive) continue; if (pointInOBB(z.x, z.y, c, 8 * z.T.scale)) { hitZombie(z, spd * 0.35, c.vx / spd, c.vy / spd, spd * 0.6, G.zombies); c.hp -= z.T.scale * 1.5; c.vx *= 0.85; c.vy *= 0.85; AUDIO.S.hit(); } }
  const moved = Math.hypot(c.x - ox, c.y - oy);
  if (canDrive) { c.fuel = Math.max(0, c.fuel - moved * 0.0011 - dt * 0.004); if (c.fuel <= 0) msg('Benzin leer!', 'warn'); }
  c.noiseT = (c.noiseT || 0) - dt; if (canDrive && c.noiseT <= 0) { noise(c.x, c.y, 260 + spd * 0.6); c.noiseT = 0.5; }
  AUDIO.setEngine(canDrive, clamp(spd / 500, 0, 1));
  if (spd > 200 && R() < 0.3) G.parts.push({ t: 'dust', x: c.x - nfx * c.w / 2, y: c.y - nfy * c.w / 2, vx: R.range(-20, 20), vy: R.range(-20, 20), life: 0.8, r: 6 });
  c.spd = spd;
}

// ---------- Zombie-KI ----------
function losClear(x0, y0, x1, y1) { for (const b of WORLD.bhash.query(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1))) { const d = dist(x0, y0, x1, y1); const t = rayOBB(x0, y0, (x1 - x0) / d, (y1 - y0) / d, b); if (t < d) return false; } return true; }
function updateZombies(list, dt, interior) {
  const night = darkness() > 0.5; const bk = WORLD.bunker;
  const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y;
  for (const z of list) {
    if (!z.alive) { if (z.deadT !== undefined) z.deadT += dt; continue; }
    z.flash = Math.max(0, z.flash - dt * 5); z.atk -= dt;
    const d = dist(z.x, z.y, px, py);
    z.losT = (z.losT || 0) - dt;
    if (z.losT <= 0) { z.losT = 0.25 + R() * 0.2; const sight = z.T.sight * (night ? (P.lamp ? 1.1 : 0.65) : 1) * (P.car ? 1.5 : 1); if (d < 45 || (d < sight && (interior || losClear(z.x, z.y, px, py)))) { if (z.state !== 'chase') { if (d < 600) AUDIO.S.groan(clamp((z.x - px) / 400, -1, 1), 0.3); } z.state = 'chase'; z.lost = 0; } else if (z.state === 'chase') { z.lost = (z.lost || 0) + 0.3; if (z.lost > 4) { z.state = 'investigate'; z.tx = px; z.ty = py; z.inv = 8; } } }
    let tx = z.x, ty = z.y, spd = z.spd;
    if (z.state === 'chase') { tx = px; ty = py; spd *= night ? 1.15 : 1; }
    else if (z.state === 'investigate') { tx = z.tx; ty = z.ty; spd *= 0.85; z.inv -= dt; if (dist(z.x, z.y, tx, ty) < 20 || z.inv <= 0) { z.state = 'wander'; if (z.doorOf && dist(z.x, z.y, z.doorOf.door.x, z.doorOf.door.y) < 60 && G.scene === 'interior' && G.I.b === z.doorOf) { z.alive = false; z.gone = true; G.pending.push({ z, t: 1, to: 'interior', b: z.doorOf }); } z.doorOf = null; } }
    else { z.wander -= dt; if (z.wander <= 0) { z.wander = R.range(3, 8); z.wa = R.range(0, TAU); z.idle = R() < 0.4; } if (!z.idle) { tx = z.x + Math.cos(z.wa) * 40; ty = z.y + Math.sin(z.wa) * 40; spd *= 0.35; } }
    // Bunker-Schutzzone: Zombies meiden den Zaun
    if (!interior && bk && dist(z.x, z.y, bk.x, bk.y) < WORLD.safeR) { const a = Math.atan2(z.y - bk.y, z.x - bk.x); tx = z.x + Math.cos(a) * 100; ty = z.y + Math.sin(a) * 100; if (z.state === 'chase') z.state = 'wander'; }
    const ang = Math.atan2(ty - z.y, tx - z.x); const moving = dist(z.x, z.y, tx, ty) > 6;
    if (moving) { z.a += angDiff(z.a, ang) * Math.min(1, dt * 6); }
    let mvx = moving ? Math.cos(z.a) * spd * dt : 0, mvy = moving ? Math.sin(z.a) * spd * dt : 0;
    // Trennung untereinander
    for (const o of list) { if (o === z || !o.alive) continue; const dx = z.x - o.x, dy = z.y - o.y; if (Math.abs(dx) > 20 || Math.abs(dy) > 20) continue; const dd = Math.hypot(dx, dy) || 1; const m = 14 * (z.T.scale + o.T.scale) / 2; if (dd < m) { mvx += dx / dd * (m - dd) * 0.5; mvy += dy / dd * (m - dd) * 0.5; } }
    mvx += z.kx * dt; mvy += z.ky * dt; z.kx *= Math.pow(0.02, dt); z.ky *= Math.pow(0.02, dt);
    const ox = z.x, oy = z.y;
    if (interior) { z.x += mvx; z.y += mvy; const [qx, qy] = interiorSolid(G.I, z.x, z.y, 8 * z.T.scale); z.x += qx; z.y += qy; }
    else { const nx = z.x + mvx, ny = z.y + mvy; if (!inWater(nx, ny) && inRed(nx, ny)) { z.x = nx; z.y = ny; const [qx, qy] = collideWorld(z, 8 * z.T.scale); z.x += qx; z.y += qy; } }
    const realMv = dist(ox, oy, z.x, z.y); z.phase += realMv * 0.22;
    if (moving && realMv < spd * dt * 0.25) { z.stuck += dt; if (z.stuck > 0.6) { z.a += (R() < 0.5 ? 1 : -1) * 1.4; z.stuck = 0; } } else z.stuck = 0;
    // Angriff
    if (z.state === 'chase' && d < 18 + 6 * z.T.scale && z.atk <= 0) {
      z.atk = 1.1; if (P.car) { P.car.hp -= z.T.dmg * 0.15; } else { const arm = P.armor ? ITEMS[P.armor.id].armor : 0; P.hp -= z.T.dmg * (1 - arm) * R.range(0.8, 1.2); if (R() < 0.25 * (1 - arm)) { P.bleed = 1; msg('Du blutest! Verband benutzen.', 'warn'); } if (z.T.rad) P.rad = Math.min(100, P.rad + z.T.rad); AUDIO.S.hurt(); G.cam.shake = 5; G.hurtT = 0.4; bloodBurst(P.x, P.y, Math.cos(z.a), Math.sin(z.a), '#7a0a0a', 6); }
    }
    z.groan -= dt; if (z.groan <= 0) { z.groan = R.range(4, 14); if (d < 500) AUDIO.S.groan(clamp((z.x - px) / 400, -1, 1), 0.18 * (1 - d / 500)); }
    if (z.T.rad && d < 120 && !P.car) { P.rad = Math.min(100, P.rad + dt * 1.2); if (R() < dt * 6) AUDIO.S.geiger(1); }
  }
  // Tote und weit entfernte entfernen
  for (let i = list.length - 1; i >= 0; i--) { const z = list[i]; if ((!z.alive && (z.deadT || 0) > 0.6) || z.gone) list.splice(i, 1); else if (!interior && z.state !== 'chase' && dist2(z.x, z.y, px, py) > 2400 * 2400) list.splice(i, 1); }
}

// ---------- Eingabe ----------
const KEY = {}; const MOUSE = { x: 0, y: 0, down: false, wx: 0, wy: 0 };
const TOUCH = { on: false, lx: 0, ly: 0, rx: 0, ry: 0, rActive: false, sprint: false };
addEventListener('keydown', e => {
  if (G.mode !== 'play') return; const k = e.key.toLowerCase(); if (k === 'tab') e.preventDefault();
  if (KEY[k]) return; KEY[k] = true; AUDIO.init(); keyAction(k, true);
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); KEY[k] = false; keyAction(k, false); });
let eHold = null;
function keyAction(k, down) {
  if (k === 'escape' && down) { UI.close(); return; }
  if (G.panel) { if (down && (k === 'tab' || k === 'i') && G.panel === 'inv') UI.close(); else if (down && k === 'm' && G.panel === 'map') UI.close(); else if (down && k === 'e' && (G.panel === 'loot' || G.panel === 'shop')) UI.close(); return; }
  if (!down) { if (k === 'e' && eHold) { const it = eHold; eHold = null; if (G.search) { G.search = null; } else { const tg = it.f || it.c; if (tg && tg.searched) UI.openLoot(tg.loot, it.t === 'corpse' ? 'Leiche' : it.f ? it.f.n : 'Auto'); } } return; }
  switch (k) {
    case 'e': { const it = findInteract(); if (!it) break; if (it.dur !== undefined) { eHold = it; eHold.time = performance.now(); } else interact(it); break; }
    case 'f': { if (P.car) exitCar(); else if (G.scene === 'world') { const c = nearestCar(26); if (c && !c.wreck) enterCar(c); } break; }
    case 'r': reload(); break;
    case 'tab': case 'i': UI.open('inv'); break;
    case 'm': UI.open('map'); break;
    case 'l': if (P.battery > 0) { P.lamp = !P.lamp; AUDIO.S.empty(); } else msg('Batterie leer – finde Batterien.', 'warn'); break;
    case 'h': if (P.car) { AUDIO.S.horn(); noise(P.car.x, P.car.y, 1100); msg('HUUUP! Das hört jeder Zombie im Umkreis.'); } break;
    case 'q': { const ws = P.inv.filter(i => i && ITEMS[i.id].cat === 'weapon'); if (!ws.length) break; const idx = ws.indexOf(P.weapon); P.weapon = ws[(idx + 1) % ws.length]; msg(ITEMS[P.weapon.id].n); break; }
    case '1': case '2': case '3': case '4': case '5': { const it = P.inv[+k - 1]; if (it) useItem(it); break; }
  }
}
cv.addEventListener('mousemove', e => { MOUSE.x = e.clientX; MOUSE.y = e.clientY; });
cv.addEventListener('mousedown', e => { AUDIO.init(); if (e.button === 0) MOUSE.down = true; });
addEventListener('mouseup', () => MOUSE.down = false);
cv.addEventListener('wheel', e => { G.cam.targetZoom = clamp((G.cam.targetZoom || G.cam.zoom) * (e.deltaY > 0 ? 0.9 : 1.1), 0.6, 2.2); }, { passive: true });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- Update ----------
function update(dt) {
  G.time += dt * (24 * 60) / (24 * 60) * 1.0; // 1 echte Sekunde = 1 Spielminute
  if (G.time >= 1440) { G.time -= 1440; G.day++; msg('Tag ' + G.day + ' bricht an.'); }
  radWarnT -= dt; fadeT = Math.max(0, fadeT - dt); G.hurtT = Math.max(0, (G.hurtT || 0) - dt);
  // Wetter
  const w = G.weather; w.t -= dt; if (w.t <= 0) { w.t = R.range(60, 200); w.target = R() < 0.3 ? R.range(0.4, 1) : 0; } w.rain += (w.target - w.rain) * dt * 0.1; AUDIO.setRain(G.scene === 'world' ? w.rain : w.rain * 0.3);
  // Eingabe -> Bewegung
  let mx = 0, my = 0;
  if (KEY['w'] || KEY['arrowup']) my -= 1; if (KEY['s'] || KEY['arrowdown']) my += 1; if (KEY['a'] || KEY['arrowleft']) mx -= 1; if (KEY['d'] || KEY['arrowright']) mx += 1;
  if (TOUCH.on && (TOUCH.lx || TOUCH.ly)) { mx = TOUCH.lx; my = TOUCH.ly; }
  const panelOpen = !!G.panel;
  if (panelOpen) { mx = my = 0; }
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (P.car) {
    const c = P.car; updateCar(c, dt, { x: mx, y: my, hand: KEY[' '] }); P.x = c.x; P.y = c.y;
  } else {
    const sprint = (KEY['shift'] || TOUCH.sprint) && P.stam > 1 && ml > 0.1;
    const spd = (sprint ? 175 : 105) * (P.hp < 25 ? 0.8 : 1) * (G.search ? 0 : 1);
    if (sprint) { P.stam -= dt * 18; noise(P.x, P.y, 110); } else P.stam = Math.min(100, P.stam + dt * (ml > 0.1 ? 9 : 16));
    if (G.scene === 'world') moveWorld(P, mx * spd * dt, my * spd * dt, 7, true);
    else { P.x += mx * spd * dt; P.y += my * spd * dt; const [qx, qy] = interiorSolid(G.I, P.x, P.y, 7); P.x += qx; P.y += qy; }
    P.moving = ml > 0.1 && !G.search; P.phase += ml * spd * dt * 0.16;
    if (P.moving) { G.stepT -= dt * (sprint ? 1.6 : 1); if (G.stepT <= 0) { G.stepT = 0.38; AUDIO.S.step(); } }
  }
  // Zielen
  const cam = G.cam;
  if (!P.car) {
    if (TOUCH.on) { if (TOUCH.rActive && Math.hypot(TOUCH.rx, TOUCH.ry) > 0.2) P.a = Math.atan2(TOUCH.ry, TOUCH.rx); else if (ml > 0.1) P.a += angDiff(P.a, Math.atan2(my, mx)) * Math.min(1, dt * 10); }
    else { MOUSE.wx = (MOUSE.x - VW / 2) / cam.zoom + cam.x; MOUSE.wy = (MOUSE.y - VH / 2) / cam.zoom + cam.y; P.a = Math.atan2(MOUSE.wy - P.y, MOUSE.wx - P.x); }
    const wantFire = !panelOpen && (MOUSE.down || (TOUCH.rActive && Math.hypot(TOUCH.rx, TOUCH.ry) > 0.75));
    if (wantFire) { const d = P.weapon && ITEMS[P.weapon.id].w; if (!d || d.auto || d.type === 'melee' || !P.triggerHeld) fire(); P.triggerHeld = true; } else P.triggerHeld = false;
  }
  P.fireT -= dt; P.swingT = Math.max(0, P.swingT - dt); P.kick = Math.max(0, P.kick - dt * 30); P.flash = Math.max(0, P.flash - dt);
  if (P.reloadT > 0) { P.reloadT -= dt; if (P.reloadT <= 0) { P.reloadT = 0; P.reloadDone && P.reloadDone(); P.reloadDone = null; } }
  // Durchsuchen (E halten)
  if (eHold && !G.search && KEY['e'] && eHold.dur > 0 && performance.now() - eHold.time > 200) startSearch(eHold);
  if (G.search) { if (!KEY['e']) G.search = null; else { G.search.t += dt; if (G.search.t >= G.search.dur) { eHold = null; finishSearch(); } } }
  // Überleben
  const sMul = (KEY['shift'] || TOUCH.sprint) ? 1.5 : 1;
  P.food = Math.max(0, P.food - dt * 0.055 * sMul); P.water = Math.max(0, P.water - dt * 0.08 * sMul);
  if (P.food <= 0) P.hp -= dt * 0.5; if (P.water <= 0) P.hp -= dt * 0.8;
  if (P.bleed) P.hp -= dt * 0.6;
  if (P.rad > 40) P.hp -= dt * (P.rad - 40) / 60;
  if (P.food > 55 && P.water > 55 && !P.bleed && P.rad < 40) P.hp = Math.min(100, P.hp + dt * 0.18);
  if (P.lamp) { P.battery -= dt * 0.25; if (P.battery <= 0) { P.battery = 0; P.lamp = false; msg('Taschenlampe leer.', 'warn'); } }
  // Strahlung nahe der Sperrzone
  if (G.scene === 'world') { const ed = inYellow(P.x, P.y) ? polyEdgeDist(P.x, P.y, GEO.yellow) : 0; if (ed < 220) { P.rad = Math.min(100, P.rad + dt * (220 - ed) / 220 * 1.6); if (R() < dt * (8 - ed / 30)) AUDIO.S.geiger(1); } G.radNear = ed; }
  if (P.hp <= 0) { die(); return; }
  // Welt
  if (G.scene === 'world') { spawnZombies(dt); updateZombies(G.zombies, dt, false); for (const c of WORLD.cars) if (c !== P.car && (Math.abs(c.vx) > 1 || Math.abs(c.vy) > 1)) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.pow(0.05, dt); c.vy *= Math.pow(0.05, dt); } }
  else updateZombies(G.I.zombies, dt, true);
  updatePending(dt);
  // Partikel
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; const fr = p.t === 'shell' ? 0.02 : p.t === 'smoke' || p.t === 'dust' ? 0.3 : 0.05; p.vx *= Math.pow(fr, dt); p.vy *= Math.pow(fr, dt); if (p.t === 'shell') p.rot += dt * 10 * Math.hypot(p.vx, p.vy) / 50; if (p.t === 'blood' && p.life <= 0 && R() < 0.5) addDecal(p.x, p.y, 'drop', p.col, p.r * 1.8); }
  G.parts = G.parts.filter(p => p.life > 0); if (G.parts.length > 600) G.parts.splice(0, G.parts.length - 600);
  for (const t of G.tracers) t.life -= dt; G.tracers = G.tracers.filter(t => t.life > 0);
  if (G.noiseRing) { G.noiseRing.t -= dt; if (G.noiseRing.t <= 0) G.noiseRing = null; }
  // Feuertonnen-Funken
  if (G.scene === 'world') for (const p of WORLD.propHash.query(P.x - 700, P.y - 500, P.x + 700, P.y + 500)) if (p.t === 'fire' && R() < dt * 12) G.parts.push({ t: 'ember', x: p.x + R.range(-5, 5), y: p.y + R.range(-5, 5), vx: R.range(-10, 10), vy: R.range(-40, -15), life: R.range(0.4, 1.2) });
  // Kamera
  cam.targetZoom = cam.targetZoom || cam.zoom; const tz = (G.scene === 'interior' ? 1.5 : cam.targetZoom) * Math.min(1.25, Math.max(0.8, Math.min(VW, VH) / 760));
  cam.zoom += (tz - cam.zoom) * Math.min(1, dt * 3);
  const look = P.car ? 0.35 : 0; const lx = P.car ? P.car.vx * look : (TOUCH.on ? 0 : clamp((MOUSE.x - VW / 2) * 0.15, -120, 120) / cam.zoom), ly = P.car ? P.car.vy * look : (TOUCH.on ? 0 : clamp((MOUSE.y - VH / 2) * 0.15, -90, 90) / cam.zoom);
  cam.x += (P.x + lx - cam.x) * Math.min(1, dt * 6); cam.y += (P.y + ly - cam.y) * Math.min(1, dt * 6);
  cam.shake = Math.max(0, cam.shake - dt * 18);
  G.autosave -= dt; if (G.autosave <= 0) { G.autosave = 60; save(true); }
}
function die() { G.mode = 'dead'; AUDIO.setEngine(false); try { localStorage.removeItem('oedland-ratingen'); } catch (e) { } const h = Math.floor(G.time / 60); document.getElementById('deadtxt').textContent = `Du hast ${G.day} Tag(e) in Ratingen überlebt, ${G.stats.kills} Zombies erledigt und ${G.stats.looted} Behälter durchsucht. Gestorben um ${String(h).padStart(2, '0')}:${String(Math.floor(G.time % 60)).padStart(2, '0')} Uhr.`; document.getElementById('dead').classList.remove('hidden'); document.getElementById('hud').classList.add('hidden'); }

// ---------- Render ----------
function render() {
  const cam = G.cam; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#0c0d0a'; ctx.fillRect(0, 0, VW, VH);
  const sx = cam.shake ? R.range(-cam.shake, cam.shake) : 0, sy = cam.shake ? R.range(-cam.shake, cam.shake) : 0;
  ctx.save(); ctx.translate(VW / 2 + sx, VH / 2 + sy); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  const vx0 = cam.x - VW / 2 / cam.zoom - 60, vy0 = cam.y - VH / 2 / cam.zoom - 60, vx1 = cam.x + VW / 2 / cam.zoom + 60, vy1 = cam.y + VH / 2 / cam.zoom + 60;
  const inView = (x, y, m = 0) => x > vx0 - m && x < vx1 + m && y > vy0 - m && y < vy1 + m;
  const t = performance.now() / 1000;
  if (G.scene === 'world') {
    for (let cx = Math.floor(vx0 / CH); cx <= Math.floor(vx1 / CH); cx++) for (let cy = Math.floor(vy0 / CH); cy <= Math.floor(vy1 / CH); cy++) { if (cx < -1 || cy < -1 || cx * CH > GEO.W + CH || cy * CH > GEO.H + CH) continue; ctx.drawImage(getChunk(cx, cy), cx * CH, cy * CH); }
    // Wasser-Glitzern
    drawDecals(G.decals, inView);
    // Requisiten
    for (const p of WORLD.propHash.query(vx0, vy0, vx1, vy1)) drawProp(p, t);
    for (const c of WORLD.chash.query(vx0, vy0, vx1, vy1)) drawCorpse(c);
    for (const g of WORLD.ihash.query(vx0, vy0, vx1, vy1)) drawGroundItem(g, t);
    for (const c of WORLD.cars) if (inView(c.x, c.y, 60)) drawCar(ctx, c);
  } else {
    const I = G.I; if (!I.cv) I.cv = renderInteriorBase(I);
    ctx.fillStyle = '#050505'; ctx.fillRect(-2000, -2000, 6000, 6000); ctx.drawImage(I.cv, 0, 0);
    drawDecals(I.decals2 || [], inView);
    for (const c of (I.corpses || [])) drawCorpse(c);
    for (const g of I.items) drawGroundItem(g, t);
    for (const f of I.furn) if (f.loot && !f.searched && f.type !== 'stash') { const a = 0.25 + Math.sin(t * 3 + f.x) * 0.15; ctx.strokeStyle = `rgba(232,194,26,${a})`; ctx.lineWidth = 1.5; ctx.strokeRect(f.x * T + 1, f.y * T + 1, f.w * T - 2, f.h * T - 2); }
    if (I.safe) { drawHuman(ctx, 7 * T, 1.6 * T, Math.PI / 2, { skin: '#c99a74', shirt: '#5a4a2a', pants: '#3a3020', hair: '#8a8a8a', cap: true, capC: '#4b5320' }, { phase: 0 }); ctx.fillStyle = '#e8c21a'; ctx.font = 'bold 11px Oswald, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Kalle (Händler)', 7 * T, 0.9 * T); }
  }
  // Partikel unter Figuren
  for (const p of G.parts) if (p.t === 'shell') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-2, -1, 4, 2); ctx.restore(); }
  // Zombies
  const zl = G.scene === 'world' ? G.zombies : G.I.zombies;
  for (const z of zl) { if (!inView(z.x, z.y, 30)) continue; if (!z.alive) { ctx.globalAlpha = 1 - (z.deadT || 0) / 0.6; } drawHuman(ctx, z.x, z.y, z.a, z.look, { phase: z.phase, moving: true, zombie: true, scale: z.T.scale, crawl: z.type === 'crawler', flash: z.flash }); ctx.globalAlpha = 1;
    if (z.alive && z.hp < z.maxhp) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(z.x - 12, z.y - 20 * z.T.scale, 24, 3); ctx.fillStyle = '#c0392b'; ctx.fillRect(z.x - 12, z.y - 20 * z.T.scale, 24 * z.hp / z.maxhp, 3); } }
  // Spieler
  if (!P.car) { const wid = P.weapon ? P.weapon.id : null; const swing = P.swingT > 0 ? 1 - P.swingT / 0.28 : 0; drawHuman(ctx, P.x, P.y, P.a, P.look, { phase: P.phase, moving: P.moving, weapon: wid, kick: P.kick, swing, flash: G.hurtT > 0.3 ? 0.4 : 0 });
    if (P.flash > 0) { ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.a); const l = P.weapon && ['mp5', 'shotgun', 'g36', 'ak', 'k98'].includes(P.weapon.id) ? 40 : 24; const gr = ctx.createRadialGradient(l, 0, 0, l, 0, 14); gr.addColorStop(0, 'rgba(255,250,200,1)'); gr.addColorStop(0.4, 'rgba(255,180,60,0.8)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(l - 4, 0); ctx.lineTo(l + 18, -6); ctx.lineTo(l + 26, 0); ctx.lineTo(l + 18, 6); ctx.fill(); ctx.beginPath(); ctx.arc(l, 0, 10, 0, TAU); ctx.fill(); ctx.restore(); } }
  // Tracer & Partikel
  for (const tr of G.tracers) { ctx.strokeStyle = `rgba(255,230,150,${tr.life / 0.07})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tr.x0, tr.y0); ctx.lineTo(tr.x1, tr.y1); ctx.stroke(); }
  for (const p of G.parts) {
    if (p.t === 'blood') { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
    else if (p.t === 'spark') { ctx.fillStyle = '#ffd27a'; ctx.fillRect(p.x, p.y, 2, 2); }
    else if (p.t === 'smoke' || p.t === 'dust') { ctx.fillStyle = p.t === 'dust' ? `rgba(120,110,90,${p.life * 0.3})` : `rgba(200,200,200,${p.life * 0.3})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (1 - p.life) * 12, 0, TAU); ctx.fill(); }
    else if (p.t === 'ember') { ctx.fillStyle = `rgba(255,${120 + p.life * 100 | 0},30,${Math.min(1, p.life * 1.5)})`; ctx.fillRect(p.x, p.y, 2, 2); }
  }
  // Bäume (über allem)
  if (G.scene === 'world') {
    for (const tr of WORLD.thash.query(vx0 - 40, vy0 - 40, vx1 + 40, vy1 + 40)) {
      const sp = TREESPR[tr.dead ? 9 + tr.v % 3 : tr.conifer ? 6 + tr.v % 3 : tr.v % 6]; const s = tr.r * 2.6 / 96 * 1.0;
      const near = dist2(tr.x, tr.y, P.x, P.y) < (tr.r + 6) * (tr.r + 6);
      const sway = Math.sin(t * 1.3 + tr.x * 0.01) * 0.03;
      ctx.save(); ctx.translate(tr.x, tr.y);
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(tr.r * 0.4, tr.r * 0.5, tr.r * 1.05, tr.r * 0.95, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = near ? 0.45 : 1; ctx.rotate(sway + tr.v); ctx.scale(s, s); ctx.drawImage(sp, -48, -48); ctx.restore(); ctx.globalAlpha = 1;
    }
  }
  if (G.noiseRing && G.noiseRing.r > 300) { const n = G.noiseRing; ctx.strokeStyle = `rgba(232,194,26,${n.t * 0.25})`; ctx.lineWidth = 2 / cam.zoom; ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (1 - n.t / 0.6 * 0.5), 0, TAU); ctx.stroke(); }
  ctx.restore();
  drawLighting();
  // Regen
  if (G.weather.rain > 0.05 && G.scene === 'world') { ctx.strokeStyle = 'rgba(180,190,200,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); const n = G.weather.rain * 260; for (let i = 0; i < n; i++) { const x = (hash2(i, 1) * VW + t * 60 + i * 7) % VW, y = (hash2(i, 2) * VH + t * 900 * (0.8 + hash2(i, 3) * 0.4)) % VH; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 14); } ctx.stroke(); ctx.fillStyle = `rgba(40,50,60,${G.weather.rain * 0.15})`; ctx.fillRect(0, 0, VW, VH); }
  // Strahlungs-Dunst
  if (G.scene === 'world' && G.radNear < 400) { const a = (1 - G.radNear / 400) * 0.35; const gr = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.25, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); gr.addColorStop(0, 'rgba(120,180,20,0)'); gr.addColorStop(1, `rgba(120,180,20,${a + Math.sin(t * 4) * 0.04})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH); }
  if (P.rad > 50) { ctx.fillStyle = `rgba(100,160,20,${(P.rad - 50) / 300})`; ctx.fillRect(0, 0, VW, VH); }
  // Schaden-Vignette
  const hv = (1 - P.hp / 100) * 0.6 + (G.hurtT || 0); if (hv > 0.05) { const gr = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.3, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, `rgba(120,0,0,${clamp(hv, 0, 0.7)})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH); }
  // Filmkorn-Vignette
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.45, VW / 2, VH / 2, Math.max(VW, VH) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  if (fadeT > 0) { ctx.fillStyle = `rgba(0,0,0,${fadeT / 0.4})`; ctx.fillRect(0, 0, VW, VH); }
}
function drawDecals(list, inView) { for (const d of list) { if (!inView(d.x, d.y, 30)) continue; ctx.fillStyle = d.col; ctx.globalAlpha = d.t === 'pool' ? 0.75 : 0.6; if (d.t === 'pool') { const r = RNG(d.s); ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.7, d.a, 0, TAU); ctx.fill(); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(d.x + r.range(-d.r, d.r) * 1.2, d.y + r.range(-d.r, d.r) * 1.2, r.range(1, 4), 0, TAU); ctx.fill(); } } else { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1; }
function drawCorpse(c) {
  ctx.save(); ctx.translate(c.x, c.y);
  ctx.fillStyle = c.kind === 'zombie' && c.zt === 'glow' ? 'rgba(60,90,10,0.6)' : 'rgba(70,5,5,0.55)'; ctx.beginPath(); ctx.ellipse(4, 3, 18, 12, c.a, 0, TAU); ctx.fill(); ctx.restore();
  const look = c.look || lookFor(c.kind, R); c.look = look;
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.scale(c.scale || 1, c.scale || 1);
  ctx.strokeStyle = look.pants; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(-17, -7); ctx.moveTo(-4, 3); ctx.lineTo(-16, 9); ctx.stroke();
  ctx.strokeStyle = look.shirt; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4, -7); ctx.lineTo(10, -17); ctx.moveTo(4, 7); ctx.lineTo(13, 13); ctx.stroke();
  ctx.fillStyle = look.shirt; ctx.beginPath(); ctx.ellipse(0, 0, 9, 7.5, 0, 0, TAU); ctx.fill(); if (look.vest) { ctx.fillStyle = look.vest; ctx.beginPath(); ctx.ellipse(0, 0, 7, 6, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(12, 0, 5, 0, TAU); ctx.fill(); if (look.helmet) { ctx.fillStyle = '#3d4422'; ctx.beginPath(); ctx.arc(12, 0, 5.8, 0, TAU); ctx.fill(); }
  ctx.restore();
  if (!c.searched || c.loot.length) { const a = 0.4 + Math.sin(performance.now() / 300 + c.x) * 0.3; ctx.fillStyle = `rgba(232,194,26,${a * (c.searched ? 0.4 : 1)})`; ctx.beginPath(); ctx.arc(c.x, c.y - 16, 2.5, 0, TAU); ctx.fill(); }
}
function drawGroundItem(g, t) {
  const d = ITEMS[g.item.id]; const isW = d.cat === 'weapon'; const s = isW ? 46 : 22; const ic = ICON.get(g.item.id, 64);
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.a);
  ctx.globalAlpha = 0.4; ctx.drawImage(ic, -s / 2 + 2, -s / 2 + 3, s, s); ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(ic, -s / 2, -s / 2, s, s); ctx.restore();
  const gl = (Math.sin(t * 2.5 + g.x * 0.1) + 1) / 2; if (gl > 0.8) { ctx.fillStyle = `rgba(255,255,220,${(gl - 0.8) * 4})`; ctx.save(); ctx.translate(g.x + 6, g.y - 4); ctx.rotate(t); ctx.fillRect(-5, -0.7, 10, 1.4); ctx.fillRect(-0.7, -5, 1.4, 10); ctx.restore(); }
}
function drawProp(p, t) {
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.t === 'sand') { ctx.rotate(p.a); for (let i = -1; i <= 1; i++) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(i * 11 + 2, 3, 6.5, 5, 0, 0, TAU); ctx.fill(); const g = ctx.createRadialGradient(i * 11 - 2, -2, 1, i * 11, 0, 7); g.addColorStop(0, '#c8b88a'); g.addColorStop(1, '#7a6a48'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(i * 11, 0, 6.5, 5, 0, 0, TAU); ctx.fill(); } }
  else if (p.t === 'fire' || p.t === 'barrel') { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(3, 3, 9, 0, TAU); ctx.fill(); const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 9); g.addColorStop(0, p.t === 'fire' ? '#6a4a3a' : '#3a6a8a'); g.addColorStop(1, p.t === 'fire' ? '#2a1a10' : '#1a3040'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.stroke();
    if (p.t === 'fire') { for (let i = 0; i < 5; i++) { const f = Math.sin(t * 9 + i * 2.1) * 0.5 + 0.5; ctx.fillStyle = `rgba(255,${130 + f * 100 | 0},30,${0.6 + f * 0.4})`; ctx.beginPath(); ctx.arc(Math.sin(t * 5 + i) * 3, Math.cos(t * 6 + i) * 3, 3 + f * 3, 0, TAU); ctx.fill(); } } else { ctx.fillStyle = '#e8c21a'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('☢', 0, 3); } }
  else if (p.t === 'barricade') { ctx.rotate(p.a); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-18, -2, 38, 8); for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#e8e8e8' : '#c62828'; ctx.fillRect(-18 + i * 7.2, -4, 7.2, 6); } }
  else if (p.t === 'sign') { ctx.fillStyle = '#555'; ctx.fillRect(-1, -1, 2, 8); ctx.fillStyle = '#e8c21a'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, 3); ctx.lineTo(-9, 3); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('☢', 0, 1); }
  else if (p.t === 'flag') { ctx.fillStyle = '#555'; ctx.fillRect(-1, -1, 3, 3); const w = Math.sin(t * 4) * 2; ctx.fillStyle = '#e8c21a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -4 + w, 22, w); ctx.lineTo(22, 10 + w); ctx.quadraticCurveTo(10, 6 - w, 0, 10); ctx.fill(); }
  ctx.restore();
}
function drawLighting() {
  let dark = darkness();
  if (G.scene === 'interior') dark = G.I.safe ? 0.15 : Math.max(0.55, dark * 0.95 + 0.25);
  if (dark < 0.06) return;
  const L = lctx, sc = 0.5, cam = G.cam; const W = light.width, H = light.height;
  L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, W, H);
  const nightTint = G.scene === 'interior' ? `rgba(8,6,4,${dark})` : `rgba(4,8,22,${dark})`; L.fillStyle = nightTint; L.fillRect(0, 0, W, H);
  L.globalCompositeOperation = 'destination-out';
  const toS = (x, y) => [((x - cam.x) * cam.zoom + VW / 2) * sc, ((y - cam.y) * cam.zoom + VH / 2) * sc];
  const glow = (x, y, r, a) => { const [sx, sy] = toS(x, y); const rr = r * cam.zoom * sc; if (sx < -rr || sy < -rr || sx > W + rr || sy > H + rr) return; const g = L.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(sx - rr, sy - rr, rr * 2, rr * 2); };
  glow(P.x, P.y, 70, 0.55); // Umgebungssicht
  if (P.lamp && !P.car) { const [sx, sy] = toS(P.x, P.y); const len = 380 * cam.zoom * sc; L.save(); L.translate(sx, sy); L.rotate(P.a); const g = L.createRadialGradient(0, 0, 0, 0, 0, len); g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.7, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.beginPath(); L.moveTo(0, 0); L.arc(0, 0, len, -0.42, 0.42); L.closePath(); L.fill(); L.restore(); }
  if (P.car && P.car.fuel > 0) { const c = P.car; for (const s of [-1, 1]) { const hx = c.x + Math.cos(c.a) * c.w / 2 - Math.sin(c.a) * s * c.h * 0.3, hy = c.y + Math.sin(c.a) * c.w / 2 + Math.cos(c.a) * s * c.h * 0.3; const [sx, sy] = toS(hx, hy); const len = 420 * cam.zoom * sc; L.save(); L.translate(sx, sy); L.rotate(c.a); const g = L.createRadialGradient(0, 0, 0, 0, 0, len); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.beginPath(); L.moveTo(0, 0); L.arc(0, 0, len, -0.3, 0.3); L.closePath(); L.fill(); L.restore(); } }
  if (P.flash > 0) glow(P.x + Math.cos(P.a) * 25, P.y + Math.sin(P.a) * 25, 220, 0.9);
  for (const tr of G.tracers) glow(tr.x1, tr.y1, 40, 0.5);
  if (G.scene === 'world') {
    for (const p of WORLD.propHash.query(cam.x - 900, cam.y - 700, cam.x + 900, cam.y + 700)) if (p.t === 'fire') glow(p.x, p.y, 150 + Math.sin(performance.now() / 90 + p.x) * 10, 0.9);
    for (const z of G.zombies) if (z.alive && z.T.rad) glow(z.x, z.y, 60, 0.6);
    if (WORLD.bunker) glow(WORLD.bunker.x, WORLD.bunker.y, WORLD.safeR * 0.9, 0.5);
  } else { const I = G.I; for (const [x, y] of I.windows) glow((x + 0.5) * T, (y + 0.5) * T, 110, (1 - darkness()) * 0.8); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(light, 0, 0, cv.width, cv.height);
  // warmes Feuerlicht
  if (G.scene === 'world') { ctx.globalCompositeOperation = 'lighter'; for (const p of WORLD.propHash.query(cam.x - 900, cam.y - 700, cam.x + 900, cam.y + 700)) if (p.t === 'fire') { const [sx, sy] = toS(p.x, p.y).map(v => v / sc * DPR); const r = 120 * cam.zoom * DPR; const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r); g.addColorStop(0, `rgba(255,140,40,${0.25 * dark})`); g.addColorStop(1, 'rgba(255,100,0,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2); } }
  ctx.restore();
}

// ---------- Speichern ----------
function save(silent) {
  if (G.mode !== 'play') return;
  try {
    const ser = it => it ? { id: it.id, q: it.q, ammo: it.ammo, fuel: it.fuel } : null;
    const ints = {}; for (const [id, I] of INTERIORS) ints[id] = { f: I.furn.map(f => [f.searched ? 1 : 0, f.loot ? f.loot.map(ser) : null]), it: I.items.map(g => [g.x | 0, g.y | 0, ser(g.item)]), z: I.zombies.filter(z => z.alive).map(z => [z.x | 0, z.y | 0, z.type, z.hp | 0]) };
    const data = { v: 1, time: G.time, day: G.day, stats: G.stats, P: { x: P.x, y: P.y, hp: P.hp, food: P.food, water: P.water, stam: P.stam, rad: P.rad, bleed: P.bleed, caps: P.caps, battery: P.battery, inv: P.inv.map(ser), backpack: ser(P.backpack), armor: ser(P.armor), weapon: P.inv.indexOf(P.weapon), scene: G.scene, bid: G.I ? G.I.b.id : null, wp: G.worldPos },
      cars: WORLD.cars.map(c => [c.x | 0, c.y | 0, +c.a.toFixed(3), +c.fuel.toFixed(2), c.hp | 0, c.searched ? 1 : 0, c.loot.map(ser)]),
      corpses: WORLD.corpses.map(c => [c.x | 0, c.y | 0, +c.a.toFixed(2), c.kind, c.searched ? 1 : 0, c.loot.map(ser), c.zt || 0, c.seed || 0]),
      items: WORLD.items.map(g => [g.x | 0, g.y | 0, ser(g.item)]), ints };
    localStorage.setItem('oedland-ratingen', JSON.stringify(data)); if (!silent) msg('Spiel gespeichert.', 'good');
  } catch (e) { if (!silent) msg('Speichern nicht möglich.', 'warn'); }
}
function load() {
  let data; try { data = JSON.parse(localStorage.getItem('oedland-ratingen')); } catch (e) { return false; } if (!data) return false;
  const de = o => o ? Object.assign({ id: o.id, q: o.q }, o.ammo !== undefined ? { ammo: o.ammo } : {}, o.fuel !== undefined ? { fuel: o.fuel } : {}) : null;
  G.time = data.time; G.day = data.day; G.stats = data.stats || G.stats;
  const p = data.P; Object.assign(P, { x: p.x, y: p.y, hp: p.hp, food: p.food, water: p.water, stam: p.stam, rad: p.rad, bleed: p.bleed, caps: p.caps, battery: p.battery });
  P.inv = p.inv.map(de); P.backpack = de(p.backpack); P.armor = de(p.armor); P.weapon = p.weapon >= 0 ? P.inv[p.weapon] : null;
  if (P.backpack) P.look.backpack = { turnbeutel: '#1565c0', schulrucksack: '#7b1fa2', wanderrucksack: '#2e7d32', militaerrucksack: '#556b2f' }[P.backpack.id]; if (P.armor) P.look.vest = P.armor.id === 'weste' ? '#263238' : '#5b6236';
  if (data.cars && data.cars.length === WORLD.cars.length) data.cars.forEach((c, i) => { const o = WORLD.cars[i]; [o.x, o.y, o.a, o.fuel, o.hp] = c; o.searched = !!c[5]; o.loot = c[6].map(de); });
  WORLD.corpses = data.corpses.map(c => ({ x: c[0], y: c[1], a: c[2], kind: c[3], searched: !!c[4], loot: c[5].map(de), zt: c[6] || undefined, seed: c[7], look: c[3] === 'zombie' ? mkZombie(0, 0, c[6] || 'walker', RNG(c[7] || c[0])).look : lookFor(c[3], RNG(c[7] || c[0])) }));
  WORLD.chash = new SpatialHash(256); for (const c of WORLD.corpses) WORLD.chash.insert(c, c.x, c.y, c.x, c.y);
  WORLD.items = data.items.map(g => ({ x: g[0], y: g[1], a: R.range(0, TAU), item: de(g[2]) })); WORLD.ihash = new SpatialHash(256); for (const g of WORLD.items) WORLD.ihash.insert(g, g.x, g.y, g.x, g.y);
  for (const id in data.ints) { const b = WORLD.buildings[id]; if (!b) continue; const I = genInterior(b); const s = data.ints[id]; s.f.forEach((f, i) => { if (I.furn[i]) { I.furn[i].searched = !!f[0]; I.furn[i].loot = f[1] ? f[1].map(de) : null; } }); I.items = s.it.map(g => ({ x: g[0], y: g[1], a: 0, item: de(g[2]) })); I.zombies = s.z.map(z => { const zz = mkZombie(z[0], z[1], z[2]); zz.hp = z[3]; return zz; }); }
  if (p.scene === 'interior' && p.bid !== null) { const b = WORLD.buildings[p.bid]; G.scene = 'interior'; G.I = genInterior(b); G.worldPos = p.wp; } else G.scene = 'world';
  while (P.inv.length < cap()) P.inv.push(null);
  return true;
}
function hasSave() { try { return !!localStorage.getItem('oedland-ratingen'); } catch (e) { return false; } }

// ---------- Start ----------
function newGame() {
  try { localStorage.removeItem('oedland-ratingen'); } catch (e) { }
  const b = WORLD.bunker; const I = genInterior(b); G.scene = 'interior'; G.I = I; P.x = 9 * T; P.y = 8 * T;
  P.inv = []; for (let i = 0; i < cap(); i++) P.inv.push(null);
  invAdd(mkItem('brechstange')); const g = mkItem('glock'); g.ammo = 12; invAdd(g); invAdd(mkItem('9mm', 14)); invAdd(mkItem('wasser', 2)); invAdd(mkItem('suppe', 1)); invAdd(mkItem('verband', 2));
  P.weapon = P.inv[0]; msg('Du bist im Bunker Volkardey. Sprich mit Kalle (Händler) oder geh hinaus.', 'good');
}
let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  if (G.mode === 'play') { update(dt); render(); UI.hud(); } else if (G.mode === 'dead') render();
  requestAnimationFrame(loop);
}
