// ===== Überleben: Tag/Nacht, Licht & Lärm, Wetter, Strom, Köder, Horden-Wanderung, Gebiete =====
'use strict';
const SURV = { lures: [], hint: {} };
const isNight = () => darkness() > 0.55;
function hintOnce(k, t, cls = 'warn') { if (SURV.hint[k]) return; SURV.hint[k] = 1; msg(t, cls); }

// ---------- Gebiete (Biome) ----------
const VILLAGES = ['Homberg', 'Lichtenbroich', 'Rath', 'Unterrath', 'Tiefenbroich Nord', 'Eckamp'];
SURV.biome = (x, y) => {
  if (WORLD.ebase && dist2(x, y, WORLD.ebase.x, WORLD.ebase.y) < 1300 * 1300) return { k: 'mil', n: 'Militärgebiet' };
  for (const b of WORLD.buildings) if (b.kind === 'military' && dist2(x, y, b.x, b.y) < 900 * 900) return { k: 'mil', n: 'Militärgebiet' };
  const z = inZone(x, y);
  if (z) { if (z.k === 'ind') return { k: 'ind', n: 'Industriegebiet' }; if (z.n === 'Ratingen Mitte') return { k: 'city', n: 'Großstadt' }; if (VILLAGES.includes(z.n)) return { k: 'dorf', n: 'Dorf' }; return { k: 'town', n: 'Stadt' }; }
  if (inForest(x, y)) return { k: 'wald', n: 'Wald' };
  return { k: 'land', n: 'Land' };
};
// Zombie-Dichte je Gebiet
SURV.density = (x, y) => { const b = SURV.biome(x, y); return { city: 2.4, town: 1, dorf: 0.7, ind: 0.85, mil: 0.9, wald: 0.25, land: 0.4 }[b.k]; };
// Beute-Schwerpunkt je Gebiet (wird beim ersten Betreten eines Gebäudes einmalig ergänzt)
SURV.biomeLoot = (I) => {
  const b = I.b; if (!b || b.kind === 'bunker' || b.kind === 'ebunker') return; const bi = SURV.biome(b.x, b.y);
  const tab = { city: 'biome_city', dorf: 'biome_dorf', ind: 'biome_ind', mil: 'military' }[bi.k]; if (!tab) return; const rng = RNG(b.seed + 99);
  const ch = bi.k === 'city' ? 0.55 : 0.4; for (const f of I.furn) if (f.loot && rng() < ch) f.loot.push(...rollLoot(tab, rng, bi.k === 'city' ? rng.int(1, 2) : 1));
};
// Nachts: bessere Beute an bestimmten Orten
const NIGHT_LOOT = ['military', 'police', 'hospital', 'ebunker', 'labor', 'versteck', 'electronics', 'hardware', 'gas'];
SURV.nightBonus = (s) => {
  if (G.scene !== 'interior' || !isNight() || !s.target || !s.target.loot || s.door) return;
  const kind = G.I && G.I.b && G.I.b.kind; if (!NIGHT_LOOT.includes(kind)) return;
  const tab = s.target.table || (FURN[s.target.type] && FURN[s.target.type].loot) || 'tools'; const extra = rollLoot(tab, R, R.int(1, 2)); if (!extra.length) return;
  s.target.loot.push(...extra); hintOnce('nl' + G.day, '🌙 Nachts ist hier mehr zu holen – du findest Extra-Beute!', 'good');
};

