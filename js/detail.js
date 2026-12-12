// ===== Etappe 4: Lebendige Welt – Türen, Fenster, Licht, Vorhänge, Spuren, Nässe & Kälte, Schmutz, Waffenpflege,
// Werfen, Ablegen auf Tischen, Kochen am Feuer, Sitzen & Liegen, Geräusche, Kofferradio mit Frequenzen =====
'use strict';
const DET = { tracks: [], trS: 0, barrels: [], cache: null, pose: null, fires: [] };
DET.st = () => G.det || (G.det = { b: {}, heard: {}, marks: [], rb: {}, cache: 0 });
const DSND = {
  glass() { if (!AUDIO.noise) return; AUDIO.noise(0.4, 4200, 1.2, 0.55, 'highpass'); for (let i = 0; i < 5; i++) setTimeout(() => AUDIO.tone(2200 + Math.random() * 1800, 1800, 0.12, 0.07, 'triangle'), 60 + i * 70 + Math.random() * 60); },
  creak() { if (!AUDIO.tone) return; AUDIO.tone(180, 260, 0.45, 0.06, 'sawtooth'); AUDIO.S.door(); },
  bang() { AUDIO.S.hit(); },
};

// ---------- Innenräume vorbereiten: Türen in Zimmerdurchgängen, Fensterzustand, Licht ----------
DET.prep = (I) => {
  if (I.doors) return I; I.doors = []; const W = I.W, H = I.H, g = I.grid; const rng = RNG(((I.b.seed || 1) * 7 + 4242) >>> 0);
  const fl = (x, y) => g[y] && g[y][x] === 0 && !I.furn.some(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h);
  const wall = (x, y) => x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1 || (g[y] && g[y][x] === 1);
  const noDoors = I.safe || ['bunker', 'ebunker'].includes(I.b.kind) || I.b.kind === 'eclipse';
  if (!noDoors) {
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 3; x++) if (g[y][x - 1] === 1 && g[y][x] === 0 && g[y][x + 1] === 0 && g[y][x + 2] === 1 && wall(x - 2, y) && wall(x + 3, y) && fl(x, y - 1) && fl(x, y + 1) && fl(x + 1, y - 1) && fl(x + 1, y + 1)) I.doors.push({ x, y, v: 0 });
    for (let x = 2; x < W - 2; x++) for (let y = 2; y < H - 3; y++) if (g[y - 1][x] === 1 && g[y][x] === 0 && g[y + 1][x] === 0 && g[y + 2][x] === 1 && wall(x, y - 2) && wall(x, y + 3) && fl(x - 1, y) && fl(x + 1, y) && fl(x - 1, y + 1) && fl(x + 1, y + 1)) I.doors.push({ x, y, v: 1 });
    I.doors = I.doors.slice(0, 10);
  }
  for (const d of I.doors) { d.open = rng() < 0.4; d.locked = !d.open && rng() < 0.12; d.own = false; d.broken = false; d.hp = d.locked ? 10 : 4; }
  I.wst = I.windows.map(() => 0); I.cur = false; I.lit = false; I.ups = rng() < 0.35; I.rev = (I.rev || 0) + 1; I.inv = 0;
  const S = DET.st().b[I.b.id]; if (S) { (S.d || []).forEach((v, i) => { const d = I.doors[i]; if (!d) return; d.open = !!(v & 1); d.locked = !!(v & 2); d.broken = !!(v & 4); d.own = !!(v & 8); if (d.broken) d.open = true; }); (S.w || []).forEach((v, i) => { if (i < I.wst.length) I.wst[i] = v; }); I.cur = !!S.c; I.lit = !!S.l; }
  return I;
};
DET.mark = (I) => { DET.st().b[I.b.id] = { d: I.doors.map(d => (d.open ? 1 : 0) | (d.locked ? 2 : 0) | (d.broken ? 4 : 0) | (d.own ? 8 : 0)), w: I.wst.slice(), c: I.cur ? 1 : 0, l: I.lit ? 1 : 0 }; I.rev = (I.rev || 0) + 1; };
DET.dbox = (d) => d.v === 0 ? { x: (d.x + 1) * T, y: (d.y + 0.5) * T, w: 2 * T, h: 8, a: 0 } : { x: (d.x + 0.5) * T, y: (d.y + 1) * T, w: 8, h: 2 * T, a: 0 };
DET.solid = (I, x, y, r, px, py) => { if (!I.doors) DET.prep(I); for (const d of I.doors) { if (d.open) continue; const p = circleOBB(x + px, y + py, r, DET.dbox(d)); if (p) { px += p[0]; py += p[1]; } } return [px, py]; };
DET.doorAt = (I, tx, ty) => I.doors && I.doors.some(d => !d.open && (d.v === 0 ? ty === d.y && (tx === d.x || tx === d.x + 1) : tx === d.x && (ty === d.y || ty === d.y + 1)));
DET.power = (I) => !!(G.powerOn || I.ups || I.b.kind === 'huette' && false);
DET.light = (I) => { if (!I.doors) DET.prep(I); return I.lit && DET.power(I) ? 0.8 : 0; };
DET.swPos = (I) => { if (I.swX === undefined) { I.swX = [2, -2, 3, -3, 4, 1].map(k => I.doorX + k).find(x => x > 0 && x < I.W - 1 && !I.windows.some(w => w[0] === x && w[1] === I.H - 1)) ?? I.doorX + 2; } return [I.swX * T + T / 2, (I.H - 1) * T - 6]; };
const winIn = (I, x, y) => [(x + 0.5) * T + (x === 0 ? T * 0.8 : x === I.W - 1 ? -T * 0.8 : 0), (y + 0.5) * T + (y === 0 ? T * 0.8 : y === I.H - 1 ? -T * 0.8 : 0)];
DET.breakWin = (I, i, quiet) => { if (I.wst[i] !== 0) return false; I.wst[i] = 1; DET.mark(I); DSND.glass(); const [x, y] = winIn(I, ...I.windows[i]); (I.decals2 = I.decals2 || []).push({ x, y, t: 'drop', col: '#cfe3ee', r: 7, s: R.int(1, 1e6), a: R.range(0, TAU) }); if (!quiet) noise(P.x, P.y, 500); return true; };
DET.rayWall = (tx, ty) => { const I = G.I; if (!I || !I.wst) return; const i = I.windows.findIndex(([x, y]) => x === tx && y === ty); if (i >= 0 && DET.breakWin(I, i)) hintOnce('glas', '🪟 Fenster zerschossen – kaputte Fenster lassen Zombies herein! Mit 2 Brettern verbarrikadieren.'); };

