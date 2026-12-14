// ===== Spiellogik =====
'use strict';
ITEMS.caps = { id: 'caps', n: 'D-Mark', cat: 'caps', stack: 999, v: 1 };
for (const [t, w, a, b] of [['zombie', 4, 1, 6], ['corpse_civ', 4, 2, 12], ['corpse_police', 2, 3, 10], ['corpse_soldier', 2, 5, 20], ['corpse_hunter', 2, 2, 10], ['register', 8, 4, 25], ['night', 3, 2, 10], ['desk', 3, 1, 8], ['car', 3, 1, 8], ['wardrobe', 2, 2, 8]]) LOOT[t].push(['caps', w, a, b]);
{ const og = ICON.get; ICON.get = (id, s = 64) => { if (id !== 'caps') return og(id, s); const k = 'caps@' + s; const cv = makeCanvas(s, s); const c = cv.getContext('2d'); c.scale(s / 64, s / 64); for (const [x, y] of [[22, 28], [40, 24], [32, 42]]) { const g = c.createRadialGradient(x - 3, y - 3, 1, x, y, 12); g.addColorStop(0, '#f0f0f0'); g.addColorStop(1, '#777'); c.fillStyle = '#555'; c.beginPath(); for (let i = 0; i < 21; i++) { const a = i / 21 * TAU, r = i % 2 ? 11 : 12.5; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.fillStyle = g; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.fillStyle = '#b71c1c'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); } return cv; }; const ou = ICON.url; ICON.url = id => id === 'caps' ? ICON.get('caps', 96).toDataURL() : ou(id); }

for (const k in ITEMS) { const w = ITEMS[k].w; if (!w) continue; if (w.type === 'gun') { w.noise *= 2.8; w.range *= 2; } else w.noise *= 2; }
for (const k in ZTYPES) ZTYPES[k].sight *= 2.5;
const SEED = 4088; // fester Seed => gleiche Stadt bei jedem Spielstart
const cv = document.getElementById('game'); const ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
function resize() { DPR = Math.min(window.devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; }
addEventListener('resize', resize); resize();

const G = {
  mode: 'title', scene: 'world', I: null, time: 8 * 60, day: 1, zombies: [], parts: [], decals: [], tracers: [], pending: [], msgs: [],
  cam: { x: 0, y: 0, zoom: 1, shake: 0 }, panel: null, search: null, weather: { rain: 0, target: 0, t: 60 }, stepT: 0, autosave: 60,
  stats: { kills: 0, looted: 0 },
  fp: (() => { try { return localStorage.getItem('fe-view') !== 'top'; } catch (e) { return true; } })(), // Ego-Sicht
};
const P = { x: 0, y: 0, a: 0, pitch: 0, carLook: 0, hp: 100, food: 80, water: 80, stam: 100, rad: 0, bleed: 0, inv: [], backpack: null, armor: null, weapon: null, caps: 40, car: null, lamp: false, battery: 100, phase: 0, swing: 0, swingT: 0, fireT: 0, reloadT: 0, kick: 0, flash: 0, moving: false, look: { skin: '#e0b896', shirt: '#5a5a3a', pants: '#3a3a30', hair: '#3a2a1a', backpack: null } };
const BASE_SLOTS = 10;
const cap = () => BASE_SLOTS + (P.backpack ? ITEMS[P.backpack.id].slots : 0) + (typeof CHR !== 'undefined' ? CHR.slots() : 0);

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
// Aufheben: Waffen ersetzen die Waffe in der Hand (die alte fällt zu Boden bzw. in den Behälter)
function takeItem(it, dropList) {
  const d = ITEMS[it.id];
  if (d.cat === 'weapon' && P.weapon) {
    const old = P.weapon; const i = P.inv.indexOf(old); P.inv[i] = it; P.weapon = it;
    if (dropList) dropList.push(old); else { const e = { x: P.x + R.range(-12, 12), y: P.y + R.range(-12, 12), a: R.range(0, TAU), item: old }; if (G.scene === 'interior') G.I.items.push(e); else { WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); } }
    msg(d.n + ' genommen – ' + ITEMS[old.id].n + (dropList ? ' zurückgelegt' : ' fallen gelassen'), 'good'); return true;
  }
  if (!invAdd(it)) {
    // Kein Platz: mit dem wertlosesten Gegenstand im Inventar tauschen (nie mit der Waffe in der Hand)
    const wa = new Set(P.inv.filter(o => o && ITEMS[o.id].w && ITEMS[o.id].w.ammo).map(o => ITEMS[o.id].w.ammo)); let cand = P.inv.filter(o => o && o !== P.weapon && o.id !== it.id); if (cand.some(o => !wa.has(o.id))) cand = cand.filter(o => !wa.has(o.id)); if (!cand.length) return false;
    const val = o => (ITEMS[o.id].v || 1) * (ITEMS[o.id].stack > 1 ? o.q || 1 : 1); const old = cand.reduce((a, b) => val(b) < val(a) ? b : a);
    P.inv[P.inv.indexOf(old)] = it;
    if (dropList) dropList.push(old); else { const e = { x: P.x + R.range(-12, 12), y: P.y + R.range(-12, 12), a: R.range(0, TAU), item: old }; if (G.scene === 'interior') G.I.items.push(e); else { WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); } }
    msg(`${d.n} genommen – Inventar voll, dafür ${ITEMS[old.id].n}${old.q > 1 ? ' ×' + old.q : ''} ${dropList ? 'zurückgelegt' : 'abgelegt'}`, 'good'); return 'swap';
  }
  if (d.cat === 'weapon' && !P.weapon) P.weapon = it; return true;
}
function invCount(id) { return P.inv.reduce((s, it) => s + (it && it.id === id ? it.q : 0), 0); }
function invTake(id, n) { let left = n; for (let i = 0; i < P.inv.length && left > 0; i++) { const s = P.inv[i]; if (s && s.id === id) { const m = Math.min(s.q, left); s.q -= m; left -= m; if (s.q <= 0) { if (P.weapon === s) P.weapon = null; P.inv[i] = null; } } } return n - left; }
function invRemove(it) { const i = P.inv.indexOf(it); if (i >= 0) P.inv[i] = null; if (P.weapon === it) P.weapon = null; }
function dropItem(it, x = P.x, y = P.y) {
  invRemove(it); const e = { x: x + R.range(-12, 12), y: y + R.range(-12, 12), a: R.range(0, TAU), item: it };
  if (G.scene === 'interior') { DET.onDrop(e); G.I.items.push(e); } else { WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); }
}
function fitInventory() { // nach Rucksackwechsel überzählige Sachen fallen lassen
  const c = cap(); const keep = P.inv.filter(Boolean); const over = [];
  P.inv = []; for (const it of keep) { if (P.inv.length < c) P.inv.push(it); else over.push(it); }
  for (const it of over) { P.inv.push(it); dropItem(it); msg(ITEMS[it.id].n + ' fallen gelassen (kein Platz)', 'warn'); }
  while (P.inv.length < c) P.inv.push(null); P.inv.length = c;
}
function useItem(it) {
  const d = ITEMS[it.id];
  if (d.cat === 'weapon') { P.weapon = P.weapon === it ? null : it; if (P.weapon) P.drawT = 0.35; msg(P.weapon ? d.n + ' ausgerüstet' : 'Waffe weggesteckt'); return; }
  if (d.cat === 'cloth') { CHR.equip(it); return; }
  if (SEC.use(it)) return;
  if (d.sack) { CHR.useSack(); return; }
  if (d.cat === 'backpack') { const old = P.backpack; invRemove(it); P.backpack = it; if (old) { if (!invAdd(old)) { P.inv.push(old); dropItem(old); } } fitInventory(); P.look.backpack = { turnbeutel: '#1565c0', schulrucksack: '#7b1fa2', wanderrucksack: '#2e7d32', militaerrucksack: '#556b2f' }[it.id]; CHR.applyLook(); msg(d.n + ' angelegt: ' + cap() + ' Plätze', 'good'); return; }
  if (d.cat === 'armor') { const old = P.armor; invRemove(it); P.armor = it; if (old && !invAdd(old)) { P.inv.push(old); dropItem(old); } P.look.vest = d.col || '#263238'; P.look.helmet = !!d.helmet; CHR.applyLook(); msg(d.n + ' angelegt (' + Math.round(d.armor * 100) + ' % Schutz' + (d.rad ? ', ' + Math.round(d.rad * 100) + ' % Strahlenschutz' : '') + (d.slow ? ', etwas langsamer' : '') + ')', 'good'); return; }
  if (d.cat === 'food' || d.cat === 'drink' || d.cat === 'med') {
    P.useA = { id: it.id, t: 0.7 }; { const f = ((d.food || 0) + Math.max(0, d.water || 0) * 0.7) * CHR.foodK(); if (f) P.food = clamp(P.food + f, 0, 100); } P.water = 100;
    if (d.raw) DET.raw(); if (d.hp) P.hp = clamp(P.hp + (d.hp > 0 ? d.hp * CHR.healK() : d.hp), 0, 100); if (d.rad) P.rad = clamp(P.rad + d.rad, 0, 100); if (d.stam) P.stam = 100; if ((d.bleed || d.splint || d.cure) && !treatWounds(d)) return;
    (d.cat === 'drink' ? AUDIO.S.drink : AUDIO.S.eat)(); msg(d.n + ' verbraucht'); it.q--; if (it.q <= 0) invRemove(it); return;
  }
  if (d.cat === 'fuel') { const c = P.car || nearestCar(120); if (!c) { msg('Kein Auto in der Nähe zum Tanken', 'warn'); return; } if (c.wreck) { msg('Das Wrack fährt nie wieder.', 'warn'); return; } const add = Math.min(it.fuel, c.maxFuel - c.fuel); c.fuel += add; invRemove(it); invAdd(mkItem('leerkanister')); msg(`${add.toFixed(0)} L getankt – Tank: ${c.fuel.toFixed(0)} L`, 'good'); AUDIO.S.drink(); return; }
  if (d.repair) { const c = P.car || nearestCar(120); if (!c || c.wreck) { msg('Kein reparierbares Auto in der Nähe', 'warn'); return; } c.hp = Math.min(100, c.hp + d.repair * CHR.repK()); it.q--; if (it.q <= 0) invRemove(it); msg('Auto repariert: ' + (c.hp | 0) + '%', 'good'); return; }
  if (d.lure) { SURV.throwLure(it); return; }
  if (d.radio) { DET.radio(); return; }
  if (d.clean) { DET.clean(it); return; }
  if (d.bp) { XTR.learn(it); return; }
  if (d.battery) { P.battery = Math.min(100, P.battery + d.battery); it.q--; if (it.q <= 0) invRemove(it); msg('Taschenlampe geladen: ' + (P.battery | 0) + '%', 'good'); return; }
  msg('Das kann man nur verkaufen.');
}

// ---------- Lärm ----------
function noise(x, y, r, scene = G.scene) {
  if (Math.abs(x - P.x) < 40 && Math.abs(y - P.y) < 40) r *= 1 - perk('leise') * 0.12;
  const list = scene === 'interior' ? G.I.zombies : G.zombies;
  for (const z of list) { if (!z.alive) continue; const d = dist(x, y, z.x, z.y); if (d < r && z.T.animal) { z.state = 'chase'; continue; } if (d < r && z.state !== 'chase') { z.state = 'investigate'; z.tx = x + R.range(-60, 60) * d / r; z.ty = y + R.range(-60, 60) * d / r; z.inv = 10; } }
  if (scene === 'interior' && r > 300) { const b = G.I.b; for (const z of G.zombies) if (z.alive && !z.T.animal && dist(b.door.x, b.door.y, z.x, z.y) < r * 0.7 && z.state !== 'chase') { z.state = 'investigate'; z.tx = b.door.x + b.door.nx * 20; z.ty = b.door.y + b.door.ny * 20; z.inv = 15; z.doorOf = b; } }
  G.noiseRing = { x, y, r, t: 0.6 };
}

// ---------- Welt-Kollision ----------
function collideWorld(o, r, isCar) {
  let px = 0, py = 0;
  for (const b of WORLD.bhash.query(o.x - 200, o.y - 200, o.x + 200, o.y + 200)) { const p = circleOBB(o.x + px, o.y + py, r, b); if (p) { px += p[0]; py += p[1]; } }
  for (const t of WORLD.thash.query(o.x - 90, o.y - 90, o.x + 90, o.y + 90)) { if (t.small) continue; const tr = 4 + t.r * 0.1 + r; const d = dist(o.x + px, o.y + py, t.x, t.y); if (d < tr && d > 0) { px += (o.x + px - t.x) / d * (tr - d); py += (o.y + py - t.y) / d * (tr - d); } }
  if (!isCar) for (const c of WORLD.cars) { if (c === P.car || Math.abs(c.x - o.x) > 200 || Math.abs(c.y - o.y) > 200) continue; const p = circleOBB(o.x + px, o.y + py, r, c); if (p) { px += p[0]; py += p[1]; } }
  for (const p of WORLD.propHash.query(o.x - 60, o.y - 60, o.x + 60, o.y + 60)) { if (p.t === 'sign' || p.t === 'flag' || p.cr === 0) continue; const pr = (p.cr || (p.t === 'sand' ? 34 : p.t === 'barricade' ? 26 : 13)) + r; const d = dist(o.x + px, o.y + py, p.x, p.y); if (d < pr && d > 0) { px += (o.x + px - p.x) / d * (pr - d); py += (o.y + py - p.y) / d * (pr - d); } }
  if (WORLD.plots) { const q = collideBuild(o, r, o === P ? (P.bz || 0) + (P.jz || 0) : 0, px, py); px = q[0]; py = q[1]; }
  if (G.scene === 'world') { const q = FLEET.collide(o, r, px, py); px = q[0]; py = q[1]; }
  return [px, py];
}
function moveWorld(o, dx, dy, r, isPlayer) {
  const nx = o.x + dx, ny = o.y + dy;
  if (inWater(nx, ny)) { if (!inWater(o.x + dx, o.y)) { o.x += dx; } else if (!inWater(o.x, o.y + dy)) { o.y += dy; } return; }
  if (!inYellow(nx, ny)) { if (isPlayer) { radBorder(); } return; }
  o.x = nx; o.y = ny; const [px, py] = collideWorld(o, r); o.x += px; o.y += py;
}
let radWarnT = 0;
function radK() { return 1 - ((P.armor && ITEMS[P.armor.id].rad) || 0); }
function radBorder() { if (radWarnT <= 0) { msg('☢ Sperrzone! Die Strahlung jenseits der Absperrung ist tödlich.', 'warn'); radWarnT = 4; } P.rad = Math.min(100, P.rad + 0.15); AUDIO.S.geiger(3); }
function nearestCar(r) { let best = null, bd = r; for (const c of WORLD.cars) { const d = dist(P.x, P.y, c.x, c.y) - Math.max(c.w, c.h) / 2; if (d < bd) { bd = d; best = c; } } return best; }