// ---------- Licht & Lärm locken Zombies ----------
let lightT = 0, shotT = 0;
// Basen (Grundstücke mit Besitzer): dort spawnen keine Zombies
SURV.inBase = (x, y, pad = 250) => { if (!WORLD.plots || typeof BUILD === 'undefined') return false; for (const pl of WORLD.plots) { if (!BUILD.plots[pl.id]) continue; const r = pl.r + pad; if (Math.abs(x - pl.x) < r && Math.abs(y - pl.y) < r && dist2(x, y, pl.x, pl.y) < r * r) return true; } return false; };
SURV.shotCall = (noiseR) => { // laute Schüsse locken Zombies aus großer Entfernung
  if (G.scene !== 'world' || noiseR < 600) return; shotT -= 1; if (shotT > 0) return; shotT = isNight() ? 3 : 5;
  const n = noiseR > 1300 ? 2 : 1; for (let i = 0; i < n; i++) { const a = R.range(0, TAU), d = R.range(1700, 2300); const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (!inYellow(x, y) || inWater(x, y) || SURV.inBase(x, y) || WORLD.safes.some(s => dist(x, y, s.x, s.y) < s.r + 300) || WORLD.bhash.query(x - 50, y - 50, x + 50, y + 50).some(b => pointInOBB(x, y, b, 10))) continue;
    const z = mkZombie(x, y, R() < 0.3 ? 'runner' : 'walker'); z.state = 'investigate'; z.tx = P.x + R.range(-80, 80); z.ty = P.y + R.range(-80, 80); z.inv = 30; G.zombies.push(z); }
  hintOnce('shot', 'Schüsse hört man weit – Zombies aus der Umgebung kommen her!');
};
function attract(x, y, r, cond) { for (const z of G.zombies) { if (!z.alive || z.T.human || z.T.animal || z.state === 'chase' || z.horde) continue; if (dist2(z.x, z.y, x, y) > r * r || (cond && !cond(z))) continue; z.state = 'investigate'; z.tx = x + R.range(-70, 70); z.ty = y + R.range(-70, 70); z.inv = 12; } }

// ---------- Köder / Ablenkungen ----------
SURV.addLure = (x, y, t, r, kind) => { SURV.lures.push({ x, y, t, r, kind, bang: 0 }); };
SURV.lureFor = (z) => { let best = null, bd = 1e18; for (const l of SURV.lures) { const d = dist2(z.x, z.y, l.x, l.y); if (d < l.r * l.r && d < bd) { bd = d; best = l; } } return best; };
SURV.throwLure = (it) => {
  if (G.scene !== 'world') { msg('Den Böller kannst du nur draußen werfen.', 'warn'); return; }
  const a = P.a, d = 260; const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; SURV.addLure(x, y, 14, 1600, 'boeller');
  it.q--; if (it.q <= 0) invRemove(it); AUDIO.S.swing(); msg('Böller geworfen – Zombies und Horden laufen zum Knall!', 'good');
};
function updateLures(dt) {
  for (const l of SURV.lures) { l.t -= dt; l.bang -= dt; if (l.bang <= 0 && G.scene === 'world') { l.bang = l.kind === 'sirene' ? 1.2 : R.range(0.5, 1.2); if (dist2(l.x, l.y, P.x, P.y) < 2600 * 2600) { if (l.kind === 'sirene') AUDIO.S.horn ? AUDIO.S.horn() : AUDIO.S.empty(); else AUDIO.S.shot('glock'); G.parts.push({ t: 'smoke', x: l.x, y: l.y, vx: 0, vy: 0, life: 0.7, r: 9 }); } noise(l.x, l.y, Math.min(l.r, 900)); } }
  SURV.lures = SURV.lures.filter(l => l.t > 0);
}