// ---------- Interaktion im Innenraum ----------
const SURF = ['table', 'desk', 'counter', 'nightstand', 'kitchen', 'workbench', 'register', 'trader'];
const SEAT = { sofa: 'sit', pew: 'sit', bed: 'lie', hbed: 'lie', cot: 'lie', toilet: 'sit' };
DET.interactI = (maxD) => {
  const I = G.I; if (!I) return null; if (!I.doors) DET.prep(I); let best = null, bd = maxD;
  const take = (d, it) => { if (d < bd) { bd = d; best = it; } };
  if (!I.safe && !I.nosw && !['bunker', 'ebunker'].includes(I.b.kind)) { const [sx, sy] = DET.swPos(I); take(dist(P.x, P.y, sx, sy) - 8, { t: 'det', label: `[E] Lichtschalter (${I.lit ? 'an' : 'aus'})`, tap: () => DET.toggleLight(I) }); }
  for (const d of I.doors) { if (d.broken) continue; const b = DET.dbox(d); const dd = dist(P.x, P.y, b.x, b.y) - 8; if (dd > 44) continue;
    if (d.locked && !d.own) take(dd, hasBar() ? { t: 'det', label: '[E halten] 🔒 Tür aufbrechen (Brechstange)', dur: CHR.has('schreiner') ? 1.4 : 2.4, verb: 'Breche', title: 'Tür auf', pry: true, fin: () => { d.locked = false; d.open = true; DET.mark(I); AUDIO.S.crash(); noise(P.x, P.y, 420); msg('Tür aufgebrochen!', 'good'); } } : { t: 'locked', label: '🔒 Die Tür ist abgeschlossen – du brauchst eine Brechstange' });
    else if (d.locked) take(dd, { t: 'det', label: '[E] Tür aufschließen', tap: () => { d.locked = false; d.own = false; d.open = true; DET.mark(I); DSND.creak(); msg('Tür aufgeschlossen.'); } });
    else if (!d.open) take(dd, { t: 'det', label: '[E] Tür öffnen · [E halten] vorsichtig öffnen (leise)', dur: 1.1, verb: 'Öffne', title: 'Tür leise', tap: () => DET.setDoor(I, d, true, false), fin: () => DET.setDoor(I, d, true, true) });
    else take(dd, { t: 'det', label: '[E] Tür schließen · [E halten] schließen & abschließen', dur: 1.1, verb: 'Schließe', title: 'Tür ab', tap: () => DET.setDoor(I, d, false, false), fin: () => { if (DET.setDoor(I, d, false, true)) { d.locked = true; d.own = true; DET.mark(I); msg('🔒 Tür abgeschlossen – Zombies müssen sie erst einschlagen.', 'good'); } } }); }
  I.windows.forEach(([x, y], i) => { const [wx, wy] = winIn(I, x, y); const dd = dist(P.x, P.y, wx, wy) + 12; if (dd > 42) return; const s = I.wst[i];
    const board = { dur: 2.2, verb: 'Vernagle', title: 'Fenster', fin: () => { const nb = CHR.boards(); if (invCount('bretter') < nb) { msg(`Du brauchst ${nb} Bretter (Baumarkt, Lagerhallen, Werkstätten).`, 'warn'); return; } invTake('bretter', nb); I.wst[i] = 2; DET.mark(I); AUDIO.S.hit(); noise(P.x, P.y, 300); msg('Fenster verbarrikadiert – hier kommt kein Zombie mehr durch.', 'good'); } };
    const cur = () => { I.cur = !I.cur; DET.mark(I); AUDIO.S.search(); msg(I.cur ? 'Vorhänge zugezogen – Licht sieht man draußen nicht mehr.' : 'Vorhänge offen.'); };
    if (s === 2) take(dd, { t: 'det', label: '[E] Vorhänge ' + (I.cur ? 'öffnen' : 'zuziehen') + ' · [E halten] Bretter abnehmen', dur: 1.6, verb: 'Entferne', title: 'Bretter', tap: cur, fin: () => { I.wst[i] = 1; DET.mark(I); invAdd(mkItem('bretter', 1)) || 0; AUDIO.S.hit(); msg('Bretter abgenommen (1 Brett ist heil geblieben).'); } });
    else take(dd, Object.assign({ t: 'det', label: (s === 1 ? '🪟 Fenster kaputt · ' : '[E] Vorhänge ' + (I.cur ? 'öffnen' : 'zuziehen') + ' · ') + '[E halten] verbarrikadieren (2 Bretter)', tap: s === 1 ? () => msg('Das Fenster ist eingeschlagen. Halte E mit 2 Brettern, um es zu vernageln.', 'warn') : cur }, board)); });
  for (const f of I.furn) { const cx = clamp(P.x, f.x * T, (f.x + f.w) * T), cy = clamp(P.y, f.y * T, (f.y + f.h) * T); const dd = dist(P.x, P.y, cx, cy); if (dd > 36) continue;
    if (SEAT[f.type] && !(f.type === 'cot' && I.safe)) { const night = G.time / 60 >= 19 || G.time / 60 < 7; const sl = night && (f.type === 'bed' || f.type === 'hbed' || f.type === 'cot' || f.type === 'sofa'); take(dd + 4, { t: 'det', label: (SEAT[f.type] === 'lie' ? '[E] Hinlegen' : '[E] Hinsetzen') + (sl ? ` · [E halten] ${f.type === 'sofa' ? 'Auf dem Sofa schlafen' : 'Schlafen'} (Gefahr ${Math.round(CHR.risk() * 100)} %)` : ''), tap: () => DET.setPose(SEAT[f.type], f), ...(sl ? { dur: 1.2, verb: 'Lege', title: 'mich schlafen', fin: () => { DET.setPose(SEAT[f.type] === 'lie' ? 'lie' : 'sit', f); CHR.sleepHere(f.type === 'sofa' ? 'sofa' : 'bed'); } } : {}) }); }
    if (f.type === 'sink' || f.type === 'tub') take(dd + 2, { t: 'det', label: `[E] Waschen${P.dirt > 5 ? ` (Schmutz ${P.dirt | 0} %)` : ''}`, tap: () => DET.wash('Du wäschst dich am ' + (f.type === 'tub' ? 'Badewannenrand' : 'Waschbecken') + '.') }); }
  return best;
};
DET.setDoor = (I, d, open, quiet) => {
  if (!open) { const b = DET.dbox(d); if (circleOBB(P.x, P.y, 7, b) || I.zombies.some(z => z.alive && circleOBB(z.x, z.y, 8, b))) { msg('Da steht etwas in der Tür.', 'warn'); return false; } }
  d.open = open; if (open) { d.locked = false; d.own = false; } DET.mark(I);
  if (quiet) { AUDIO.S.search(); msg(open ? 'Tür vorsichtig geöffnet – kein Laut.' : 'Tür leise geschlossen.'); } else { DSND.creak(); noise(P.x, P.y, 260); }
  return true;
};
DET.toggleLight = (I) => { I.lit = !I.lit; DET.mark(I); AUDIO.S.empty(); if (I.lit && !DET.power(I)) msg('Klick … kein Strom. (Die Stadt hat erst wieder Strom, wenn das Kraftwerk läuft.)', 'warn'); else msg(I.lit ? '💡 Licht an.' + (isNight() && !I.cur ? ' Nachts sieht man das weit – Vorhänge zuziehen!' : '') : 'Licht aus.'); };

