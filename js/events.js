'use strict';
// Welt-Events: alle paar Minuten passiert irgendwo auf der Karte etwas
const EV = { cur: null, t: 150 };
const EVDEF = {
  migration: { n: 'Horden-Migration', w: 6 }, blood: { n: 'Blutmond', w: 4, night: true }, drop: { n: 'Militärabwurf', w: 7 }, heli: { n: 'Helikopterabsturz', w: 5 },
  blackout: { n: 'Blackout', w: 3 }, seuche: { n: 'Seuchenausbruch', w: 4 }, caravan: { n: 'Händlerkarawane', w: 4 }, sturm: { n: 'Sturm', w: 4 }, brand: { n: 'Waldbrand', w: 3 },
  flut: { n: 'Überschwemmung', w: 3 }, signal: { n: 'Bunkersignal', w: 4 }, siedlung: { n: 'Siedlungsangriff', w: 4 }, vermisst: { n: 'Vermisste Gruppe', w: 4 }, konvoi: { n: 'Militärkonvoi', w: 4 },
  tiere: { n: 'Infizierte Tiere', w: 3 }, strom: { n: 'Stromausfall', w: 3 }, nebel: { n: 'Nebelwelle', w: 4 }, lieferung: { n: 'Geheime Lieferung', w: 4 }, alarm: { n: 'Forschungsalarm', w: 3 }, mega: { n: 'Mega-Horde', w: 2 }, beben: { n: 'Erdbeben', w: 2 }, ritual: { n: 'Kultritual', w: 3, night: true },
};
EV.is = (k) => !!(EV.cur && EV.cur.k === k);
EV.name = () => EV.cur ? EVDEF[EV.cur.k].n : '';
EV.inArea = (x, y) => { const e = EV.cur; return !!(e && e.r && dist2(x, y, e.x, e.y) < e.r * e.r); };
EV.spawnK = () => EV.is('blood') && isNight() ? 2 : EV.is('seuche') && EV.inArea(P.x, P.y) ? 2.5 : EV.is('mega') ? 1.3 : 1;
EV.mutK = () => EV.is('blood') ? 8 : EV.is('seuche') ? 4 : 1;
EV.noPower = (pid) => { if (EV.is('strom')) return true; if (!EV.is('blackout')) return false; const pl = WORLD.plots[pid]; return !!(pl && dist2(pl.x, pl.y, EV.cur.x, EV.cur.y) < EV.cur.r * EV.cur.r); };
EV.moveK = () => (EV.is('sturm') && G.scene === 'world' ? 0.82 : 1) * (EV.is('flut') && EV.inArea(P.x, P.y) && G.scene === 'world' ? 0.55 : 1);
EV.labOpen = (id) => EV.is('alarm') && EV.cur.lab === id;
EV.disc = () => EV.is('caravan') ? 0.7 : 1;
function evSpot(min, max, pred) { for (let k = 0; k < 60; k++) { const a = R.range(0, TAU), d = R.range(min, max); const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
  if (!inYellow(x, y) || inWater(x, y) || nearWater(x, y, 40) || SURV.inBase(x, y, 200) || safeAt(x, y) >= 0 || polyEdgeDist(x, y, GEO.yellow) < 500) continue;
  if (WORLD.bhash.query(x - 80, y - 80, x + 80, y + 80).some(b => pointInOBB(x, y, b, 40))) continue; if (pred && !pred(x, y)) continue; return [x, y]; } return null; }