// ---------- Strom: Generatoren & Batterien ----------
// G.power = { fuel (L), bat (Minuten), on } – gilt für die eigene Basis
function power() { return G.power || (G.power = { fuel: 0, bat: 0, on: false }); }
SURV.plotPowered = (pid) => { const st = BUILD.plots[pid]; return !EV.noPower(pid) && (W2.powered(WORLD.plots[pid]) || !!(st && st.pieces.some(q => PIECES[q.t] && PIECES[q.t].k === 'generator' && q.o || PIECES[q.t] && PIECES[q.t].k === 'solar' && XTR.sun()))); };
function myGen() { const pl = myPlot(); const st = pl && BUILD.plots[pl.id]; if (!st) return null; const g = st.pieces.find(q => PIECES[q.t] && PIECES[q.t].k === 'generator'); return g ? { pl, st, q: g, w: pieceWorld(pl, g) } : null; }
function batCap(st) { return st.pieces.filter(q => PIECES[q.t] && PIECES[q.t].k === 'akku').length * 240; }
SURV.genLabel = () => { const p = power(); return `Generator ${p.on && p.fuel > 0 ? 'läuft' : 'aus'} · Tank ${p.fuel.toFixed(1)} L` + (p.bat > 0 ? ` · Akku ${Math.round(p.bat / 60)} h` : ''); };
SURV.genUse = () => {
  const g = myGen(); if (!g) return; const p = power();
  if (p.fuel < 30 && invCount('kanister') > 0) { invTake('kanister', 1); invAdd(mkItem('leerkanister')); p.fuel = Math.min(40, p.fuel + 10); p.on = true; AUDIO.S.drink(); msg(`Generator getankt (+10 L) und gestartet. ${SURV.genLabel()}`, 'good'); }
  else if (p.fuel <= 0) { msg('Der Generator braucht Benzin – bring einen Benzinkanister mit.', 'warn'); return; }
  else { p.on = !p.on; AUDIO.S.reload(); msg(p.on ? 'Generator läuft – er ist laut und lockt Zombies an!' : 'Generator aus.' + (p.bat > 0 ? ' Die Batterien versorgen die Basis weiter.' : ''), p.on ? 'warn' : ''); }
  SURV.powerTick(0, true); save(true);
};
let powT = 0, genNoiseT = 0;
SURV.powerTick = (dt, force) => {
  const g = myGen(); if (!g) return; const p = power(); const cap = batCap(g.st);
  const gen = p.on && p.fuel > 0; if (gen) { p.fuel = Math.max(0, p.fuel - dt / 60 * LIFE.genK()); p.bat = Math.min(cap, p.bat + dt * 2); if (p.fuel <= 0) { p.on = false; msg('Der Generator hat kein Benzin mehr!', 'warn'); } }
  else if (p.bat > 0 && isNight()) p.bat = Math.max(0, p.bat - dt);
  p.bat = Math.min(p.bat, cap);
  const powered = gen || p.bat > 0 ? 1 : 0;
  if ((g.q.o ? 1 : 0) !== powered || force) { if ((g.q.o ? 1 : 0) !== powered) { g.q.o = powered; BUILD.dirtyMesh(g.pl.id); BUILD.reindex(); BUILD.savePieces(g.pl.id); if (!powered) msg('⚡ Deine Basis hat keinen Strom mehr – Licht und Tor sind aus.', 'warn'); } }
  // Lärm des Generators
  if (gen && dt > 0) { genNoiseT -= dt; if (genNoiseT <= 0) { genNoiseT = 3; if (dist2(g.w.x, g.w.y, P.x, P.y) < 3000 * 3000) noise(g.w.x, g.w.y, 650); } }
};