// ---------- Sitzen & Liegen ----------
DET.setPose = (k, f) => { if (P.car || G.search) return; P.pose = k; P.poseF = f || null; P.sneak = false; AUDIO.S.step(); msg(k === 'lie' ? 'Du legst dich hin – Zombies sehen dich schwer. (Bewegen = aufstehen)' : 'Du setzt dich hin und ruhst dich aus. (Bewegen = aufstehen)'); };
DET.stand = () => { if (!P.pose) return; P.pose = null; P.poseF = null; };
DET.togglePose = () => { if (P.car || P.ride) return; if (P.pose) { DET.stand(); msg('Du stehst auf.'); } else DET.setPose('lie'); };
DET.eyeDrop = () => P.pose === 'lie' ? 40 : P.pose === 'sit' ? 22 : 0;
DET.sightK = () => (P.pose === 'lie' ? 0.35 : P.pose === 'sit' ? 0.8 : 1) * (1 + (P.dirt || 0) / 400);

// ---------- Weltobjekte: Regentonnen an Häusern, Versteck der Zahlenstation ----------
DET.gen = (seed) => {
  const rng = RNG((seed ^ 0xd37a11) >>> 0); DET.barrels = []; DET.cache = null; DET.fires = WORLD.props.filter(p => p.t === 'fire');
  for (const b of WORLD.buildings) { if (b.kind !== 'house' || !b.door || rng() > 0.2) continue; const px = -b.door.ny, py = b.door.nx; const s = rng() < 0.5 ? 1 : -1; const x = b.door.x + b.door.nx * 26 + px * s * 70, y = b.door.y + b.door.ny * 26 + py * s * 70; if (inWater(x, y)) continue; DET.barrels.push({ i: DET.barrels.length, x, y, a: rng.range(0, TAU) }); }
  for (let k = 0; k < 80 && !DET.cache; k++) { const x = rng.range(GEO.W * 0.15, GEO.W * 0.85), y = rng.range(GEO.H * 0.15, GEO.H * 0.85); if (!inYellow(x, y) || inWater(x, y) || !inForest(x, y)) continue; if (WORLD.bhash.query(x - 80, y - 80, x + 80, y + 80).length) continue; DET.cache = { x, y, a: rng.range(0, TAU) }; }
};
DET.objs = () => { const out = DET.barrels.map(b => ({ key: b, x: b.x, y: b.y, k: 'rbarrel', a: b.a })); if (DET.cache && !DET.st().cache) out.push({ key: DET.cache, x: DET.cache.x, y: DET.cache.y, k: 'cache', a: DET.cache.a }); return out; };
DET.mapMarks = () => { const S = DET.st(); const out = (S.marks || []).map(m => ({ x: m.x, y: m.y, t: '📻', l: m.l, c: '#ffcc80' })); if (DET.cache && S.heard.num && !S.cache) out.push({ x: DET.cache.x, y: DET.cache.y, t: '⌗', l: 'Zahlenstation: Versteck', c: '#ffcc80' }); return out; };
const lvl = (b) => DET.st().rb[b.i] || 0;