// ---------- Zeit, Licht ----------
function darkness() { const h = G.time / 60; let d; if (h < 5) d = 0.86; else if (h < 7.5) d = lerp(0.86, 0.05, (h - 5) / 2.5); else if (h < 19) d = 0.05; else if (h < 21.5) d = lerp(0.05, 0.86, (h - 19) / 2.5); else d = 0.86; return d; }
function timeStr() { const h = Math.floor(G.time / 60) % 24, m = Math.floor(G.time % 60); return `Tag ${G.day} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }

// ---------- Zombies spawnen ----------
function zoneDensity(x, y) { return SURV.density(x, y); }
function spawnZombies(dt) {
  if (G.scene !== 'world') return;
  const bk = WORLD.bunker; const near = G.zombies.filter(z => z.alive && dist2(z.x, z.y, P.x, P.y) < 2600 * 2600).length;
  const night = darkness() > 0.5 ? 1.7 : 0.75;
  const want = Math.min(95, Math.round((12 + 20 * zoneDensity(P.x, P.y)) * night * EV.spawnK() * (1 + (G.day - 1) * 0.08)));
  G.spawnT = (G.spawnT || 0) - dt; if (near >= want || G.spawnT > 0) return; G.spawnT = near < want * 0.5 ? 0.1 : 0.6;
  for (let k = 0; k < 3; k++) {
    const ang = R.range(0, TAU), d = R.range(1700, 2500);
    const x = P.x + Math.cos(ang) * d, y = P.y + Math.sin(ang) * d;
    if (!inYellow(x, y) || inWater(x, y) || SURV.inBase(x, y)) continue; if (WORLD.safes.some(s => dist(x, y, s.x, s.y) < s.r + 900)) continue;
    if (WORLD.bhash.query(x - 60, y - 60, x + 60, y + 60).some(b => pointInOBB(x, y, b, 10))) continue;
    const bk2 = SURV.biome(x, y).k; if ((bk2 === 'wald' && R() < 0.45) || (bk2 === 'land' && R() < 0.15)) { spawnAnimal(x, y); break; }
    const edge = polyEdgeDist(x, y, GEO.yellow) < 1800; const r = R();
    let t = ZB.pickType(x, y, night > 1); void r;
    if (night > 1 && R() < 0.012 * EV.mutK() && !G.zombies.some(o => o.alive && o.T.boss)) { ZB.spawnMutant(x, y); msg('☠ Etwas Großes ist in der Nähe – ein Mutant streift umher.', 'warn'); break; }
    if (edge && R() < 0.35) t = 'glow';
    if (night > 1 && t === 'walker' && R() < 0.35) t = 'runner';
    const z = mkZombie(x, y, t); if (R() < 0.4) { z.state = 'wander'; } if (t === 'crawler') z.lurk = true; G.zombies.push(z); ZB.assign(z, night > 1);
    if (z.beh === 'pack') { z.pack = ZB.packOf(x, y); z.pack.lead = z; for (let i = 0, n = R.int(1, 4); i < n; i++) { const m = mkZombie(x + R.range(-60, 60), y + R.range(-60, 60), R() < 0.7 ? 'walker' : ZB.pickType(x, y, night > 1)); if (m.T.boss) continue; m.beh = 'pack'; m.pack = z.pack; m.state = 'wander'; G.zombies.push(m); } }
    break;
  }
}

// ---------- Kampf ----------
function hitZombie(z, dmg, ax, ay, knock, list) {
  if (z.ghost) { ghostVanish(z, G.scene === 'interior' ? G.I.zombies : G.zombies); return; }
  const arm = z.T.armor || 0; z.hp -= dmg * (1 - arm); z.flash = 1; z.state = 'chase'; z.kx += ax * knock; z.ky += ay * knock;
  bloodBurst(z.x, z.y, ax, ay, z.type === 'glow' ? '#7aa030' : '#6a0a0a', 8);
  if (z.T.animal) {
    z.hurt = true; if (z.hp > 0 || !z.alive) return;
    z.alive = false; z.deadT = 0; G.stats.hunted = (G.stats.hunted || 0) + 1; AUDIO.S.splat();
    const drop = id => { const e = { x: z.x + R.range(-14, 14), y: z.y + R.range(-14, 14), a: R.range(0, TAU), item: mkItem(id) }; if (G.scene === 'interior') G.I.items.push(e); else { WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); } };
    for (let i = 0; i < z.T.meat + (z.T.meat ? CHR.meatAdd() : 0); i++) drop('rohfleisch'); for (let i = 0; i < z.T.fur; i++) drop('fell');
    addDecal(z.x, z.y, 'pool', '#4a0606', 12 * z.T.scale); hintOnce('hunt', `${z.T.n} erlegt – rohes Fleisch${z.T.fur ? ' und Fell' : ''} liegen am Boden. Am Feuer braten!`); return;
  }
  if (z.hp <= 0 && z.alive) { DET.onKill(z, P.swingT > 0); SYS.onKill(z);
    z.alive = false; z.deadT = 0; if (z.migr) SURV.migrKill(z); if (z.T.boom) ZB.burst(z, list || G.zombies); if (z.T.boss) ZB.mutantDrop(z); if (z.T.human) G.stats.enemies = (G.stats.enemies || 0) + 1; else G.stats.kills++; MIS.onKill(z); FAC.onKill(z); AUDIO.S.splat();
    const corpse = z.T.human ? { x: z.x, y: z.y, a: Math.atan2(ay, ax), kind: 'soldier', look: z.look, loot: rollLoot(z.T.loot || 'corpse_soldier', R, R.int(2, 4)).concat(R() < (z.T.loot ? 0.6 : 0.45) && ITEMS[z.gun] ? [Object.assign(mkItem(z.gun), { ammo: R.int(3, ITEMS[z.gun].w.mag) })] : []), searched: false, fresh: 1, seed: R.int(1, 1e9) } : { x: z.x, y: z.y, a: Math.atan2(ay, ax), kind: 'zombie', zt: z.type, look: z.look, scale: z.T.scale, loot: rollLoot('zombie', R, R.int(0, 2)), searched: false, fresh: 1 };
    if (z.bk !== undefined) { const B = WORLD.ebunkers[z.bk]; const st = ebState(z.bk); st.killed++; if (!G.zombies.some(o => o.bk === z.bk && o.alive && o !== z)) { msg(`★ ${B.n} eingenommen! +150 D-Mark. Drinnen wartet die Beute.`, 'good'); P.caps += 150; G.stats.bases = (G.stats.bases || 0) + 1; } }
    if (z.base) { G.ebKilled = (G.ebKilled || 0) + 1; const left = G.zombies.filter(o => o.base && o.alive).length; if (left === 0) { msg('★ Militärbasis eingenommen! Die Feinde kommen morgen zurück.', 'good'); G.stats.bases = (G.stats.bases || 0) + 1; } }
    corpse.rot = CORPSE_LIFE;
    if (z.T.dog) { } else if (G.scene === 'interior') { G.I.corpses = G.I.corpses || []; G.I.corpses.push(corpse); } else { WORLD.corpses.push(corpse); WORLD.chash.insert(corpse, corpse.x, corpse.y, corpse.x, corpse.y); }
    addDecal(z.x, z.y, 'pool', z.type === 'glow' ? '#4a6a10' : z.T.human ? '#5a0808' : '#4a0606', 16 * z.T.scale);
  }
}
// Leichen getöteter Gegner verschwinden nach einiger Zeit (versinken im Boden)
const CORPSE_LIFE = 150, CORPSE_SINK = 4; let corpseT = 0;
function corpseRot(c, dt) { if (c.rot === undefined) return false; c.rot -= c.searched && !c.loot.length ? dt * 3 : dt; return c.rot <= 0; }
function updateCorpses(dt) {
  corpseT += dt; if (corpseT < 0.25) return; const st = corpseT; corpseT = 0;
  if (WORLD.corpses.length) WORLD.corpses = WORLD.corpses.filter(c => { if (!corpseRot(c, st)) return true; WORLD.chash.remove(c, c.x, c.y, c.x, c.y); return false; });
  if (G.I && G.I.corpses && G.I.corpses.length) G.I.corpses = G.I.corpses.filter(c => !corpseRot(c, st));
  if (G.search && G.search.corpse && G.search.target.rot !== undefined && G.search.target.rot <= 0) G.search = null;
}
function bloodBurst(x, y, ax, ay, col, n) { for (let i = 0; i < n; i++) { const s = R.range(40, 200), a = Math.atan2(ay, ax) + R.range(-0.7, 0.7); G.parts.push({ t: 'blood', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: R.range(0.25, 0.6), col, r: R.range(1, 2.5) }); } }
function addDecal(x, y, t, col, r) { const list = G.scene === 'interior' ? (G.I.decals2 = G.I.decals2 || []) : G.decals; list.push({ x, y, t, col, r, s: R.int(1, 1e6), a: R.range(0, TAU) }); if (list.length > 350) list.shift(); }

function fire() {
  const it = P.weapon; const d = it ? XTR.w(it) : null;
  if (P.fireT > 0 || P.reloadT > 0) return;
  if (!d || d.type === 'melee') { // Nahkampf (Fäuste oder Waffe)
    const w = d || { dmg: 9, rate: 2.2, range: 26, arc: 0.9, noise: 20, knock: 50 };
    if (P.stam < 8) return; P.stam -= 8 + (d ? 4 : 0); P.fireT = 1 / w.rate; P.swingT = 0.28; AUDIO.S.swing(); if (R() < 0.35) CHR.voice('effort');
    setTimeout(() => { const list = G.scene === 'interior' ? G.I.zombies : G.zombies; let hit = false; for (const z of list) { if (!z.alive) continue; const dd = dist(P.x, P.y, z.x, z.y); if (dd > w.range + 10 * z.T.scale) continue; if (Math.abs(angDiff(P.a, Math.atan2(z.y - P.y, z.x - P.x))) > w.arc) continue; const ax = Math.cos(P.a), ay = Math.sin(P.a); hitZombie(z, w.dmg * CHR.meleeK() * R.range(0.85, 1.15), ax, ay, w.knock / (z.T.scale * z.T.scale), list); hit = true; } if (hit) { AUDIO.S.hit(); G.cam.shake = 3; } noise(P.x, P.y, w.noise); }, 120);
    return;
  }
  if (it.ammo <= 0) { AUDIO.S.empty(); P.fireT = 0.25; if (invCount(d.ammo) > 0 || it.horde) reload(); else msg('Keine Munition: ' + ITEMS[d.ammo].n, 'warn'); return; }
  if (DET.jam(it, d)) return;
  it.ammo--; P.fireT = 1 / d.rate; P.kick = 4; P.flash = 0.06; G.cam.shake = Math.max(G.cam.shake, 2 + d.recoil * 20);
  AUDIO.S.shot(it.id); noise(P.x, P.y, d.noise * 1.5); SURV.shotCall(d.noise); if (typeof NET !== 'undefined') NET.shot(it.id);
  const mx = P.x + Math.cos(P.a) * 22, my = P.y + Math.sin(P.a) * 22;
  if (d.rocket) { launchRocket(mx, my, P.a + R.range(-d.spread, d.spread) * (1 - perk('schuetze') * 0.1) * (1 - FUN.aim()) * (P.aiming ? 0.3 : 1), 40, d.dmg); G.cam.shake = Math.max(G.cam.shake, 8); G.parts.push({ t: 'smoke', x: P.x - Math.cos(P.a) * 30, y: P.y - Math.sin(P.a) * 30, vx: -Math.cos(P.a) * 80, vy: -Math.sin(P.a) * 80, life: 1.2, r: 10 }); return; }
  for (let k = 0; k < (d.pellets || 1); k++) shootRay(mx, my, P.a + R.range(-d.spread, d.spread) * (1 - perk('schuetze') * 0.1) * (1 - FUN.aim()) * ((P.wounds || []).some(w => w.k === 'schuss' && !w.b) ? 1.5 : 1) * (G.halluc ? 1.3 : 1) * (P.moving ? 1.5 : 1) * (P.aiming ? 0.3 : 1) * CHR.spreadK(), d);
  // Hülse
  G.parts.push({ t: 'shell', x: P.x + Math.cos(P.a + 1.6) * 6, y: P.y + Math.sin(P.a + 1.6) * 6, vx: Math.cos(P.a + 1.6) * R.range(60, 110), vy: Math.sin(P.a + 1.6) * R.range(60, 110), life: 3, rot: R.range(0, 6), col: it.id === 'shotgun' ? '#b71c1c' : '#c9a227' });
  G.parts.push({ t: 'smoke', x: mx, y: my, vx: Math.cos(P.a) * 20, vy: Math.sin(P.a) * 20, life: 0.8, r: 4 });
  P.a += R.range(-d.recoil, d.recoil) * (1 - perk('schuetze') * 0.1);
}
function shootRay(ox, oy, a, d) {
  const dx = Math.cos(a), dy = Math.sin(a); let maxT = d.range; let pierce = d.pierce || 1; let wallT = null;
  // Wände
  if (G.scene === 'world') { if (!d.air) {
    for (const b of WORLD.bhash.query(Math.min(ox, ox + dx * maxT) - 10, Math.min(oy, oy + dy * maxT) - 10, Math.max(ox, ox + dx * maxT) + 10, Math.max(oy, oy + dy * maxT) + 10)) { const t = rayOBB(ox, oy, dx, dy, b); if (t < maxT) maxT = t; }
    if (!d.noCars) for (const c of WORLD.cars) { if (Math.abs(c.x - ox) > maxT + 60 || Math.abs(c.y - oy) > maxT + 60) continue; const t = rayOBB(ox, oy, dx, dy, c); if (t < maxT) { maxT = t; } }
  } } else { for (let t = 0; t < maxT; t += 8) { const x = ox + dx * t, y = oy + dy * t; const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= G.I.W || ty >= G.I.H || G.I.grid[ty][tx] === 1 || DET.doorAt(G.I, tx, ty)) { maxT = t; wallT = [tx, ty]; break; } } }
  const list = G.scene === 'interior' ? G.I.zombies : G.zombies;
  const hits = [];
  for (const z of list) { if (!z.alive) continue; const rr = 9 * z.T.scale; const fx = z.x - ox, fy = z.y - oy; const t = fx * dx + fy * dy; if (t < 0 || t > maxT) continue; const px = fx - dx * t, py = fy - dy * t; if (px * px + py * py < rr * rr) hits.push([t, z]); }
  hits.sort((a, b) => a[0] - b[0]);
  let end = maxT;
  for (const [t, z] of hits) { const fall = clamp(1 - t / d.range * 0.4, 0.5, 1); hitZombie(z, d.dmg * fall * R.range(0.9, 1.1), dx, dy, 60, list); if (--pierce <= 0) { end = t; break; } }
  if (end === maxT && wallT) DET.rayWall(wallT[0], wallT[1]);
  if (end === maxT) for (let i = 0; i < 4; i++) G.parts.push({ t: 'spark', x: ox + dx * maxT, y: oy + dy * maxT, vx: R.range(-80, 80) - dx * 60, vy: R.range(-80, 80) - dy * 60, life: R.range(0.1, 0.3) });
  G.tracers.push({ x0: ox, y0: oy, x1: ox + dx * end, y1: oy + dy * end, life: 0.07 });
}
function reload() {
  const it = P.weapon; if (!it) return; const d = XTR.w(it); if (d.type !== 'gun' || P.reloadT > 0) return; if (DET.unjam(it)) return;
  const need = d.mag - it.ammo; if (need <= 0) return; if (it.horde) { P.reloadT = d.reload * 0.6; AUDIO.S.reload(); P.reloadDone = () => { it.ammo = d.mag; }; return; } const have = invCount(d.ammo); if (!have) { msg('Keine ' + ITEMS[d.ammo].n, 'warn'); return; }
  P.reloadT = d.reload * CHR.reloadK(); AUDIO.S.reload(); noise(P.x, P.y, 120);
  P.reloadDone = () => { const got = invTake(d.ammo, need); it.ammo += got; };
}

// ---------- Interaktion ----------
// Manche Behälter/Autos sind verschlossen: nur mit Brechstange zu öffnen, dafür mehr Beute
const LOCKP = { gunsafe: 1, armory: 0.7, locker: 0.6, medcab: 0.45, register: 0.5, crate: 0.35, workbench: 0.25, desk: 0.18, wardrobe: 0.12, nightstand: 0.08, car: 0.22 };
function isLocked(o, type) {
  if (o.searched || (G.scene === 'interior' && G.I && G.I.safe && type !== 'car')) return false;
  if (o.locked === undefined) { o.locked = R() < (LOCKP[type] || 0); if (o.locked && o.loot) o.loot.push(...rollLoot(o.table || (type === 'car' ? 'car' : 'tools'), R, R.int(1, 2))); }
  return o.locked;
}
const hasBar = () => invCount('brechstange') > 0;
function lockedIt(o, n, extra) { return hasBar() ? Object.assign({ label: `[E halten] 🔒 ${n} aufbrechen (Brechstange)`, dur: 2.6, pry: true }, extra) : { t: 'locked', n, label: `🔒 ${n} ist verschlossen – du brauchst eine Brechstange` }; }
function findInteract() {
  if (P.ride) return null;
  if (P.car) return P.car.own && !P.car.heli && Math.abs(P.car.spd || 0) < 15 && FLEET.recOf(P.car) ? { t: 'carmenu', c: P.car, label: '[F] Aussteigen · [E] Kofferraum & im Auto schlafen' } : { t: 'exitcar', label: '[F] Aussteigen' };
  if (G.scene === 'interior') {
    const I = G.I;
    const dx = (I.doorX + 0.5) * T, dy = (I.H - 1) * T; if (dist(P.x, P.y, dx, dy) < 40) return { t: 'exit', label: '[E] Gebäude verlassen' };
    let best = null, bd = 48;
    for (const f of I.furn) { const cx = clamp(P.x, f.x * T, (f.x + f.w) * T), cy = clamp(P.y, f.y * T, (f.y + f.h) * T); const d = dist(P.x, P.y, cx, cy); if (d < bd) { if (f.type === 'trader') { best = { t: 'shop', label: '[E] Mit Kalle handeln' }; bd = d; } else if (f.type === 'radio') { best = { t: 'talk', label: MIS.canDeliver().length ? '[E] Jana: Lieferung abgeben' : '[E] Mit Jana sprechen (Aufträge)' }; bd = d; } else if (f.type === 'terminal') { best = { t: 'terminal', label: '[E] Terminal: Menü, Rangliste & Aufträge' }; bd = d; } else if (f.type === 'cot' && I.safe) { best = { t: 'sleep', label: '[E] Schlafen bis zum Morgen (speichert)' }; bd = d; } else if (f.type === 'train' || f.type === 'switch') { best = W2.furnIt(f); bd = d; } else if (f.type === 'dossier') { best = { t: 'lore', f, label: (WILD.read().includes(f.ch) ? '[E] Geheimakte nochmal lesen' : '[E] Geheimakte lesen') }; bd = d; } else if (f.type === 'stash') { best = { t: 'stash', f, label: `[E] Lager öffnen (${(G.storage || []).length}/${STORE_MAX})` }; bd = d; } else if (f.loot && isLocked(f, f.type)) { best = lockedIt(f, f.n, { t: 'search', f }); bd = d; } else if (f.loot) { best = { t: 'search', f, label: f.searched ? `[E] ${f.n} (durchsucht${f.loot.length ? ', ' + f.loot.length + ' übrig' : ''})` : `[E halten] ${f.n} durchsuchen`, dur: f.searched ? 0 : 1.3 }; bd = d; } } }
    for (const c of (I.corpses || [])) { const d = dist(P.x, P.y, c.x, c.y); if (d < 30 && d < bd) { best = { t: 'corpse', c, label: c.searched ? '[E] Leiche (durchsucht)' : '[E halten] Leiche durchsuchen', dur: c.searched ? 0 : 1.5 }; bd = d; } }
    { const di = SYS.interactI(best ? bd : 48) || SEC.interactI(best ? bd : 48) || DET.interactI(best ? bd : 48); if (di) { best = di; bd = 0; } }
    for (const g of I.items) { const d = dist(P.x, P.y, g.x, g.y); if (d < 30 && d < bd + 10) { best = { t: 'pickup', g, label: (ITEMS[g.item.id].cat === 'weapon' && P.weapon ? '[E] Tauschen: ' + ITEMS[P.weapon.id].n + ' → ' : '[E] Aufheben: ') + ITEMS[g.item.id].n + (g.item.q > 1 ? ' ×' + g.item.q : '') }; bd = d; } }
    return best;
  }
  { const w = QST.interact() || WILD.interact() || VEH.interact() || XTR.interact() || FAC.interact() || CHR.interact() || SYS.interact() || SEC.interact() || DET.interact(); if (w) return w; }
  let best = null, bd = 55;
  for (const g of WORLD.ihash.query(P.x - 60, P.y - 60, P.x + 60, P.y + 60)) { const d = dist(P.x, P.y, g.x, g.y); if (d < bd) { best = { t: 'pickup', g, label: (ITEMS[g.item.id].cat === 'weapon' && P.weapon ? '[E] Tauschen: ' + ITEMS[P.weapon.id].n + ' → ' : '[E] Aufheben: ') + ITEMS[g.item.id].n + (g.item.q > 1 ? ' ×' + g.item.q : '') }; bd = d; } }
  if (best) return best;
  { const bi = BUILD.interact() || FLEET.interact(); if (bi) return bi; }
  for (const c of WORLD.chash.query(P.x - 60, P.y - 60, P.x + 60, P.y + 60)) { const d = dist(P.x, P.y, c.x, c.y); if (d < 45) return { t: 'corpse', c, label: c.searched ? `[E] Leiche (durchsucht${c.loot.length ? ', ' + c.loot.length + ' übrig' : ''})` : '[E halten] Leiche durchsuchen', dur: c.searched ? 0 : 1.5 }; }
  for (const n of WORLD.npcs || []) { if (n.hidden || dist2(n.x, n.y, P.x, P.y) > 55 * 55) continue; if (n.mode === 'free') return { t: 'hire', n, label: `[E] ${n.name} anheuern (${n.cost} D-Mark · ${ITEMS[n.w].n})` }; return { t: 'crew', label: `[E] ${n.name}: Team verwalten (${n.mode === 'follow' ? 'kommt mit' : n.mode === 'base' ? 'bewacht die Basis' : 'wartet im Bunker'})` }; }
  for (const b of WORLD.bhash.query(P.x - 300, P.y - 300, P.x + 300, P.y + 300)) { if (b.door && dist(P.x, P.y, b.door.x, b.door.y) < 50) { if (b.kind === 'eclipse' && WILD.sites().length < 5) return { t: 'locked', label: `🔒 ECLIPSE-Schleuse verriegelt – Zugangscodes aller fünf Forschungsstandorte nötig (${WILD.sites().length}/5)` }; if (b.kind === 'labor' && !(G.labsOpen || []).includes(b.id) && !EV.labOpen(b.id)) return P.inv.some(i => i && i.id === 'keycard') ? { t: 'labopen', b, label: '[E] Schlüsselkarte einsetzen: ' + b.name } : { t: 'locked', n: b.name, label: `🔒 ${b.name}: Sicherheitstür – Labor-Schlüsselkarte nötig (Feindbunker, versteckte Bunker)` }; const bn = b.name || { house: 'Wohnhaus', apartment: 'Mehrfamilienhaus', industrial: 'Lagerhalle', garage: 'Werkstatt' }[b.kind] || 'Gebäude'; if (b.locked === undefined) b.locked = b.kind !== 'bunker' && ['house', 'apartment', 'industrial', 'garage'].includes(b.kind) && R() < 0.3; if (b.locked) return lockedIt(b, 'Tür: ' + bn, { t: 'enter', b }); return { t: 'enter', b, label: '[E] Betreten: ' + bn }; } }
  { const h = nearHeli(); if (h) return { t: 'heli', label: `[F] Einsteigen: Militär-Heli (${h.fuel.toFixed(0)} L · ${h.rockets} Raketen)` + (G.heliOwned ? '' : ' – am Bunker oder eigenen Landeplatz landen zum Sichern') }; }
  { const si = safeAt(P.x, P.y); if (si > 0 && !SEC.ghost(si)) { const s = WORLD.safes[si]; if (dist(P.x, P.y, s.x - 60, s.y - 40) < 110) return { t: 'rest', i: si, label: `[E] Rasten in ${s.n} (Speichern & Aufwachpunkt)` }; } }
  const c = nearestCar(40); if (c && c.own && (safeAt(c.x, c.y) === 0 || c.spotCar)) return { t: 'garage', c, label: `[F] Einsteigen (${c.fuel.toFixed(0)}/${c.maxFuel} L) · [E] Werkstatt: Tunen, Tanken, Reparieren${typeof NET !== 'undefined' && NET.admin ? ' · Admin-Menü' : ''}` };
  if (c && c.own && !c.wreck && FLEET.recOf(c)) return { t: 'carmenu', c, label: `[F] Einsteigen (${c.fuel.toFixed(0)}/${c.maxFuel} L) · [E] Kofferraum & im Auto schlafen` };
  if (c) { if (c.wreck) return { t: 'carloot', c, label: c.searched ? '[E] Wrack (durchsucht)' : '[E halten] Wrack durchsuchen', dur: c.searched ? 0 : 1.4 }; if (!c.own && c.loot && isLocked(c, 'car')) { const L = lockedIt(c, 'Kofferraum', { t: 'car', c }); L.label = `[F] Einsteigen${c.mil ? ': ' + (c.model === 'lkw' ? 'Militär-LKW' : 'Militär-Geländewagen') : ''} · ` + L.label; return L; } return { t: 'car', c, label: `[F] Einsteigen${c.mil ? ': ' + (c.model === 'lkw' ? 'Militär-LKW' : 'Militär-Geländewagen') + ' (gepanzert)' : ''} (${c.fuel.toFixed(0)} L Benzin)` + (c.searched ? (c.loot.length ? ' · [E] Kofferraum' : '') : ' · [E halten] Auto durchsuchen'), dur: c.searched ? 0 : 1.4 }; }
  return null;
}
function interact(it, hold) {
  if (!it) return;
  switch (it.t) {
    case 'pickup': { const tgt = it.g; const isW = ITEMS[tgt.item.id].cat === 'weapon' && P.weapon; const ok = takeItem(tgt.item); if (ok) { AUDIO.S.pickup(); if (!isW && ok === true) msg('Aufgehoben: ' + ITEMS[tgt.item.id].n, 'good'); if (G.scene === 'interior') G.I.items.splice(G.I.items.indexOf(tgt), 1); else { WORLD.items.splice(WORLD.items.indexOf(tgt), 1); WORLD.ihash.remove(tgt, tgt.x, tgt.y, tgt.x, tgt.y); } } else msg('Inventar voll! Ein Rucksack schafft Platz.', 'warn'); break; }
    case 'enter': enterBuilding(it.b); break;
    case 'exit': exitBuilding(); break;
    case 'car': enterCar(it.c); break;
    case 'exitcar': exitCar(); break;
    case 'shop': G.shopKind = null; UI.open('shop'); break;
    case 'terminal': AUDIO.S.empty(); UI.open('terminal'); break;
    case 'talk': UI.open('talk'); break;
    case 'stash': UI.openLoot(G.storage || (G.storage = []), 'Lager im Bunker', true); break;
    case 'rest': restAt(it.i); break;
    case 'garage': G.garCar = it.c; UI.open('garage'); break;
    case 'heli': keyAction('f', true); break;
    case 'hire': hireNpc(it.n); break;
    case 'crew': UI.open('crew'); break;
    case 'locked': AUDIO.S.empty(); msg(it.label, 'warn'); break;
    case 'labopen': { const k = P.inv.find(i => i && i.id === 'keycard'); if (k) invRemove(k); (G.labsOpen = G.labsOpen || []).push(it.b.id); msg('Schlüsselkarte akzeptiert – die Sicherheitstür öffnet sich.', 'good'); enterBuilding(it.b); break; }
    case 'lore': WILD.readLore(it.f); break;
    case 'farm': FARM.use(it.s); break;
    case 'carmenu': WILD.carMenu(it.c); break;
    case 'caravan': WILD.openCaravan(it.cv); break;
    case 'rescue': WILD.rescue(); break;
    case 'quest': QST.act(it); break;
    case 'subway': W2.subwayMenu(); break;
    case 'trailer': VEH.openTrailer(); break;
    case 'xtr': XTR.act(it); break;
    case 'det': if (it.tap) it.tap(); break;
    case 'fac': FAC.act(it); break;
    case 'power': W2.repairPower(); break;
    case 'sleep': goSleep(it.bed); break;
    default: BUILD.doInteract(it);
  }
}
function startSearch(it) {
  if (it.fin) { G.search = { target: {}, t: 0, dur: it.dur, title: it.title || '', verb: it.verb || '', fin: it.fin, pry: !!it.pry }; if (it.pry) AUDIO.S.hit(); else AUDIO.S.search(); return; }
  if (it.t === 'quest') { G.search = { target: {}, t: 0, dur: it.dur, title: it.title, verb: it.verb, pry: !!it.pry, quest: it }; if (it.pry) AUDIO.S.hit(); else AUDIO.S.search(); return; }
  if (it.pry && it.b) { G.search = { target: it.b, t: 0, dur: 3 * (1 - perk('einbrecher') * 0.15), title: 'Tür', pry: true, door: true }; AUDIO.S.hit(); msg('Brechstange an der Tür angesetzt …'); return; }
  const target = it.f || it.c; const title = it.t === 'corpse' ? 'Leiche' : it.t === 'carloot' || it.t === 'car' ? 'Auto' : it.f.n;
  if (target.searched) { UI.openLoot(target.loot, title); return; }
  G.search = { target, t: 0, dur: it.dur * (1 - perk(it.pry ? 'einbrecher' : 'pluenderer') * (it.pry ? 0.15 : 0.12)) * (!it.pry && XTR.has('zwerg') ? 0.7 : 1), title, pry: !!it.pry, corpse: it.t === 'corpse' }; if (it.pry) { AUDIO.S.hit(); msg('Brechstange angesetzt …'); } else AUDIO.S.search();
}
// Aufbrechen ist laut: lockt Zombies aus der Umgebung an (nicht in sicheren Zonen)
function pryLure() {
  if (inSafe()) return; noise(P.x, P.y, 900);
  const ox = G.scene === 'interior' ? G.I.b.door.x : P.x, oy = G.scene === 'interior' ? G.I.b.door.y : P.y; let n = 0;
  for (let k = 0; k < 12 && n < Math.max(0, R.int(2, 4) - Math.floor(perk('einbrecher') / 2)); k++) { const a = R.range(0, TAU), d = R.range(550, 900); const x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d;
    if (!inYellow(x, y) || inWater(x, y) || safeAt(x, y) >= 0 || SURV.inBase(x, y) || WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40).some(b => pointInOBB(x, y, b, 10))) continue;
    const z = mkZombie(x, y, R() < 0.7 ? 'walker' : 'runner'); z.state = 'investigate'; z.inv = 20;
    if (G.scene === 'interior') { const b = G.I.b; z.tx = b.door.x + b.door.nx * 20; z.ty = b.door.y + b.door.ny * 20; z.doorOf = b; } else { z.tx = P.x; z.ty = P.y; }
    G.zombies.push(z); n++; }
  if (n) msg('Der Lärm lockt Zombies an!', 'warn');
}
function finishSearch() { const s = G.search; G.search = null; if (s.pry) pryLure(); if (s.fin) { s.fin(); return; } if (s.quest) { QST.finish(s.quest); return; } if (s.door) { s.target.locked = false; AUDIO.S.crash(); noise(P.x, P.y, 600); G.cam.shake = 4; msg('Tür aufgebrochen!', 'good'); enterBuilding(s.target); return; } if (s.pry) { s.target.locked = false; AUDIO.S.crash(); noise(P.x, P.y, 420); G.cam.shake = Math.max(G.cam.shake, 3); msg('Aufgebrochen! Verschlossene Behälter haben mehr Beute.', 'good'); } s.target.searched = true; G.stats.looted++; MIS.onSearch(); noise(P.x, P.y, 120); if (G.I && G.I.furn.includes(s.target)) G.I.cv = null; if (s.target.loot && R() < perk('pluenderer') * 0.08) s.target.loot.push(...rollLoot(s.target.table || 'car', R, 1)); SURV.nightBonus(s); UI.openLoot(s.target.loot, s.title); }

// ---------- Gebäude ----------
function enterBuilding(b) {
  const I = genInterior(b); G.scene = 'interior'; G.I = I; G.worldPos = { x: P.x, y: P.y }; if (b.kind === 'labor') WILD.siteFound(b); if (b.kind === 'eclipse' && !G.eclipseDone) msg('Du steigst hinab ins ECLIPSE-Untergrundlabor … Patient 0 wartet am Ende.', 'warn');
  P.x = (I.doorX + 0.5) * T; P.y = (I.H - 1.6) * T; P.a = -Math.PI / 2; AUDIO.S.door(); fade();
  msg(b.name || 'Gebäude betreten'); QST.onEnter(b);
  // Verfolger kommen nach
  for (const z of G.zombies) if (z.alive && !z.T.animal && z.state === 'chase' && dist(z.x, z.y, b.door.x, b.door.y) < 900) { z.alive = false; z.gone = true; G.pending.push({ z, t: dist(z.x, z.y, b.door.x, b.door.y) / z.spd + R.range(1, 3), to: 'interior', b }); }
  G.zombies = G.zombies.filter(z => z.alive || z.deadT !== undefined);
  if (b.kind === 'bunker') { msg('Sicher. Hier können dir keine Zombies folgen.', 'good'); G.pending = G.pending.filter(p => p.to !== 'interior' || p.z.horde); if (G.horde) msg('⚠ Die Horde bricht auch in den Bunker ein!', 'warn'); }
}
function exitBuilding() {
  const b = G.I.b; G.scene = 'world'; P.x = b.door.x + b.door.nx * 18; P.y = b.door.y + b.door.ny * 18; P.a = Math.atan2(b.door.ny, b.door.nx); AUDIO.S.door(); fade();
  const I = G.I;
  for (const z of I.zombies) if (z.alive && z.state === 'chase') { z.alive = false; z.gone = true; G.pending.push({ z, t: dist(z.x, z.y, P.x, P.y) / z.spd * 0.3 + R.range(1, 2.5), to: 'world', b }); }
  I.zombies = I.zombies.filter(z => !z.gone);
  G.I = null; if (b.kind === 'bunker') { if (parkOwnCar()) msg('Dein Auto steht wieder vor dem Bunker.', 'good'); if (heliHomePad() === WORLD.heliPad && parkHeli()) msg('Dein Heli steht wieder am Bunker.', 'good'); save(true); }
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
let fadeT = 0; function fade() { fadeT = 0.4; P.pitch = 0; G.cam.x = P.x; G.cam.y = P.y; }
function sleep() { if (G.horde) { msg('Die Horde greift an – jetzt kannst du nicht schlafen!', 'warn'); return; } const h = G.time / 60; const add = h < 7 ? (7 - h) * 60 : (24 - h + 7) * 60; G.time = 7 * 60; G.day++; P.food = Math.max(5, P.food - add / 18);  P.hp = Math.min(100, P.hp + 50); P.stam = 100; G.sleepDay = G.day; G.sleeping = null; G.halluc = false; for (const w of P.wounds || []) if (w.b || w.k === 'kratz') w.t = 1e4; G.zombies = []; G.ebUp = false; G.spawnSafe = 0; msg('Du hast geschlafen. Tag ' + G.day + ' beginnt.', 'good'); fade(); save(); }

// ---------- Wunden ----------
const WOUNDS = { kratz: { n: 'Kratzwunde', bl: 0.45, stop: 50 }, biss: { n: 'Bisswunde', bl: 0.8, inf: true }, schuss: { n: 'Schusswunde', bl: 1.4 }, splitter: { n: 'Splitterwunde', bl: 1 }, bruch: { n: 'Knochenbruch', bl: 0 } };
function addWound(k) {
  P.wounds = P.wounds || []; if (P.wounds.length >= 6) { const o = P.wounds.find(w => w.b || w.k === 'kratz'); if (o) P.wounds.splice(P.wounds.indexOf(o), 1); else return; }
  if (k === 'bruch' && P.wounds.some(w => w.k === 'bruch')) return;
  P.wounds.push({ k, t: 0, b: false }); if (k === 'biss' && R() < 0.35) P.infect = Math.max(P.infect || 0, 8);
  msg({ kratz: 'Kratzwunde – du blutest! Verband benutzen.', biss: 'Gebissen! Die Wunde blutet und kann sich entzünden.', schuss: 'Schusswunde – starke Blutung! Sofort verbinden.', splitter: 'Splitter im Körper – du blutest!', bruch: 'Knochenbruch! Du humpelst – eine Schiene oder ein Erste-Hilfe-Kasten hilft.' }[k], 'warn');
}
function hasBreak() { return (P.wounds || []).some(w => w.k === 'bruch' && !w.b); }
function treatWounds(d) {
  const ws = P.wounds || []; let done = 0;
  if (d.allw) { for (const w of ws) if (!w.b) { w.b = true; done++; } P.infect = Math.max(0, (P.infect || 0) - 40); }
  else if (d.bleed) { const w = ws.filter(w => !w.b && WOUNDS[w.k].bl).sort((a, b) => WOUNDS[b.k].bl - WOUNDS[a.k].bl)[0]; if (w) { w.b = true; done++; } }
  if (d.splint) { const w = ws.find(w => w.k === 'bruch' && !w.b); if (w) { w.b = true; done++; } else if (!d.hp) { msg('Du hast keinen Knochenbruch.', 'warn'); return false; } }
  if (d.cure) { if ((P.infect || 0) < 1 && !d.hp) { msg('Du hast keine Infektion.', 'warn'); return false; } P.infect = 0; msg('Die Infektion klingt ab.', 'good'); }
  if (done) msg(done > 1 ? done + ' Wunden versorgt.' : 'Wunde versorgt.', 'good');
  return true;
}
function updateWounds(dt) {
  const ws = P.wounds = P.wounds || []; let bl = 0;
  for (let i = ws.length - 1; i >= 0; i--) { const w = ws[i], W = WOUNDS[w.k]; w.t += dt;
    if (!w.b && W.stop && w.t > W.stop) { w.b = true; }
    if (w.b && w.t > (w.k === 'bruch' ? 600 : 240)) { ws.splice(i, 1); if (w.k === 'bruch') msg('Dein Bruch ist verheilt.', 'good'); continue; }
    if (w.b) continue; bl += W.bl; if (W.inf && w.t > 25) P.infect = Math.min(100, (P.infect || 0) + dt * 0.25); }
  P.bleed = +bl.toFixed(2);
  if (P.infect > 0) { P.infect = Math.min(100, P.infect + dt * 0.05); if (P.infect > 30) P.hp -= dt * (P.infect - 30) / 90; G.infT = (G.infT || 0) - dt; if (P.infect > 50 && G.infT <= 0) { G.infT = 45; msg('Fieber! Die Infektion breitet sich aus – du brauchst Antibiotika.', 'warn'); } }
  if (bl > 0) { G.dripT = (G.dripT || 0) - dt * bl; if (G.dripT <= 0) { G.dripT = 1.4; if (!P.car) bloodBurst(P.x, P.y, R.range(-1, 1), R.range(-1, 1), '#6a0a0a', 2); } }
}

// ---------- Schlafmangel & Halluzinationen ----------
function awakeDays() { return G.sleepDay ? Math.max(0, G.day - G.sleepDay) : 0; }
const HWHISPER = ['Hast du das gehört?', 'Jemand flüstert deinen Namen …', 'Die Wände atmen.', 'Da war doch gerade jemand!', 'Du hörst Schritte hinter dir.', 'Die Schatten bewegen sich …', 'Kalle? Bist du das?', 'Etwas kriecht über deinen Arm.', 'Schlaf endlich …'];
function updateHalluc(dt) {
  const aw = awakeDays(); G.halluc = aw >= 6 && G.mode === 'play';
  if (aw >= 4 && G.tiredDay !== G.day) { G.tiredDay = G.day; msg(aw >= 6 ? `${aw} Tage ohne Schlaf – du fängst an zu halluzinieren! Schlaf in einem Bunker-Bett, sonst brichst du nach 8 Tagen zusammen.` : `Du bist seit ${aw} Tagen wach und völlig übermüdet. Ab 6 Tagen kommen Halluzinationen.`, 'warn'); }
  if (aw >= 4) P.stam = Math.max(0, P.stam - dt * (aw >= 6 ? 3 : 1.5));
  if (!G.halluc) { for (const l of [G.zombies, G.I && G.I.zombies]) if (l) for (let i = l.length - 1; i >= 0; i--) if (l[i].ghost) l.splice(i, 1); return; }
  G.hT = (G.hT || 6) - dt;
  if (G.hT <= 0) { G.hT = R.range(7, 18); const r = R();
    if (r < 0.5 && !P.car) { const list = G.scene === 'interior' ? G.I.zombies : G.zombies; if (list.filter(z => z.ghost).length < 4) for (let k = 0, n = R.int(1, 3); k < n; k++) { for (let tr = 0; tr < 10; tr++) { const a = R.range(0, TAU), d = G.scene === 'interior' ? R.range(80, 200) : R.range(240, 480); const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (G.scene === 'interior' ? interiorSolid(G.I, x, y, 8).some(v => v) : (!inRed(x, y) || inWater(x, y) || collideWorld({ x, y }, 10).some(v => v))) continue; const z = mkZombie(x, y, R() < 0.6 ? 'runner' : R.pick(['walker', 'brute', 'glow'])); z.ghost = true; z.state = 'chase'; z.gT = R.range(12, 22); list.push(z); break; } } }
    else if (r < 0.75) { const a = R.range(0, TAU); noise(P.x + Math.cos(a) * 300, P.y + Math.sin(a) * 300, 1); (R() < 0.5 ? AUDIO.S.shot : AUDIO.S.hit)(R.pick(['ak', 'glock', 'shotgun'])); }
    else msg(R.pick(HWHISPER), 'warn'); }
  for (const l of [G.zombies, G.I && G.I.zombies]) if (l) for (let i = l.length - 1; i >= 0; i--) { const z = l[i]; if (!z.ghost) continue; z.gT -= dt; if (z.gT <= 0 || !z.alive) l.splice(i, 1); }
}
function ghostVanish(z, list) { const i = list.indexOf(z); if (i >= 0) list.splice(i, 1); G.parts.push({ t: 'smoke', x: z.x, y: z.y, vx: 0, vy: 0, life: 0.8, r: 14 }); if (R() < 0.5) msg(R.pick(['… da war nichts. Du halluzinierst.', 'Er löst sich einfach in Luft auf …', 'Nur Einbildung. Du musst schlafen.']), 'warn'); }

// ---------- Schlafen (online: Mehrheit muss schlafen) ----------
function goSleep(bed) {
  if (G.horde) { msg('Die Horde greift an – jetzt kannst du nicht schlafen!', 'warn'); return; }
  const online = typeof NET !== 'undefined' && NET.ws && NET.ws.readyState === 1 && NET.count > 1;
  if (!online) { sleep(); return; }
  G.sleeping = { t: 0, bed: !!bed, sc: G.scene }; NET.send({ t: 'sleep', on: 1 }); msg('Du legst dich hin … Die Nacht wird übersprungen, wenn die Mehrheit der Spieler schläft.', 'good');
}
function wakeUp(silent) { if (!G.sleeping) return; G.sleeping = null; if (typeof NET !== 'undefined') NET.send({ t: 'sleep', on: 0 }); if (!silent) msg('Du stehst wieder auf.'); }
function nightSkipped() {
  if (G.sleeping) { G.sleeping = null; sleep(); return; }
  const h = G.time / 60; if (G.horde || G.mode !== 'play' || (h >= 7 && h < 20)) { msg('Die Mehrheit der Spieler hat geschlafen.'); return; }
  if (h >= 20) G.day++; G.time = 7 * 60; G.zombies = G.zombies.filter(z => z.horde || z.bk !== undefined || z.base); fade(); msg('Die Mehrheit der Spieler hat geschlafen – die Nacht ist vorbei.', 'good');
}

// ---------- Autos ----------
function enterCar(c) { if (c.wreck) return; if (c.convoy) { msg('Die Kolonne fährt – da kommst du nicht hinein.', 'warn'); return; } if (typeof NET !== 'undefined' && c.remote && NET.players.has(c.remote) && NET.players.get(c.remote).car >= 0) { SOC.ride(c.remote); return; } P.car = c; P.carLook = 0; P.pitch = Math.min(P.pitch, 0); c.lights = darkness() > 0.4; msg(c.fuel > 0 ? `Motor läuft. Tank: ${c.fuel.toFixed(1)} L` : 'Tank leer – du brauchst einen Benzinkanister.', c.fuel > 0 ? '' : 'warn'); if (c.fuel > 0) { AUDIO.S.start(); noise(c.x, c.y, 900); } G.cam.targetZoom = 0.72; }
function exitCar() { const c = P.car; let shore = null; if (c.boat) { shore = VEH.shoreSpot(c); if (!shore) { msg('Fahr näher ans Ufer, um auszusteigen.', 'warn'); return; } } if (c.heli && c.alt > 8) { msg('Erst landen! (Schleichen/C halten = sinken)', 'warn'); return; } if (c.heli) { c.spd = 0; c.vz = 0; } P.car = null; P.a = c.a + P.carLook; P.carLook = 0; AUDIO.setEngine(false); const sx = -Math.sin(c.a), sy = Math.cos(c.a); for (const s of [-1, 1]) { const x = c.x + sx * s * (c.h / 2 + 12), y = c.y + sy * s * (c.h / 2 + 12); if (inYellow(x, y) && !inWater(x, y) && !WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40).some(b => pointInOBB(x, y, b, 8))) { P.x = x; P.y = y; break; } } if (shore) { P.x = shore[0]; P.y = shore[1]; } G.cam.targetZoom = 1; }
function updateCar(c, dt, inp) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  let fwd = c.vx * fx + c.vy * fy, side = -c.vx * fy + c.vy * fx;
  const canDrive = c.fuel > 0 && c.hp > 0 && VEH.canRun(c); const vk = VEH.k(c);
  let thr = canDrive ? inp.y * -1 : 0; c.brake = inp.y > 0 && fwd > 5;
  const acc = 420 * (c.tAcc || 1) * vk.acc, maxF = 950 * (0.6 + c.hp / 250) * (c.tSpd || 1) * vk.spd, maxR = 240;
  if (thr > 0) fwd += acc * thr * dt * (1 - fwd / maxF); else if (thr < 0) fwd += (fwd > 10 ? -900 : -acc * 0.6) * dt * -thr;
  if (fwd < -maxR) fwd = -maxR;
  fwd *= Math.pow(inp.hand ? 0.3 : 0.55, dt); side *= Math.pow(inp.hand ? 0.5 : 0.002, dt);
  const steer = inp.x * clamp(Math.abs(fwd) / 200, 0, 1) * (fwd >= 0 ? 1 : -1) * 2.2 / (1 + Math.abs(fwd) / 900) * (c.tGrip || 1) * vk.grip;
  c.a += steer * dt + (c.flat ? clamp(fwd / 900, -1, 1) * 0.12 * dt : 0);
  const nfx = Math.cos(c.a), nfy = Math.sin(c.a);
  c.vx = nfx * fwd - nfy * side; c.vy = nfy * fwd + nfx * side;
  const ox = c.x, oy = c.y; c.x += c.vx * dt; c.y += c.vy * dt;
  // Kollision: drei Kreise entlang der Längsachse
  let hit = false, imp = 0;
  if (!inYellow(c.x, c.y) || (c.boat ? !inWater(c.x, c.y) : inWater(c.x, c.y))) { c.x = ox; c.y = oy; hit = true; imp = c.boat ? 0 : Math.abs(fwd); if (!inYellow(c.x + c.vx * 0.1, c.y + c.vy * 0.1)) radBorder(); }
  else if (!c.boat) for (const o of [-c.w * 0.32, 0, c.w * 0.32]) { const pt = { x: c.x + nfx * o, y: c.y + nfy * o }; const [px, py] = collideWorld(pt, c.h / 2, true); if (px || py) { c.x += px; c.y += py; hit = true; imp = Math.max(imp, Math.abs(c.vx * px + c.vy * py) / (Math.hypot(px, py) || 1)); } }
  for (const o of WORLD.cars) { if (o === c || Math.abs(o.x - c.x) > 300 || Math.abs(o.y - c.y) > 300) continue; if (obbOverlap(c, o)) { const d = dist(c.x, c.y, o.x, o.y) || 1; c.x += (c.x - o.x) / d * 3; c.y += (c.y - o.y) / d * 3; hit = true; imp = Math.max(imp, Math.abs(fwd)); if (!o.wreck) { o.vx += c.vx * 0.3; o.vy += c.vy * 0.3; } } }
  if (hit) { if (imp > 220) { c.hp -= imp / 40 * (c.tArm || 1); VEH.hit(c, imp); AUDIO.S.crash(); G.cam.shake = 6; noise(c.x, c.y, 1200); if (imp > 500) { P.hp -= imp / 60; if (R() < 0.4) addWound(R() < 0.5 ? 'bruch' : 'splitter'); } } c.vx *= 0.35; c.vy *= 0.35; if (c.hp <= 0) { c.hp = 0; msg('Motorschaden! Repariere mit Werkzeug oder Panzertape.', 'warn'); } }
  // Zombies überfahren
  const spd = Math.hypot(c.vx, c.vy);
  if (spd > 100) for (const z of G.zombies) { if (!z.alive || z.ghost) continue; if (pointInOBB(z.x, z.y, c, 8 * z.T.scale)) { hitZombie(z, spd * 0.35, c.vx / spd, c.vy / spd, spd * 0.6, G.zombies); c.hp -= z.T.scale * 1.5 * (c.tArm || 1); c.vx *= 0.85; c.vy *= 0.85; AUDIO.S.hit(); } }
  const moved = Math.hypot(c.x - ox, c.y - oy); VEH.wear(c, moved, dt, thr, fwd, maxF);
  if (canDrive) { c.fuel = Math.max(0, c.fuel - moved * 0.00022 - dt * 0.002); if (c.fuel <= 0) msg('Benzin leer!', 'warn'); }
  c.noiseT = (c.noiseT || 0) - dt; if (canDrive && c.noiseT <= 0) { const nr = G.noiseRing; noise(c.x, c.y, 600 + spd); G.noiseRing = nr; c.noiseT = 0.5; }
  AUDIO.setEngine(canDrive, clamp(spd / 900, 0, 1));
  if (spd > 350 && R() < 0.3) G.parts.push({ t: 'dust', x: c.x - nfx * c.w / 2, y: c.y - nfy * c.w / 2, vx: R.range(-20, 20), vy: R.range(-20, 20), life: 0.8, r: 6 });
  c.spd = spd;
}

function panOf(x, y) { if (G.fp) { const a = P.car ? P.car.a + P.carLook : P.a; return clamp(Math.sin(angDiff(a, Math.atan2(y - P.y, x - P.x))), -1, 1); } return clamp((x - P.x) / 900, -1, 1); }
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
    if (z.losT <= 0) { z.losT = 0.25 + R() * 0.2; const sight = z.T.sight * (1 - perk('leise') * 0.06) * (night ? (P.lamp ? 1.6 : 0.65) : 1) * (interior ? 1 : SURV.sightMul()) * (P.car ? 1.5 : 1) * (P.sneak && !P.car ? 0.45 * LIFE.sneakK() : 1) * ZB.sightMul(z) * LIFE.sightK() * DET.sightK(); if (d < (z.beh === 'sleep' ? 22 : 45) || (d < sight && (interior || losClear(z.x, z.y, px, py)))) { if (z.state !== 'chase') { if (d < 1200) AUDIO.S.groan(panOf(z.x, z.y), 0.3); } z.state = 'chase'; z.lost = 0; ZB.wake(z); } else if (z.state === 'chase') { z.lost = (z.lost || 0) + 0.3; if (z.lost > 4) { z.state = 'investigate'; z.tx = px; z.ty = py; z.inv = 8; } } }
    if (z.lurk) { if (d < 140 && !z.ghost) { z.lurk = false; z.lunge = 1.3; z.state = 'chase'; AUDIO.S.groan(panOf(z.x, z.y), 0.9); G.cam.shake = Math.max(G.cam.shake, 3); hintOnce('crawl', 'Ein Kriecher hat am Boden gelauert!'); } else continue; }
    let tx = z.x, ty = z.y, spd = z.spd, zs = null; if (z.lunge > 0) { z.lunge -= dt; spd *= 4.5; }
    if (z.horde) { z.state = 'chase'; z.see = true; }
    if (z.T.animal) { const r = animalAI(z, dt, d, px, py); tx = r[0]; ty = r[1]; spd *= r[2]; }
    else if (z.T.human) { const r = enemyAI(z, dt, d, px, py); tx = r[0]; ty = r[1]; spd *= r[2]; }
    else if (z.state === 'chase') { tx = px; ty = py; spd *= night ? 1.3 : 0.9; }
    else if (z.state === 'investigate') { tx = z.tx; ty = z.ty; spd *= 0.85; z.inv -= dt; if (dist(z.x, z.y, tx, ty) < 20 || z.inv <= 0) { z.state = 'wander'; if (z.doorOf && dist(z.x, z.y, z.doorOf.door.x, z.doorOf.door.y) < 60 && G.scene === 'interior' && G.I.b === z.doorOf) { z.alive = false; z.gone = true; G.pending.push({ z, t: 1, to: 'interior', b: z.doorOf }); } z.doorOf = null; } }
    else if (z.siege && z.siege === WILD.resc) { const r = z.siege; const a = Math.atan2(z.y - r.y, z.x - r.x) + 0.25; tx = r.x + Math.cos(a) * 60; ty = r.y + Math.sin(a) * 60; spd *= 0.45; }
    else if (z.migr && SURV.migrSteer(z) !== null) { const a = SURV.migrSteer(z) + Math.sin(z.phase * 0.05 + z.x) * 0.3; tx = z.x + Math.cos(a) * 40; ty = z.y + Math.sin(a) * 40; spd *= 0.6; }
    else if (z.beh && (zs = ZB.steer(z, dt))) { tx = zs[0]; ty = zs[1]; spd *= zs[2]; }
    else { z.wander -= dt; if (z.wander <= 0) { z.wander = R.range(3, 8); z.wa = R.range(0, TAU); z.idle = R() < 0.4; } if (!z.idle) { tx = z.x + Math.cos(z.wa) * 40; ty = z.y + Math.sin(z.wa) * 40; spd *= 0.35; } }
    if (!interior && !z.T.human && !z.T.animal && SURV.lures.length && (z.state !== 'chase' || z.horde || d > 220)) { const lu = SURV.lureFor(z); if (lu) { tx = lu.x + Math.sin(z.phase + z.x) * 40; ty = lu.y + Math.cos(z.phase + z.y) * 40; if (z.state === 'chase' && !z.horde) { z.state = 'investigate'; z.tx = tx; z.ty = ty; z.inv = 6; } spd = z.spd * (z.horde ? 1.1 : 0.9); } }
    if (!z.T.human && !z.T.animal) { const sp = ZB.special(z, dt, d, px, py, list, interior); if (!z.alive) continue; if (sp) { tx = sp[0]; ty = sp[1]; spd = z.spd * sp[2]; } }
    // Bunker-Schutzzone: Zombies meiden den Zaun
    if (!interior && !z.horde && !z.raid) for (const s of WORLD.safes) if (dist2(z.x, z.y, s.x, s.y) < s.r * s.r) { const a = Math.atan2(z.y - s.y, z.x - s.x); tx = z.x + Math.cos(a) * 100; ty = z.y + Math.sin(a) * 100; if (z.state === 'chase') z.state = 'wander'; z.see = false; break; }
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
    if (z.ghost && d < 34) { ghostVanish(z, list); continue; }
    // Angriff
    if (z.state === 'chase' && !z.T.human && (!z.T.animal || z.charging) && d < 18 + 6 * z.T.scale && z.atk <= 0 && !(!P.car && (P.bz || 0) > 50) && !(P.car && P.car.heli && P.car.alt > 25)) {
      z.atk = 1.1; if (P.car) { P.car.hp -= z.T.dmg * 0.15 * (P.car.tArm || 1); } else { const arm = P.armor ? ITEMS[P.armor.id].armor : 0; P.hp -= z.T.dmg * (night ? 1.3 : 0.85) * (1 - perk('zaeh') * 0.07) * (1 - arm) * R.range(0.8, 1.2); if (R() < 0.45 * (1 - arm)) addWound(z.type === 'brute' && R() < 0.35 ? 'bruch' : R() < 0.4 ? 'biss' : 'kratz'); if (z.T.rad) P.rad = Math.min(100, P.rad + z.T.rad); AUDIO.S.hurt(); G.cam.shake = 5; G.hurtT = 0.4; G.hurtFrom = { a: Math.atan2(z.y - P.y, z.x - P.x), t: 1.2 }; bloodBurst(P.x, P.y, Math.cos(z.a), Math.sin(z.a), '#7a0a0a', 6); }
    }
    if (z.T.human || z.T.animal) z.groan = 99;
    z.groan -= dt; if (z.groan <= 0) { z.groan = R.range(4, 14); if (d < 1000) AUDIO.S.groan(panOf(z.x, z.y), 0.18 * (1 - d / 1000)); }
    if (z.T.rad && d < 200 && !P.car) { P.rad = Math.min(100, P.rad + dt * 1.2 * radK()); if (R() < dt * 6) AUDIO.S.geiger(1); }
  }
  // Tote und weit entfernte entfernen
  for (let i = list.length - 1; i >= 0; i--) { const z = list[i]; if ((!z.alive && (z.deadT || 0) > 0.6) || z.gone) list.splice(i, 1); else if (!interior && (z.state !== 'chase' || z.base || z.bk !== undefined) && dist2(z.x, z.y, px, py) > 3800 * 3800) list.splice(i, 1); }
}


// ---------- Wildtiere (Wald): fliehen, Wildschweine greifen an ----------
function animalAI(z, dt, d, px, py) {
  z.charging = false;
  if (z.state === 'chase' && !(z.alert > 0)) z.alert = R.range(5, 9);
  if (z.alert > 0) {
    z.alert -= dt; if (z.alert <= 0) { z.alert = 0; if (d > 450) { z.state = 'idle'; z.hurt = false; } }
    if ((z.T.charge || EV.is('tiere')) && z.hp > z.maxhp * 0.3 && (z.hurt || d < 200 || EV.is('tiere')) && !P.car) { z.charging = true; return [px, py, 1.05]; }
    const a = Math.atan2(z.y - py, z.x - px) + Math.sin(z.phase * 0.02) * 0.5; return [z.x + Math.cos(a) * 60, z.y + Math.sin(a) * 60, 1];
  }
  z.wander -= dt; if (z.wander <= 0) { z.wander = R.range(2, 6); z.wa = R.range(0, TAU); z.idle = R() < 0.6; }
  return z.idle ? [z.x, z.y, 0] : [z.x + Math.cos(z.wa) * 40, z.y + Math.sin(z.wa) * 40, 0.15];
}
function spawnAnimal(x, y) { const r = R(); const z = mkZombie(x, y, r < 0.45 ? 'reh' : r < 0.75 ? 'hase' : 'wildschwein'); z.state = 'idle'; G.zombies.push(z); return z; }

let STORE_MAX = 60;
// ---------- Feindliche Soldaten (Militärbasis) ----------
function enemyAI(z, dt, d, px, py) {
  if (z.hx === undefined) { z.hx = z.x; z.hy = z.y; }
  z.kick = Math.max(0, (z.kick || 0) - dt * 6); z.mz = Math.max(0, (z.mz || 0) - dt);
  if (z.state === 'chase' && z.losT > 0.2) z.see = d < z.T.range && losClear(z.x, z.y, px, py);
  if (z.state === 'chase') {
    const face = Math.atan2(py - z.y, px - z.x);
    if (z.see && d < z.T.range) { // stehen bleiben, zielen, Feuerstöße
      z.a += angDiff(z.a, face) * Math.min(1, dt * 5);
      z.fireT = (z.fireT ?? R.range(0.6, 1.4)) - dt;
      if (z.fireT <= 0 && Math.abs(angDiff(z.a, face)) < 0.25) {
        z.burst = (z.burst || 0) + 1; z.fireT = z.burst >= 3 ? R.range(1.1, 2.2) : 0.13; if (z.burst >= 3) z.burst = 0;
        enemyShot(z, d, px, py);
      }
      const back = d < 160 ? -1 : 0; return back ? [z.x - Math.cos(face) * 40, z.y - Math.sin(face) * 40, 0.5] : [z.x, z.y, 0];
    }
    return [px, py, 1];
  }
  // Patrouille rund um die Basis
  if (dist(z.x, z.y, z.hx, z.hy) > 420) return [z.hx, z.hy, 0.5];
  z.wander -= dt; if (z.wander <= 0) { z.wander = R.range(3, 7); z.wa = R.range(0, TAU); z.idle = R() < 0.5; }
  return z.idle ? [z.x, z.y, 0] : [z.x + Math.cos(z.wa) * 40, z.y + Math.sin(z.wa) * 40, 0.35];
}
function enemyShot(z, d, px, py) {
  const a = z.a + R.range(-0.04, 0.04); z.kick = 1; z.mz = 0.06;
  AUDIO.S.shot(z.gun); noise(z.x, z.y, 900);
  const mov = P.car ? Math.hypot(P.car.vx, P.car.vy) > 200 : P.moving;
  const ch = 0.55 * (z.T.acc || 1) * (1 - d / z.T.range * 0.55) * (P.sneak && !P.car ? 0.6 : 1) * (mov ? (P.sprinting ? 0.55 : 0.75) : 1) * (darkness() > 0.5 && !P.lamp ? 0.6 : 1);
  const hit = R() < ch; const ex = hit ? px : z.x + Math.cos(a + R.range(-0.12, 0.12)) * d * 1.2, ey = hit ? py : z.y + Math.sin(a + R.range(-0.12, 0.12)) * d * 1.2;
  G.tracers.push({ x0: z.x + Math.cos(z.a) * 20, y0: z.y + Math.sin(z.a) * 20, x1: ex, y1: ey, life: 0.06 });
  if (!hit) { if (d < 500) AUDIO.S.hit && R() < 0.3 && AUDIO.S.hit(); return; }
  if (P.car) { P.car.hp -= 2.5 * (P.car.tArm || 1); if (P.car.hp < 0) P.car.hp = 0; return; }
  const arm = P.armor ? ITEMS[P.armor.id].armor : 0; P.hp -= z.T.dmg * (1 - perk('zaeh') * 0.07) * (1 - arm) * R.range(0.8, 1.2);
  if (R() < 0.35 * (1 - arm)) addWound(R() < 0.12 ? 'bruch' : 'schuss');
  AUDIO.S.hurt(); G.cam.shake = 4; G.hurtT = 0.4; G.hurtFrom = { a: Math.atan2(z.y - P.y, z.x - P.x), t: 1.2 }; bloodBurst(P.x, P.y, Math.cos(a), Math.sin(a), '#7a0a0a', 5);
}
function ebState(i) { G.ebk = G.ebk || {}; const s = G.ebk[i] || (G.ebk[i] = { day: G.day, killed: 0, up: false }); if (s.day !== G.day) { s.day = G.day; s.killed = 0; } return s; }
function updateEnemyBunkers(dt) {
  if (!WORLD.ebunkers || G.scene !== 'world') return; G.ebkT = (G.ebkT || 0) - dt; if (G.ebkT > 0) return; G.ebkT = 1;
  WORLD.ebunkers.forEach((B, i) => { const st = ebState(i); const d = dist(P.x, P.y, B.x, B.y);
    if (d < 2800 && !st.up && !G.zombies.some(z => z.bk === i && z.alive)) { st.up = true; const n = Math.max(0, 7 - st.killed);
      for (let j = 0; j < n; j++) for (let k = 0; k < 12; k++) { const ang = R.range(0, TAU), r = R.range(170, B.r - 140); const x = B.x + Math.cos(ang) * r, y = B.y + Math.sin(ang) * r; if (WORLD.bhash.query(x - 30, y - 30, x + 30, y + 30).some(b => pointInOBB(x, y, b, 14))) continue; const z = mkZombie(x, y, 'enemy'); z.bk = i; z.hx = x; z.hy = y; G.zombies.push(z); break; }
      if (n && !st.warned) { st.warned = true; msg(`⚠ ${B.n}! Feindliche Soldaten bewachen den Bunker.`, 'warn'); } }
    if (d > 3300) st.up = false; });
}
function updateEnemyBase(dt) {
  const eb = WORLD.ebase; if (!eb || G.scene !== 'world') return;
  if (G.ebDay !== G.day) { G.ebDay = G.day; G.ebKilled = 0; const h = WORLD.heli; if (h && !G.heliOwned && h.dead && WORLD.heliBase) Object.assign(h, mkHeli(WORLD.heliBase)); }
  G.ebT = (G.ebT || 0) - dt; if (G.ebT > 0) return; G.ebT = 1;
  const d = dist(P.x, P.y, eb.x, eb.y); const have = G.zombies.filter(z => z.base && z.alive).length;
  if (d < 3200 && !have && !G.ebUp) { G.ebUp = true; const n = Math.max(0, 12 - (G.ebKilled || 0));
    for (let i = 0; i < n; i++) { for (let k = 0; k < 12; k++) { const ang = R.range(0, TAU), r = R.range(150, eb.r - 90); const x = eb.x + Math.cos(ang) * r, y = eb.y + Math.sin(ang) * r; if (WORLD.bhash.query(x - 30, y - 30, x + 30, y + 30).some(b => pointInOBB(x, y, b, 14))) continue; const z = mkZombie(x, y, 'enemy'); z.base = true; z.hx = x; z.hy = y; G.zombies.push(z); break; } }
    if (n && !G.ebWarned) { G.ebWarned = true; msg('⚠ Feindliche Militärbasis! Die Soldaten schießen sofort.', 'warn'); } }
  if (d > 3700) G.ebUp = false;
  if (d < eb.r + 200 && !G.ebSeen) { G.ebSeen = true; }
}


// ---------- Raketen & Explosionen (Raketenwerfer, Heli) ----------
function launchRocket(x, y, a, h, dmg) { (G.rockets || (G.rockets = [])).push({ x, y, a, h: h || 40, vh: 0, t: 0, dmg: dmg || 280 }); AUDIO.S.shot('k98'); noise(x, y, 1400); }
function updateRockets(dt) {
  if (!G.rockets || !G.rockets.length) return; const list = G.scene === 'interior' ? G.I.zombies : G.zombies;
  for (const r of G.rockets) { const sp = 1500, ox = r.x, oy = r.y; r.t += dt; r.x += Math.cos(r.a) * sp * dt; r.y += Math.sin(r.a) * sp * dt; if (r.h > 30) r.h = Math.max(20, r.h - (r.drop || 0) * dt);
    G.parts.push({ t: 'smoke', x: r.x - Math.cos(r.a) * 14, y: r.y - Math.sin(r.a) * 14, vx: R.range(-15, 15), vy: R.range(-15, 15), life: 0.7, r: 4 });
    G.tracers.push({ x0: ox, y0: oy, x1: r.x, y1: r.y, h0: r.h, h1: r.h, life: 0.04 });
    let boom = r.t > 1.3; if (!boom) for (const z of list) if (z.alive && dist2(z.x, z.y, r.x, r.y) < 34 * 34) { boom = true; break; }
    if (!boom) { if (G.scene === 'world') { if (r.h < 200 && WORLD.bhash.query(r.x - 20, r.y - 20, r.x + 20, r.y + 20).some(b => pointInOBB(r.x, r.y, b, 2))) boom = true; } else { const tx = Math.floor(r.x / T), ty = Math.floor(r.y / T); if (tx < 0 || ty < 0 || tx >= G.I.W || ty >= G.I.H || G.I.grid[ty][tx] === 1) boom = true; } }
    if (boom) { r.done = true; explode(r.x, r.y, 230, r.dmg); } }
  G.rockets = G.rockets.filter(r => !r.done);
}
function explode(x, y, rad, dmg) {
  AUDIO.S.crash(); AUDIO.S.shot('shotgun'); noise(x, y, 2200); const dp = dist(x, y, P.x, P.y); G.cam.shake = Math.max(G.cam.shake, clamp(14 - dp / 120, 2, 14));
  for (let i = 0; i < 26; i++) { const a = R.range(0, TAU), s = R.range(60, 420); G.parts.push({ t: i % 3 ? 'smoke' : 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: R.range(0.4, 1.2), r: R.range(6, 14) }); }
  addDecal(x, y, 'pool', '#1a1612', rad * 0.35);
  const list = G.scene === 'interior' ? G.I.zombies : G.zombies;
  for (const z of list) { if (!z.alive) continue; const d = dist(x, y, z.x, z.y); if (d < rad) { const k = 1 - d / rad * 0.7; hitZombie(z, dmg * k, (z.x - x) / (d || 1), (z.y - y) / (d || 1), 300 * k, list); } }
  if (dp < rad * 0.7 && !(P.car && P.car.heli && P.car.alt > 60)) { P.hp -= 45 * (1 - dp / (rad * 0.7)); AUDIO.S.hurt(); if (R() < 0.6) addWound('splitter'); if (R() < 0.25) addWound('bruch'); }
  if (G.scene === 'world') for (const c of WORLD.cars) if (!c.wreck && dist2(c.x, c.y, x, y) < rad * rad) c.hp = Math.max(0, c.hp - 30);
}

// ---------- Militär-Hubschrauber ----------
function nearHeli(r = 170) { const h = WORLD.heli; return h && !h.dead && !P.car && G.scene === 'world' && h.alt < 5 && dist(P.x, P.y, h.x, h.y) < r ? h : null; }
function heliHomePad() { const b = G.heliHome === 'base' && BUILD.myPad ? BUILD.myPad() : null; return b || WORLD.heliPad; }
function parkHeli(force) { const h = WORLD.heli, p = heliHomePad(); if (!h || !G.heliOwned || !p || P.car === h) return false; if (!force && !h.dead && dist(h.x, h.y, p.x, p.y) < 700) return false; Object.assign(h, { x: p.x, y: p.y, a: p.a, alt: 0, vz: 0, spd: 0, vx: 0, vy: 0, dead: false }); h.hp = Math.max(h.hp, 60); h.fuel = h.maxFuel; h.rockets = h.maxRockets; return true; }
function updateHeli(h, dt, inp) {
  const up = KEY[' '] || KEY['jump'], down = KEY['c'] || KEY['control'];
  const eng = h.fuel > 0 && h.hp > 0; const pa = h.alt;
  if (eng) { const stick = Math.abs(inp.y) > 0.15 || Math.abs(inp.x) > 0.15; let vz = (up ? 260 : 0) - (down ? 220 : 0); if (!up && !down && stick && h.alt < 300) vz = 200; h.vz += (vz - h.vz) * Math.min(1, dt * 4); h.rot = Math.min(42, h.rot + dt * 20); }
  else { h.vz -= 260 * dt; h.rot = Math.max(h.hp > 0 ? 0 : 10, h.rot - dt * 6); }
  h.alt = clamp(h.alt + h.vz * dt, 0, 1800); if (h.alt <= 0) h.vz = Math.max(0, h.vz);
  const fly = h.alt > 12; const thr = eng && fly ? -inp.y : 0;
  h.spd += (thr * (thr > 0 ? 1350 : 450) - h.spd) * Math.min(1, dt * (fly ? 0.9 : 3)); if (!fly) h.spd *= Math.pow(0.05, dt);
  h.a += inp.x * (fly ? 1.6 : 0.5) * (eng ? 1 : 0.2) * dt;
  const ox = h.x, oy = h.y; h.vx = Math.cos(h.a) * h.spd; h.vy = Math.sin(h.a) * h.spd; h.x += h.vx * dt; h.y += h.vy * dt;
  if (!inYellow(h.x, h.y)) { h.x = ox; h.y = oy; h.spd *= 0.3; radBorder(); }
  if (h.alt < 260 && WORLD.bhash.query(h.x - 120, h.y - 120, h.x + 120, h.y + 120).some(b => pointInOBB(h.x, h.y, b, 40))) { h.x = ox; h.y = oy; if (Math.abs(h.spd) > 300) { h.hp -= Math.abs(h.spd) / 60 * (h.tArm || 1); AUDIO.S.crash(); G.cam.shake = 8; } h.spd *= -0.2; }
  if (eng) h.fuel = Math.max(0, h.fuel - dt * (fly ? 0.75 + Math.abs(h.spd) / 2600 : 0.15)); if (eng && h.fuel <= 0) msg('Heli: Tank leer! Notlandung!', 'warn');
  AUDIO.setEngine(eng, clamp(0.35 + Math.abs(h.spd) / 1600 + h.alt / 1200, 0, 1)); if (eng && R() < dt * 3) noise(h.x, h.y, 1500);
  if (fly && h.alt < 120) for (let i = 0; i < 2; i++) { const a = R.range(0, TAU); G.parts.push({ t: 'dust', x: h.x + Math.cos(a) * 60, y: h.y + Math.sin(a) * 60, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 0.6, r: 8 }); }
  // Landen
  if (pa > 0 && h.alt <= 0) { const hard = h.vz < -240; if (h.hp <= 0 || pa > 0 && hard && !eng) { heliCrash(h); return; }
    const myPad = BUILD.myPad ? BUILD.myPad() : null;
    if (myPad && pointInOBB(h.x, h.y, { x: myPad.x, y: myPad.y, w: 200, h: 200, a: myPad.a }, 20)) { h.fuel = h.maxFuel; h.rockets = h.maxRockets; const first = !G.heliOwned || G.heliHome !== 'base'; G.heliOwned = true; G.heliHome = 'base';
      msg(first ? '★ Heli auf deinem Landeplatz geparkt! Er steht ab jetzt an deiner Basis. Tank und Raketen werden hier aufgefüllt.' : 'Heli gelandet – aufgetankt und Raketen aufgefüllt.', 'good'); save(true); }
    else if (safeAt(h.x, h.y) === 0) { h.fuel = h.maxFuel; h.rockets = h.maxRockets; if (G.heliOwned && G.heliHome === 'base' && WORLD.heliPad && dist(h.x, h.y, WORLD.heliPad.x, WORLD.heliPad.y) < 700) { G.heliHome = 'bunker'; msg('Heli am Bunker gelandet – er steht ab jetzt wieder am Bunker. Aufgetankt.', 'good'); save(true); } else if (!G.heliOwned) { G.heliOwned = true; msg('★ Militär-Heli gesichert! Er steht ab jetzt immer am Bunker. Tank und Raketen werden hier aufgefüllt.', 'good'); save(true); } else msg('Heli gelandet – aufgetankt und Raketen aufgefüllt.', 'good'); } }
  // Bordwaffen: MG (Feuer) und Raketen (R)
  h.mgT -= dt; h.rkT -= dt;
  if ((MOUSE.down || TOUCH.fire || TOUCH.fireTap) && !G.panel && h.mgT <= 0) { h.mgT = 0.075; let a = h.a + R.range(-0.03, 0.03); let best = null, bs = 0.32; for (const z of G.zombies) { if (!z.alive) continue; const d = dist(h.x, h.y, z.x, z.y); if (d > 1500 || d < 40) continue; const o = Math.abs(angDiff(h.a, Math.atan2(z.y - h.y, z.x - h.x))); if (o < bs) { bs = o; best = z; } } const side = (h.mgSide = -(h.mgSide || 1)); const sx = h.x + Math.cos(h.a) * 80 - Math.sin(h.a) * side * 47, sy = h.y + Math.sin(h.a) * 80 + Math.cos(h.a) * side * 47;
    if (best) a = Math.atan2(best.y - sy, best.x - sx) + R.range(-0.012, 0.012);
    shootRay(sx, sy, a, { range: 1500, dmg: 46, pierce: 2, air: h.alt > 260, noCars: h.alt > 40 }); const tr = G.tracers[G.tracers.length - 1]; if (tr) { tr.h0 = h.alt + 30; tr.h1 = 10; }
    AUDIO.S.shot('g36'); noise(h.x, h.y, 1500); G.cam.shake = Math.max(G.cam.shake, 1.5); }
  TOUCH.fireTap = false;
}
function heliRocket() { const h = P.car; if (!h || !h.heli || h.rkT > 0) return; if (h.rockets <= 0) { msg('Keine Raketen mehr – am Bunker landen zum Auffüllen.', 'warn'); AUDIO.S.empty(); return; } h.rockets--; h.rkT = 0.45; const side = (h.rkSide = -(h.rkSide || 1));
  const r = launchRocket(h.x - Math.sin(h.a) * side * 58, h.y + Math.cos(h.a) * side * 58, h.a, h.alt + 40, 340); const rr = G.rockets[G.rockets.length - 1]; rr.drop = (h.alt + 40) / 0.8; }
function heliCrash(h) { h.dead = true; h.hp = 0; h.rot = 0; h.alt = 0; h.spd = 0; explode(h.x, h.y, 260, 300); if (P.car === h) { P.car = null; P.x = h.x + 140; P.y = h.y; P.hp -= 35; AUDIO.setEngine(false); }
  msg(G.heliOwned ? (G.heliHome === 'base' && BUILD.myPad && BUILD.myPad() ? 'Der Heli ist abgestürzt! Er wird an deiner Basis repariert.' : 'Der Heli ist abgestürzt! Er wird am Bunker repariert.') : 'Der Heli ist abgestürzt! Morgen steht ein neuer an der Militärbasis.', 'warn'); }

// ---------- Sichere Basen, Respawn ----------
// ---------- Nacht-Horde an sicheren Basen ----------
// Nachts kann an einer sicheren Basis eine Horde angreifen: Man bekommt eine Leih-Minigun,
// die Zombies dürfen in die Basis. Wer bis zum Morgen überlebt, bekommt eine Belohnung – die Minigun verschwindet.
function nightKey() { const h = G.time / 60; return h >= 19 ? G.day : h < 6 ? G.day - 1 : -1; }
function hordeStart(si, c) {
  const s = c || WORLD.safes[si]; const n = c ? Math.min(140, c.size) : Math.round(60 + Math.min(80, (G.day - 1) * 12));
  G.horde = { si, c: c || null, left: n, total: n, t: 0, killed0: G.stats.kills }; G.hordeNight = nightKey();
  if (c) { AUDIO.S.crash(); G.cam.shake = 8; msg(`⚠ HORDE! ${n} Zombies greifen deine Basis „${c.n}“ an! Verteidige sie bis 6 Uhr – oder lenk sie mit Böllern oder einer Sirene ab.`, 'warn'); return; }
  const gun = mkItem('minigun', 1); gun.ammo = ITEMS.minigun.w.mag; gun.horde = true;
  if (invAdd(gun)) { P.weapon = gun; } else { const it = P.inv.findIndex(i => i && i !== P.armor && i !== P.weapon && ITEMS[i.id].cat !== 'weapon'); if (it >= 0) { const old = P.inv[it]; WORLD.items.push({ x: P.x + 20, y: P.y, a: 0, item: old }); WORLD.ihash.insert && WORLD.ihash.insert(WORLD.items[WORLD.items.length - 1], P.x + 20, P.y, P.x + 20, P.y); P.inv[it] = gun; P.weapon = gun; } }
  AUDIO.S.crash(); G.cam.shake = 8; msg(`⚠ HORDE! ${n} Zombies stürmen ${s.n}! Kalle wirft dir eine Minigun zu – überlebe bis 6 Uhr morgens!`, 'warn');
}
function hordeEnd(won) {
  const h = G.horde; G.horde = null; if (!h) return;
  for (let i = 0; i < P.inv.length; i++) if (P.inv[i] && P.inv[i].horde) { if (P.weapon === P.inv[i]) P.weapon = null; P.inv[i] = null; }
  if (G.storage) G.storage = G.storage.filter(i => !i.horde);
  for (const g of WORLD.items.filter(g => g.item && g.item.horde)) { WORLD.items.splice(WORLD.items.indexOf(g), 1); WORLD.ihash.remove(g, g.x, g.y, g.x, g.y); }
  if (G.I && G.I.items) G.I.items = G.I.items.filter(g => !(g.item && g.item.horde));
  for (const z of G.zombies) if (z.horde) { z.horde = false; z.state = 'wander'; }
  if (won) { const k = h.total - h.left; const pay = (h.c ? 500 : 250) + G.day * 50; P.caps += pay; G.stats.hordes = (G.stats.hordes || 0) + 1; AUDIO.S.pickup(); msg(`☀ Du hast die Horden-Nacht überlebt! +${pay} D-Mark. Die Leih-Minigun ist weg.`, 'good'); save(true); }
  else msg('Die Horden-Nacht ist vorbei – die Leih-Minigun ist weg.', 'warn');
}
function updateHorde(dt) {
  const h = G.horde;
  if (!h) {
    if (G.hordePend) { const p = G.hordePend; p.t -= dt; if (G.scene === 'world' && p.t <= 0) { G.hordePend = null; hordeStart(p.si, p.c); } return; }
    // Auslösen: nachts draußen in einer sicheren Basis – pro Nacht wird einmal gewürfelt (45 %)
    const nk = nightKey(); if (nk < 0 || G.hordeNight === nk || G.scene !== 'world' || P.car || darkness() < 0.6) return;
    const si = safeAt(P.x, P.y); if (si < 0) { const mp = myPlot(); if (mp && dist2(P.x, P.y, mp.x, mp.y) < mp.r ** 2) { G.hordeNight = nk; SURV.baseHordeCheck(); } return; } G.hordeNight = nk;
    if (R() < 0.45) { G.hordePend = { si, t: 5 }; AUDIO.S.horn && AUDIO.S.horn(); msg('Du hörst lautes Stöhnen aus allen Richtungen … etwas kommt!', 'warn'); }
    return;
  }
  h.t += dt; const hr = G.time / 60;
  if (hr >= 6 && hr < 12) { hordeEnd(true); return; }
  if (G.scene !== 'world' || h.left <= 0) return;
  const s = h.c || WORLD.safes[h.si]; const alive = G.zombies.filter(z => z.alive && z.horde).length;
  h.spawnT = (h.spawnT || 0) - dt; if (h.spawnT > 0 || alive >= 45) return; h.spawnT = alive < 15 ? 0.25 : 0.7;
  for (let k = 0; k < 6; k++) { const a = R.range(0, TAU), d = s.r + R.range(500, 900); const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
    if (!inYellow(x, y) || inWater(x, y) || SURV.inBase(x, y, 150) || WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40).some(b => pointInOBB(x, y, b, 10))) continue;
    const r = R(); const t = r < 0.3 ? 'walker' : r < 0.55 ? 'runner' : r < 0.65 ? 'brute' : r < 0.7 ? 'glow' : r < 0.74 ? 'soldier' : ZB.pickType(x, y, true);
    const z = mkZombie(x, y, t); z.horde = true; z.state = 'chase'; G.zombies.push(z); h.left--; break; }
}
// ---------- Begleiter (anheuerbare Überlebende) ----------
const NPC_MAX_FOLLOW = 3;
function npcReset() { for (const n of WORLD.npcs || []) { n.w = n.w0 || n.w; n.mode = 'free'; n.hp = 100; n.x = n.hx; n.y = n.hy; n.hidden = false; } }
function npcFollowers() { return (WORLD.npcs || []).filter(n => n.mode === 'follow'); }
function npcBunkerSpot(n) { const s = WORLD.safes[0]; const a = n.id * 0.9 + 0.4; return [s.x + Math.cos(a) * 170, s.y + Math.sin(a) * 170]; }
function npcPlaceNear(n, i) { const a = P.a + Math.PI + (i - 1) * 0.7; n.x = P.x + Math.cos(a) * 70; n.y = P.y + Math.sin(a) * 70; }
function hireNpc(n) {
  if (P.caps < n.cost) { msg(`${n.name} will ${n.cost} D-Mark – du hast nicht genug.`, 'warn'); AUDIO.S.empty(); return; }
  P.caps -= n.cost; n.hp = 100; const fol = npcFollowers().length < NPC_MAX_FOLLOW; n.mode = fol ? 'follow' : 'bunker';
  AUDIO.S.buy(); msg(fol ? `${n.name} schließt sich dir an! (Team-Knopf: mitkommen lassen oder im Bunker warten)` : `${n.name} ist dabei und wartet im Bunker (max. ${NPC_MAX_FOLLOW} Begleiter gleichzeitig).`, 'good'); save(true);
}
function giveNpcWeapon(n, it) {
  if (!it || !ITEMS[it.id].w || ITEMS[it.id].w.type !== 'gun' || it.horde) return;
  const idx = P.inv.indexOf(it); if (idx < 0) return; const old = mkItem(n.w, 1); old.ammo = 0;
  P.inv[idx] = old; if (P.weapon === it) P.weapon = null; n.w = it.id; n.kick = 0;
  if (it.ammo > 0) { const am = mkItem(ITEMS[it.id].w.ammo, it.ammo); invAdd(am); /* geladene Munition kommt ins Inventar */ }
  AUDIO.S.pickup(); msg(`${n.name} hat jetzt: ${ITEMS[it.id].n}. Du bekommst die ${ITEMS[old.id].n} zurück.`, 'good'); save(true);
}
function setNpcMode(n, mode) {
  if (mode === 'follow' && n.mode !== 'follow' && npcFollowers().length >= NPC_MAX_FOLLOW) { msg(`Höchstens ${NPC_MAX_FOLLOW} Begleiter gleichzeitig.`, 'warn'); return; }
  if (mode === 'base' && !myPlot()) { msg('Du hast noch keine eigene Basis (Grundstück nehmen).', 'warn'); return; }
  n.mode = mode; if (mode === 'follow') { npcPlaceNear(n, npcFollowers().indexOf(n)); msg(`${n.name} kommt mit dir.`, 'good'); } else { const [x, y] = npcHomeSpot(n); n.x = x; n.y = y; msg(mode === 'base' ? `${n.name} bewacht jetzt deine Basis.` : `${n.name} wartet im sicheren Bunker.`, 'good'); }
  save(true);
}
function updateNpcs(dt) {
  if (!WORLD.npcs) return; const fol = npcFollowers(); const world = G.scene === 'world';
  for (const n of WORLD.npcs) {
    n.kick = Math.max(0, n.kick - dt * 6); n.fireT -= dt; n.mv = false; n.sp = false;
    if (n.mode === 'follow') {
      if (!world) { n.hidden = true; continue; }
      if (P.car) { // fährt mit: sitzt auf einem Platz und lehnt sich zum Schießen aus dem Fenster
        const c = P.car, i = fol.indexOf(n), ca = Math.cos(c.a), sa = Math.sin(c.a); const S = [[0.04, 1], [-0.26, -1], [-0.26, 1]][i] || [-0.26, 1];
        const fx = S[0] * c.w, sy = S[1] * (c.h / 2 - 3); n.x = c.x + ca * fx - sa * sy; n.y = c.y + sa * fx + ca * sy; n.side = S[1];
        if (!n.inCar) { n.inCar = true; n.a = c.a + S[1] * Math.PI / 2; } n.hidden = false; n.alt = c.heli ? (c.alt || 0) : 0;
      } else if (n.inCar) { n.inCar = false; n.alt = 0; npcPlaceNear(n, fol.indexOf(n)); }
      if (P.car) { /* sitzt */ }
      else if (n.hidden || dist2(n.x, n.y, P.x, P.y) > 1400 * 1400) { n.hidden = false; npcPlaceNear(n, fol.indexOf(n)); }
      const i = fol.indexOf(n), a = P.a + Math.PI + (i - 1) * 0.7; const tx = P.x + Math.cos(a) * 75, ty = P.y + Math.sin(a) * 75; const d = dist(n.x, n.y, tx, ty);
      if (d > 30) { const sp = d > 250 ? 185 : 125; const k = Math.min(d, sp * dt); n.a = Math.atan2(ty - n.y, tx - n.x); moveWorld(n, Math.cos(n.a) * k, Math.sin(n.a) * k, 9); n.mv = true; n.sp = sp > 150; n.ph += dt * (n.sp ? 26 : 16); }
    } else {
      n.hidden = false; if (!world) continue;
      if (LIFE.flee(n, dt)) continue; n.fear = 0; const [hx, hy] = n.mode === 'base' ? LIFE.spot(n, dt) : n.mode === 'bunker' ? npcHomeSpot(n) : [n.hx, n.hy]; const d = dist(n.x, n.y, hx, hy);
      if (d > 2000) { n.x = hx; n.y = hy; } else if (d > 20) { const k = Math.min(d, 110 * dt); n.a = Math.atan2(hy - n.y, hx - n.x); moveWorld(n, Math.cos(n.a) * k, Math.sin(n.a) * k, 9); n.mv = true; n.ph += dt * 16; }
      else if (dist2(n.x, n.y, P.x, P.y) < 300 * 300) n.a += angDiff(n.a, Math.atan2(P.y - n.y, P.x - n.x)) * Math.min(1, dt * 4);
    }
    if (!world || n.hidden || dist2(n.x, n.y, P.x, P.y) > 2600 * 2600) continue;
    // Kämpfen: freie Überlebende verteidigen sich nur, Angeheuerte schießen auf alles in Reichweite
    const W0 = ITEMS[n.w].w; const rng = Math.min(W0.range, n.mode === 'free' ? 260 : n.post ? 1000 : 620); let tg = null, td = rng;
    for (const z of G.zombies) { if (!z.alive || z.ghost) continue; const dz = dist(n.x, n.y, z.x, z.y); if (dz < td && losClear(n.x, n.y, z.x, z.y)) { td = dz; tg = z; }
      if (!n.inCar && dz < 24 * z.T.scale && !z.T.human) { n.hp -= z.T.dmg * dt * 0.7; } }
    if (n.inCar && !tg) n.a = P.car.a + (n.side || 1) * Math.PI / 2;
    if (tg) { n.a = Math.atan2(tg.y - n.y, tg.x - n.x); if (n.fireT <= 0) { n.fireT = 1 / W0.rate * R.range(1.2, 1.8); n.kick = 1; AUDIO.S.shot(n.w); G.tracers.push({ x0: n.x + Math.cos(n.a) * 18, y0: n.y + Math.sin(n.a) * 18, x1: tg.x, y1: tg.y, life: 0.05 });
      if (W0.rocket) { if (dist2(tg.x, tg.y, P.x, P.y) > 300 * 300) launchRocket(n.x + Math.cos(n.a) * 22, n.y + Math.sin(n.a) * 22, n.a, 40, W0.dmg); else n.fireT = 0.4; } else if (R() < 0.72) hitZombie(tg, W0.dmg * (W0.pellets ? W0.pellets * 0.6 : 1) * 0.85, Math.cos(n.a), Math.sin(n.a), 50, G.zombies); } }
    if (n.hp <= 0) { n.hp = 100; if (n.mode === 'free') { const [x, y] = [n.hx, n.hy]; n.x = x; n.y = y; } else { n.mode = 'bunker'; const [x, y] = npcBunkerSpot(n); n.x = x; n.y = y; msg(`${n.name} ist schwer verletzt und schleppt sich zurück in den Bunker.`, 'warn'); } }
    if (n.hp < 100) n.hp = Math.min(100, n.hp + dt * ((n.mode === 'bunker' && safeAt(n.x, n.y) === 0) || n.mode === 'base' ? 6 : 0.6));
  }
}
function safeAt(x, y) { for (let i = 0; i < WORLD.safes.length; i++) { const s = WORLD.safes[i]; if (dist2(x, y, s.x, s.y) < s.r * s.r) return i; } return -1; }
function inSafe() { return G.scene === 'interior' ? !!G.I.safe : safeAt(P.x, P.y) >= 0; }
function restAt(i) { const s = WORLD.safes[i]; G.spawnSafe = i; P.hp = Math.min(100, P.hp + 15); P.stam = 100; save(true); AUDIO.S.pickup(); msg(`⛺ ${s.n}: Gespeichert. Hier wachst du auf, wenn du stirbst.`, 'good'); }
function parkOwnCar(force) {
  const c = WORLD.ownCar, s = WORLD.ownSpot; if (!c || P.car === c) return false;
  if (!force && dist(c.x, c.y, s.x, s.y) < 500) return false;
  c.x = s.x; c.y = s.y; c.a = s.a; c.vx = c.vy = c.av = c.spd = 0; c.remote = null; if (c.hp < 30) c.hp = 30; return true;
}
function adminFly(on) { if (!NET.admin) return; P.fly = on === undefined ? !P.fly : on; if (P.fly) { P.tower = null; P.sneak = false; P.bz = Math.max(P.bz || 0, 60); msg('Fliegen an: Springen = hoch · Schleichen (C) = runter · Sprint = schneller · N = aus', 'good'); } else { P.softLand = true; msg('Fliegen aus – du landest.'); } document.querySelectorAll('[data-k="n"]').forEach(b => b.classList.toggle('on', !!P.fly)); }
function die() {
  if (G.god && typeof NET !== 'undefined' && NET.admin) { P.hp = 100; return; }
  if (typeof NET !== 'undefined') NET.submit(false);
  SYS.onDie(); CHR.log(`Gestorben an Tag ${G.day}. ${P.caps} D-Mark verloren.`); if (P.carry) CHR.drop(); if (P.carried) CHR.getDown();
  G.mode = 'dead'; AUDIO.setEngine(false); G.search = null; if (P.car) { P.car.vx = P.car.vy = 0; P.car = null; }
  if (G.horde) hordeEnd(false);
  const lost = P.caps; P.caps = 0; P.wounds = []; P.infect = 0; G.sleepDay = G.day + 1; G.sleeping = null; G.stats.deaths = (G.stats.deaths || 0) + 1; G.lostCaps = lost;
  const s = WORLD.safes[G.spawnSafe || 0] || WORLD.safes[0];
  document.getElementById('deadtxt').textContent = `Du hast ${lost} D-Mark verloren. Deine Ausrüstung, dein Lager, dein Auto und deine Aufträge bleiben erhalten. Du wachst in „${s ? s.n : 'Bunker'}“ wieder auf.`;
  document.getElementById('dead').classList.remove('hidden'); document.getElementById('hud').classList.add('hidden'); UI.close && UI.close();
}
function respawn() {
  const i = G.spawnSafe || 0; const s = WORLD.safes[i];
  P.tower = null; P.bz = 0; G.build = null; BUILD.bar();
  P.hp = 65; P.bleed = 0; P.food = Math.max(P.food, 40); P.rad = Math.min(P.rad, 25); P.stam = 100; P.reloadT = 0; P.sneak = false;
  G.zombies = G.zombies.filter(z => z.base && dist(z.x, z.y, z.hx, z.hy) < 600).map(z => { z.state = 'wander'; z.see = false; return z; }); G.pending = []; G.ebUp = G.zombies.some(z => z.base);
  if (!s || s.bunker) { if (G.scene === 'interior' && G.I) G.I.zombies = G.I.zombies.filter(z => z.alive && false); const b = WORLD.bunker; const I = genInterior(b); G.scene = 'interior'; G.I = I; P.x = 9 * T; P.y = 8 * T; G.worldPos = { x: b.door.x, y: b.door.y }; }
  else { G.scene = 'world'; G.I = null; P.x = s.x + 30; P.y = s.y + 60; }
  P.a = -Math.PI / 2; parkOwnCar(true); parkHeli(); FLEET.parkSpots(true); G.mode = 'play'; save(true);
  document.getElementById('dead').classList.add('hidden'); document.getElementById('hud').classList.remove('hidden'); G.cam.x = P.x; G.cam.y = P.y;
  msg(`Du bist wieder aufgewacht${G.lostCaps ? ' – ' + G.lostCaps + ' D-Mark sind weg' : ''}.`, 'warn');
}

// ---------- Werkstatt / Tuning für dein Auto ----------
const TUNE = {
  motor: { n: 'Motor', d: 'Mehr Beschleunigung und Höchstgeschwindigkeit', cost: [150, 350, 700] },
  tank: { n: 'Tank', d: '+20 L Tankvolumen pro Stufe', cost: [100, 250, 500] },
  armor: { n: 'Panzerung', d: 'Weniger Schaden durch Unfälle, Zombies und Kugeln', cost: [200, 450, 900] },
  tires: { n: 'Reifen & Fahrwerk', d: 'Bessere Lenkung und Grip', cost: [120, 280, 560] },
};
// ---------- Upgrades (Fähigkeiten, mit D-Mark gekauft, bleiben auch nach dem Tod) ----------
const PERKS = {
  leise: { n: 'Leise Sohlen', i: '🤫', d: 'Du machst weniger Lärm (Schritte, Schüsse, Aufbrechen) und Zombies sehen dich schlechter.', per: 'je Stufe 12 % leiser' },
  zaeh: { n: 'Zäh', i: '🛡', d: 'Du nimmst weniger Schaden von Zombies und Soldaten.', per: 'je Stufe 7 % weniger Schaden' },
  ausdauer: { n: 'Ausdauer', i: '⚡', d: 'Sprinten kostet weniger Ausdauer, sie lädt schneller nach.', per: 'je Stufe 12 % sparsamer' },
  flink: { n: 'Flink', i: '👟', d: 'Du läufst und sprintest schneller.', per: 'je Stufe 4 % schneller' },
  schuetze: { n: 'Schütze', i: '🎯', d: 'Weniger Streuung und Rückstoß bei allen Schusswaffen.', per: 'je Stufe 10 % genauer' },
  einbrecher: { n: 'Einbrecher', i: '🔧', d: 'Mit der Brechstange schneller aufbrechen und weniger Zombies anlocken.', per: 'je Stufe 15 % schneller' },
  pluenderer: { n: 'Plünderer', i: '🎒', d: 'Schneller durchsuchen und öfter Extra-Beute finden.', per: 'je Stufe 12 % schneller, +8 % Extra-Beute' },
};
const PERK_COST = [120, 250, 450, 700, 1000], PERK_MAX = 5;
function perk(k) { return (G.perks && G.perks[k]) || 0; }
function buyPerk(k) { const lv = perk(k); if (lv >= PERK_MAX) return; const c = PERK_COST[lv]; if (P.caps < c) { msg('Nicht genug D-Mark.', 'warn'); return; } P.caps -= c; G.perks = G.perks || {}; G.perks[k] = lv + 1; AUDIO.S.buy(); msg(`⬆ ${PERKS[k].n} Stufe ${lv + 1}!`, 'good'); save(true); }
function tune() { return G.tune || (G.tune = { motor: 0, tank: 0, armor: 0, tires: 0, color: '#7a2a1a' }); }
function applyTune() { if (!WORLD.ownCar) return; for (const c of FLEET.ownCars()) FLEET.apply(c, FLEET.recOf(c)); }
function garCar() { const c = G.garCar; return c && c.own && WORLD.cars.includes(c) ? c : WORLD.ownCar; }
function buyTune(k) { const t = tune(), lv = t[k]; if (lv >= 3) return; const cost = TUNE[k].cost[lv]; if (P.caps < cost) { msg('Nicht genug D-Mark.', 'warn'); return; } P.caps -= cost; t[k]++; applyTune(); garCar().meshDirty = true; AUDIO.S.reload(); msg(`${TUNE[k].n} auf Stufe ${t[k]} verbessert!`, 'good'); save(true); }
function garageService(k) { const c = garCar(); if (!c) return;
  if (k === 'fuel') { const need = c.maxFuel - c.fuel, cost = Math.ceil(need * 2); if (need < 0.5) return; if (P.caps < cost) { const l = Math.floor(P.caps / 2); if (!l) { msg('Nicht genug D-Mark.', 'warn'); return; } c.fuel += l; P.caps -= l * 2; } else { P.caps -= cost; c.fuel = c.maxFuel; } AUDIO.S.drink(); }
  if (k === 'tires') { const cost = 90; if (P.caps < cost) { msg('Nicht genug D-Mark.', 'warn'); return; } P.caps -= cost; c.tire = 100; c.flat = false; VEH.store(c); AUDIO.S.reload(); }
  if (k === 'engine') { const cost = 140; if (P.caps < cost) { msg('Nicht genug D-Mark.', 'warn'); return; } P.caps -= cost; c.eng = 100; c.engMsg = false; VEH.store(c); AUDIO.S.reload(); }
  if (k === 'repair') { const need = 100 - c.hp, cost = Math.ceil(need * 1.5); if (need < 1) return; if (P.caps < cost) { msg('Nicht genug D-Mark.', 'warn'); return; } P.caps -= cost; c.hp = 100; AUDIO.S.reload(); }
  save(true); }
function paintCar(col) { const c = garCar(), r = FLEET.recOf(c); if (!c || c.color === col) return; if (P.caps < 20) { msg('Lackieren kostet 20 D-Mark.', 'warn'); return; } P.caps -= 20; if (r) r.col = col; if (c === WORLD.ownCar) tune().color = col; applyTune(); }

// Zielhilfe für den Feuerknopf: nächster sichtbarer Zombie in Reichweite, bevorzugt in Blickrichtung
function autoAim() {
  const d = P.weapon ? ITEMS[P.weapon.id].w : null; const range = d ? (d.type === 'gun' ? Math.min(d.range, 900) : d.range + 60) : 80;
  const list = G.scene === 'interior' ? G.I.zombies : G.zombies; let best = null, bs = 1e9;
  for (const z of list) { if (!z.alive) continue; const dd = dist(P.x, P.y, z.x, z.y); if (dd > range) continue; const off = Math.abs(angDiff(P.a, Math.atan2(z.y - P.y, z.x - P.x))); const sc = dd * (1 + off); if (sc < bs && (G.scene === 'interior' || losClear(P.x, P.y, z.x, z.y))) { bs = sc; best = z; } }
  return best;
}
// ---------- Eingabe ----------
const KEY = {}; const MOUSE = { x: 0, y: 0, down: false, wx: 0, wy: 0 };
const TOUCH = { on: false, fire: false, lx: 0, ly: 0, rx: 0, ry: 0, rActive: false, sprint: false };
addEventListener('keydown', e => {
  if (G.mode !== 'play') return; const k = e.key.toLowerCase(); if (k === 'tab' || k === 'f10') e.preventDefault();
  if (KEY[k]) return; KEY[k] = true; AUDIO.init(); keyAction(k, true);
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); KEY[k] = false; keyAction(k, false); });
let eHold = null;
function keyAction(k, down) {
  if (down && G.sleeping && !G.panel && G.sleeping.t > 0.5) { wakeUp(); return; }
  if (down && G.build && !G.build.idle && !G.panel) { if (k === 'escape') { BUILD.exit(); return; } if (k === 'r') { BUILD.rotate(); return; } if (k === 'q') { BUILD.level(); return; } if (k === 'x') { if (G.build.del) { G.build.del = false; if (!G.build.t) { BUILD.exit(); return; } } else G.build.del = true; BUILD.bar(); return; } }
  if (k === 'escape' && down) { UI.close(); return; }
  if (G.panel) { if (down && (k === 'tab' || k === 'i') && G.panel === 'inv') UI.close(); else if (down && k === 'm' && G.panel === 'map') UI.close(); else if (down && k === 'e' && (G.panel === 'loot' || G.panel === 'shop')) UI.close(); return; }
  if (P.fly && G.scene === 'world' && !P.car && (k === ' ' || k === 'jump' || k === 'c')) return; // im Flug: Höhe steuern
  if (down && k === 'n' && NET.admin) { adminFly(); return; }
  if (down && k === 'o' && NET.admin) { UI.open('admin'); return; }
  if (down && (k === ' ' || k === 'jump') && !P.car && !(P.jz > 0) && !G.search && !P.carried) { P.jv = 290 * (P.carry ? 0.6 : 1); P.jz = 0.01; AUDIO.S.step(); if (R() < 0.3) CHR.voice('effort'); return; }
  if (!down) { if (k === 'e' && eHold) { const it = eHold; eHold = null; if (G.search) { G.search = null; } else if (it.tap) { it.tap(); } else { const tg = it.f || it.c; if (tg && tg.searched) UI.openLoot(tg.loot, it.t === 'corpse' ? 'Leiche' : it.f ? it.f.n : 'Auto'); } } return; }
  switch (k) {
    case 'e': { const it = findInteract(); if (!it) break; if (it.dur !== undefined) { eHold = it; eHold.time = performance.now(); } else interact(it); break; }
    case 'f2': CHR.edit(); break;
    case 'f3': CHR.gestMenu(); break;
    case 'f4': CHR.diary(); break;
    case 'f6': SYS.chronicle(); break;
    case 'f7': MYS.journal(); break;
    case 'f8': OPS.panel(); break;
    case 'f9': FUN.panel(); break;
    case 'f10': LIFE2.panel(); break;
    case 'f': { if (P.carried) { CHR.getDown(); break; } if (SYS.onTrain()) { SYS.leaveTrain(); break; } if (P.car) exitCar(); else if (P.ride) SOC.unride(); else if (G.scene === 'world') { const h = nearHeli(); if (h) { enterCar(h); msg('Heli: Stick = fliegen · Springen/Leertaste = steigen · Schleichen/C = sinken · Feuer = MG · R = Rakete', 'good'); break; } const c = nearestCar(45) || VEH.nearBoat(); if (c && !c.wreck) enterCar(c); } break; }
    case 'r': if (P.car && P.car.heli) heliRocket(); else reload(); break;
    case 'tab': case 'i': UI.open('inv'); break;
    case 'm': UI.open('map'); break;
    case 't': DET.throwKey(); break;
    case 'z': DET.togglePose(); break;
    case 'k': UI.open('rank'); break;
    case 'u': UI.open('perks'); break;
    case 'b': BUILD.open(); break;
    case 'y': BUILD.teleportHome(); break;
    case 'g': UI.open('crew'); break;
    case 'p': SOC.open(); break;
    case 'x': UI.info('Akten · Geschichte, Sammlungen & Baupläne', WILD.loreHTML() + XTR.html()); break;
    case 'j': UI.open('missions'); break;
    case 'c': if (!P.car) { P.sneak = !P.sneak; if (P.sneak) TOUCH.sprint = false; document.querySelectorAll('[data-k="c"]').forEach(b => b.classList.toggle('on', P.sneak)); document.querySelectorAll('[data-k="shift"]').forEach(b => b.classList.toggle('on', !!TOUCH.sprint)); msg(P.sneak ? 'Schleichen – Zombies bemerken dich schwerer' : 'Normal gehen'); } break;
    case 'v': G.fp = !G.fp; P.pitch = 0; try { localStorage.setItem('fe-view', G.fp ? 'fp' : 'top'); } catch (e) { } if (!G.fp && document.exitPointerLock) document.exitPointerLock(); msg(G.fp ? 'Ego-Sicht (Maus klicken zum Umsehen)' : 'Draufsicht'); break;
    case 'l': if (P.battery > 0) { P.lamp = !P.lamp; AUDIO.S.empty(); } else msg('Batterie leer – finde Batterien.', 'warn'); break;
    case 'h': if (P.car) { AUDIO.S.horn(); noise(P.car.x, P.car.y, 3000); msg('HUUUP! Das hört jeder Zombie im Umkreis.'); } break;
    case 'q': { const ws = P.inv.filter(i => i && ITEMS[i.id].cat === 'weapon'); if (!ws.length) break; const idx = ws.indexOf(P.weapon); P.weapon = ws[(idx + 1) % ws.length]; msg(ITEMS[P.weapon.id].n); break; }
    case '1': case '2': case '3': case '4': case '5': case '6': case '7': case '8': case '9': case '0': { const it = P.inv[k === '0' ? 9 : +k - 1]; if (it) useItem(it); break; }
  }
}
cv.addEventListener('mousemove', e => { MOUSE.x = e.clientX; MOUSE.y = e.clientY;
  if (G.fp && G.mode === 'play' && !G.panel && (document.pointerLockElement === cv || MOUSE.down)) { const k = 0.0024 * (P.aiming ? 0.55 : 1); if (P.car) P.carLook = clamp(P.carLook + e.movementX * k, -1.7, 1.7); else P.a += e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k, -1.25, 1.25); } });
cv.addEventListener('mousedown', e => { AUDIO.init(); if (G.fp && G.mode === 'play' && !G.panel && document.pointerLockElement !== cv && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (err) { } } if (e.button === 0) MOUSE.down = true; if (e.button === 2) MOUSE.aim = true; });
addEventListener('mouseup', e => { if (e.button === 0) MOUSE.down = false; if (e.button === 2) MOUSE.aim = false; });
cv.addEventListener('wheel', e => { G.cam.targetZoom = clamp((G.cam.targetZoom || G.cam.zoom) * (e.deltaY > 0 ? 0.9 : 1.1), 0.55, 1.7); }, { passive: true });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- Update ----------
function update(dt) {
  G.time += dt * (24 * 60) / (24 * 60) * 1.0; // 1 echte Sekunde = 1 Spielminute
  if (G.time >= 1440) { G.time -= 1440; G.day++; msg('Tag ' + G.day + ' bricht an.'); CHR.log('Tag ' + G.day + ' beginnt. Noch am Leben.'); }
  updateCorpses(dt);
  radWarnT -= dt; fadeT = Math.max(0, fadeT - dt); G.hurtT = Math.max(0, (G.hurtT || 0) - dt);
  // Wetter
  SURV.update(dt); LIFE.update(dt);
  // Eingabe -> Bewegung
  let mx = 0, my = 0;
  if (KEY['w'] || KEY['arrowup']) my -= 1; if (KEY['s'] || KEY['arrowdown']) my += 1; if (KEY['a'] || KEY['arrowleft']) mx -= 1; if (KEY['d'] || KEY['arrowright']) mx += 1;
  if (TOUCH.on && (TOUCH.lx || TOUCH.ly)) { mx = TOUCH.lx; my = TOUCH.ly; }
  const panelOpen = !!G.panel;
  if (panelOpen) { mx = my = 0; }
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (G.sleeping) { G.sleeping.t += dt; if ((ml > 0.3 && G.sleeping.t > 0.5) || (G.sleeping.any ? G.scene !== G.sleeping.sc : G.sleeping.bed ? G.scene !== 'world' : (G.scene !== 'interior' || !G.I.safe)) || G.horde) wakeUp(); else if (typeof NET === 'undefined' || !NET.ws || NET.ws.readyState !== 1 || NET.count <= 1) { G.sleeping = null; sleep(); } else { mx = my = 0; } }
  if (G.fp && !P.car) { const f = -my, r = mx, ca = Math.cos(P.a), sa = Math.sin(P.a); mx = ca * f - sa * r; my = sa * f + ca * r; }
  if (P.car) {
    const c = P.car; if (c.heli) updateHeli(c, dt, { x: mx, y: my }); else updateCar(c, dt, { x: mx, y: my, hand: KEY[' '] }); if (!P.car) return; P.x = c.x; P.y = c.y; if (G.fp && TOUCH.on && !(TOUCH.isLooking && TOUCH.isLooking())) P.carLook *= Math.pow(0.35, dt);
  } else {
    if ((KEY['shift'] || TOUCH.stickSprint) && P.sneak && ml > 0.1) { P.sneak = false; document.querySelectorAll('[data-k="c"]').forEach(b => b.classList.remove('on')); }
    const sprint = (KEY['shift'] || TOUCH.sprint || TOUCH.stickSprint) && !hasBreak() && !P.aiming && !P.sneak && P.stam > 1 && ml > 0.1; P.sprinting = sprint;
    const spd = (sprint ? 175 : 105) * SURV.moveMul() * (P.hp < 25 ? 0.8 : 1) * (hasBreak() ? 0.62 : 1) * (G.sleeping ? 0 : 1) * (G.search ? 0 : 1) * (P.aiming ? 0.55 : 1) * (P.sneak ? 0.5 : 1) * (1 + perk('flink') * 0.04) * (P.armor && ITEMS[P.armor.id].slow ? 1 - ITEMS[P.armor.id].slow : 1) * (P.weapon && ITEMS[P.weapon.id].w && ITEMS[P.weapon.id].w.heavy ? 1 - ITEMS[P.weapon.id].w.heavy * 0.5 : 1) * CHR.spdK() * SYS.spdK();
    if (sprint) { P.stam -= dt * 18 * (1 - perk('ausdauer') * 0.12); noise(P.x, P.y, 260 * CHR.quietK()); } else P.stam = Math.min(100, P.stam + dt * (1 + perk('ausdauer') * 0.1) * (ml > 0.1 ? 9 : 16));
    if (P.pose) { if (ml > 0.3 || P.jz > 0) DET.stand(); else { mx = my = 0; } }
    if (P.carried) { mx = my = 0; }
    if (P.ride) SOC.rideMove(dt); else if (SYS.onTrain()) SYS.trainMove(dt); else if (P.fly && G.scene === 'world') { const fs = (KEY['shift'] || TOUCH.sprint) ? 3.2 : 1.8; P.x += mx * 175 * fs * dt; P.y += my * 175 * fs * dt; const up = (KEY[' '] || KEY['jump'] ? 1 : 0) - (KEY['c'] ? 1 : 0); P.bz = clamp((P.bz || 0) + up * 260 * dt, 0, 1400); }
    else if (G.scene === 'world') moveWorld(P, mx * spd * dt, my * spd * dt, 7, true);
    else { P.x += mx * spd * dt; P.y += my * spd * dt; const [qx, qy] = interiorSolid(G.I, P.x, P.y, 7); P.x += qx; P.y += qy; }
    P.moving = ml > 0.1 && !G.search; P.phase += ml * spd * dt * 0.16;
    if (P.moving && !P.sneak) { G.stepT -= dt * (sprint ? 1.6 : 1); if (G.stepT <= 0) { G.stepT = 0.38; AUDIO.S.step(); } }
  }
  BUILD.updatePlayer(dt); FLEET.update(dt); VEH.update(dt); XTR.update(dt); FAC.update(dt); DET.update(dt); CHR.update(dt); SYS.update(dt); SEC.update(dt); WILD.update(dt); QST.update(dt);
  if (G.build && !G.build.idle) { const pl = plotOf(P.x, P.y); if (G.scene !== 'world' || P.car || !pl || pl.id !== G.build.pid || !isMine(pl.id)) BUILD.exit(); else { const press = !panelOpen && (MOUSE.down || TOUCH.fire || TOUCH.fireTap); if (press && !G.build.held) BUILD.click(); G.build.held = press; } }
  if (P.jz > 0) { P.jv -= 1100 * dt; P.jz += P.jv * dt; if (P.jz <= 0) { P.jz = 0; P.jv = 0; AUDIO.S.step(); G.cam.shake = Math.max(G.cam.shake || 0, 1.5); } }
  // Zielen (rechte Maustaste / Touch-Knopf)
  { const d = P.weapon && ITEMS[P.weapon.id].w; P.aiming = !P.car && !panelOpen && !G.search && (MOUSE.aim || TOUCH.aim) && !!d && d.type === 'gun' && P.reloadT <= 0; }
  P.aimK = (P.aimK || 0) + ((P.aiming ? 1 : 0) - (P.aimK || 0)) * Math.min(1, dt * 12); P.sprintK = (P.sprintK || 0) + ((P.sprinting && !P.car ? 1 : 0) - (P.sprintK || 0)) * Math.min(1, dt * 8);
  const cam = G.cam;
  if (!P.car && G.fp) {
    if (TOUCH.on && (TOUCH.fire || TOUCH.fireTap)) { const t = autoAim(); if (t) { const d = angDiff(P.a, Math.atan2(t.y - P.y, t.x - P.x)); if (Math.abs(d) < 0.4) P.a += d * Math.min(1, dt * 12); } }
    const wantFire = !panelOpen && !(G.build && !G.build.idle) && (MOUSE.down || TOUCH.fire || TOUCH.fireTap);
    if (wantFire) { const d = P.weapon && ITEMS[P.weapon.id].w; if (!d || d.auto || d.type === 'melee' || !P.triggerHeld) fire(); P.triggerHeld = !TOUCH.fireTap || TOUCH.fire; } else P.triggerHeld = false;
    TOUCH.fireTap = false;
  } else if (!P.car) {
    if (TOUCH.on) { if (TOUCH.rActive && Math.hypot(TOUCH.rx, TOUCH.ry) > 0.2) P.a = Math.atan2(TOUCH.ry, TOUCH.rx); else if (TOUCH.fire || TOUCH.fireTap) { const t = autoAim(); if (t) P.a = Math.atan2(t.y - P.y, t.x - P.x); else if (ml > 0.1) P.a = Math.atan2(my, mx); } else if (ml > 0.1) P.a += angDiff(P.a, Math.atan2(my, mx)) * Math.min(1, dt * 10); }
    else { const mw = R3.mouseWorld(MOUSE.x, MOUSE.y); if (mw) { MOUSE.wx = mw.x; MOUSE.wy = mw.y; P.a = Math.atan2(MOUSE.wy - P.y, MOUSE.wx - P.x); } }
    const wantFire = !panelOpen && !(G.build && !G.build.idle) && (MOUSE.down || TOUCH.fire || TOUCH.fireTap);
    if (wantFire) { const d = P.weapon && ITEMS[P.weapon.id].w; if (!d || d.auto || d.type === 'melee' || !P.triggerHeld) fire(); P.triggerHeld = !TOUCH.fireTap || TOUCH.fire; } else P.triggerHeld = false;
    TOUCH.fireTap = false;
  }
  P.fireT -= dt; P.swingT = Math.max(0, P.swingT - dt); P.kick = Math.max(0, P.kick - dt * 30); P.flash = Math.max(0, P.flash - dt);
  if (P.reloadT > 0) { P.reloadT -= dt; if (P.reloadT <= 0) { P.reloadT = 0; P.reloadDone && P.reloadDone(); P.reloadDone = null; } }
  // Durchsuchen (E halten)
  if (eHold && !G.search && KEY['e'] && eHold.dur > 0 && performance.now() - eHold.time > 200) startSearch(eHold);
  if (G.search) { if (!KEY['e']) G.search = null; else { G.search.t += dt; if (G.search.pry) { G.search.nT = (G.search.nT || 0) - dt; if (G.search.nT <= 0) { G.search.nT = 0.7; AUDIO.S.hit(); noise(P.x, P.y, 650); } } if (G.search.t >= G.search.dur) { eHold = null; finishSearch(); } } }
  // Überleben
  const sMul = (KEY['shift'] || TOUCH.sprint) ? 1.5 : 1;
  P.food = Math.max(0, P.food - dt * 0.055 * sMul); P.water = 100;
  if (P.food <= 0) P.hp -= dt * 0.5;
  updateWounds(dt); updateHalluc(dt); if (P.bleed) P.hp -= dt * 0.55 * P.bleed;
  if (P.rad > 40) P.hp -= dt * (P.rad - 40) / 60;
  if (P.food > 55 && !P.bleed && P.rad < 40 && !(P.infect > 30)) P.hp = Math.min(100, P.hp + dt * 0.18);
  if (P.lamp) { P.battery -= dt * 0.25; if (P.battery <= 0) { P.battery = 0; P.lamp = false; msg('Taschenlampe leer.', 'warn'); } }
  // Strahlung nahe der Sperrzone
  if (G.scene === 'world') { const ed = inYellow(P.x, P.y) ? polyEdgeDist(P.x, P.y, GEO.yellow) : 0; if (ed < 600) { P.rad = Math.min(100, P.rad + dt * (600 - ed) / 600 * 1.6 * radK()); if (R() < dt * (8 - ed / 80)) AUDIO.S.geiger(1); } G.radNear = ed; }
  if (G.god && NET.admin) { P.hp = 100; P.wounds = []; P.infect = 0; P.bleed = 0; P.rad = 0; P.food = Math.max(P.food, 60); P.stam = 100; }
  if (P.hp <= 0) { die(); return; }
  // Welt
  if (G.scene === 'world') { spawnZombies(dt); updateEnemyBase(dt); updateEnemyBunkers(dt); updateZombies(G.zombies, dt, false); for (const c of WORLD.cars) if (c !== P.car && (Math.abs(c.vx) > 1 || Math.abs(c.vy) > 1)) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.pow(0.05, dt); c.vy *= Math.pow(0.05, dt); } }
  else updateZombies(G.I.zombies, dt, true);
  ZB.update(dt);
  updatePending(dt);
  // Partikel
  for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; const fr = p.t === 'shell' ? 0.02 : p.t === 'smoke' || p.t === 'dust' ? 0.3 : 0.05; p.vx *= Math.pow(fr, dt); p.vy *= Math.pow(fr, dt); if (p.t === 'shell') p.rot += dt * 10 * Math.hypot(p.vx, p.vy) / 50; if (p.t === 'blood' && p.life <= 0 && R() < 0.5) addDecal(p.x, p.y, 'drop', p.col, p.r * 1.8); }
  G.parts = G.parts.filter(p => p.life > 0); if (G.parts.length > 600) G.parts.splice(0, G.parts.length - 600);
  updateRockets(dt); updateHorde(dt); updateNpcs(dt);
  for (const t of G.tracers) t.life -= dt; G.tracers = G.tracers.filter(t => t.life > 0);
  if (G.noiseRing) { G.noiseRing.t -= dt; if (G.noiseRing.t <= 0) G.noiseRing = null; }
  // Feuertonnen-Funken
  if (G.scene === 'world') for (const p of WORLD.propHash.query(P.x - 1500, P.y - 1200, P.x + 1500, P.y + 1200)) if (p.t === 'fire' && R() < dt * 12) G.parts.push({ t: 'ember', x: p.x + R.range(-5, 5), y: p.y + R.range(-5, 5), vx: R.range(-10, 10), vy: R.range(-40, -15), life: R.range(0.4, 1.2) });
  // Kamera
  cam.targetZoom = cam.targetZoom || cam.zoom; const tz = (G.scene === 'interior' ? 1 : (P.car ? Math.min(0.72, cam.targetZoom) : cam.targetZoom)) * Math.min(1.15, Math.max(0.8, Math.min(VW, VH) / 760));
  cam.zoom += (tz - cam.zoom) * Math.min(1, dt * 3);
  const look = P.car ? 0.45 : 0; const lx = P.car ? P.car.vx * look : (TOUCH.on ? 0 : clamp((MOUSE.x - VW / 2) * 0.25, -200, 200) / cam.zoom), ly = P.car ? P.car.vy * look : (TOUCH.on ? 0 : clamp((MOUSE.y - VH / 2) * 0.3, -160, 160) / cam.zoom);
  cam.x += (P.x + lx - cam.x) * Math.min(1, dt * 6); cam.y += (P.y + ly - cam.y) * Math.min(1, dt * 6);
  if (G.fp) { cam.x = P.x; cam.y = P.y; }
  cam.shake = Math.max(0, cam.shake - dt * 18);
  if (G.hurtFrom) { G.hurtFrom.t -= dt; if (G.hurtFrom.t <= 0) G.hurtFrom = null; }
  G.autosave -= dt; if (G.autosave <= 0) { G.autosave = 60; save(true); }
}

// ---------- Render: 3D-Szene + 2D-Overlay ----------
function render() { BUILD.frame(); R3.render(); overlay(); }
function overlay() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, VW, VH);
  const t = performance.now() / 1000;
  // Lebensbalken angeschlagener Zombies
  const zl = G.scene === 'world' ? G.zombies : G.I.zombies;
  for (const z of zl) { if (!z.alive || z.hp >= z.maxhp) continue; const s = R3.toScreen(z.x, z.y, 70 * z.T.scale); if (!s) continue; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(s[0] - 16, s[1], 32, 4); ctx.fillStyle = '#c0392b'; ctx.fillRect(s[0] - 16, s[1], 32 * z.hp / z.maxhp, 4); }
  if (G.scene === 'interior' && G.I.safe) { const s = R3.toScreen(7 * T, 1.6 * T, 78); if (s) { ctx.font = '600 13px Oswald, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText('Kalle (Händler)', s[0], s[1]); ctx.fillStyle = '#e8c21a'; ctx.fillText('Kalle (Händler)', s[0], s[1]); } const s2 = R3.toScreen(12 * T, 1.6 * T, 78); if (s2) { const nt = 'Jana (Aufträge)' + ((G.missions || []).length ? '' : ' ❗'); ctx.strokeText(nt, s2[0], s2[1]); ctx.fillStyle = '#e8c21a'; ctx.fillText(nt, s2[0], s2[1]); } }
  if (typeof NET !== 'undefined' && G.scene === 'world') { ctx.textAlign = 'center'; ctx.font = '600 13px Oswald, sans-serif'; ctx.lineWidth = 3; for (const r of NET.players.values()) { if (r.in || r.x === undefined) continue; const dd = dist(r.x, r.y, P.x, P.y); if (dd > 2400) continue; const s = R3.toScreen(r.x, r.y, r.car >= 0 ? 95 : 76); if (!s) continue; const mate = r.gid && r.gid === NET.gid; const lbl = (r.gt ? '[' + r.gt + '] ' : '') + r.name + (r.car >= 0 ? ' 🚗︎' : r.rd ? ' (fährt mit)' : '') + (r.ge && CHR.GEMO[r.ge] ? ' ' + CHR.GEMO[r.ge] : '') + (CHR.carriedBy(r.id) ? ' 🤕' : ''); ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(lbl, s[0], s[1]); ctx.fillStyle = mate ? '#8cff8c' : '#7fd7ff'; ctx.fillText(lbl, s[0], s[1]); if (r.hp < 100) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(s[0] - 16, s[1] + 4, 32, 4); ctx.fillStyle = '#4ac04a'; ctx.fillRect(s[0] - 16, s[1] + 4, 32 * r.hp / 100, 4); } } }
  if (G.scene === 'world') for (const n of WORLD.npcs || []) { if (n.hidden || dist2(n.x, n.y, P.x, P.y) > 900 * 900) continue; const s = R3.toScreen(n.x, n.y, 66); if (!s || s[0] < 0 || s[0] > VW || s[1] < 0 || s[1] > VH) continue; ctx.font = '600 13px Oswald, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; const tx = n.mode === 'free' ? n.name + ' (anheuerbar)' : n.name + ' ★ ' + Math.round(n.hp) + '%'; ctx.strokeText(tx, s[0], s[1]); ctx.fillStyle = n.mode === 'free' ? '#e8c21a' : '#7cd67c'; ctx.fillText(tx, s[0], s[1]); }
  if (G.scene === 'world') for (const n of WILD.walkers()) { if (n.role === 'guard' || dist2(n.x, n.y, P.x, P.y) > (n.res ? 130 * 130 : 900 * 900)) continue; const s = R3.toScreen(n.x, n.y, 66); if (!s || s[0] < 0 || s[0] > VW || s[1] < 0 || s[1] > VH) continue; ctx.font = '600 13px Oswald, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; const tx = n.role === 'trader' ? '$ Reisender Händler ' + n.name : n.qlbl ? n.qlbl : '⚠ ' + n.name + ' (eingekesselt)'; ctx.strokeText(tx, s[0], s[1]); ctx.fillStyle = n.role === 'trader' ? '#ffd54f' : '#4fc3f7'; ctx.fillText(tx, s[0], s[1]); }
  { const c = WORLD.ownCar; if (G.scene === 'world' && c && c !== P.car && dist2(c.x, c.y, P.x, P.y) < 1100 * 1100) { const s = R3.toScreen(c.x, c.y, 80); if (s && s[0] > 0 && s[0] < VW && s[1] > 0 && s[1] < VH) { ctx.font = '600 13px Oswald, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; const tx = 'Dein Auto' + (c.tLvl ? ' ★' + c.tLvl : ''); ctx.strokeText(tx, s[0], s[1]); ctx.fillStyle = '#e8c21a'; ctx.fillText(tx, s[0], s[1]); } } }
  { const tg = G.scene === 'world' && !G.panel ? MIS.target() : null; if (tg) { const s = R3.toScreen(tg.x, tg.y, 60); const dd = Math.round(dist(P.x, P.y, tg.x, tg.y) * 0.032); if (s && s[0] > 0 && s[0] < VW && s[1] > 0 && s[1] < VH) { const bob = Math.sin(t * 3) * 3; ctx.fillStyle = '#e8c21a'; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s[0], s[1] + bob); ctx.lineTo(s[0] - 9, s[1] - 14 + bob); ctx.lineTo(s[0] + 9, s[1] - 14 + bob); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.font = '600 13px Oswald, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeText(dd + ' m', s[0], s[1] - 20 + bob); ctx.fillText(dd + ' m', s[0], s[1] - 20 + bob); } } }
  if (G.fp && !P.car && !G.panel) { const d = P.weapon ? ITEMS[P.weapon.id].w : null; const cx = VW / 2, cy = VH / 2; const gap = d && d.type === 'gun' ? 4 + (d.spread * 160 * (P.moving ? 1.5 : 1) + P.kick * 2) * (1 - 0.7 * (P.aimK || 0)) : 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3; ctx.beginPath();
    if (d && d.type === 'gun') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(cx + dx * gap, cy + dy * gap); ctx.lineTo(cx + dx * (gap + 8), cy + dy * (gap + 8)); } else { ctx.arc(cx, cy, 9, 0, TAU); }
    ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 1, cy - 1, 2, 2); ctx.shadowBlur = 0; }
  if (G.fp && G.hurtFrom) { const yaw = P.car ? P.car.a + P.carLook : P.a; const rel = angDiff(yaw, G.hurtFrom.a); const ang = rel - Math.PI / 2; const r = Math.min(VW, VH) * 0.32; const x = VW / 2 + Math.cos(ang) * r, y = VH / 2 + Math.sin(ang) * r; ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = `rgba(200,20,10,${Math.min(0.8, G.hurtFrom.t)})`; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-6, -26); ctx.lineTo(-2, 0); ctx.lineTo(-6, 26); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // Regen
  if (G.weather.rain > 0.05 && G.scene === 'world') { ctx.strokeStyle = 'rgba(180,190,200,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); const n = G.weather.rain * 260; for (let i = 0; i < n; i++) { const x = (hash2(i, 1) * VW + t * 60 + i * 7) % VW, y = (hash2(i, 2) * VH + t * 900 * (0.8 + hash2(i, 3) * 0.4)) % VH; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 14); } ctx.stroke(); }
  SURV.drawWeather(ctx, t);
  // Strahlungs-Dunst
  if (G.scene === 'world' && G.radNear < 1000) { const a = (1 - G.radNear / 1000) * 0.35; const gr = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.25, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); gr.addColorStop(0, 'rgba(120,180,20,0)'); gr.addColorStop(1, `rgba(120,180,20,${a + Math.sin(t * 4) * 0.04})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH); }
  if (P.rad > 50) { ctx.fillStyle = `rgba(100,160,20,${(P.rad - 50) / 300})`; ctx.fillRect(0, 0, VW, VH); }
  const hv = (1 - P.hp / 100) * 0.6 + (G.hurtT || 0); if (hv > 0.05) { const gr = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.3, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, `rgba(120,0,0,${clamp(hv, 0, 0.7)})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH); }
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.45, VW / 2, VH / 2, Math.max(VW, VH) * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.42)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  // Halluzinationen: wabernde Farben, pulsierende Ränder
  if (G.halluc) { const k = 0.5 + 0.5 * Math.sin(t * 0.9); ctx.save(); ctx.globalCompositeOperation = 'overlay'; for (let i = 0; i < 3; i++) { const x = VW * (0.5 + 0.4 * Math.sin(t * (0.3 + i * 0.17) + i * 2)), y = VH * (0.5 + 0.4 * Math.cos(t * (0.23 + i * 0.13) + i)); const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(VW, VH) * 0.5); g.addColorStop(0, `hsla(${(t * 40 + i * 120) % 360},90%,55%,${0.22 + k * 0.12})`); g.addColorStop(1, 'hsla(0,0%,50%,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); } ctx.restore();
    const vh = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * (0.28 + k * 0.08), VW / 2, VH / 2, Math.max(VW, VH) * 0.7); vh.addColorStop(0, 'rgba(20,0,30,0)'); vh.addColorStop(1, `rgba(20,0,30,${0.45 + k * 0.2})`); ctx.fillStyle = vh; ctx.fillRect(0, 0, VW, VH);
    if (Math.sin(t * 3.1) > 0.97) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VW, VH); } }
  else if (awakeDays() >= 4) { const k = 0.5 + 0.5 * Math.sin(t * 0.7); if (k > 0.85) { ctx.fillStyle = `rgba(0,0,0,${(k - 0.85) * 3})`; ctx.fillRect(0, 0, VW, VH); } }
  if (P.infect > 50) { ctx.fillStyle = `rgba(160,140,40,${(P.infect - 50) / 400})`; ctx.fillRect(0, 0, VW, VH); }
  if (G.sleeping) { ctx.fillStyle = 'rgba(0,0,8,0.82)'; ctx.fillRect(0, 0, VW, VH); ctx.fillStyle = '#e8e4d0'; ctx.textAlign = 'center'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('Zzz … Du schläfst', VW / 2, VH / 2 - 30); const v = G.sleepVote || { n: 1, total: (NET.count || 2) }; const need = Math.floor(v.total / 2) + 1; ctx.font = '17px sans-serif'; ctx.fillText(`${v.n} von ${v.total} Spielern schlafen – ${need} nötig, damit die Nacht übersprungen wird`, VW / 2, VH / 2 + 8); ctx.fillStyle = '#9a968a'; ctx.font = '14px sans-serif'; ctx.fillText('Bewegen oder eine Taste drücken = aufstehen', VW / 2, VH / 2 + 36); ctx.textAlign = 'left'; }
  if (fadeT > 0) { ctx.fillStyle = `rgba(0,0,0,${fadeT / 0.4})`; ctx.fillRect(0, 0, VW, VH); }
}

// ---------- Speichern ----------
function save(silent) {
  if (G.mode !== 'play') return;
  try {
    const ser = it => it && !it.horde ? { id: it.id, q: it.q, ammo: it.ammo, fuel: it.fuel, tr: it.tr, lg: it.lg, dr: it.dr ? +it.dr.toFixed(3) : undefined, jam: it.jam || undefined } : null;
    const ints = {}; for (const [id, I] of INTERIORS) ints[id] = { f: I.furn.map(f => [f.searched ? 1 : 0, f.loot ? f.loot.map(ser) : null]), it: I.items.map(g => [g.x | 0, g.y | 0, ser(g.item)]), z: I.zombies.filter(z => z.alive).map(z => [z.x | 0, z.y | 0, z.type, z.hp | 0]) };
    const data = { v: 1, time: G.time, day: G.day, stats: G.stats, missions: G.missions || [], offers: G.offers || [], tj: !!G.talkedJana, storage: (G.storage || []).map(ser), tune: tune(), spawnSafe: G.spawnSafe || 0, sleepDay: G.sleepDay || G.day, perks: G.perks || {}, mats: G.mats || {}, god: !!G.god, npcs: (WORLD.npcs || []).filter(n => n.mode !== 'free').map(n => [n.id, n.mode, n.hp | 0, n.w]), heli: WORLD.heli ? [WORLD.heli.x | 0, WORLD.heli.y | 0, +WORLD.heli.a.toFixed(3), +WORLD.heli.fuel.toFixed(1), WORLD.heli.hp | 0, WORLD.heli.rockets, WORLD.heli.dead ? 1 : 0, G.heliOwned ? 1 : 0] : null, heliHome: G.heliHome || 'bunker', eb: [G.ebDay || 0, G.ebKilled || 0], mTrack: G.mTrack || 0, P: { x: P.x, y: P.y, hp: P.hp, food: P.food, water: P.water, stam: P.stam, rad: P.rad, bleed: P.bleed, wounds: (P.wounds || []).map(w => [w.k, w.t | 0, w.b ? 1 : 0]), infect: +(P.infect || 0).toFixed(1), caps: P.caps, battery: P.battery, inv: P.inv.map(ser), backpack: ser(P.backpack), armor: ser(P.armor), weapon: P.inv.indexOf(P.weapon), scene: G.scene, bid: G.I ? G.I.b.id : null, wp: G.worldPos },
      surv: SURV.save(), wild: WILD.save(), farm: FARM.save(), life: LIFE.save(), qst: QST.save(), w2: W2.save(), veh: VEH.save(), xtr: XTR.save(), fac: FAC.save(), det: DET.save(), chr: CHR.save(), sys: SYS.save(), sec: SEC.save(), fleet: (FLEET.store(), fleet()), mainCar: G.mainCar || 0, spots: G.spots || {},
      cars: WORLD.cars.filter(c => !c.spotCar && !c.evCar && !c.xCar).map(c => [c.x | 0, c.y | 0, +c.a.toFixed(3), +c.fuel.toFixed(2), c.hp | 0, c.searched ? 1 : 0, c.loot.map(ser)]),
      corpses: WORLD.corpses.map(c => [c.x | 0, c.y | 0, +c.a.toFixed(2), c.kind, c.searched ? 1 : 0, c.loot.map(ser), c.zt || 0, c.seed || 0, c.rot === undefined ? -1 : Math.round(c.rot)]),
      items: WORLD.items.map(g => [g.x | 0, g.y | 0, ser(g.item)]), ints };
    localStorage.setItem('fallout-empire-3d', JSON.stringify(data)); if (!silent) msg('Spiel gespeichert.', 'good');
  } catch (e) { if (!silent) msg('Speichern nicht möglich.', 'warn'); }
}
function load() {
  G.horde = null; G.hordePend = null;
  let data; try { data = JSON.parse(localStorage.getItem('fallout-empire-3d')); } catch (e) { return false; } if (!data) return false;
  const de = o => o ? Object.assign({ id: o.id, q: o.q }, o.ammo !== undefined ? { ammo: o.ammo } : {}, o.fuel !== undefined ? { fuel: o.fuel } : {}, XTR.ex(o), o.dr > 0 ? { dr: Math.min(1, +o.dr) } : {}, o.jam ? { jam: 1 } : {}) : null;
  G.time = data.time; G.day = data.day; G.stats = data.stats || G.stats; G.missions = data.missions || null; G.offers = data.offers || null; G.talkedJana = !!data.tj; G.storage = (data.storage || []).map(de); G.tune = data.tune || null; G.spawnSafe = data.spawnSafe || 0; G.perks = data.perks || {}; G.mats = data.mats || {}; G.god = !!data.god; WILD.load(data.wild); FARM.load(data.farm); LIFE.load(data.life); QST.load(data.qst); W2.load(data.w2); XTR.load(data.xtr); FAC.load(data.fac); DET.load(data.det); npcReset(); for (const [id, mode, hp, w] of data.npcs || []) { const n = WORLD.npcs.find(o => o.id === id); if (!n) continue; n.mode = mode; if (w && ITEMS[w] && ITEMS[w].w) n.w = w; n.hp = hp || 100; if (mode === 'bunker' || mode === 'base') { const [x, y] = npcHomeSpot(n); n.x = x; n.y = y; } else n.hidden = true; } G.heliOwned = false; if (data.heli && WORLD.heli) { const h = WORLD.heli; [h.x, h.y, h.a, h.fuel, h.hp, h.rockets] = data.heli; h.dead = !!data.heli[6]; G.heliOwned = !!data.heli[7]; G.heliHome = data.heliHome || 'bunker'; h.alt = 0; h.vz = 0; h.spd = 0; h.rot = 0; } [G.ebDay, G.ebKilled] = data.eb || [0, 0]; G.ebUp = false; G.mTrack = data.mTrack || 0;
  const p = data.P; Object.assign(P, { x: p.x, y: p.y, hp: p.hp, food: p.food, water: p.water, stam: p.stam, rad: p.rad, bleed: 0, caps: p.caps, battery: p.battery }); P.wounds = (p.wounds || []).filter(w => WOUNDS[w[0]]).map(w => ({ k: w[0], t: w[1], b: !!w[2] })); if (!p.wounds && p.bleed) P.wounds.push({ k: 'kratz', t: 0, b: false }); P.infect = p.infect || 0; G.sleepDay = data.sleepDay || G.day; G.sleeping = null;
  P.inv = p.inv.map(de); P.backpack = de(p.backpack); P.armor = de(p.armor); P.weapon = p.weapon >= 0 ? P.inv[p.weapon] : null;
  if (P.backpack) P.look.backpack = { turnbeutel: '#1565c0', schulrucksack: '#7b1fa2', wanderrucksack: '#2e7d32', militaerrucksack: '#556b2f' }[P.backpack.id]; if (P.armor) { P.look.vest = ITEMS[P.armor.id].col || '#263238'; P.look.helmet = !!ITEMS[P.armor.id].helmet; }
  CHR.load(data.chr);
  FLEET.clearSpots(true);
  WORLD.cars = WORLD.cars.filter(c => !c.evCar && !c.xCar); VEH.boats = []; VEH.load(data.veh); { const WC = WORLD.cars.filter(c => !c.spotCar && !c.xCar);
  if (data.cars && data.cars.length === WC.length) data.cars.forEach((c, i) => { const o = WC[i]; [o.x, o.y, o.a, o.fuel, o.hp] = c; o.searched = !!c[5]; o.loot = c[6].map(de); }); }
  WORLD.corpses = data.corpses.map(c => ({ x: c[0], y: c[1], a: c[2], kind: c[3], searched: !!c[4], loot: c[5].map(de), zt: c[6] || undefined, seed: c[7], rot: c[8] > 0 ? c[8] : (c[8] === undefined && c[3] === 'zombie') ? R.range(20, CORPSE_LIFE) : undefined, look: c[3] === 'zombie' ? mkZombie(0, 0, c[6] || 'walker', RNG(c[7] || c[0])).look : lookFor(c[3], RNG(c[7] || c[0])) }));
  WORLD.chash = new SpatialHash(256); for (const c of WORLD.corpses) WORLD.chash.insert(c, c.x, c.y, c.x, c.y);
  WORLD.items = data.items.map(g => ({ x: g[0], y: g[1], a: R.range(0, TAU), item: de(g[2]) })); WORLD.ihash = new SpatialHash(256); for (const g of WORLD.items) WORLD.ihash.insert(g, g.x, g.y, g.x, g.y);
  const bById = new Map(WORLD.buildings.map(b => [b.id, b])); for (const id in data.ints) { const b = bById.get(+id) || SEC.bld(+id); if (!b) continue; const I = genInterior(b); const s = data.ints[id]; s.f.forEach((f, i) => { if (I.furn[i]) { I.furn[i].searched = !!f[0]; I.furn[i].loot = f[1] ? f[1].map(de) : null; } }); I.items = s.it.map(g => ({ x: g[0], y: g[1], a: 0, item: de(g[2]) })); I.zombies = s.z.map(z => { const zz = mkZombie(z[0], z[1], z[2]); zz.hp = z[3]; return zz; }); }
  if (p.scene === 'interior' && p.bid !== null) { const b = WORLD.buildings.find(o => o.id === p.bid) || WORLD.buildings[p.bid]; G.scene = 'interior'; G.I = genInterior(b); G.worldPos = p.wp; } else G.scene = 'world';
  { const bI = INTERIORS.get(WORLD.bunker.id); if (bI) for (const f of bI.furn) if (f.type === 'stash' && f.loot && f.loot.length) { G.storage.push(...f.loot); f.loot = []; } } // alte Vorratskiste ins Lager übernehmen
  SURV.load(data.surv); G.fleet = data.fleet || null; G.mainCar = data.mainCar || 0; G.spots = data.spots || {}; { const oc = WORLD.ownCar, rec = fleet()[G.mainCar]; if (rec && CARDIMS[rec.m] && oc.model !== rec.m) { oc.model = rec.m; oc.w = CARDIMS[rec.m][0]; oc.h = CARDIMS[rec.m][1]; oc.meshDirty = true; } if (rec) oc.color = rec.col; }
  applyTune(); if (G.scene === 'interior' || dist(P.x, P.y, WORLD.ownCar.x, WORLD.ownCar.y) > 300) parkOwnCar();
  if (G.heliOwned && WORLD.heli && G.heliHome !== 'base') parkHeli(true);
  if (BUILD.loaded) setTimeout(() => FLEET.afterPlots(), 0);
  SYS.load(data.sys); SEC.load(data.sec);
  while (P.inv.length < cap()) P.inv.push(null);
  return true;
}
function hasSave() { try { return !!localStorage.getItem('fallout-empire-3d'); } catch (e) { return false; } }

// ---------- Start ----------
function newGame() {
  G.horde = null; G.hordePend = null; G.hordeNight = undefined; P.cloth = {}; P.wounds = []; P.infect = 0; P.bleed = 0; G.sleepDay = G.day; G.sleeping = null; G.halluc = false;
  try { localStorage.removeItem('fallout-empire-3d'); } catch (e) { }
  const b = WORLD.bunker; const I = genInterior(b); G.scene = 'interior'; G.I = I; P.x = 9 * T; P.y = 8 * T;
  P.inv = []; for (let i = 0; i < cap(); i++) P.inv.push(null);
  invAdd(mkItem('brechstange')); const g = mkItem('glock'); g.ammo = 12; invAdd(g); invAdd(mkItem('9mm', 14)); invAdd(mkItem('wasser', 2)); invAdd(mkItem('suppe', 1)); invAdd(mkItem('verband', 2));
  G.missions = []; G.offers = null; G.talkedJana = false; G.rankI = undefined; G.storage = []; G.tune = null; G.perks = {}; G.mats = {}; G.build = null; P.tower = null; P.bz = 0; npcReset(); G.spawnSafe = 0; G.heliOwned = false; G.heliHome = 'bunker'; FLEET.reset(); SURV.reset(); WILD.reset(); EV.reset(); FARM.reset(); LIFE.load(null); QST.reset(); W2.reset(); VEH.reset(); XTR.reset(); DET.reset(); CHR.newGame(); SYS.reset(); SEC.reset(); FAC.reset(); if (WORLD.heliBase) WORLD.heli = mkHeli(WORLD.heliBase); G.rockets = []; G.ebKilled = 0; G.ebDay = 0; G.ebUp = false; G.zombies = []; applyTune(); G.mTrack = 0; MIS.ensure();
  P.weapon = P.inv[0]; msg('Du bist im Bunker Volkardey. Kalle handelt, Jana am Funkgerät hat Aufträge für dich.', 'good');
}
let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  if (G.mode === 'play') { update(dt); if (typeof NET !== 'undefined') NET.update(dt); MIS.update(); render(); UI.hud(); } else if (G.mode === 'dead') render();
  requestAnimationFrame(loop);
}