const dropItems = (x, y, table, n, spread = 50) => { for (const it of rollLoot(table, R, n)) { const e = { x: x + R.range(-spread, spread), y: y + R.range(-spread, spread), a: R.range(0, TAU), item: it }; WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); } };
const addZ = (x, y, types, n, r = 160) => { for (let i = 0; i < n; i++) { const a = R.range(0, TAU), d = R.range(40, r); const zx = x + Math.cos(a) * d, zy = y + Math.sin(a) * d; if (inWater(zx, zy)) continue; const z = mkZombie(zx, zy, R.pick(types)); z.state = 'wander'; G.zombies.push(z); } };
const evCar = (x, y, a, model, opt) => { const c = mkCar(x, y, a, model, R, opt); Object.assign(c, { wreck: false, hp: R.range(50, 90), rust: 0.2, glass: false, doorsOpen: false, evCar: true, searched: false }); WORLD.cars.push(c); return c; };
function migrGroup(x, y, tx, ty, n, extra) { const g = Object.assign({ id: 50 + R.int(0, 1e6), x, y, tx, ty, n, mat: false, tmp: true }, extra || {}); SURV.migr.push(g); return g; }

EV.start = (k) => {
  if (EV.cur) EV.end(true); const e = { k, t: 300 }; let ok = true;
  switch (k) {
    case 'migration': { const a = R.range(0, TAU); const x = P.x + Math.cos(a) * 3500, y = P.y + Math.sin(a) * 3500; migrGroup(x, y, P.x - Math.cos(a) * 3000, P.y - Math.sin(a) * 3000, R.int(35, 55)); e.t = 60; msg('⚠ Eine große Horde ist unterwegs und zieht durch die Gegend (Karte: ⚠).', 'warn'); break; }
    case 'blood': e.t = 99999; msg('🩸 BLUTMOND! Heute Nacht sind die Zombies zahlreicher, schneller – und Mutanten streifen umher.', 'warn'); break;
    case 'drop': { const p = evSpot(900, 1700); if (!p) { ok = false; break; } [e.x, e.y] = p; e.r = 0; e.t = 420; dropItems(e.x, e.y, 'ebunker', 3); dropItems(e.x, e.y, 'military', 4); attract(e.x, e.y, 1400); msg('📦 Militärabwurf! Ein Versorgungsflugzeug hat Vorräte abgeworfen – folge dem roten Rauch (Karte).', 'good'); break; }
    case 'heli': { const p = evSpot(1000, 2000); if (!p) { ok = false; break; } [e.x, e.y] = p; e.t = 480; dropItems(e.x, e.y, 'military', 5, 90); dropItems(e.x, e.y, 'ebunker', 2, 90);
      for (let i = 0; i < 2; i++) { const c = { x: e.x + R.range(-70, 70), y: e.y + R.range(-70, 70), a: R.range(0, TAU), kind: 'soldier', loot: rollLoot('corpse_soldier', R, R.int(2, 4)), searched: false, seed: R.int(1, 1e9), rot: 600 }; WORLD.corpses.push(c); WORLD.chash.insert(c, c.x, c.y, c.x, c.y); }
      addZ(e.x, e.y, ['soldier', 'soldier', 'walker'], R.int(4, 6), 220); msg('🚁 Ein Hubschrauber ist abgestürzt! Die Absturzstelle brennt noch (Karte). Soldaten-Zombies sind dort.', 'warn'); break; }
    case 'blackout': { const pl = WORLD.plots.find(o => BUILD.plots[o.id] && isMine(o.id)); const s = pl || WORLD.safes[R.int(1, WORLD.safes.length - 1)] || WORLD.safes[0]; e.x = s.x; e.y = s.y; e.r = 4000; e.t = 240; msg('🔌 Blackout! Eine ganze Region hat keinen Strom mehr – Generatoren und Lampen dort fallen aus.', 'warn'); break; }
    case 'seuche': { const p = evSpot(1200, 2600); if (!p) { ok = false; break; } [e.x, e.y] = p; e.r = 900; e.t = 420; addZ(e.x, e.y, ['glow', 'glow', 'spucker', 'blaehling', 'walker'], 10, 600); msg('☣ Seuchenausbruch! Ein Gebiet ist verseucht: viel mehr Zombies und Strahlung (Karte).', 'warn'); break; }
    case 'caravan': { e.t = 360; const cv = WILD.caravans.slice().sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; if (!cv) { ok = false; break; } e.cv = cv; msg(`🐫 Händlerkarawane: ${cv.mem[0].name} hat Sonderware und gibt 30 % Rabatt – nur für kurze Zeit (Karte: $).`, 'good'); break; }
    case 'sturm': e.t = 200; G.weather.kind = 'regen'; G.weather.target = 1; G.weather.fogT = 0.35; G.weather.t = 200; msg('🌪 Sturm! Starker Regen und Wind – du kommst schwerer voran und siehst weniger.', 'warn'); break;
    case 'nebel': e.t = 220; G.weather.kind = 'nebel'; G.weather.fogT = 1; G.weather.target = 0; G.weather.t = 220; msg('🌫 Nebelwelle! Dicker Nebel zieht durch die ganze Stadt.', 'warn'); break;
    case 'brand': { const p = evSpot(800, 2600, (x, y) => inForest(x, y)); if (!p) { ok = false; break; } [e.x, e.y] = p; e.r = 450; e.t = 260; for (const z of G.zombies) if (z.alive && z.T.animal && dist2(z.x, z.y, e.x, e.y) < 1200 * 1200) z.state = 'chase'; msg('🔥 Waldbrand! Ein Waldgebiet steht in Flammen – nicht hineinlaufen (Karte).', 'warn'); break; }
    case 'flut': { const p = evSpot(300, 3000, (x, y) => nearWater(x, y, 500)) || evSpot(500, 2500); if (!p) { ok = false; break; } [e.x, e.y] = p; e.r = 700; e.t = 300; msg('🌊 Überschwemmung! Straßen in der Nähe stehen unter Wasser – dort kommst du nur langsam voran (Karte).', 'warn'); break; }
    case 'signal': { const b = R.pick(WORLD.stashes); if (!b) { ok = false; break; } e.x = b.x; e.y = b.y; e.r = 0; e.t = 600; e.b = b; const I = genInterior(b); for (const it of rollLoot('ebunker', R, 3)) I.items.push({ x: (I.W / 2) * T + R.range(-40, 40), y: 3 * T, a: 0, item: it }); msg('📡 Bunkersignal! Ein unbekannter Bunker sendet ein Signal – dort wartet Beute (Karte).', 'good'); break; }
    case 'siedlung': { const S = WORLD.safes.filter((s, i) => i > 0); if (!S.length) { ok = false; break; } const s = S.sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; e.x = s.x; e.y = s.y; e.r = 0; e.t = 360; e.s = s;
      const a = R.range(0, TAU); e.g = migrGroup(s.x + Math.cos(a) * 1500, s.y + Math.sin(a) * 1500, s.x, s.y, R.int(30, 45), { stay: true }); msg(`⚔ Siedlungsangriff! Eine Horde belagert ${s.n}. Hilf den Leuten (Karte)!`, 'warn'); break; }
    case 'vermisst': { WILD.resc = null; WILD.spawnRescue(); if (!WILD.resc) { ok = false; break; } WILD.resc.n += 4; e.t = 60; break; }
    case 'konvoi': { const p = evSpot(1000, 2200, (x, y) => roadDist(x, y, 200)[0] < 60); if (!p) { ok = false; break; } [e.x, e.y] = p; e.t = 600; const a = R.range(0, TAU);
      ['wolf', 'lkw', 'wolf'].forEach((m, i) => { const c = evCar(e.x + Math.cos(a) * (i - 1) * 260, e.y + Math.sin(a) * (i - 1) * 260, a, m, { color: m === 'lkw' ? '#4b5320' : '#556b2f', fuel: R.int(5, 25) }); Object.assign(c, { mil: true, maxFuel: m === 'lkw' ? 80 : 45, tArm: 0.5, loot: rollLoot('military', R, R.int(2, 4)), locked: R() < 0.5 }); });
      addZ(e.x, e.y, ['soldier', 'soldier', 'walker', 'brute'], R.int(5, 8), 350); msg('🚛 Ein verlassener Militärkonvoi wurde gesichtet – Fahrzeuge und Ausrüstung warten (Karte).', 'good'); break; }
    case 'tiere': e.t = 360; msg('🐗 Infizierte Tiere! Wildtiere sind aggressiv geworden und greifen an.', 'warn'); break;
    case 'strom': e.t = 150; msg('⚡ Stromausfall in der ganzen Stadt! Alle elektrischen Anlagen fallen kurz aus.', 'warn'); break;
    case 'lieferung': { const p = evSpot(900, 2000, (x, y) => roadDist(x, y, 200)[0] < 60); if (!p) { ok = false; break; } [e.x, e.y] = p; e.t = 600; const c = evCar(e.x, e.y, R.range(0, TAU), 'transporter', { color: '#2a2a2a', fuel: 10 }); Object.assign(c, { loot: rollLoot('ebunker', R, 3).concat([mkItem('keycard')]), locked: true }); c.locked = true; addZ(e.x, e.y, ['walker', 'runner', 'schreier'], 5, 260); msg('🔒 Geheime Lieferung: Ein verschlossener Transporter wurde entdeckt – Brechstange mitnehmen (Karte).', 'good'); break; }
    case 'alarm': { const b = R.pick(WORLD.labs); if (!b) { ok = false; break; } e.x = b.x; e.y = b.y; e.r = 0; e.t = 420; e.lab = b.id; addZ(b.x, b.y, ['glow', 'glow', 'patient', 'spucker'], 10, 450); msg(`🚨 Forschungsalarm! In ${b.name} ist die Sicherheitstür offen – jetzt kommt man ohne Schlüsselkarte hinein (Karte).`, 'warn'); break; }
    case 'ritual': { const c = FAC.ritualSpot(); if (!c) { ok = false; break; } e.x = c.x; e.y = c.y; e.r = 0; e.t = 360; e.c = c;
      if (!G.zombies.some(z => z.alive && z.type === 'kultfuehrer' && z.cult === c.i)) { if (c.up) { const z = mkZombie(c.altar[0] + 30, c.altar[1], 'kultfuehrer'); z.cult = c.i; z.hx = c.x; z.hy = c.y; G.zombies.push(z); } else FAC.cs(c.i).boss = false; }
      addZ(c.x, c.y, ['glow', 'glow', 'walker', 'spucker'], 6, 450); msg(`⛧ Kultritual! Die „Kinder der Glut“ beschwören bei ${c.n} die Strahlung. Töte den Hohepriester, um es zu stoppen (Karte)!`, 'warn'); break; }
    case 'beben': { const p = evSpot(700, 1800); if (!p) { ok = false; break; } [e.x, e.y] = p; e.r = 320; e.t = 420; e.shake = 16; const a = R.range(0, TAU);
      for (let i = -10; i <= 10; i++) { const x = e.x + Math.cos(a) * i * 22 + R.range(-8, 8), y = e.y + Math.sin(a) * i * 22 + R.range(-8, 8); G.decals.push({ x, y, t: 'pool', col: '#14100c', r: 16 - Math.abs(i) * 0.9, s: R.int(1, 1e6), a: R.range(0, TAU) }); }
      dropItems(e.x, e.y, 'stash', 3, 120); if (R() < 0.6) { const it = mkItem(R.pick(['bp_solar', 'bp_turret', 'bp_efence'])); const g = { x: e.x + R.range(-40, 40), y: e.y + R.range(-40, 40), a: 0, item: it }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); }
      addZ(e.x, e.y, ['walker', 'walker', 'runner', 'brute'], R.int(6, 9), 260); attract(e.x, e.y, 1600);
      for (const c of WORLD.cars) if (!c.wreck && !c.xCar && dist2(c.x, c.y, P.x, P.y) < 1500 * 1500) c.hp = Math.max(5, c.hp - R.range(4, 16));
      if (G.scene === 'interior') { P.hp = Math.max(1, P.hp - 8); AUDIO.S.hurt(); }
      msg('〰 ERDBEBEN! Der Boden bebt – eine Erdspalte hat einen alten Keller freigelegt (Karte). Vorsicht: Infizierte kriechen heraus!', 'warn'); break; }
    case 'mega': { const pl = WORLD.plots.find(o => BUILD.plots[o.id] && isMine(o.id)); const tg = pl || WORLD.safes[R.int(1, WORLD.safes.length - 1)] || WORLD.safes[0]; const a = R.range(0, TAU); e.x = tg.x; e.y = tg.y; e.r = 0; e.t = 600;
      e.g = migrGroup(tg.x + Math.cos(a) * 4500, tg.y + Math.sin(a) * 4500, tg.x, tg.y, R.int(80, 100), { mega: true }); msg(`☠ MEGA-HORDE! Eine riesige Horde rückt auf ${pl ? 'deine Basis' : tg.n} vor. Bereite dich vor!`, 'warn'); break; }
    default: ok = SEC.evStart(k, e);
  }
  if (!ok) return false; EV.cur = e; AUDIO.S.empty(); return true;
};
EV.end = (silent) => { const e = EV.cur; if (!e) return; EV.cur = null; e.silent = silent; SEC.evEnd(e); if (silent) return;
  const M = { ritual: e.paid ? '' : '⛧ Das Ritual ist vollendet – die Kultisten feiern. Beim nächsten Mal schneller sein!', blood: '🌅 Der Blutmond ist vorbei.', blackout: '💡 Der Strom ist zurück.', strom: '💡 Der Strom ist zurück.', seuche: '☣ Die Seuche im Gebiet ist abgeklungen.', brand: '🔥 Der Waldbrand ist erloschen.', flut: '🌊 Das Wasser ist zurückgegangen.', tiere: '🐗 Die Tiere sind wieder ruhig.', alarm: '🔒 Der Forschungsalarm ist vorbei – das Labor ist wieder verschlossen.', caravan: 'Die Sonderangebote der Karawane sind vorbei.' };
  if (M[e.k]) msg(M[e.k]); };