// ---------- Interaktion draußen: Regentonne, Versteck, Kochen am Feuer, Waschen im Wasser ----------
const COOK = { rohfleisch: 'fleisch', kartoffel: 'bratkartoffel', dreckwasser: 'wasser', fisch: 'bratfisch' };
DET.fireNear = (r = 75) => { if (G.scene !== 'world') return false; for (const p of DET.fires) if (Math.abs(p.x - P.x) < r && Math.abs(p.y - P.y) < r && dist2(p.x, p.y, P.x, P.y) < r * r) return true; for (const l of BUILD.lamps || []) if (l.k === 'fire' && Math.abs(l.z - (P.bz || 0)) < 80 && dist2(l.x, l.y, P.x, P.y) < r * r) return true; return false; };
DET.interact = () => {
  if (G.scene !== 'world' || P.car) return null;
  for (const b of DET.barrels) { if (Math.abs(b.x - P.x) > 50 || Math.abs(b.y - P.y) > 50 || dist2(b.x, b.y, P.x, P.y) > 40 * 40) continue; return { t: 'det', label: `[E] Regentonne: Wasser schöpfen (${lvl(b) | 0} %)`, tap: () => { const S = DET.st(); if (lvl(b) < 25) { msg('Kaum Wasser drin – warte auf Regen.', 'warn'); return; } if (!invAdd(mkItem('wasser', 1))) { msg('Inventar voll.', 'warn'); return; } S.rb[b.i] = lvl(b) - 25; AUDIO.S.drink(); msg('Regenwasser abgefüllt (+1 Wasserflasche).', 'good'); } }; }
  const c = DET.cache; if (c && !DET.st().cache && dist2(c.x, c.y, P.x, P.y) < 45 * 45) return { t: 'det', label: '[E halten] Vergrabene Kiste ausgraben', dur: 3, verb: 'Grabe', title: 'Kiste aus', fin: () => { const S = DET.st(); S.cache = 1; P.caps += 300; UI.openLoot(rollLoot('stash', R, 5).concat([mkItem('kofferradio')]), 'Kiste der Zahlenstation'); msg('📻 Die Zahlen haben nicht gelogen: +300 D-Mark und eine volle Kiste!', 'good'); save(true); } };
  if (DET.fireNear()) { const n = P.inv.reduce((s, it) => s + (it && COOK[it.id] ? it.q : 0), 0); if (n) return { t: 'det', label: `[E halten] Am Feuer kochen (${n}×: Fleisch braten, Kartoffeln braten, Wasser abkochen)`, dur: 2.6, verb: 'Koche', title: 'am Feuer', fin: DET.cook }; }
  if (!P.pose && (P.dirt || 0) > 15) for (const [dx, dy] of [[45, 0], [-45, 0], [0, 45], [0, -45]]) if (inWater(P.x + dx, P.y + dy)) return { t: 'det', label: `[E] Im Wasser waschen (Schmutz ${P.dirt | 0} %)`, tap: () => DET.wash('Du wäschst dir den Dreck im Wasser ab.') };
  return null;
};
DET.cook = () => { let n = 0; for (let i = 0; i < P.inv.length; i++) { const it = P.inv[i]; if (!it || !COOK[it.id]) continue; const to = COOK[it.id]; n += it.q; const q = it.q; P.inv[i] = null; if (P.weapon === it) P.weapon = null; if (!invAdd(mkItem(to, q))) { P.inv[i] = mkItem(to, q); } } AUDIO.S.eat(); noise(P.x, P.y, 160); msg(`🔥 ${n} Sachen zubereitet – gebratenes Essen macht viel satter, abgekochtes Wasser ist sauber.`, 'good'); };
DET.wash = (t) => { P.dirt = 0; P.wet = Math.min(100, (P.wet || 0) + 25); AUDIO.S.drink(); msg(t + ' Sauber! (Schmutz lockt Zombies mit dem Geruch an.)', 'good'); };
DET.raw = () => { if (R() < 0.35) { P.infect = Math.min(100, (P.infect || 0) + 6); P.food = Math.max(0, P.food - 6); msg('🤢 Rohes Fleisch – dir wird übel. Brate es lieber am Feuer.', 'warn'); } };

// ---------- Waffen verschmutzen & Ladehemmung ----------
DET.jam = (it, d) => {
  if (d.type !== 'gun' || it.horde) return false;
  if (it.jam) { AUDIO.S.empty(); P.fireT = 0.3; hintOnce('jam' + ((G.time / 30) | 0), '⚠ Ladehemmung! Drück R zum Durchladen. Ein Reinigungsset hilft gegen Schmutz.', 'warn'); return true; }
  const wet = (G.scene === 'world' && (G.weather.rain > 0.3 || G.weather.snow > 0.3)) ? 2 : 1; it.dr = Math.min(1, (it.dr || 0) + (0.0035 * wet + (d.auto ? 0 : 0.002)) * CHR.dirtK());
  if (it.dr > 0.35 && R() < (it.dr - 0.35) * 0.12) { it.jam = 1; AUDIO.S.empty(); P.fireT = 0.3; msg('⚠ Ladehemmung! Die Waffe ist verdreckt – R = durchladen, Reinigungsset benutzen.', 'warn'); return true; }
  return false;
};
DET.unjam = (it) => { if (!it || !it.jam) return false; it.jam = 0; P.reloadT = 0.7; AUDIO.S.reload(); P.reloadDone = null; msg('Durchgeladen.'); return true; };
DET.clean = (kit) => { const g = (P.weapon && (P.weapon.dr || P.weapon.jam)) ? P.weapon : P.inv.filter(i => i && ITEMS[i.id].w && ITEMS[i.id].w.type === 'gun').sort((a, b) => (b.dr || 0) - (a.dr || 0))[0]; if (!g || !(g.dr > 0.02 || g.jam)) { msg('Deine Waffen sind sauber.'); return; } g.dr = 0; g.jam = 0; kit.q--; if (kit.q <= 0) invRemove(kit); AUDIO.S.reload(); msg(`${XTR.name(g)} gereinigt und geölt – keine Ladehemmungen mehr.`, 'good'); };
DET.dirtTxt = (it) => it.dr > 0.05 ? `Verschmutzung ${Math.round(it.dr * 100)} %${it.jam ? ' · LADEHEMMUNG' : ''}` : '';

