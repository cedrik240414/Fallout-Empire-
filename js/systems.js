// ===== Etappe 6: Neue Systeme – Hund als Begleiter, Seuchenhunde, Wurzelgänger, Angeln, Züge, Bootsbau, Wetterstationen,
// Funksender mit Versorgungsabwurf, Trophäen & Museum, Gräber, Weltchronik, Alarmanlagen, Wachposten, Bunker-Ebenen =====
'use strict';
const SYS = { strays: [], trains: [], wst: [], snd: [], boats: [], drops: [], chronNet: [], chronT: 0, alarmT: 0, spawnT: 20, rootT: 0, findT: 240, barkT: 0 };
const sst = () => G.sys || (G.sys = SYS.fresh());
SYS.fresh = () => ({ dog: null, feed: {}, tr: {}, ws: {}, snd: {}, sndDay: 0, lv: 0, kills: {}, troph: {}, graves: [], chron: [], boats: [], drops: [], day: 0, fish: 0 });
const sesc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const near = (o, r) => Math.abs(o.x - P.x) < r && Math.abs(o.y - P.y) < r && dist2(o.x, o.y, P.x, P.y) < r * r;
const okLand = (x, y) => inYellow(x, y) && !inWater(x, y) && !WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40).some(b => pointInOBB(x, y, b, 20));
const DOGN = ['Bruno', 'Luna', 'Rex', 'Nala', 'Ronja', 'Balu', 'Kira', 'Oskar'];

// ---------- Weltgenerierung (eigener Zufall, verändert nichts Bestehendes) ----------
SYS.gen = (seed) => {
  const rng = RNG((seed ^ 0x5e7e5) >>> 0); SYS.strays = []; SYS.trains = []; SYS.wst = []; SYS.snd = [];
  const houses = WORLD.buildings.filter(b => b.kind === 'house' && b.door && inYellow(b.door.x, b.door.y));
  for (let i = 0, k = 0; i < 7 && k < 400; k++) { const b = rng.pick(houses); const x = b.door.x + b.door.nx * 60 + rng.range(-40, 40), y = b.door.y + b.door.ny * 60 + rng.range(-40, 40); if (!okLand(x, y) || SYS.strays.some(s => dist(s.x, s.y, x, y) < 2500)) continue; SYS.strays.push({ i, x, y, hx: x, hy: y, a: 0, type: 'hund', phase: 0, look: { fur: rng.pick(['#6a4a2a', '#2a2420', '#a07a4a', '#d8c8a8', '#4a3a2a']) }, name: DOGN[i % DOGN.length] }); i++; }
  // Züge: je Bahnlinie eine Lok mit zwei Wagen, liegen geblieben
  for (const road of WORLD.roads.filter(r => r.t === 3)) { const pts = road.pts; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); const L = cum[cum.length - 1]; if (L < 3000) continue;
    SYS.trains.push({ i: SYS.trains.length, n: road.n, pts, cum, L, s: L * rng.range(0.3, 0.6), v: 0, fuel: 0, ok: false }); }
  // Wetterstationen & Funksender an freien Stellen
  const free = (list, n, minD) => { for (let k = 0; k < 4000 && list.length < n; k++) { const b = WORLD.bunker; const a = rng.range(0, TAU), d = rng.range(3000, 14000); const x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d; if (!okLand(x, y) || roadDist(x, y) < 140 || [...SYS.wst, ...SYS.snd].some(o => dist(o.x, o.y, x, y) < minD)) continue; list.push({ i: list.length, x, y, a: rng.range(0, TAU) }); } };
  free(SYS.wst, 4, 5000); free(SYS.snd, 2, 6000);
  const dir = (o) => { const b = WORLD.bunker; const a = Math.atan2(o.y - b.y, o.x - b.x); return ['Ost', 'Süd', 'West', 'Nord'][((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4]; };
  SYS.wst.forEach(o => o.n = 'Wetterstation ' + dir(o)); SYS.snd.forEach((o, i) => o.n = ['Funksender Kalkumer Wald', 'Funksender Angerland'][i] || 'Funksender');
};

// ---------- Hund ----------
SYS.dog = () => sst().dog;
SYS.pets = () => { if (G.scene !== 'world') return []; const S = sst(); const out = SYS.strays.filter(s => !S.feed[s.i] || S.feed[s.i] < 2); if (S.dog && S.dog.mode !== 'gone' && !P.car && !SYS.onTrain()) out.push(SYS.pet); return out; };
SYS.pet = null;
const mkPet = (d) => ({ x: d.x, y: d.y, a: 0, type: 'hund', phase: 0, look: { fur: d.fur }, ref: d });
function feedStray(s) {
  const id = ['rohfleisch', 'fleisch', 'fisch', 'bratfisch'].find(i => invCount(i)); if (!id) { msg(`${s.name} schnuppert an dir, hat aber Hunger. Bring Fleisch oder Fisch mit.`, 'warn'); return; }
  const S = sst(); if (S.dog && S.dog.mode !== 'gone') { msg('Du hast schon einen Hund. Der hier bleibt lieber in seinem Revier.', 'warn'); return; }
  invTake(id, 1); S.feed[s.i] = (S.feed[s.i] || 0) + 1; AUDIO.S.eat();
  if (S.feed[s.i] < 2) { msg(`🐕 ${s.name} frisst gierig und wedelt mit dem Schwanz. Noch einmal füttern, dann vertraut er dir.`, 'good'); return; }
  S.dog = { name: s.name, fur: s.look.fur, x: s.x, y: s.y, hp: 100, mode: 'follow' }; SYS.pet = mkPet(S.dog); bark(); msg(`🐕 ${s.name} gehört jetzt zu dir! Er folgt dir, warnt vor Zombies, beißt zu und bringt dir manchmal Sachen. [E] am Hund = Sitz / Bei Fuß.`, 'good'); CHR.log(`Ein Hund hat sich mir angeschlossen. Ich nenne ihn ${s.name}.`); SYS.chron('dog', s.name); save(true);
}
function bark() { if (!AUDIO.tone || !AUDIO.ok) return; for (let i = 0; i < 2; i++) setTimeout(() => { AUDIO.tone(520, 300, 0.09, 0.12, 'square'); AUDIO.noise(0.08, 900, 2, 0.08); }, i * 180); }
function dogTick(dt) {
  const S = sst(), d = S.dog; for (const s of SYS.strays) { if (S.feed[s.i] >= 2) continue; s.t = (s.t || 0) - dt; if (s.t <= 0) { s.t = R.range(3, 8); s.tx = s.hx + R.range(-120, 120); s.ty = s.hy + R.range(-120, 120); } const dx = (s.tx ?? s.x) - s.x, dy = (s.ty ?? s.y) - s.y, l = Math.hypot(dx, dy); if (l > 6) { const v = 40 * dt; s.x += dx / l * v; s.y += dy / l * v; s.a = Math.atan2(dy, dx); s.phase += dt * 14; } }
  if (!d) return; if (d.mode === 'gone') { if (G.day > d.back) { d.mode = 'follow'; d.hp = 100; d.x = P.x + 40; d.y = P.y; msg(`🐕 ${d.name} ist wieder bei dir – die Wunden sind verheilt.`, 'good'); } return; }
  if (!SYS.pet) SYS.pet = mkPet(d); const p = SYS.pet; if (G.scene !== 'world' || P.car || SYS.onTrain()) { d.x = P.x + 30; d.y = P.y + 30; p.x = d.x; p.y = d.y; return; }
  d.hp = Math.min(100, d.hp + dt * 0.4); SYS.barkT -= dt; SYS.findT -= dt;
  const zs = G.zombies.filter(z => z.alive && !z.T.animal && !z.ghost && Math.abs(z.x - P.x) < 420 && Math.abs(z.y - P.y) < 420);
  let tg = null, td = 1e9; for (const z of zs) { const dd = dist2(z.x, z.y, P.x, P.y); if (dd < td) { td = dd; tg = z; } }
  if (tg && SYS.barkT <= 0 && td < 400 * 400) { SYS.barkT = 10; bark(); if (!tg.see) msg(`🐕 ${d.name} knurrt – da kommt etwas (${tg.T.n})!`, 'warn'); }
  let tx = P.x - Math.cos(P.a) * 40, ty = P.y - Math.sin(P.a) * 40, sp = 0;
  if (d.mode === 'stay') { tx = d.sx; ty = d.sy; }
  if (tg && td < 190 * 190 && d.mode !== 'stay') { tx = tg.x; ty = tg.y; d.bite = (d.bite || 0) - dt; if (dist2(p.x, p.y, tg.x, tg.y) < 34 * 34 && d.bite <= 0) { d.bite = 0.8; hitZombie(tg, 14, Math.cos(p.a), Math.sin(p.a), 30, G.zombies); AUDIO.S.hit && AUDIO.S.hit(); if (R() < 0.35) d.hp -= tg.T.dmg * 0.5; if (!tg.alive) SYS.onKill(tg, true); } }
  const dx = tx - p.x, dy = ty - p.y, l = Math.hypot(dx, dy); if (l > 1500) { p.x = P.x - 40; p.y = P.y; }
  else if (l > (tg ? 20 : 34)) { sp = Math.min(l * 3, tg ? 210 : (l > 200 ? 230 : 150)); const nx = p.x + dx / l * sp * dt, ny = p.y + dy / l * sp * dt; if (!inWater(nx, ny)) { p.x = nx; p.y = ny; } p.a = Math.atan2(dy, dx); p.phase += dt * sp * 0.09; }
  d.x = p.x; d.y = p.y;
  if (d.hp <= 0) { d.mode = 'gone'; d.back = G.day + 1; msg(`🐕 ${d.name} ist schwer verletzt und humpelt davon. Morgen ist er wieder da.`, 'warn'); }
  if (SYS.findT <= 0 && d.mode === 'follow' && !tg) { SYS.findT = R.range(240, 420); const it = rollLoot(R() < 0.25 ? 'stash' : 'corpse_civ', R, 1)[0]; if (it) { const e = { x: p.x, y: p.y, a: 0, item: it }; WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); bark(); msg(`🐕 ${d.name} bringt dir etwas: ${ITEMS[it.id].n}.`, 'good'); } }
}