EV.update = (dt) => {
  const e = EV.cur;
  if (e) {
    e.t -= dt; if (e.k === 'blood' && !isNight() && G.time > 6 * 60 && G.time < 12 * 60) e.t = 0;
    const near = e.x !== undefined && dist2(e.x, e.y, P.x, P.y) < 2600 * 2600 && G.scene === 'world';
    if (near && (e.k === 'drop' || e.k === 'heli') && R() < dt * 12) G.parts.push({ t: 'smoke', x: e.x + R.range(-10, 10), y: e.y + R.range(-10, 10), vx: R.range(-15, 15), vy: R.range(-15, 15), life: R.range(1.2, 2.4), r: R.range(10, 18), col: e.k === 'drop' ? '#c0392b' : null });
    if (near && e.k === 'heli' && R() < dt * 10) G.parts.push({ t: 'spark', x: e.x + R.range(-40, 40), y: e.y + R.range(-40, 40), vx: R.range(-20, 20), vy: R.range(-20, 20), life: 0.6, r: 6 });
    if (e.k === 'brand' && near) { for (let i = 0; i < 3; i++) if (R() < dt * 20) { const a = R.range(0, TAU), d = Math.sqrt(R()) * e.r; G.parts.push({ t: R() < 0.5 ? 'spark' : 'smoke', x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, vx: R.range(-20, 20), vy: R.range(-20, 20), life: R.range(0.6, 1.6), r: R.range(8, 16) }); }
      if (EV.inArea(P.x, P.y) && !P.car) { P.hp -= dt * 6; if (R() < dt * 2) { AUDIO.S.hurt(); hintOnce('fire' + G.day, '🔥 Du stehst im Feuer! Raus hier!'); } }
      for (const z of G.zombies) if (z.alive && EV.inArea(z.x, z.y) && R() < dt) hitZombie(z, 15, 1, 0, 0, G.zombies); }
    if (e.k === 'beben' && e.shake > 0) { e.shake -= dt; G.cam.shake = Math.max(G.cam.shake, 7 * Math.min(1, e.shake / 4)); P.stam = Math.max(0, P.stam - dt * 6); if (G.scene === 'world' && R() < dt * 25) G.parts.push({ t: 'smoke', x: P.x + R.range(-300, 300), y: P.y + R.range(-300, 300), vx: R.range(-10, 10), vy: R.range(-10, 10), life: R.range(0.8, 1.6), r: R.range(8, 14), col: '#8a7a64' }); if (e.shake <= 0) msg('Das Beben hat aufgehört. Die Erdspalte ist auf der Karte markiert (〰).'); }
    if (e.k === 'ritual' && near && R() < dt * 30) G.parts.push({ t: R() < 0.6 ? 'spark' : 'smoke', x: e.x + R.range(-30, 30), y: e.y + R.range(-30, 30), vx: R.range(-20, 20), vy: R.range(-20, 20), life: R.range(0.6, 1.4), r: R.range(8, 18), col: R() < 0.5 ? '#ff5722' : '#b6ff3a' });
    if (e.k === 'beben' && near && R() < dt * 6) G.parts.push({ t: 'smoke', x: e.x + R.range(-120, 120), y: e.y + R.range(-120, 120), vx: 0, vy: 0, life: 1.4, r: 12, col: '#6a5a48' });
    if (e.k === 'seuche' && EV.inArea(P.x, P.y) && G.scene === 'world') { P.rad = Math.min(100, P.rad + dt * 0.8 * radK()); }
    if (e.k === 'siedlung' && e.g && e.g.n <= 3 && !e.paid) { e.paid = true; e.t = 0; if (dist2(P.x, P.y, e.x, e.y) < 2500 * 2500) { P.caps += 250; msg(`★ ${e.s.n} ist gerettet! Die Bewohner zahlen dir 250 D-Mark.`, 'good'); } }
    if (e.k === 'mega' && e.g && e.g.n <= 5 && !e.paid) { e.paid = true; e.t = 0; P.caps += 600; msg('★ Die Mega-Horde ist zerschlagen! +600 D-Mark.', 'good'); }
    SEC.evTick(e, dt);
    if (e.t <= 0) EV.end();
    return;
  }
  if (G.scene !== 'world') return; EV.t -= dt; if (EV.t > 0) return; EV.t = R.range(240, 480);
  const h = G.time / 60; const keys = Object.keys(EVDEF).filter(k => (!EVDEF[k].night || (h >= 19 && h < 23)) && !(k === 'blood' && G.day < 2) && !(k === 'mega' && G.day < 3));
  let sum = 0; for (const k of keys) sum += EVDEF[k].w; let r = R() * sum; for (const k of keys) { r -= EVDEF[k].w; if (r <= 0) { if (!EV.start(k)) EV.t = 30; break; } }
};
EV.mapMarks = () => { const e = EV.cur; if (!e || e.x === undefined || ['blood', 'sturm', 'nebel', 'strom', 'tiere', 'caravan', 'migration', 'vermisst'].concat(SEC.EVHIDE).includes(e.k)) return [];
  const I = { drop: '📦', heli: '🚁', blackout: '🔌', seuche: '☣', brand: '🔥', beben: '〰', ritual: '⛧', flut: '🌊', signal: '📡', siedlung: '⚔', konvoi: '🚛', lieferung: '🔒', alarm: '🚨', mega: '☠' }; return [{ x: e.x, y: e.y, t: I[e.k] || SEC.EVI[e.k] || '!', l: EVDEF[e.k].n, c: '#ff7043', r: e.r }]; };
EV.reset = () => { EV.cur = null; EV.t = 150; };