// ---------- Werfen & Ablegen ----------
const THROW = ['dreckwasser', 'handy', 'uhr', 'zigaretten', 'klebeband', 'bretter', 'batterie'];
DET.throwKey = () => { if (P.car || G.panel) return; const s = UI.sel && !UI.sel.equip && P.inv.includes(UI.sel) ? UI.sel : null; const it = s || THROW.map(id => P.inv.find(i => i && i.id === id)).find(Boolean) || P.inv.filter(i => i && i !== P.weapon && ITEMS[i.id].cat === 'misc').sort((a, b) => ITEMS[a.id].v - ITEMS[b.id].v)[0]; if (!it) { msg('Nichts zum Werfen dabei (z. B. Handy, Uhr, Batterien, Bretter).', 'warn'); return; } DET.throw(it); };
DET.throw = (it) => {
  if (P.car) return; let one = it; if (it.q > 1) { it.q--; one = Object.assign({}, it, { q: 1 }); } else invRemove(it);
  const a = P.a; let d = 240; if (G.scene === 'interior') { for (let t = 0; t < d; t += 8) { const tx = Math.floor((P.x + Math.cos(a) * t) / T), ty = Math.floor((P.y + Math.sin(a) * t) / T); if (tx < 0 || ty < 0 || tx >= G.I.W || ty >= G.I.H || G.I.grid[ty][tx] === 1 || DET.doorAt(G.I, tx, ty)) { d = Math.max(0, t - 10); break; } } }
  else for (const b of WORLD.bhash.query(P.x - 260, P.y - 260, P.x + 260, P.y + 260)) { const t = rayOBB(P.x, P.y, Math.cos(a), Math.sin(a), b); if (t < d) d = Math.max(0, t - 10); }
  const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; const e = { x, y, a: R.range(0, TAU), item: one };
  if (G.scene === 'interior') G.I.items.push(e); else { WORLD.items.push(e); WORLD.ihash.insert(e, x, y, x, y); }
  AUDIO.S.swing(); setTimeout(() => { AUDIO.S.hit(); }, 380); noise(x, y, 480); if (G.scene === 'interior') { const I = G.I; I.windows.forEach(([wx, wy], i) => { const [cx, cy] = winIn(I, wx, wy); if (dist(cx, cy, x, y) < 30) DET.breakWin(I, i); }); }
  msg(`${ITEMS[one.id].n} geworfen – das Geräusch lenkt Zombies ab.`); hintOnce('throw', 'Tipp: Geworfene Sachen machen dort Lärm, wo sie landen – Zombies laufen hin.', 'good');
};
DET.surface = () => { if (G.scene !== 'interior' || !G.I) return null; let best = null, bd = 40; for (const f of G.I.furn) { if (!SURF.includes(f.type)) continue; const cx = clamp(P.x, f.x * T, (f.x + f.w) * T), cy = clamp(P.y, f.y * T, (f.y + f.h) * T); const d = dist(P.x, P.y, cx, cy); if (d < bd) { bd = d; best = f; } } return best; };
DET.onDrop = (e) => { const f = DET.surface(); if (!f) return; e.x = (f.x + f.w / 2) * T + R.range(-f.w * 8, f.w * 8); e.y = (f.y + f.h / 2) * T + R.range(-f.h * 8, f.h * 8); e.z = ({ table: 24, desk: 24, counter: 34, nightstand: 22, kitchen: 30, workbench: 30, register: 30, trader: 34 })[f.type] || 26; msg(`${ITEMS[e.item.id].n} auf ${f.n === f.type ? 'den Tisch' : f.n} gelegt.`); };

// ---------- Kofferradio ----------
const FREQ = [['87,6', 'Notfunk'], ['91,2', 'Radio Ratingen (Musik)'], ['96,6', 'Wetterdienst'], ['103,3', 'Militärfunk'], ['108,0', '??? (Rauschen)']];
DET.radio = () => { UI.info('📻 Kofferradio', `<p class="muted">Dreh am Regler – jede Frequenz sendet etwas anderes. Batterien halten ewig, das Radio verrät aber nichts zweimal am selben Tag.</p><div class="row" style="flex-wrap:wrap;gap:6px">${FREQ.map((f, i) => `<button class="btn" onclick="DET.tune(${i})">${f[0]} MHz<br><small>${f[1]}</small></button>`).join('')}</div><div id="radout" class="talkh" style="margin-top:10px;min-height:60px;white-space:pre-wrap">…Rauschen…</div>`); };
const NOT = ['„…an alle, die das hören: In den Wäldern gibt es Verstecke mit Vorräten. Ich markiere euch eins …“', '„Hier spricht Familie Krause. Wir haben es nicht geschafft. Unsere Vorräte liegen im Versteck – nehmt sie …“', '„…Mayday, Mayday … wir sitzen fest … die Kiste mit Munition ist im Versteck, Koordinaten folgen …“'];
DET.tune = (i) => {
  const out = document.getElementById('radout'); const S = DET.st(); const day = G.day; const say = (t) => { if (out) out.textContent = t; }; AUDIO.noise && AUDIO.noise(0.3, 2000, 0.5, 0.12, 'bandpass');
  if (i === 0) { if (S.heard['n' + day]) { say('…Rauschen… (Heute kommt hier nichts mehr.)'); return; } S.heard['n' + day] = 1; const vs = WORLD.buildings.filter(b => b.kind === 'versteck' && !S.marks.some(m => m.id === b.id)); const b = vs.sort((a, c) => dist2(a.x, a.y, P.x, P.y) - dist2(c.x, c.y, P.x, P.y))[0]; if (b && R() < 0.75) { S.marks.push({ id: b.id, x: b.x, y: b.y, l: 'Funkhinweis: Versteck' }); say(R.pick(NOT) + '\n\n→ Auf deiner Karte ist jetzt ein 📻-Versteck markiert.'); } else say('„…hier spricht der Notfunk Lintorf. Bleibt in euren Häusern, macht nachts kein Licht und haltet die Vorhänge zu …“'); return; }
  if (i === 1) { say('♪ Radio Ratingen spielt alte Schlager. Für ein paar Minuten vergisst du alles. (Ausdauer voll)'); P.stam = 100; if (AUDIO.tone) [392, 440, 494, 523, 494, 440, 392, 330, 392].forEach((f, k) => setTimeout(() => AUDIO.tone(f, f, 0.32, 0.07, 'triangle'), k * 330)); return; }
  if (i === 2) { const w = G.weather; if (!w.next) { const r = R(); w.next = r < 0.5 ? 'klar' : r < 0.72 ? 'regen' : r < 0.88 ? 'nebel' : 'schnee'; } const n = { klar: 'Auflockerung, trocken', regen: 'Regen', nebel: 'dichter Nebel', schnee: 'Schneesturm – zieht euch warm an!' }[w.next]; say(`„Der Wetterdienst meldet: Aktuell ${SURV.weatherName() || 'trocken'}. In etwa ${Math.max(1, Math.round(w.t / 60))} Minuten: ${n}.“`); return; }
  if (i === 3) { if (WORLD.ebase) { S.marks = S.marks.filter(m => m.id !== 'eb'); S.marks.push({ id: 'eb', x: WORLD.ebase.x, y: WORLD.ebase.y, l: 'Militärfunk: Feindbasis' }); } const e = EV.cur && EV.cur.x !== undefined ? EV.cur : null; say('„…Einheit Falke an Basis: Sektor gesichert, Patrouillen laufen. Zivilisten bleiben fern …“' + (WORLD.ebase ? '\n\n→ Die feindliche Militärbasis ist auf deiner Karte markiert.' : '') + (e ? `\n„…Auffälligkeit gemeldet: ${e.n || 'Ereignis'} …“` : '')); return; }
  if (i === 4) { const h = Math.floor(G.time / 60) % 24; if (h !== 3) { say('…nur Rauschen…\n(Man erzählt sich, dass hier nachts um 03:33 jemand Zahlen vorliest.)'); return; } if (!DET.cache) { say('…Rauschen…'); return; } const gx = Math.round(DET.cache.x / 100), gy = Math.round(DET.cache.y / 100); S.heard.num = 1; say(`Eine monotone Frauenstimme: „${String(gx).split('').join(' ')} … ${String(gy).split('').join(' ')} … ${String(gx).split('').join(' ')} … ${String(gy).split('').join(' ')} …“\n\n→ Du schreibst die Zahlen mit. Es sind Koordinaten! (Karte: ⌗)`); if (AUDIO.tone) for (let k = 0; k < 6; k++) setTimeout(() => AUDIO.tone(880, 880, 0.15, 0.05, 'sine'), k * 400); }
};