// ---------- Neue Gegner: Seuchenhunde & Wurzelgänger ----------
function spawnTick(dt) {
  if (G.scene !== 'world' || G.mode !== 'play') return; SYS.spawnT -= dt; if (SYS.spawnT > 0) return; SYS.spawnT = R.range(60, 110);
  const around = (r0, r1, f) => { for (let k = 0; k < 30; k++) { const a = R.range(0, TAU), d = R.range(r0, r1); const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (!inWater(x, y) && (!f || f(x, y)) && safeAt(x, y) < 0 && !SURV.inBase(x, y, 200)) return [x, y]; } return null; };
  const cnt = (t) => G.zombies.filter(z => z.alive && z.type === t && dist2(z.x, z.y, P.x, P.y) < 2000 * 2000).length;
  if (isNight() && R() < 0.4 && cnt('seuchenhund') < 5) { const p = around(650, 900); if (p) { const n = R.int(2, 3); for (let i = 0; i < n; i++) { const z = mkZombie(p[0] + R.range(-40, 40), p[1] + R.range(-40, 40), 'seuchenhund'); z.state = 'wander'; G.zombies.push(z); } hintOnce('hound', '🐺 In der Ferne heulen Seuchenhunde. Sie sind schnell und jagen im Rudel – such dir Deckung oder eine erhöhte Position.', 'warn'); } }
  if (inForest(P.x, P.y)) { if (R() < 0.45 && cnt('wurzel') < 3) { const p = around(400, 700, inForest); if (p) { const z = mkZombie(p[0], p[1], 'wurzel'); z.state = 'wander'; G.zombies.push(z); hintOnce('rootw', '🌿 Zwischen den Bäumen bewegt sich etwas Großes – ein Wurzelgänger. Langsam, zäh, und seine Wurzeln halten dich fest.', 'warn'); } } }
}
function rootTick(dt) {
  if (P.rootT > 0) P.rootT -= dt; SYS.rootT -= dt; if (SYS.rootT > 0 || G.scene !== 'world' || P.car) return;
  for (const z of G.zombies) if (z.alive && z.type === 'wurzel' && z.state === 'chase' && dist2(z.x, z.y, P.x, P.y) < 170 * 170) { SYS.rootT = 6; P.rootT = 2.2; msg('🌿 Wurzeln schießen aus dem Boden und packen deine Beine!', 'warn'); for (let i = 0; i < 6; i++) G.parts.push({ t: 'mud', x: P.x + R.range(-14, 14), y: P.y + R.range(-14, 14), vx: R.range(-30, 30), vy: R.range(-30, 30), life: 0.8, r: 4 }); AUDIO.noise && AUDIO.noise(0.3, 300, 1, 0.12); break; }
}
SYS.spdK = () => (P.rootT > 0 ? 0.35 : 1);