// ---------- Wetter: Regen, Nebel, Schneesturm ----------
SURV.weather = (dt) => {
  const w = G.weather; w.fog = w.fog || 0; w.snow = w.snow || 0; w.t -= dt;
  if (w.t <= 0) { w.t = R.range(70, 220); const r = R(); w.kind = w.next || (r < 0.5 ? 'klar' : r < 0.72 ? 'regen' : r < 0.88 ? 'nebel' : 'schnee'); w.next = null; w.target = w.kind === 'regen' ? R.range(0.4, 1) : 0; w.fogT = w.kind === 'nebel' ? R.range(0.6, 1) : w.kind === 'schnee' ? 0.45 : 0; w.snowT = w.kind === 'schnee' ? R.range(0.6, 1) : 0;
    if (w.kind === 'nebel') msg('🌫 Dichter Nebel zieht auf – Zombies sehen schlechter, du aber auch.'); if (w.kind === 'schnee') msg('❄ Ein Schneesturm kommt! Du wirst langsamer und brauchst mehr Essen.', 'warn'); }
  w.rain += (w.target - w.rain) * dt * 0.1; w.fog += ((w.fogT || 0) - w.fog) * dt * 0.08; w.snow += ((w.snowT || 0) - w.snow) * dt * 0.08;
  AUDIO.setRain(G.scene === 'world' ? Math.max(w.rain, w.snow * 0.7) : w.rain * 0.3);
  if (w.snow > 0.3 && G.scene === 'world') P.food = Math.max(0, P.food - dt * 0.012 * w.snow);
};
SURV.weatherName = () => { const w = G.weather; if (w.snow > 0.3) return '❄ Schneesturm'; if (w.fog > 0.3) return '🌫 Nebel'; if (w.rain > 0.3) return '🌧 Regen'; return ''; };
SURV.moveMul = () => (G.scene === 'world' ? 1 - (G.weather.snow || 0) * 0.18 : 1) * EV.moveK();
SURV.sightMul = () => G.scene === 'world' ? 1 - (G.weather.fog || 0) * 0.45 - (G.weather.snow || 0) * 0.25 : 1;
SURV.drawWeather = (ctx, t) => {
  const s = G.weather.snow || 0; if (s < 0.05 || G.scene !== 'world') return;
  ctx.fillStyle = 'rgba(245,248,255,0.85)'; const n = s * 320; for (let i = 0; i < n; i++) { const sp = 0.5 + hash2(i, 3); const x = (hash2(i, 1) * VW + t * (140 + 90 * s) * sp + Math.sin(t * 1.5 + i) * 20) % VW, y = (hash2(i, 2) * VH + t * 120 * sp) % VH; const r = 1 + hash2(i, 4) * 2.2; ctx.fillRect(x, y, r, r); }
  ctx.fillStyle = `rgba(230,236,245,${s * 0.18})`; ctx.fillRect(0, 0, VW, VH);
};

// ---------- Basis-Horden: große Basen locken Horden an ----------
SURV.baseHordeCheck = () => {
  const pl = myPlot(); if (!pl || dist2(P.x, P.y, pl.x, pl.y) > (pl.r + 100) ** 2) return false; const st = BUILD.plots[pl.id]; const n = st.pieces.length; if (n < 40) return false;
  const lit = SURV.plotPowered(pl.id) && st.pieces.some(q => PIECES[q.t].light && PIECES[q.t].k !== 'fire');
  const ch = clamp(n / 400 + Math.min(0.2, G.day * 0.01) + (lit ? 0.1 : 0) + (power().on ? 0.08 : 0), 0.08, 0.65);
  if (R() < ch) { G.hordePend = { si: -1, t: 6, c: { x: pl.x, y: pl.y, r: pl.r, n: pl.n, base: true, size: Math.round(30 + n / 8) } }; msg(`Deine große Basis ist weithin zu sehen und zu hören … eine Horde ist auf dem Weg!`, 'warn'); return true; }
  return false;
};