// ---------- Spuren: Fußabdrücke, Reifenspuren, Blutspuren, Schlamm, Rauch ----------
let trD = 0, tireD = 0, lastP = null, lastC = null, bloodT = 0, smokeT = 0, sndT = 0, animT = 20, genT = 0, nightBreakT = 25, bashT = 0, litT = 0, rbT = 0;
const addTrack = (x, y, a, t, col) => { DET.trS++; const tr = { x, y, t, col, r: 3, sx: t === 'tire' ? 4.5 : 2.6, sz: t === 'tire' ? 12 : 5, a: Math.PI / 2 - a, s: DET.trS }; if (G.scene === 'interior') { const L = G.I.decals2 = G.I.decals2 || []; L.push(tr); if (L.length > 350) L.shift(); } else { DET.tracks.push(tr); if (DET.tracks.length > 160) DET.tracks.shift(); } };
DET.decals = (list) => { if (!DET.tracks.length) return list; const out = list.slice(-(400 - DET.tracks.length)).concat(DET.tracks); out.sig = list.length + '/' + (list.length ? list[list.length - 1].s : 0) + '/' + DET.trS; return out; };
const offRoad = (x, y) => typeof roadDist === 'function' ? roadDist(x, y, 200)[0] > 70 : true;
function tracks(dt) {
  const w = G.weather; const wetG = G.scene === 'world' && (w.rain > 0.3 || w.snow > 0.2);
  if (!P.car) { if (lastP) { trD += dist(lastP[0], lastP[1], P.x, P.y); } lastP = [P.x, P.y];
    if (G.scene === 'world' && wetG && offRoad(P.x, P.y) && P.moving && !CHR.mudFree()) P.mudS = 30;
    if (trD > 26 && P.moving && !P.fly && !(P.bz > 2)) { trD = 0; const side = (P.stepSide = -(P.stepSide || 1)); const ox = Math.cos(P.a + Math.PI / 2) * 4 * side, oy = Math.sin(P.a + Math.PI / 2) * 4 * side;
      if ((G.scene === 'world' && wetG) || (P.mudS > 0)) { addTrack(P.x + ox, P.y + oy, P.a, 'foot', w.snow > 0.2 && G.scene === 'world' ? '#5a6068' : '#2e2418'); if (G.scene === 'interior') P.mudS--; } } }
  else { lastP = null; const c = P.car; if (!c.heli && !c.boat) { if (lastC && lastC.c === c) tireD += dist(lastC.x, lastC.y, c.x, c.y); lastC = { c, x: c.x, y: c.y }; const off = offRoad(c.x, c.y);
    if (tireD > 22 && (wetG || off)) { tireD = 0; const px = Math.cos(c.a + Math.PI / 2) * 11, py = Math.sin(c.a + Math.PI / 2) * 11; const col = w.snow > 0.2 ? '#4a5058' : '#2a2219'; addTrack(c.x + px, c.y + py, c.a, 'tire', col); addTrack(c.x - px, c.y - py, c.a, 'tire', col); }
    const sp = Math.hypot(c.vx || 0, c.vy || 0) || Math.abs(c.spd || 0); if (off && (w.rain > 0.15 || inForest(c.x, c.y)) && sp > 60 && R() < dt * 14) G.parts.push({ t: 'mud', x: c.x - Math.cos(c.a) * 30 + R.range(-10, 10), y: c.y - Math.sin(c.a) * 30 + R.range(-10, 10), vx: -Math.cos(c.a) * 60 + R.range(-40, 40), vy: -Math.sin(c.a) * 60 + R.range(-40, 40), life: 0.8, r: 4 }); } }
  bloodT -= dt; if (bloodT <= 0) { bloodT = 0.6; const list = G.scene === 'interior' ? G.I.zombies : G.zombies; for (const z of list) { if (!z.alive || z.hp > z.maxhp * 0.5 || z.T.human || Math.abs(z.x - P.x) > 1500 || Math.abs(z.y - P.y) > 1500) continue; if (z.lastB && dist2(z.lastB[0], z.lastB[1], z.x, z.y) < 30 * 30) continue; z.lastB = [z.x, z.y]; addDecal(z.x + R.range(-4, 4), z.y + R.range(-4, 4), 'drop', z.type === 'glow' ? '#4a6a20' : '#5a0808', R.range(1.5, 3)); } }
  smokeT -= dt; if (smokeT <= 0 && G.scene === 'world') { smokeT = 0.35; const r = 1400; for (const p of DET.fires) if (Math.abs(p.x - P.x) < r && Math.abs(p.y - P.y) < r) G.parts.push({ t: 'fsmoke', x: p.x + R.range(-4, 4), y: p.y + R.range(-4, 4), vx: R.range(-8, 8) + 10, vy: R.range(-8, 8) + 6, life: 2.4, r: 5 }); for (const l of BUILD.lamps || []) if (l.k === 'fire' && Math.abs(l.x - P.x) < r && Math.abs(l.y - P.y) < r) G.parts.push({ t: 'fsmoke', x: l.x, y: l.y, z: l.z, vx: R.range(-8, 8) + 10, vy: R.range(-8, 8) + 6, life: 2.4, r: 5 }); }
}