// ---------- Angeln & Bootsbau ----------
SYS.shore = () => G.scene === 'world' && !P.car && !inWater(P.x, P.y) && nearWater(P.x, P.y, 70);
SYS.fish = () => {
  const S = sst(); const r = R() - (isNight() ? 0.08 : 0) - (G.weather.rain > 0.3 ? 0.06 : 0); let got = null;
  if (r < 0.62) got = mkItem('fisch', R() < 0.2 ? 2 : 1); else if (r < 0.72) got = mkItem(R.pick(['gummistiefel', 'leerkanister', 'klebeband'])); else if (r < 0.77) got = rollLoot('stash', R, 1)[0];
  noise(P.x, P.y, 60);
  if (!got) { msg('🎣 Nichts gebissen. Nachts und bei Regen beißen sie besser.'); return; }
  S.fish++; if (!invAdd(got)) { const e = { x: P.x, y: P.y, a: 0, item: got }; WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); }
  msg(got.id === 'fisch' ? `🎣 ${got.q > 1 ? 'Zwei Fische' : 'Ein Fisch'} gefangen! Am Feuer braten.` : `🎣 Etwas hängt am Haken: ${ITEMS[got.id].n}`, 'good'); if (S.fish === 1) CHR.log('Zum ersten Mal einen Fisch gefangen.'); if (got.id === 'fisch' && typeof FUN !== 'undefined') FUN.fishCaught();
};
const BOATNEED = [['bretter', 8], ['klebeband', 2], ['kanister', 1]];
SYS.boatMenu = () => {
  const have = BOATNEED.map(([id, n]) => `<li>${invCount(id) >= n ? '✔' : '✘'} ${n}× ${ITEMS[id].n} (du hast ${invCount(id)})</li>`).join('') + `<li>${invCount('werkzeug') ? '✔' : '✘'} Werkzeugkasten (bleibt erhalten)</li>`;
  UI.info('🛶 Boot bauen', `<p class="muted">Aus Brettern, Tape und einem alten Außenborder baust du ein kleines Boot. Es wird gespeichert und bleibt am Wasser liegen.</p><ul>${have}</ul><div class="row"><button class="btn acc" onclick="SYS.buildBoat()">Boot bauen</button></div>`);
};
SYS.buildBoat = () => {
  if (!invCount('werkzeug') || BOATNEED.some(([id, n]) => invCount(id) < n)) { msg('Dir fehlen Materialien.', 'warn'); return; }
  let spot = null; for (let r = 60; r < 320 && !spot; r += 20) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (inWater(x, y)) { const w = GEO.water.find(w => pointInPoly(x, y, w.p)); if (w && polyEdgeDist(x, y, w.p) > 40) { spot = [x, y, a]; break; } } }
  if (!spot) { msg('Hier ist das Wasser zu flach. Geh an eine andere Stelle am Ufer.', 'warn'); return; }
  for (const [id, n] of BOATNEED) invTake(id, n); UI.close(); const c = mkBoat(spot[0], spot[1], spot[2], 25, 100); sst().boats.push(c); AUDIO.S.hit(); msg('🛶 Boot gebaut und zu Wasser gelassen! [F] zum Einsteigen.', 'good'); CHR.log('Ein eigenes Boot gebaut.'); SYS.chron('boat'); save(true);
};
function mkBoat(x, y, a, fuel, hp) { const c = mkCar(x, y, a, 'boot', R, { color: '#8d6e4a', fuel }); Object.assign(c, { wreck: false, hp, rust: 0, glass: false, doorsOpen: false, boat: true, xCar: true, own: true, maxFuel: 40, searched: true, loot: [], tAcc: 0.7, tSpd: 0.65, tGrip: 0.8, tArm: 1, sysBoat: true }); WORLD.cars.push(c); SYS.boats.push(c); return c; }