// ---------- Zombie-Migration: Horden wandern über die Karte ----------
SURV.migr = [];
function migTarget() { for (let k = 0; k < 40; k++) { const x = R.range(GEO.W * 0.1, GEO.W * 0.9), y = R.range(GEO.H * 0.1, GEO.H * 0.9); if (inYellow(x, y) && !inWater(x, y) && !WORLD.safes.some(s => dist(x, y, s.x, s.y) < s.r + 600)) return [x, y]; } return [WORLD.bunker.x + 6000, WORLD.bunker.y]; }
SURV.initMigr = () => { SURV.migr = []; for (let i = 0; i < 3; i++) { const [x, y] = migTarget(); const [tx, ty] = migTarget(); SURV.migr.push({ id: i + 1, x, y, tx, ty, n: R.int(25, 45), mat: false }); } };
function updateMigr(dt) {
  if (!SURV.migr.length) SURV.initMigr();
  for (const g of SURV.migr) {
    if (g.n <= 3 && g.tmp) { for (const z of G.zombies) if (z.migr === g.id) z.migr = 0; g.dead = true; continue; }
    if (g.n <= 3) { if (g.mat) { for (const z of G.zombies) if (z.migr === g.id) z.migr = 0; } const [x, y] = migTarget(); Object.assign(g, { x, y, n: R.int(25, 45), mat: false }); [g.tx, g.ty] = migTarget(); continue; }
    const mem = g.mat ? G.zombies.filter(z => z.alive && z.migr === g.id) : [];
    if (g.mat && !mem.length) g.mat = false; // zu weit weg -> wieder unsichtbar weiterwandern
    if (g.mat) { let sx = 0, sy = 0; for (const z of mem) { sx += z.x; sy += z.y; } g.x = sx / mem.length; g.y = sy / mem.length; }
    else { const a = Math.atan2(g.ty - g.y, g.tx - g.x); g.x += Math.cos(a) * 45 * dt; g.y += Math.sin(a) * 45 * dt; }
    if (dist2(g.x, g.y, g.tx, g.ty) < 300 * 300 && !g.stay && !g.mega) [g.tx, g.ty] = migTarget();
    g.a = Math.atan2(g.ty - g.y, g.tx - g.x);
    if (!g.mat && G.scene === 'world' && dist2(g.x, g.y, P.x, P.y) < 2300 * 2300) { g.mat = true; for (let i = 0; i < g.n; i++) { const a = R.range(0, TAU), d = R.range(0, 260); const x = g.x + Math.cos(a) * d, y = g.y + Math.sin(a) * d; if (inWater(x, y) || SURV.inBase(x, y)) continue; const r = R(); const z = mkZombie(x, y, r < 0.62 ? 'walker' : r < 0.82 ? 'runner' : r < 0.92 ? 'brute' : 'glow'); z.migr = g.id; z.state = 'wander'; G.zombies.push(z); } hintOnce('mig' + g.id + G.day, '⚠ Eine wandernde Zombie-Horde zieht durch die Gegend! (Karte: rote ⚠)'); }
  }
}
SURV.migrKill = (z) => { const g = SURV.migr.find(g => g.id === z.migr); if (g) g.n--; };
SURV.migrSteer = (z) => { const g = SURV.migr.find(g => g.id === z.migr); return g ? g.a : null; };

// ---------- Hauptschleife ----------
SURV.update = (dt) => {
  SURV.weather(dt); updateLures(dt); if (SURV.migr.some(g => g.dead)) SURV.migr = SURV.migr.filter(g => !g.dead); EV.update(dt);
  powT -= dt; if (powT <= 0) { SURV.powerTick(1 - powT); powT = 1; }
  if (G.scene === 'world') updateMigr(dt);
  lightT -= dt; if (lightT > 0 || G.scene !== 'world' || !isNight()) return; lightT = 1.6;
  // Taschenlampe lockt Zombies an
  if (P.lamp && !P.car) { attract(P.x, P.y, 900, z => dist2(z.x, z.y, P.x, P.y) < 450 * 450 || losClear(z.x, z.y, P.x, P.y)); hintOnce('lamp' + G.day, '🔦 Nachts sieht man deine Taschenlampe weit – sie lockt Zombies an! (L = aus)'); }
  // beleuchtete Basen locken Zombies an
  for (const l of BUILD.lamps) { if (l.k === 'fire' ? false : !SURV.plotPowered(l.pid)) continue; if (dist2(l.x, l.y, P.x, P.y) > 2600 * 2600) continue; if (R() < 0.35) attract(l.x, l.y, 700); }
};
SURV.save = () => ({ power: G.power || null, migr: SURV.migr.filter(g => !g.tmp).map(g => [g.id, g.x | 0, g.y | 0, g.tx | 0, g.ty | 0, g.n]) });
SURV.load = (d) => { G.power = (d && d.power) || null; SURV.lures = []; SURV.migr = d && d.migr ? d.migr.map(a => ({ id: a[0], x: a[1], y: a[2], tx: a[3], ty: a[4], n: a[5], mat: false })) : []; };
SURV.reset = () => { G.power = null; SURV.lures = []; SURV.migr = []; SURV.hint = {}; };