// ---------- Nässe, Körpertemperatur, Schmutz ----------
const WARM = { lederjacke: 1.2, motorrad: 1.2, feuerwehr: 1.5, bwweste: 0.6, sek: 0.8, exo: 1, abc: 1.5 };
const DRY = { feuerwehr: 0.5, abc: 0.1, motorrad: 0.6, exo: 0.5 };
function body(dt) {
  const w = G.weather; const out = G.scene === 'world' && !P.car; const fire = DET.fireNear(110); const arm = P.armor ? P.armor.id : null;
  P.wet = P.wet || 0; P.temp = P.temp || 37; P.dirt = P.dirt || 0;
  if (fire) P.wet = Math.max(0, P.wet - dt * 3); else if (out && (w.rain > 0.2 || w.snow > 0.2)) P.wet = Math.min(100, P.wet + (w.rain * 2 + w.snow * 1.4) * dt * (DRY[arm] ?? 1) * CHR.dry() * CHR.coldK() * (fire ? 0.3 : 1)); else P.wet = Math.max(0, P.wet - dt * (fire ? 6 : !out ? 1.2 : 0.35));
  if (out && P.moving && w.rain > 0.3 && offRoad(P.x, P.y)) P.dirt = Math.min(100, P.dirt + dt * 0.22); if (out && w.rain > 0.5 && !P.moving) P.dirt = Math.max(0, P.dirt - dt * 0.2);
  let tg = 37; if (out) { if (isNight()) tg -= 1.3; tg -= w.snow * 2 + w.rain * 0.4; } tg -= (P.wet / 100) * (out ? 1.5 : 0.7); if (fire) tg += 3.6; if (G.scene === 'interior') tg += G.I && DET.light(G.I) ? 0.6 : 0.3; if (P.car) tg += 0.8; tg += ((WARM[arm] || 0) + CHR.warm()) * (tg < 37 ? 1 : 0.3); if (tg < 37 && CHR.coldK() < 1) tg = 37 - (37 - tg) * CHR.coldK(); if (P.sprinting) tg += 0.6; if (P.pose === 'lie' && out) tg -= 0.4; if (G.sleeping) tg += 0.5;
  if (out && !isNight() && w.rain < 0.1 && w.snow < 0.1 && w.fog < 0.2 && (arm === 'exo' || arm === 'abc' || arm === 'sek') && P.sprinting) tg += 2.2;
  tg = clamp(tg, 32, 40); P.temp += (tg - P.temp) * Math.min(1, dt * (tg > P.temp ? 0.012 : 0.005));
  if (P.temp < 35.2 && !G.god) { P.hp = Math.max(1, P.hp - dt * (P.temp < 34 ? 0.12 : 0.04)); P.stam = Math.max(0, P.stam - dt * 1.5); hintOnce('kalt' + G.day, '🥶 Du bist unterkühlt! Geh ins Warme, zum Feuer oder zieh dir eine Jacke an.', 'warn'); }
  if (P.temp > 38.6 && !G.god) { P.stam = Math.max(0, P.stam - dt * 3); hintOnce('heiss' + G.day, '🥵 Dir ist zu heiß – langsamer machen.', 'warn'); }
  if ((P.dirt || 0) > 50 && (P.wounds || []).some(x => !x.b)) P.infect = Math.min(100, (P.infect || 0) + dt * 0.02);
}
DET.fx = (fx) => { SYS.fx(fx); if (P.wet > 15) fx.push(`💧 Nass ${P.wet | 0} %`); if (P.temp && P.temp < 36) fx.push(`🥶 ${P.temp < 35.2 ? 'Unterkühlt' : 'Kalt'} ${P.temp.toFixed(1)} °C`); if (P.temp > 38) fx.push(`🥵 Überhitzt ${P.temp.toFixed(1)} °C`); if (P.dirt > 30) fx.push(`🟤 Schmutzig ${P.dirt | 0} % (Zombies riechen dich)`); if (P.pose) fx.push(P.pose === 'lie' ? 'Liegt' : 'Sitzt'); };
DET.onKill = (z, melee) => { if (melee && dist2(z.x, z.y, P.x, P.y) < 60 * 60) P.dirt = Math.min(100, (P.dirt || 0) + 2.5); };

