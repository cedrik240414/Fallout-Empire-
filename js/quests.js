'use strict';
// ---------- 20 entdeckbare Missionen: unbekannte Orte (?) auf der Karte erkunden ----------
const QST = (() => {
  const Q = {}; const RT = new Map(); // Laufzeit-Objekte (Autos, Zombies, NPCs) – werden beim Laden neu erzeugt
  const st = () => G.qst || (G.qst = { pool: [], n: 0 });
  const list = () => G.missions || (G.missions = []);
  const act = () => list().filter(m => m.type === 'world');
  const rt = m => { let r = RT.get(m.id); if (!r) RT.set(m.id, r = {}); return r; };
  const near = (x, y, r) => G.scene === 'world' && dist2(P.x, P.y, x, y) < r * r;
  const bById = id => WORLD.buildings.find(b => b.id === id);
  const has = (id, n = 1) => invCount(id) >= n;
  const NAMES = ['Gerd', 'Lena', 'Kemal', 'Ute', 'Sven', 'Marta', 'Olli', 'Dana', 'Rüdiger', 'Svetlana', 'Timo', 'Birgit'];
  const look = () => ({ skin: R.pick(['#c99a74', '#e0b48c', '#8a5a3a', '#b88a64', '#f1cfb0']), shirt: R.pick(['#5a3a2a', '#2a4a6a', '#6a2a2a', '#3a5a3a', '#7a6a3a']), pants: R.pick(['#2e2e34', '#3a3020', '#1e2a3a']), hair: R.pick(['#3a2a1a', '#1a1a1a', '#8a6a3a', '#b0a070']), backpack: R() < 0.5 ? '#5a4a2a' : null });
  const walker = (name, x, y, w, lk, qlbl) => ({ name, qlbl, x, y, a: R.range(0, TAU), w, look: lk || look(), ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0, hp: 100 });
  // Ort suchen (wie evSpot, aber Wasser-Nähe erlaubt)
  const spot = (min, max, pred, water) => { for (let k = 0; k < 80; k++) { const a = R.range(0, TAU), d = R.range(min, max); const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (!inYellow(x, y) || inWater(x, y) || (!water && nearWater(x, y, 40)) || SURV.inBase(x, y, 250) || safeAt(x, y) >= 0 || polyEdgeDist(x, y, GEO.yellow) < 500) continue;
    if (WORLD.bhash.query(x - 90, y - 90, x + 90, y + 90).some(b => pointInOBB(x, y, b, 50))) continue; if (pred ? !pred(x, y) : roadDist(x, y, 200)[0] < 140) continue; return [x, y]; } return null; };
  const onRoad = (x, y) => roadDist(x, y, 200)[0] < 60;
  const shore = (x, y) => nearWater(x, y, 160) && !nearWater(x, y, 45) && roadDist(x, y, 200)[0] > 80;
  const qz = (m, x, y, types, n, r = 220, r0 = 60, extra) => { const out = []; for (let i = 0; i < n; i++) { for (let k = 0; k < 8; k++) { const a = R.range(0, TAU), d = R.range(r0, r); const zx = x + Math.cos(a) * d, zy = y + Math.sin(a) * d; if (inWater(zx, zy) || safeAt(zx, zy) >= 0) continue;
    const z = mkZombie(zx, zy, R.pick(types)); z.qid = m.id; z.state = 'wander'; if (extra) Object.assign(z, extra); G.zombies.push(z); out.push(z); break; } } return out; };
  const alive = (m, x, y, r) => G.zombies.filter(z => z.alive && z.qid === m.id && (x === undefined || dist2(z.x, z.y, x, y) < r * r)).length;
  const corpses = (x, y, n, kind, table) => { for (let i = 0; i < n; i++) { const c = { x: x + R.range(-90, 90), y: y + R.range(-90, 90), a: R.range(0, TAU), kind, loot: rollLoot(table, R, R.int(2, 4)), searched: false, seed: R.int(1, 1e9), rot: 900 }; WORLD.corpses.push(c); WORLD.chash.insert(c, c.x, c.y, c.x, c.y); } };
  const qCar = (m, x, y, model, color, loot) => { const c = evCar(x, y, R.range(0, TAU), model, { color, fuel: R.int(12, 25) }); c.qid = m.id; if (loot) c.loot = loot; return c; };
  const inBunker = () => G.scene === 'interior' ? G.I.b === WORLD.bunker : safeAt(P.x, P.y) === 0;
  const carHome = c => c && !c.wreck && (safeAt(c.x, c.y) === 0 || SURV.inBase(c.x, c.y, 0));
  const bunkerTarget = m => { const s = WORLD.safes[0]; m.tx = s.x; m.ty = s.y; };
  const fail = (m, why) => { const L = list(); const i = L.indexOf(m); if (i >= 0) L.splice(i, 1); RT.delete(m.id); if (G.mTrack >= L.length) G.mTrack = 0; msg('✖ Mission gescheitert: ' + m.title.replace('★ ', '') + ' – ' + why, 'warn'); };
  const ok = (m, txt) => { RT.delete(m.id); st().n++; if (txt) msg(txt, 'good'); MIS.complete(m); };
  // Reparaturaufgabe: Werkzeuge prüfen, dann E gedrückt halten
  const fixUse = (m, def) => { if (!near(m.ox, m.oy, 85)) return null; const miss = def.need.filter(([id, n]) => !has(id, n)).map(([id, n]) => (n > 1 ? n + '× ' : '') + ITEMS[id].n);
    if (def.guard !== false && alive(m, m.ox, m.oy, 450)) return { t: 'locked', label: `${def.on}: Erst die Zombies in der Nähe erledigen (${alive(m, m.ox, m.oy, 450)})` };
    if (miss.length) return { t: 'locked', label: `🔧 ${def.on}: Du brauchst ${miss.join(', ')}` };
    return { t: 'quest', m, dur: def.dur || 4, title: def.on, verb: def.verb || 'Repariere', pry: !!def.pry, label: `[E halten] ${def.verb || 'Repariere'}: ${def.on}` }; };
  const fixDone = (m, def) => { for (const [id, n, use] of def.need) if (use) invTake(id, n); };

  // Missionsdefinitionen: at() sucht einen Ort, mat() erzeugt Inhalte in der Nähe, tick() prüft, use() = Interaktion, fin() = nach E-Halten
  const D = {
    vermisst: { n: 'Vermisster Überlebender', d: 'Jemand hat sich hier vor einer Horde versteckt. Räum die Zombies weg und bring die Person in Sicherheit.',
      at: () => spot(1500, 3200), init: m => { const used = (G.rescued || []).map(r => r.name); const free = SV_NAMES.filter(n => !used.includes(n)); m.name = free.length ? R.pick(free) : R.pick(NAMES); },
      mat: (m, r) => { r.w = walker(m.name, m.ox, m.oy, R.pick(SV_GUNS)); r.w.sn = true; qz(m, m.ox, m.oy, ['walker', 'walker', 'runner', 'brute', 'schreier'], 7, 240, 90); },
      use: (m, r) => r.w && dist2(r.w.x, r.w.y, P.x, P.y) < 70 * 70 ? (alive(m, m.ox, m.oy, 600) ? { t: 'locked', label: `${m.name}: „Pass auf, da sind noch ${alive(m, m.ox, m.oy, 600)} Zombies!“` } : { t: 'quest', m, label: `[E] ${m.name} retten` }) : null,
      act: (m, r) => { const used = (G.rescued || []).map(o => o.name); if (SV_NAMES.includes(m.name) && !used.includes(m.name)) { const prev = WILD.resc; WILD.resc = Object.assign(r.w, { n: 0 }); WILD.rescue(); WILD.resc = prev; } ok(m, `${m.name} ist gerettet!`); } },
    krankenwagen: { n: 'Krankenwagen bergen', d: 'Ein Krankenwagen voller Medizin steht verlassen auf der Straße. Fahr ihn zum Bunker (sicherer Bereich).',
      at: () => spot(1500, 3200, onRoad), mat: (m, r) => { r.car = qCar(m, m.ox, m.oy, 'transporter', '#f2f2f2', rollLoot('hospital', R, 4)); r.car.amb = true; qz(m, m.ox, m.oy, ['walker', 'patient', 'patient', 'runner'], 6, 260); },
      tick: (m, r) => { const c = r.car; if (!c) return; if (c.wreck || c.hp <= 0) return fail(m, 'Der Krankenwagen ist zerstört.'); if (P.car === c) bunkerTarget(m); else { m.tx = c.x; m.ty = c.y; } if (carHome(c)) ok(m, 'Krankenwagen sicher am Bunker abgestellt – die Medizin gehört dir!'); },
      prog: (m, r) => r.car && P.car === r.car ? 'zum Bunker fahren' : '' },
    krankenhaus: { n: 'Krankenhaus befreien', d: 'Das Krankenhaus ist voller infizierter Patienten. Geh hinein und erledige alle Zombies darin.',
      at: (m) => { const hs = WORLD.buildings.filter(b => b.kind === 'hospital' && b.door && dist2(b.x, b.y, P.x, P.y) > 800 * 800 && !act().some(o => o.b === b.id)); const b = R.pick(hs); if (!b) return null; m.b = b.id; return [b.door.x, b.door.y]; },
      enter: (m, I) => { if (!m.boost) { m.boost = true; for (let i = 0; i < 6; i++) iz(I, R() < 0.7 ? 'patient' : 'brute'); msg('Hier drin wimmelt es von Infizierten …', 'warn'); } },
      tick: (m) => { if (G.scene === 'interior' && G.I.b.id === m.b && m.boost && !G.I.zombies.some(z => z.alive)) ok(m, 'Das Krankenhaus ist befreit!'); },
      prog: (m) => G.scene === 'interior' && G.I.b.id === m.b ? G.I.zombies.filter(z => z.alive).length + ' Zombies übrig' : '' },
    funkturm: { n: 'Funkturm reparieren', d: 'Ein Funkturm ist ausgefallen. Mit Werkzeug kannst du ihn reparieren – danach empfängst du neue Funksprüche.', obj: 'tower',
      at: () => spot(1500, 3200), mat: (m) => qz(m, m.ox, m.oy, ['walker', 'runner', 'bauarbeiter'], 5, 300, 120), fix: { on: 'Funkturm', need: [['werkzeug', 1]] },
      after: () => { for (let i = 0; i < 2; i++) addPool(); msg('📻 Der Funkturm sendet wieder – neue unbekannte Orte auf der Karte (?).', 'good'); } },
    konvoi: { n: 'Militärkonvoi finden', d: 'Ein Militärkonvoi ist hier liegengeblieben. Säubere die Gegend und sichere die Fahrzeuge.',
      at: () => spot(1500, 3200, onRoad), mat: (m, r) => { const a = R.range(0, TAU); r.cars = ['wolf', 'lkw', 'wolf'].map((md, i) => { const c = evCar(m.ox + Math.cos(a) * (i - 1) * 260, m.oy + Math.sin(a) * (i - 1) * 260, a, md, { color: md === 'lkw' ? '#4b5320' : '#556b2f', fuel: R.int(10, 30) }); Object.assign(c, { mil: true, maxFuel: md === 'lkw' ? 80 : 45, tArm: 0.5, loot: rollLoot('military', R, R.int(2, 4)) }); return c; }); qz(m, m.ox, m.oy, ['soldier', 'soldier', 'walker', 'brute'], 8, 380, 80); },
      tick: (m, r) => { if (r.mat && near(m.ox, m.oy, 300) && !alive(m, m.ox, m.oy, 800)) ok(m, 'Konvoi gesichert! Die Fahrzeuge und ihre Ladung gehören dir.'); }, prog: (m, r) => r.mat ? alive(m) + ' Gegner' : '' },
    bunker: { n: 'Bunker öffnen', d: 'Ein Funksignal führt zu einem versteckten Bunker. Finde den Eingang und geh hinein.',
      at: (m) => { const b = R.pick((WORLD.stashes || []).filter(b => b.door && !act().some(o => o.b === b.id))); if (!b) return null; m.b = b.id; return [b.door.x, b.door.y]; },
      enter: (m, I) => { for (const it of rollLoot('ebunker', R, 2)) I.items.push({ x: (I.W / 2) * T + R.range(-40, 40), y: 3 * T, a: 0, item: it }); ok(m, 'Bunker geöffnet – darin liegt Militärausrüstung!'); } },
    eskorte: { n: 'Händler eskortieren', d: 'Ein Händler will sicher zur nächsten Siedlung. Er folgt dir – bring ihn lebend dorthin.',
      at: (m) => { const p = spot(1500, 3000); if (!p) return null; const c = WORLD.safes.map((s, i) => [s, i, dist(s.x, s.y, p[0], p[1])]).filter(o => o[2] > 900 + o[0].r).sort((a, b) => a[2] - b[2])[0] || [WORLD.safes[0], 0]; m.dest = c[1]; m.name = 'Händler ' + R.pick(NAMES); return p; },
      mat: (m, r) => { r.w = walker(m.name, m.ex ?? m.ox, m.ey ?? m.oy, 'shotgun', { skin: '#e0b48c', shirt: '#7a5a2a', pants: '#3a3020', hair: '#5a4a3a', backpack: '#6a5a3a' }, '★ ' + m.name + ' (Eskorte)'); r.amb = 25; },
      use: (m, r) => r.w && !m.st && dist2(r.w.x, r.w.y, P.x, P.y) < 70 * 70 ? { t: 'quest', m, label: `[E] ${m.name}: „Bring mich zu ${WORLD.safes[m.dest].n}!“ – Eskorte starten` } : null,
      act: (m) => { m.st = 1; msg(`${m.name} folgt dir. Ziel: ${WORLD.safes[m.dest].n}.`, 'good'); },
      tick: (m, r, dt) => { const w = r.w; if (!w) return; const s = WORLD.safes[m.dest]; if (!m.st) { w.a = Math.atan2(P.y - w.y, P.x - w.x); return; } m.tx = s.x; m.ty = s.y;
        const d = dist(w.x, w.y, P.x, P.y); w.mv = false; if (G.scene === 'world' && d > 70 && d < 700) { const sp = Math.min(P.car ? 0 : 150, d - 60) * dt; if (sp > 0) { const a = Math.atan2(P.y - w.y, P.x - w.x); const nx = w.x + Math.cos(a) * sp, ny = w.y + Math.sin(a) * sp; if (!inWater(nx, ny)) { w.x = nx; w.y = ny; w.a = a; w.mv = true; w.ph += dt * 15; } } }
        m.ex = w.x; m.ey = w.y; for (const z of G.zombies) if (z.alive && !z.T.animal && dist2(z.x, z.y, w.x, w.y) < 45 * 45) { w.hp -= (z.T.dmg || 8) * dt; z.a = Math.atan2(w.y - z.y, w.x - z.x); }
        r.amb -= dt; if (r.amb <= 0 && G.scene === 'world') { r.amb = R.range(22, 35); const a = Math.atan2(s.y - w.y, s.x - w.x) + R.range(-1, 1); qz(m, w.x + Math.cos(a) * 420, w.y + Math.sin(a) * 420, ['walker', 'runner', 'walker'], 3, 90, 0, { state: 'chase' }); }
        if (w.hp <= 0) { const c = { x: w.x, y: w.y, a: w.a, kind: 'civ', loot: rollLoot('stash', R, 2), searched: false, seed: R.int(1, 1e9), rot: 900 }; WORLD.corpses.push(c); WORLD.chash.insert(c, c.x, c.y, c.x, c.y); return fail(m, `${m.name} wurde getötet.`); }
        if (dist2(w.x, w.y, s.x, s.y) < (s.r * 0.7) ** 2) ok(m, `${m.name} ist sicher in ${s.n} angekommen. „Danke! Hier, für dich.“`); },
      prog: (m, r) => r.w && m.st ? 'Händler ' + Math.max(0, Math.round(r.w.hp)) + ' % Leben' : 'Händler ansprechen' },
    weglocken: { n: 'Horde von Siedlung weglocken', d: 'Eine Horde lauert vor einer Siedlung. Locke sie weg oder erledige sie, bis die Siedlung sicher ist.',
      at: (m) => { const S = WORLD.safes.map((s, i) => [s, i]).filter(([s, i]) => i > 0 && dist2(s.x, s.y, P.x, P.y) > 900 * 900).sort((a, b) => dist2(a[0].x, a[0].y, P.x, P.y) - dist2(b[0].x, b[0].y, P.x, P.y)).slice(0, 3); const c = R.pick(S); if (!c) return null; m.s = c[1]; const s = c[0]; return [s.x, s.y]; },
      mat: (m) => { const s = WORLD.safes[m.s]; qz(m, s.x, s.y, ['walker', 'walker', 'runner', 'brute', 'schreier'], 14, s.r + 450, s.r + 120); },
      tick: (m, r) => { const s = WORLD.safes[m.s]; if (r.mat && near(s.x, s.y, 2200) && !alive(m, s.x, s.y, s.r + 900)) ok(m, `${s.n} ist wieder sicher – die Bewohner danken dir!`); },
      prog: (m, r) => { const s = WORLD.safes[m.s]; return r.mat ? alive(m, s.x, s.y, s.r + 900) + ' Zombies vor der Siedlung' : ''; } },
    diebstahl: { n: 'Gestohlenes Fahrzeug zurückholen', d: 'Plünderer haben einen Wagen gestohlen. Schalte sie aus und fahr das Auto zum Bunker.',
      at: () => spot(1500, 3200, onRoad), mat: (m, r) => { r.car = qCar(m, m.ox, m.oy, 'golf', '#b71c1c', rollLoot('stash', R, 2)); qz(m, m.ox, m.oy, ['enemy'], 3, 200, 80); },
      tick: (m, r) => { const c = r.car; if (!c) return; if (c.wreck || c.hp <= 0) return fail(m, 'Das Auto ist zerstört.'); if (P.car === c) bunkerTarget(m); else { m.tx = c.x; m.ty = c.y; } if (carHome(c)) ok(m, 'Das gestohlene Auto ist zurück!'); },
      prog: (m, r) => r.car && P.car === r.car ? 'zum Bunker fahren' : r.mat ? alive(m) + ' Plünderer' : '' },
    quarantaene: { n: 'Medizin aus Quarantänezone', d: 'In einer Quarantänezone liegt ein Medizinkoffer. Hol ihn – Vorsicht, verstrahlte Infizierte – und bring ihn zum Bunker.',
      at: () => spot(1500, 3200), mat: (m) => { if (!has('medkoffer')) { const e = { x: m.ox, y: m.oy, a: 0, item: mkItem('medkoffer') }; WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); } qz(m, m.ox, m.oy, ['glow', 'glow', 'patient', 'spucker', 'blaehling'], 9, 320, 60); },
      tick: (m) => { if (has('medkoffer')) { bunkerTarget(m); if (inBunker()) { invTake('medkoffer', 1); ok(m, 'Medizinkoffer abgeliefert – Jana verteilt die Medizin.'); } } else { m.tx = m.ox; m.ty = m.oy; } },
      prog: () => has('medkoffer') ? 'zum Bunker bringen' : '' },
    generator: { n: 'Generator reparieren', d: 'Ein Notstromgenerator ist ausgefallen. Repariere ihn mit Werkzeug und einem vollen Benzinkanister.', obj: 'gen',
      at: () => spot(1500, 3200), mat: (m) => qz(m, m.ox, m.oy, ['walker', 'bauarbeiter', 'runner'], 4, 260, 100), fix: { on: 'Generator', need: [['werkzeug', 1], ['kanister', 1, true]] } },
    waffenkammer: { n: 'Waffenkammer öffnen', d: 'Eine verschlossene Waffenkammer der Bundeswehr. Mit einer Brechstange bekommst du sie auf – das macht Lärm!', obj: 'armory',
      at: () => spot(1500, 3200), mat: (m) => qz(m, m.ox, m.oy, ['soldier', 'soldier', 'walker'], 4, 260, 100), fix: { on: 'Waffenkammer', verb: 'Breche auf', pry: true, dur: 3.5, need: [['brechstange', 1]] },
      after: (m) => { dropItems(m.ox + 40, m.oy + 40, 'gunsafe', 3, 40); dropItems(m.ox + 40, m.oy + 40, 'military', 3, 40); attract(m.ox, m.oy, 1300); } },
    farm: { n: 'Eine Farm verteidigen', d: 'Eine Bauernfamilie wird von Zombies angegriffen. Sprich mit dem Bauern und halte drei Angriffswellen auf.', obj: 'barn',
      at: (m) => { const p = spot(1500, 3200, (x, y) => !inForest(x, y) && SURV.biome(x, y).k !== 'city' && roadDist(x, y, 200)[0] > 200); m.name = 'Bauer ' + R.pick(NAMES); return p; },
      mat: (m, r) => { r.w = walker(m.name, m.ox + 60, m.oy + 130, 'shotgun', { skin: '#e0b48c', shirt: '#3a5a3a', pants: '#2a3a5a', hair: '#8a6a3a' }, '★ ' + m.name + ' (Farm)'); },
      use: (m, r) => r.w && !m.st && dist2(r.w.x, r.w.y, P.x, P.y) < 70 * 70 ? { t: 'quest', m, label: `[E] ${m.name}: „Sie kommen! Hilf uns!“ – Verteidigung starten` } : null,
      act: (m) => { m.st = 1; m.wave = 0; msg('Verteidige die Farm! 3 Wellen kommen.', 'warn'); },
      tick: (m, r) => { if (r.w) r.w.a = Math.atan2(P.y - r.w.y, P.x - r.w.x); if (!m.st) return; if (!near(m.ox, m.oy, 1500)) { m.st = 0; msg('Du hast die Farm verlassen – die Verteidigung ist abgebrochen.', 'warn'); return; }
        if (alive(m, m.ox, m.oy, 1200) <= 1) { if (m.wave >= 3) return ok(m, 'Alle Wellen abgewehrt! Die Familie ist gerettet.'); m.wave++; const a = R.range(0, TAU); qz(m, m.ox + Math.cos(a) * 650, m.oy + Math.sin(a) * 650, m.wave === 3 ? ['walker', 'runner', 'brute', 'springer'] : ['walker', 'walker', 'runner'], 8, 160, 0, { state: 'chase' }); msg(`Welle ${m.wave}/3 kommt!`, 'warn'); } },
      prog: (m) => m.st ? 'Welle ' + m.wave + '/3' : 'Bauer ansprechen' },
    schiff: { n: 'Verlassenes Schiff untersuchen', d: 'Am Ufer liegt ein verlassenes Boot. Durchsuche es nach Vorräten.', obj: 'ship',
      at: () => (spot(1200, 3600, shore, true) || spot(1200, 6000, shore, true)), mat: (m) => qz(m, m.ox, m.oy, ['walker', 'feuerwehr', 'walker'], 5, 260, 100), fix: { on: 'Schiff', verb: 'Durchsuche', dur: 3, need: [] },
      after: (m) => { dropItems(m.ox, m.oy, 'stash', 3, 50); dropItems(m.ox, m.oy, 'military', 1, 50); msg('Im Laderaum: ein Logbuch – „Wir sind vom Rhein hierher geflohen. Niemand hat auf die Funksprüche geantwortet …“'); } },
    forschung: { n: 'Geheime Forschungseinrichtung', d: 'Gerüchte über ein geheimes ECLIPSE-Labor. Finde es und geh hinein (Schlüsselkarte nötig).',
      at: (m) => { const b = R.pick((WORLD.labs || []).filter(b => !WILD.sites().includes(b.id) && !act().some(o => o.b === b.id))); if (!b) return null; m.b = b.id; return [b.door.x, b.door.y]; },
      tick: (m) => { if (WILD.sites().includes(m.b)) ok(m, 'Forschungseinrichtung entdeckt!'); } },
    absturz: { n: 'Helikopter-Absturz untersuchen', d: 'Hier ist ein Hubschrauber abgestürzt. Durchsuche das Wrack.', obj: 'wreck',
      at: () => spot(1500, 3200), mat: (m) => { corpses(m.ox, m.oy, 2, 'soldier', 'corpse_soldier'); qz(m, m.ox, m.oy, ['soldier', 'soldier', 'walker'], 5, 280, 90); },
      fix: { on: 'Hubschrauberwrack', verb: 'Durchsuche', dur: 3, need: [] }, after: (m) => { dropItems(m.ox, m.oy, 'ebunker', 2, 50); dropItems(m.ox, m.oy, 'military', 2, 50); msg('Im Cockpit: ein Flugbuch mit dem Stempel „ECLIPSE – Evakuierung Personal“.'); } },
    strommast: { n: 'Strommast reaktivieren', d: 'Ein umgeknickter Strommast. Mit Werkzeug und Panzertape bekommst du die Leitung wieder in Gang.', obj: 'mast',
      at: () => spot(1500, 3200), mat: (m) => qz(m, m.ox, m.oy, ['walker', 'bauarbeiter'], 4, 260, 100), fix: { on: 'Strommast', need: [['werkzeug', 1], ['klebeband', 1, true]] } },
    gruppe: { n: 'Vermisste Gruppe suchen', d: 'Eine Gruppe Plünderer kam nie zurück. Finde ihr Lager und finde heraus, was passiert ist.', obj: 'tent',
      at: () => spot(1500, 3400), mat: (m) => { corpses(m.ox, m.oy, 3, 'civ', 'stash'); qz(m, m.ox, m.oy, ['walker', 'runner', 'springer'], 4, 280, 120); },
      fix: { on: 'Zelt', verb: 'Durchsuche', dur: 2.5, need: [] }, after: (m) => { dropItems(m.ox, m.oy, 'stash', 2, 40); msg('Tagebuch im Zelt: „Tag 9: Sie kamen nachts. Springer, aus den Bäumen. Wir hätten das Feuer löschen sollen.“'); } },
    bruecke: { n: 'Brücke reparieren', d: 'Ein zerstörter Steg über das Wasser. Mit Werkzeug und 4 Brettern kannst du ihn reparieren.', obj: 'bridge',
      at: () => (spot(1200, 3600, shore, true) || spot(1200, 6000, shore, true)), mat: (m) => qz(m, m.ox, m.oy, ['walker', 'walker'], 3, 240, 100), fix: { on: 'Brücke', need: [['werkzeug', 1], ['bretter', 4, true]] } },
    mutant: { n: 'Gefährlichen Mutanten jagen', d: 'Ein riesiger Mutant terrorisiert die Gegend. Erledige ihn.',
      at: () => spot(1600, 3400), mat: (m, r) => { r.boss = ZB.spawnMutant(m.ox, m.oy); r.boss.hp = r.boss.maxhp = 1500; r.boss.qid = m.id; qz(m, m.ox, m.oy, ['walker', 'runner'], 4, 300, 100); },
      tick: (m, r) => { if (r.boss) { if (!r.boss.alive) ok(m, 'Der Mutant ist tot!'); else if (r.boss.alive) { m.tx = r.boss.x; m.ty = r.boss.y; } } }, prog: (m, r) => r.boss && r.boss.alive ? Math.round(r.boss.hp) + ' HP' : '' },
  };
  Q.D = D; Q.KEYS = Object.keys(D);
  const REW = ['medkit', 'kanister', 'werkzeug', 'g36', 'bwweste', 'militaerrucksack', 'radaway', 'antibio', 'eintopf', '556', 'mp5', 'brechstange'];
  // Zombie im Innenraum ergänzen
  function iz(I, type) { for (let k = 0; k < 30; k++) { const x = R.int(1, I.W - 2), y = R.int(1, I.H - 5); if (I.grid[y][x] === 0 && !I.furn.some(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h)) { I.zombies.push(mkZombie(x * T + T / 2, y * T + T / 2, type)); return; } } }

  function addPool(k) {
    const S = st(); if (G.scene !== 'world') return false; const busy = new Set(act().map(m => m.k).concat(S.pool.map(p => p.k)));
    const keys = Q.KEYS.filter(q => !busy.has(q)); if (!keys.length) return false;
    for (let t = 0; t < 4; t++) { const kk = k || R.pick(keys); const m = { k: kk }; const p = D[kk].at(m); if (!p) continue; S.pool.push(Object.assign(m, { x: p[0], y: p[1] })); return true; }
    return false;
  }
  function discover(p) {
    const S = st(); S.pool.splice(S.pool.indexOf(p), 1); const def = D[p.k];
    const m = Object.assign({}, p, { type: 'world', title: '★ ' + def.n, desc: def.d, tx: p.x, ty: p.y, ox: p.x, oy: p.y, id: Math.random().toString(36).slice(2, 8), reward: { caps: R.int(15, 45) * 10, item: R.pick(REW) } }); delete m.x; delete m.y;
    if (def.init) def.init(m); if (m.name && def.d.includes('Person')) m.desc = def.d.replace('die Person', m.name);
    list().push(m); G.mTrack = list().length - 1; AUDIO.S.empty(); msg(`★ Mission entdeckt: ${def.n} – ${def.d}`, 'good'); return m;
  }
  let poolT = 8;
  Q.update = (dt) => {
    const S = st(); poolT -= dt; if (poolT <= 0) { poolT = 20; if (S.pool.length < 4 && act().length < 5) addPool(); }
    if (G.scene === 'world') for (const p of [...S.pool]) { if (dist2(p.x, p.y, P.x, P.y) < 350 * 350) discover(p); else if (dist2(p.x, p.y, P.x, P.y) > 9000 * 9000) S.pool.splice(S.pool.indexOf(p), 1); }
    for (const id of [...RT.keys()]) if (!act().some(m => m.id === id)) RT.delete(id);
    for (const m of act()) { const def = D[m.k]; if (!def) continue; const r = rt(m);
      if (!r.mat && def.mat && G.scene === 'world' && dist2(P.x, P.y, m.ex ?? m.ox, m.ey ?? m.oy) < 1800 * 1800) { r.mat = true; def.mat(m, r); }
      if (def.tick) def.tick(m, r, dt);
      if (r.w && !r.w.mv) r.w.ph = 0; }
  };
  Q.interact = () => {
    for (const m of act()) { const def = D[m.k]; if (!def) continue; const r = rt(m); if (def.use) { const u = def.use(m, r); if (u) return u; } if (def.fix && !m.st) { const u = fixUse(m, def.fix); if (u) return u; } }
    return null;
  };
  Q.act = (it) => { const m = it.m, def = D[m.k]; if (def && def.act) def.act(m, rt(m)); };
  Q.finish = (it) => { const m = it.m, def = D[m.k]; if (!def || !list().includes(m)) return; if (def.fix) fixDone(m, def.fix); if (def.fix && def.fix.pry) { AUDIO.S.crash(); noise(P.x, P.y, 700); } m.st = 1; if (def.after) def.after(m); ok(m, `${def.fix ? def.fix.on : def.n}: erledigt!`); };
  Q.onEnter = (b) => { for (const m of [...act()]) { const def = D[m.k]; if (def && def.enter && m.b === b.id) def.enter(m, G.I); } };
  Q.progress = (m) => { const def = D[m.k]; return def && def.prog ? def.prog(m, rt(m)) : ''; };
  Q.walkers = () => { const out = []; for (const m of act()) { const r = RT.get(m.id); if (r && r.w) out.push(r.w); } return out; };
  Q.objs = () => { const out = []; for (const m of act()) { const def = D[m.k]; if (def && def.obj) out.push({ key: m, x: m.ox, y: m.oy, k: def.obj }); } return out; };
  Q.mapMarks = () => st().pool.filter(p => LIFE.has('scout', 1) || XTR.has('post') || dist2(p.x, p.y, P.x, P.y) < 2600 * 2600).map(p => ({ x: p.x, y: p.y, t: '?', l: 'Unbekannter Ort', c: '#ffb74d' })).concat(act().map(m => ({ x: m.tx, y: m.ty, t: '★', l: m.title.replace('★ ', ''), c: '#ffb74d' })));
  Q.count = () => st().n;
  Q.reset = () => { G.qst = { pool: [], n: 0 }; RT.clear(); poolT = 8; };
  Q.save = () => ({ pool: st().pool, n: st().n });
  Q.load = (d) => { RT.clear(); poolT = 8; G.qst = { pool: (d && d.pool || []).filter(p => D[p.k]), n: (d && d.n) || 0 }; G.missions = (G.missions || []).filter(m => m.type !== 'world' || D[m.k]); };
  Q.addPool = addPool; Q.discover = discover;
  return Q;
})();