// ---------- Züge ----------
const trainPos = (t, s) => { s = clamp(s, 0, t.L); let i = 1; while (i < t.cum.length - 1 && t.cum[i] < s) i++; const a = t.pts[i - 1], b = t.pts[i], k = (s - t.cum[i - 1]) / Math.max(1, t.cum[i] - t.cum[i - 1]); return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
const trSt = (t) => { const S = sst(); return S.tr[t.i] || (S.tr[t.i] = { s: t.s, fuel: 0, ok: 0 }); };
SYS.onTrain = () => P.train !== undefined && P.train !== null;
SYS.trainMove = (dt) => {
  const t = SYS.trains[P.train], st = trSt(t); const fwd = (KEY['w'] || KEY['arrowup'] ? 1 : 0) - (KEY['s'] || KEY['arrowdown'] ? 1 : 0) + (TOUCH.on && Math.abs(TOUCH.ly) > 0.2 ? -Math.sign(TOUCH.ly) : 0);
  if (st.fuel <= 0 && fwd) { hintOnce('trfuel' + G.day, '⛽ Der Diesel ist alle – steig aus und tank mit einem Benzinkanister nach.', 'warn'); }
  const acc = st.fuel > 0 ? fwd * 70 : 0; t.v = clamp(t.v + acc * dt - Math.sign(t.v) * Math.min(Math.abs(t.v), (fwd ? 8 : 40) * dt), -160, 420);
  st.s = clamp(st.s + t.v * dt, 60, t.L - 60); if (st.s <= 60 || st.s >= t.L - 60) { if (Math.abs(t.v) > 40) msg('Ende der Strecke – Prellbock.', 'warn'); t.v = 0; }
  if (Math.abs(t.v) > 5) { st.fuel = Math.max(0, st.fuel - dt * Math.abs(t.v) / 420 * 0.6); noise(P.x, P.y, 500); }
  const p = trainPos(t, st.s + 10); P.x = p.x; P.y = p.y; P.moving = false; if (!G.fp) P.a = p.a + (t.v < 0 ? Math.PI : 0);
  if (Math.abs(t.v) > 70) { const f = trainPos(t, st.s + (t.v > 0 ? 70 : -90)); for (const z of G.zombies) if (z.alive && Math.abs(z.x - f.x) < 50 && Math.abs(z.y - f.y) < 50) { hitZombie(z, 400, Math.cos(f.a), Math.sin(f.a), 200, G.zombies); if (!z.alive) SYS.onKill(z); } }
  AUDIO.setEngine && AUDIO.setEngine(Math.abs(t.v) > 5, Math.abs(t.v) / 420);
};
SYS.leaveTrain = () => { const t = SYS.trains[P.train]; if (Math.abs(t.v) > 60) { msg('Erst bremsen! (S halten)', 'warn'); return; } t.v = 0; const st = trSt(t); const p = trainPos(t, st.s); for (const s of [1, -1]) { const x = p.x - Math.sin(p.a) * 70 * s, y = p.y + Math.cos(p.a) * 70 * s; if (!inWater(x, y)) { P.x = x; P.y = y; break; } } P.train = null; AUDIO.setEngine && AUDIO.setEngine(false); msg('Ausgestiegen.'); };
function trainIt(t) {
  const st = trSt(t); const p = trainPos(t, st.s); if (!near({ x: p.x, y: p.y }, 110)) return null;
  if (!st.ok) { const ready = invCount('werkzeug') && invCount('motoroel') >= 2; return { t: 'det', label: ready ? `[E halten] ${t.n}: Lok reparieren (2× Motoröl, Werkzeug)` : `${t.n}: Die Lok ist kaputt – du brauchst einen Werkzeugkasten und 2× Motoröl`, dur: ready ? 5 : undefined, verb: 'Repariere', title: 'die Lok', tap: ready ? undefined : () => { }, fin: () => { invTake('motoroel', 2); st.ok = 1; st.fuel = 20; AUDIO.S.start && AUDIO.S.start(); msg(`🚂 Die Lok der ${t.n} läuft wieder! Etwas Diesel ist noch im Tank. E = einsteigen, W/S = fahren.`, 'good'); CHR.log(`Die Lok der ${t.n} repariert.`); SYS.chron('train', t.n); save(true); } }; }
  return { t: 'det', label: `[E] Lok steigen (Tank ${st.fuel | 0} %)` + (st.fuel < 80 && invCount('kanister') ? ' · [E halten] tanken' : ''), tap: () => { P.train = t.i; t.v = 0; DET.stand(); msg(`🚂 ${t.n}: W = vorwärts, S = bremsen/rückwärts, F = aussteigen. Zombies auf den Gleisen werden überrollt.`, 'good'); }, ...(st.fuel < 80 && invCount('kanister') ? { dur: 2, verb: 'Tanke', title: 'die Lok', fin: () => { const k = P.inv.find(i => i && i.id === 'kanister'); invRemove(k); invAdd(mkItem('leerkanister')); st.fuel = Math.min(100, st.fuel + 40); msg(`Lok getankt: ${st.fuel | 0} %`, 'good'); } } : {}) };
}

// ---------- Wetterstationen & Funksender ----------
const WNAME = { klar: 'klar', regen: 'Regen', nebel: 'Nebel', schnee: 'Schnee' };
SYS.forecast = () => Object.keys(sst().ws).length > 0;
function weatherTick() { if (!SYS.forecast()) return; const w = G.weather; if (!w.next) { const r = R(); w.next = r < 0.5 ? 'klar' : r < 0.72 ? 'regen' : r < 0.88 ? 'nebel' : 'schnee'; } if (w.t < 25 && w.next !== 'klar' && w.warned !== w.next + Math.round(w.t / 100)) { w.warned = w.next + Math.round(w.t / 100); msg(`🌦 Wetterstation: Gleich kommt ${WNAME[w.next]}.`, 'warn'); } }
function wsIt(o) {
  const S = sst(); if (!near(o, 80)) return null;
  if (S.ws[o.i]) return { t: 'det', label: `[E] ${o.n}: Vorhersage ansehen`, tap: () => UI.info('🌦 ' + o.n, `<p>Aktuell: <b>${WNAME[G.weather.kind] || 'klar'}</b><br>Als Nächstes: <b>${WNAME[G.weather.next] || '?'}</b> in etwa ${Math.max(1, Math.round(G.weather.t / 60))} Minute(n).</p><p class="muted">Solange eine Station läuft, siehst du die Vorhersage oben links und wirst vor Regen, Nebel und Schnee gewarnt.</p>`) };
  const ready = invCount('werkzeug') && invCount('batterie') >= 2;
  return { t: 'det', label: ready ? `[E halten] ${o.n} reparieren (2× Batterien, Werkzeug)` : `${o.n}: kaputt – du brauchst Werkzeug und 2× Batterien`, dur: ready ? 4 : undefined, verb: 'Repariere', title: 'die Station', tap: () => { }, fin: () => { invTake('batterie', 2); S.ws[o.i] = 1; AUDIO.S.pickup(); msg(`🌦 ${o.n} sendet wieder! Ab jetzt siehst du die Wettervorhersage.`, 'good'); SYS.chron('ws', o.n); save(true); } };
}
function sndIt(o) {
  const S = sst(); if (!near(o, 90)) return null;
  if (!S.snd[o.i]) { const ready = invCount('werkzeug') && invCount('batterie') >= 3 && invCount('klebeband') >= 1; return { t: 'det', label: ready ? `[E halten] ${o.n} reparieren (3× Batterien, Tape, Werkzeug)` : `${o.n}: kaputt – Werkzeug, 3× Batterien und Panzertape nötig`, dur: ready ? 6 : undefined, verb: 'Repariere', title: 'den Sender', tap: () => { }, fin: () => { invTake('batterie', 3); invTake('klebeband', 1); S.snd[o.i] = 1; AUDIO.S.pickup(); msg(`📡 ${o.n} ist wieder auf Sendung!`, 'good'); SYS.chron('snd', o.n); save(true); } }; }
  return { t: 'det', label: `[E] ${o.n}: Funkpult`, tap: () => SYS.sndMenu(o) };
}
SYS.sndMenu = (o) => { const S = sst(); const can = S.sndDay !== G.day; UI.info('📡 ' + o.n, `<p class="muted">Der Sender reicht über ganz Ratingen. Jeder Funkspruch ist laut – Zombies hören ihn auch.</p><div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn acc" ${can ? '' : 'disabled'} onclick="SYS.callDrop(${o.i})">📦 Versorgung anfordern${can ? '' : ' (morgen wieder)'}</button><button class="btn" onclick="SYS.lureSnd(${o.i})">🎵 Musik senden (lockt Zombies 90 s zum Sender)</button></div>`); };
SYS.callDrop = (i) => { const S = sst(), o = SYS.snd[i]; if (S.sndDay === G.day) return; S.sndDay = G.day; UI.close(); let p = null; for (let k = 0; k < 60 && !p; k++) { const a = R.range(0, TAU), d = R.range(700, 1100); const x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; if (okLand(x, y)) p = [x, y]; } if (!p) p = [o.x + 200, o.y]; S.drops.push({ x: p[0] | 0, y: p[1] | 0, loot: rollLoot('military', R, 5).map(it => ({ id: it.id, q: it.q, ammo: it.ammo })), day: G.day }); SURV.addLure(p[0], p[1], 120, 1800, 'sender'); msg('📦 „Verstanden, Ratingen. Kiste kommt.“ Ein Versorgungsabwurf landet – siehe Karte. Beeil dich, der Lärm lockt Zombies an!', 'good'); save(true); };
SYS.lureSnd = (i) => { const o = SYS.snd[i]; UI.close(); SURV.addLure(o.x, o.y, 90, 2600, 'sender'); msg('🎵 Der Sender spielt Musik – Zombies aus der ganzen Gegend laufen jetzt zum Mast.', 'good'); };
function dropIt(d) { if (!near(d, 60)) return null; return { t: 'det', label: '[E] Versorgungskiste öffnen', tap: () => { if (!d.list) d.list = d.loot.map(o => Object.assign(mkItem(o.id, o.q), o.ammo !== undefined ? { ammo: o.ammo } : {})); UI.openLoot(d.list, 'Versorgungsabwurf'); d.loot = d.list.map(o => ({ id: o.id, q: o.q, ammo: o.ammo })); if (!d.list.length) { const S = sst(); S.drops = S.drops.filter(x => x !== d); } } }; }

// ---------- Trophäen, Museum, Gräber, Weltchronik ----------
const TROPH = { mutant: ['Mutantenherz', '🫀'], brute: ['Kolosszahn', '🦷'], kultfuehrer: ['Maske des Hohepriesters', '🎭'], seuchenhund: ['Seuchenhund-Halsband', '🐺'], wurzel: ['Wurzelherz', '🌳'], haeftling: ['Handschelle', '⛓'], schreier: ['Schreier-Stimmband', '📢'], blaehling: ['Gasblase im Glas', '🫙'], springer: ['Springerkralle', '🦶'], spucker: ['Säuredrüse', '🧪'], glow: ['Leuchtender Splitter', '☢'], enemy: ['Feindliche Erkennungsmarke', '🏷'] };
SYS.onKill = (z, byDog) => { const S = sst(); if (z._sysK) return; z._sysK = 1; S.kills[z.type] = (S.kills[z.type] || 0) + 1; const t = TROPH[z.type];
  if (t && !S.troph[z.type]) { S.troph[z.type] = G.day; msg(`🏆 Trophäe: ${t[1]} ${t[0]} – zu sehen im Museum im Bunker.`, 'good'); CHR.log(`Trophäe erbeutet: ${t[0]} (${z.T.n}).`); if (z.T.boss || z.type === 'kultfuehrer' || z.type === 'brute') SYS.chron('boss', z.T.n); }
  const tot = Object.values(S.kills).reduce((a, b) => a + b, 0); if ([100, 500, 1000, 2500].includes(tot)) { msg(`🏆 ${tot} Gegner besiegt!`, 'good'); SYS.chron('kills', String(tot)); }
  if (byDog && S.dog) S.dog.kills = (S.dog.kills || 0) + 1; };
SYS.onDie = () => { const S = sst(); if (G.scene === 'world') { S.graves.push({ x: P.x | 0, y: P.y | 0, d: G.day }); if (S.graves.length > 25) S.graves.shift(); } SYS.chron('death', String(G.day)); P.train = null; };
const CHT = { dog: 'hat einen Hund gezähmt', boat: 'hat ein Boot gebaut', train: 'hat die Lok der {a} repariert', ws: 'hat die {a} repariert', snd: 'hat den {a} wieder auf Sendung gebracht', boss: 'hat einen {a} besiegt', kills: 'hat {a} Gegner besiegt', death: 'ist an Tag {a} gestorben', day: 'hat Tag {a} erreicht', lv: 'hat den Bunker um eine Ebene erweitert' };
SYS.chron = (k, a = '') => { const S = sst(); const who = typeof NET !== 'undefined' && NET.user ? NET.user : 'Du'; S.chron.push({ d: G.day, k, a: String(a).slice(0, 40), who }); if (S.chron.length > 120) S.chron.shift(); if (typeof NET !== 'undefined' && NET.ok && NET.sid && NET.user) SOC.api('chron/add', { k, a: String(a).slice(0, 40) }).then(() => { SYS.chronT = 0; }); };
const chTxt = (e) => `${sesc(e.who || e.name || 'Du')} ${sesc((CHT[e.k] || e.k).replace('{a}', e.a))}`;
SYS.loadChron = () => { if (typeof NET === 'undefined' || !NET.ok || !NET.sid || !NET.user) return Promise.resolve(); return SOC.api('chron').then(j => { if (j && j.ok) SYS.chronNet = j.rows || []; }); };
SYS.chronicle = () => { const S = sst(); const show = () => UI.info('📜 Weltchronik', `${SYS.chronNet.length ? `<h4>Ganz Ratingen (online)</h4><div class="dlist chron">${SYS.chronNet.map(e => `<div class="dent"><small>${new Date(e.ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small> ${chTxt(e)}</div>`).join('')}</div>` : ''}<h4>Deine Geschichte</h4><div class="dlist chron">${S.chron.length ? S.chron.slice().reverse().map(e => `<div class="dent"><small>Tag ${e.d}</small> ${chTxt(e)}</div>`).join('') : '<p class="muted">Noch nichts Großes passiert.</p>'}</div>`); show(); SYS.loadChron().then(() => { if (G.panel === 'info' && document.querySelector('.chron')) show(); }); };
SYS.museum = () => { const S = sst(); const kills = Object.entries(S.kills).sort((a, b) => b[1] - a[1]);
  UI.info('🏛 Museum & Trophäenwand', `<div class="troph">${Object.entries(TROPH).map(([k, t]) => `<div class="tr ${S.troph[k] ? 'got' : ''}"><span>${S.troph[k] ? t[1] : '?'}</span><b>${S.troph[k] ? t[0] : '???'}</b><small>${S.troph[k] ? 'Tag ' + S.troph[k] : (ZTYPES[k] ? ZTYPES[k].n : '') + ' besiegen'}</small></div>`).join('')}</div>
  <h4>Strecke</h4><p class="muted">${kills.length ? kills.map(([k, n]) => `${ZTYPES[k] ? ZTYPES[k].n : k}: ${n}`).join(' · ') : 'Noch keine.'}</p>
  ${S.dog ? `<h4>Dein Hund</h4><p>🐕 ${sesc(S.dog.name)} · ${S.dog.kills || 0} Zombies gebissen</p>` : ''}
  <h4>Friedhof</h4><p class="muted">${S.graves.length ? S.graves.map(g => `✝ Tag ${g.d}`).join(' · ') + ' – deine Gräber stehen dort, wo du gefallen bist.' : 'Noch kein Grab. Gut so.'}</p>
  <div class="row"><button class="btn" onclick="SYS.chronicle()">📜 Weltchronik</button></div>`); };

// ---------- Alarmanlage & Wachposten (Bauteile) ----------
const plotPieces = (k) => { const pl = myPlot(); if (!pl || !BUILD.plots[pl.id]) return []; return BUILD.plots[pl.id].pieces.filter(q => PIECES[q.t] && PIECES[q.t].k === k).map(q => pieceWorld(pl, q)); };
function alarmTick(dt) { SYS.alarmT -= dt; if (SYS.alarmT > 0) return; SYS.alarmT = 2; const al = plotPieces('alarm'); if (!al.length) return; const pl = myPlot();
  const n = G.zombies.filter(z => z.alive && !z.T.animal && dist2(z.x, z.y, pl.x, pl.y) < (pl.r + 80) ** 2).length; if (!n) return; SYS.alarmT = 60;
  if (AUDIO.tone && AUDIO.ok) for (let i = 0; i < 4; i++) setTimeout(() => AUDIO.tone(880, 620, 0.25, 0.1, 'square'), i * 300);
  msg(`🚨 Alarmanlage: ${n} ${n === 1 ? 'Eindringling' : 'Eindringlinge'} auf deinem Grundstück (${pl.n})!`, 'warn'); }
SYS.postFor = (n) => { const ps = plotPieces('post'); if (!ps.length) return null; const team = LIFE.team().filter(o => o.mode === 'base'); const i = team.indexOf(n); return i >= 0 && i < ps.length ? ps[i] : null; };
SYS.hookLife = () => { if (SYS.hooked || typeof LIFE === 'undefined') return; SYS.hooked = true; const o = LIFE.spot; LIFE.spot = (n, dt) => { const h = G.time / 60; const p = (h >= 22 || h < 6) ? null : SYS.postFor(n); n.post = !!p; if (p) { n.sleep = false; return [p.x, p.y]; } return o(n, dt); }; };

// ---------- Bunker-Ebenen ----------
const LV = [['Ebene -1: Lagerhalle', 500, 'Dein Lager fasst 60 Plätze mehr.'], ['Ebene -2: Hydrokultur', 1200, 'Jeden Morgen landen Kartoffeln, Karotten und Wasser im Lager.'], ['Ebene -3: Krankenstation', 2000, 'Im Bunker heilen Wunden, Infektionen und Brüche von selbst.'], ['Ebene -4: Waffenkammer', 3500, 'Im Bunker werden deine Waffen gereinigt; jeden Morgen Munition im Lager.']];
SYS.applyLv = () => { STORE_MAX = 60 + (sst().lv >= 1 ? 60 : 0); };
SYS.bunkerMenu = () => { const S = sst(); UI.info('⬇ Bunker-Ebenen', `<p class="muted">Unter dem Bunker Volkardey liegen alte Stockwerke. Kalle kennt Leute, die sie wieder herrichten – gegen D-Mark.</p>${LV.map((l, i) => `<div class="mis"><div><b>${S.lv > i ? '✔ ' : ''}${l[0]}</b><p>${l[2]}</p></div><div class="mbtn">${S.lv > i ? '<span class="muted">ausgebaut</span>' : S.lv === i ? `<button class="btn acc" onclick="SYS.buyLv(${i})" ${P.caps < l[1] ? 'disabled' : ''}>Ausbauen (${l[1]} D-Mark)</button>` : '<span class="muted">erst die Ebene darüber</span>'}</div></div>`).join('')}<div class="row"><button class="btn" onclick="SYS.museum()">🏛 Museum & Trophäen</button><button class="btn" onclick="SYS.chronicle()">📜 Weltchronik</button></div>`); };
SYS.buyLv = (i) => { const S = sst(); if (S.lv !== i || P.caps < LV[i][1]) return; P.caps -= LV[i][1]; S.lv = i + 1; SYS.applyLv(); AUDIO.S.pickup(); msg(`⬇ ${LV[i][0]} ist fertig! ${LV[i][2]}`, 'good'); CHR.log(`Den Bunker ausgebaut: ${LV[i][0]}.`); SYS.chron('lv'); save(true); SYS.bunkerMenu(); };
const inBunker = () => G.scene === 'interior' && G.I && G.I.b === WORLD.bunker;
function bunkerTick(dt) { const S = sst(); if (!inBunker()) { SYS.wasIn = false; return; }
  if (S.lv >= 3) { for (const w of P.wounds || []) w.b = true; P.infect = Math.max(0, (P.infect || 0) - dt * 4); P.hp = Math.min(100, P.hp + dt * 2); }
  if (S.lv >= 4 && !SYS.wasIn) { let n = 0; for (const it of P.inv) if (it && (it.dr > 0.02 || it.jam)) { it.dr = 0; it.jam = 0; n++; } if (n) msg(`🔧 Die Waffenkammer hat ${n} Waffe(n) gereinigt.`, 'good'); }
  SYS.wasIn = true; }
function dayTick() { const S = sst(); if (S.day === G.day) return; const first = !S.day; S.day = G.day; if (first) return; const st = G.storage || (G.storage = []); const put = (id, q) => { if (st.length < STORE_MAX) st.push(mkItem(id, q)); };
  if (S.lv >= 2) { put('kartoffel', 3); put('karotte', 2); put('wasser', 2); } if (S.lv >= 4) { put('9mm', 20); put('556', 15); } if (S.lv >= 2) msg('🌱 Die Hydrokultur hat geliefert' + (S.lv >= 4 ? ', die Waffenkammer auch' : '') + ' – schau ins Lager.', 'good');
  if (G.day % 10 === 0) SYS.chron('day', String(G.day)); }
SYS.hatch = (I) => { if (I.hatch) return I.hatch; for (const [tx, ty] of [[9, 10], [7, 10], [11, 10], [9, 11], [6, 9], [12, 9], [5, 6], [13, 6]]) { const x = (tx + 0.5) * T, y = (ty + 0.5) * T; if (tx < I.W - 1 && ty < I.H - 1) { const [qx, qy] = interiorSolid(I, x, y, 14); if (!qx && !qy) { I.hatch = { x, y }; return I.hatch; } } } I.hatch = { x: 9.5 * T, y: 8.5 * T }; return I.hatch; };
SYS.interactI = (maxD) => { if (!inBunker()) return null; const h = SYS.hatch(G.I); const d = dist(h.x, h.y, P.x, P.y); if (d > Math.min(maxD, 40)) return null; return { t: 'det', label: `[E] Luke nach unten: Bunker-Ebenen (${sst().lv}/4) · Museum · Chronik`, tap: SYS.bunkerMenu }; };
SYS.objsI = () => inBunker() ? [{ key: 'hatch', k: 'hatch', ...SYS.hatch(G.I) }] : [];

// ---------- Interaktion, Objekte, Karte ----------
SYS.interact = () => {
  if (G.scene !== 'world' || P.car || SYS.onTrain()) return null; const S = sst();
  if (S.dog && S.dog.mode !== 'gone' && SYS.pet && near(SYS.pet, 40)) { const d = S.dog; return { t: 'det', label: `[E] ${d.name}: ${d.mode === 'stay' ? 'Bei Fuß!' : 'Sitz! (wartet hier)'} · ❤ ${d.hp | 0}`, tap: () => { if (d.mode === 'stay') d.mode = 'follow'; else { d.mode = 'stay'; d.sx = d.x; d.sy = d.y; } bark(); } }; }
  for (const s of SYS.strays) if (!(S.feed[s.i] >= 2) && near(s, 50)) return { t: 'det', label: `[E] Streunender Hund (${s.name}): füttern${S.feed[s.i] ? ' (vertraut dir schon etwas)' : ''}`, tap: () => feedStray(s) };
  for (const t of SYS.trains) { const it = trainIt(t); if (it) return it; }
  for (const o of SYS.wst) { const it = wsIt(o); if (it) return it; }
  for (const o of SYS.snd) { const it = sndIt(o); if (it) return it; }
  for (const d of S.drops) { const it = dropIt(d); if (it) return it; }
  for (const g of S.graves) if (near(g, 40)) return { t: 'det', label: `✝ Dein Grab – hier bist du an Tag ${g.d} gestorben.`, tap: () => { } };
  if (SYS.shore()) { const rod = invCount('angel'); return { t: 'det', label: (rod ? '[E halten] Angeln · ' : '') + '[E] Ufer: Boot bauen' + (rod ? '' : ' (Angel fehlt zum Angeln)'), tap: SYS.boatMenu, ...(rod ? { dur: 5, verb: 'Angle', title: '', fin: SYS.fish } : {}) }; }
  return null;
};
SYS.objs = () => { if (G.scene !== 'world') return []; const S = sst(); const out = [];
  for (const t of SYS.trains) { const st = trSt(t); const L = trainPos(t, st.s); out.push({ key: 'lok' + t.i, k: st.ok ? 'lok' : 'lokw', x: L.x, y: L.y, a: L.a }); for (let w = 1; w <= 2; w++) { const p = trainPos(t, st.s - w * 120); out.push({ key: 'wg' + t.i + w, k: 'wagen', x: p.x, y: p.y, a: p.a }); } }
  for (const o of SYS.wst) out.push({ key: o, k: S.ws[o.i] ? 'wst' : 'wstw', x: o.x, y: o.y, a: o.a });
  for (const o of SYS.snd) out.push({ key: o, k: S.snd[o.i] ? 'snd' : 'sndw', x: o.x, y: o.y, a: o.a });
  for (const d of S.drops) out.push({ key: d, k: 'drop', x: d.x, y: d.y, a: 0.3 });
  for (const g of S.graves) out.push({ key: g, k: 'grab', x: g.x, y: g.y, a: (g.x % 7) / 7 });
  return out; };
SYS.mapMarks = () => { const S = sst(); const out = [];
  for (const t of SYS.trains) { const p = trainPos(t, trSt(t).s); out.push({ x: p.x, y: p.y, t: '🚂', l: t.n, c: trSt(t).ok ? '#81c784' : '#bdbdbd' }); }
  for (const o of SYS.wst) out.push({ x: o.x, y: o.y, t: '🌦', l: o.n, c: S.ws[o.i] ? '#81c784' : '#bdbdbd' });
  for (const o of SYS.snd) out.push({ x: o.x, y: o.y, t: '📡', l: o.n, c: S.snd[o.i] ? '#81c784' : '#bdbdbd' });
  for (const d of S.drops) out.push({ x: d.x, y: d.y, t: '📦', l: 'Versorgung', c: '#ffd54f' });
  if (S.dog && S.dog.mode === 'stay') out.push({ x: S.dog.x, y: S.dog.y, t: '🐕', l: S.dog.name, c: '#ffcc80' });
  return out; };
SYS.fx = (fx) => { if (SYS.forecast() && G.weather.next) fx.push(`🌦 Prognose: ${WNAME[G.weather.next]} in ~${Math.max(1, Math.round(G.weather.t / 60))} min`); if (P.rootT > 0) fx.push('🌿 Festgehalten!'); const d = sst().dog; if (d && d.mode !== 'gone') fx.push(`🐕 ${d.name} ${d.hp | 0} %${d.mode === 'stay' ? ' (wartet)' : ''}`); if (SYS.onTrain()) { const t = SYS.trains[P.train]; fx.push(`🚂 ${Math.abs(t.v * 0.12) | 0} km/h · Tank ${trSt(t).fuel | 0} %`); } };

// ---------- Hauptschleife & Speichern ----------
SYS.update = (dt) => { if (G.mode !== 'play') return; SYS.hookLife(); dogTick(dt); spawnTick(dt); rootTick(dt); weatherTick(); if (G.scene === 'world') alarmTick(dt); bunkerTick(dt); dayTick(); };
SYS.save = () => { const S = sst(); S.boats = SYS.boats.filter(c => WORLD.cars.includes(c)).map(c => [c.x | 0, c.y | 0, +c.a.toFixed(3), +c.fuel.toFixed(1), c.hp | 0]); if (S.dog && SYS.pet) { S.dog.x = SYS.pet.x | 0; S.dog.y = SYS.pet.y | 0; } return S; };
SYS.load = (d) => { for (const c of SYS.boats) { const i = WORLD.cars.indexOf(c); if (i >= 0) WORLD.cars.splice(i, 1); } SYS.boats = []; G.sys = Object.assign(SYS.fresh(), d || {}); SYS.pet = null; P.train = null; for (const b of G.sys.boats || []) mkBoat(b[0], b[1], b[2], b[3], b[4]); SYS.applyLv(); };
SYS.reset = () => SYS.load(null);

// ---------- Symbole ----------
XICON.angel = (c) => { c.strokeStyle = '#6d4c2f'; c.lineWidth = 3; c.beginPath(); c.moveTo(8, 56); c.lineTo(54, 8); c.stroke(); c.strokeStyle = '#ddd'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(54, 8); c.quadraticCurveTo(60, 30, 50, 48); c.stroke(); c.fillStyle = '#9e9e9e'; c.beginPath(); c.arc(20, 44, 5, 0, 7); c.fill(); c.fillStyle = '#e53935'; c.beginPath(); c.arc(50, 50, 3, 0, 7); c.fill(); };
const fishIcon = (c, body, fin, cooked) => { c.fillStyle = body; c.beginPath(); c.ellipse(28, 33, 20, 10, 0, 0, 7); c.fill(); c.fillStyle = fin; c.beginPath(); c.moveTo(46, 33); c.lineTo(58, 22); c.lineTo(58, 44); c.closePath(); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(16, 30, 2, 0, 7); c.fill(); if (cooked) { c.strokeStyle = '#3a1e0a'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(20 + i * 8, 26); c.lineTo(26 + i * 8, 40); c.stroke(); } } else { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(28, 29, 14, 3, 0, 0, 7); c.fill(); } };
XICON.fisch = (c) => fishIcon(c, '#7a9aa8', '#5a7a88');
XICON.bratfisch = (c) => { c.fillStyle = '#e0e0d8'; c.beginPath(); c.ellipse(32, 40, 28, 10, 0, 0, 7); c.fill(); fishIcon(c, '#b07a3a', '#8a5a2a', true); };