// ---------- Geräusche: Generatoren, Tiere in der Nacht ----------
function sounds(dt) {
  if (!AUDIO.ok || !AUDIO.tone) return;
  genT -= dt; if (genT <= 0) { genT = 0.5; if (G.scene === 'world' && WORLD.plots && typeof BUILD !== 'undefined') { let bd = 700 * 700; for (const pl of WORLD.plots) { const st = BUILD.plots[pl.id]; if (!st || Math.abs(pl.x - P.x) > 1100 || Math.abs(pl.y - P.y) > 1100) continue; for (const q of st.pieces) { const D = PIECES[q.t]; if (!D || D.k !== 'generator' || !q.o) continue; if (isMine(pl.id) && !(G.power && G.power.on && G.power.fuel > 0)) continue; const w = pieceWorld(pl, q); const d = dist2(w.x, w.y, P.x, P.y); if (d < bd) bd = d; } } if (bd < 700 * 700) { const v = 0.05 * (1 - Math.sqrt(bd) / 700); AUDIO.tone(52, 50, 0.55, v, 'sawtooth'); AUDIO.tone(104, 100, 0.55, v * 0.5, 'square'); } } }
  animT -= dt; if (animT <= 0) { animT = R.range(16, 40); if (G.scene !== 'world' || !isNight() || P.car) return; const pan = R.range(-0.9, 0.9), k = R(); const f = inForest(P.x, P.y) ? 1 : 0.6;
    if (k < 0.45) { AUDIO.tone(420, 380, 0.35, 0.08 * f, 'sine', pan); setTimeout(() => AUDIO.tone(400, 360, 0.5, 0.08 * f, 'sine', pan), 500); setTimeout(() => AUDIO.tone(410, 370, 0.3, 0.06 * f, 'sine', pan), 1150); }
    else if (k < 0.75) { AUDIO.tone(300, 700, 1.1, 0.05 * f, 'sine', pan); setTimeout(() => AUDIO.tone(700, 360, 1.6, 0.05 * f, 'sine', pan), 1100); }
    else { for (let i = 0; i < 3; i++) setTimeout(() => AUDIO.tone(1100, 600, 0.18, 0.05 * f, 'sawtooth', pan), i * 260); } hintOnce('tiere', '🦉 Nachts hört man die Tiere im Wald.', ''); }
}

// ---------- Innenraum-Ereignisse: Zombies schlagen Türen und Fenster ein, Licht lockt an ----------
function interiorLife(dt) {
  const I = G.I; if (!I || !I.doors) return;
  bashT -= dt; const hit = bashT <= 0; if (hit) bashT = 0.7;
  for (const d of I.doors) { if (d.open) continue; const b = DET.dbox(d); for (const z of I.zombies) { if (!z.alive || z.state !== 'chase' || dist2(z.x, z.y, b.x, b.y) > 34 * 34) continue; d.hp -= dt * 1.3 * (z.T.scale || 1); if (hit) { DSND.bang(); G.cam.shake = Math.max(G.cam.shake, 1.5); } if (d.hp <= 0) { d.open = true; d.broken = true; d.locked = false; DET.mark(I); AUDIO.S.crash(); msg('💥 Ein Zombie hat die Tür eingeschlagen!', 'warn'); } break; } }
  if (I.safe || ['bunker', 'ebunker'].includes(I.b.kind)) return;
  litT -= dt; if (litT <= 0) { litT = 6; if (isNight() && DET.light(I) && !I.cur && I.b.door) { attract(I.b.door.x, I.b.door.y, 1100); hintOnce('licht' + G.day, '💡 Dein Licht leuchtet durch die Fenster – Zombies kommen! Vorhänge zu oder Licht aus.', 'warn'); } }
  nightBreakT -= dt; if (nightBreakT > 0) return; nightBreakT = R.range(22, 40); if (!isNight() || I.inv >= 2 || !I.windows.length) return;
  const ch = 0.18 * (DET.light(I) && !I.cur ? 2.2 : 1) * EV.spawnK(); if (R() > ch) return;
  const i = R.int(0, I.windows.length - 1); const [wx, wy] = I.windows[i]; const [cx, cy] = winIn(I, wx, wy);
  if (I.wst[i] === 2) { DSND.bang(); setTimeout(DSND.bang, 400); msg('Etwas hämmert draußen gegen die Bretter am Fenster … sie halten.', 'warn'); return; }
  if (I.wst[i] === 0) DET.breakWin(I, i, true); I.inv++; const z = mkZombie(cx, cy, R() < 0.25 ? 'runner' : 'walker'); z.state = 'chase'; I.zombies.push(z); msg('🪟 Klirr! Ein Zombie steigt durchs Fenster herein!', 'warn');
}

// ---------- Hauptschleife ----------
DET.update = (dt) => {
  if (G.mode !== 'play') return;
  tracks(dt); body(dt); sounds(dt);
  if (G.scene === 'interior') { if (G.I && !G.I.doors) DET.prep(G.I); interiorLife(dt); }
  if (P.pose) { P.stam = Math.min(100, P.stam + dt * (P.pose === 'lie' ? 14 : 8)); if (P.pose === 'lie' && P.food > 40 && !(P.wounds || []).some(w => !w.b)) P.hp = Math.min(100, P.hp + dt * 0.04); if (P.car || G.sleeping) DET.stand(); }
  rbT -= dt; if (rbT <= 0) { rbT = 5; const S = DET.st(); const rain = Math.max(G.weather.rain || 0, (G.weather.snow || 0) * 0.3); if (rain > 0.1) for (const b of DET.barrels) S.rb[b.i] = Math.min(100, (S.rb[b.i] || 0) + rain * 1.5); }
};

DET.save = () => { const S = DET.st(); return { b: S.b, heard: S.heard, marks: S.marks, rb: S.rb, cache: S.cache, wet: +(P.wet || 0).toFixed(1), temp: +(P.temp || 37).toFixed(2), dirt: +(P.dirt || 0).toFixed(1) }; };
DET.load = (d) => { G.det = { b: (d && d.b) || {}, heard: (d && d.heard) || {}, marks: (d && d.marks) || [], rb: (d && d.rb) || {}, cache: (d && d.cache) || 0 }; P.wet = (d && d.wet) || 0; P.temp = (d && d.temp) || 37; P.dirt = (d && d.dirt) || 0; P.pose = null; DET.tracks = []; for (const I of INTERIORS.values()) I.doors = null; };
DET.reset = () => { G.det = null; P.wet = 0; P.temp = 37; P.dirt = 0; P.pose = null; P.mudS = 0; DET.tracks = []; for (const I of INTERIORS.values()) I.doors = null; };
