'use strict';
// Etappe 2: Waldhütten, versteckte Bunker, geheime Labore mit Story
const WILD = {};
WILD.LORE = [
  ['Forschungsbericht · Projekt ECLIPSE', 'Kessler-Biochem, Ratingen. „ECLIPSE soll beschädigte Zellen über Nacht erneuern – ein Durchbruch für die Medizin. Finanzierung: Bundesministerium der Verteidigung. Stufe: STRENG GEHEIM.“'],
  ['Audioaufnahme · Labor 1', '[Rauschen] „… Proband 7 reagiert. Wunden schließen sich in Minuten. Aber sein Puls … der Puls ist weg. Er bewegt sich trotzdem. Mein Gott, er steht auf –“ [Aufnahme bricht ab]'],
  ['Militärdokument · Befehl 14/B', '„Vorfall im Forschungsstandort Hösel wird als Chemieunfall gemeldet. Alle Mitarbeiter unterschreiben Schweigeerklärungen. Proben sind umgehend nach Standort Angertal zu verlegen.“'],
  ['Überlebenden-Tagebuch', '„Tag 3. Erst hieß es Chemieunfall, dann kamen die Panzer. Die Straßen nach Düsseldorf sind dicht. Nachts hört man sie an den Türen kratzen. Wir sind im Keller. Das Essen reicht noch eine Woche.“'],
  ['Geheimkarte · Sperrzone', 'Eine Karte mit eingezeichneten Strahlenquellen entlang der Stadtgrenze. Handschriftlich: „Gelbe Linie = Barriere. Niemand kommt raus. Auch wir nicht.“ Fünf Kreuze markieren Forschungsstandorte.'],
  ['Verschlüsselte Nachricht', 'Entschlüsselt: „ECLIPSE war kein Unfall. Die Infektion verbreitet sich nicht über Wasser, sondern über Bisse – und sie mutiert unter Strahlung. Die Barriere macht alles schlimmer. ABBRECHEN.“'],
  ['Hinweise auf die ersten Infizierten', 'Krankenakte: „Patient 0 – Dr. M. Brandt, Projektleiterin. Hat sich selbst mit ECLIPSE-Serum infiziert, um die Wirkung zu beweisen. Verlegt in das Untergrundlabor. Zustand: unbekannt.“'],
  ['Audioaufnahme · Standort 4', '[Funkspruch] „… alle Einheiten: Das Untergrundlabor wird versiegelt. Wer drinnen ist, bleibt drinnen. Die Zugangscodes sind auf die fünf Standorte verteilt. Niemand soll sie je zusammenfügen.“'],
  ['Forschungsbericht · Gegenmittel', '„Das Gegenmittel ECLIPSE-Ω wäre möglich – aber nur mit Gewebe von Patient 0. Die Proben liegen im Hauptrechnerraum des Untergrundlabors. Wer das liest: Bring es zu Ende.“'],
  ['Letzter Code', 'Der fünfte Teil des Zugangscodes. Zusammen mit den anderen Standorten öffnet er die Schleuse zum ECLIPSE-Untergrundlabor. Irgendwo in Ratingen führt eine Luke in die Tiefe.'],
  ['Patient 0', 'Das Ding am Ende des Gangs war einmal Dr. Brandt. Jetzt ist es Patient 0 – der Ursprung von allem. Ihr Gewebe ist der Schlüssel zum Gegenmittel.'],
  ['ECLIPSE-Hauptrechner', '„SYSTEMPROTOKOLL: Gegenmittel ECLIPSE-Ω synthetisiert. Verteilung über Funknetz an alle Siedlungen gestartet.“ – Die Apokalypse ist nicht vorbei. Aber zum ersten Mal gibt es Hoffnung. Die Welt dreht sich weiter.'],,
  ['Sondertrakt · JVA Ratingen', '„Häftlinge 1–40 wurden im März an Kessler-Biochem „ausgeliehen“. Offiziell: Resozialisierungsprogramm. Inoffiziell: Testreihe ECLIPSE-B. Wer nach der Spritze noch reden konnte, wurde in den Sondertrakt verlegt. Die Wärter wussten es. Der Direktor hat unterschrieben.“'],
  ['Flugbuch · Hangar', 'Letzter Eintrag: „Sonderflug ECLIPSE-Ω, Ziel unbekannt. Fracht: 12 Kühlboxen, versiegelt. Startfreigabe verweigert – Luftraum gesperrt. Die Piloten sind über die Landebahn geflohen. Die Kühlboxen stehen noch im Hangar. Eine davon ist offen.“']
];
WILD.read = () => (G.lore = G.lore || []);
WILD.sites = () => (G.sites = G.sites || []);
WILD.N = 10; // Akten in den fünf Standorten (dazu 2 im Untergrundlabor)
// Wird am Ende von genWorld aufgerufen (eigener Zufall: alte Welten bleiben gleich)
WILD.gen = (seed, setDoor, overlapsB) => {
  const rng = RNG(seed ^ 0x3c1d9); let bid = WORLD.buildings.reduce((m, b) => Math.max(m, b.id), 0) + 1;
  const free = (x, y, r) => inYellow(x, y) && !inWater(x, y) && !nearWater(x, y, 60) && polyEdgeDist(x, y, GEO.yellow) > 600 && !WORLD.plots.some(o => dist(x, y, o.x, o.y) < o.r + r + 150) && !WORLD.safes.some(o => dist(x, y, o.x, o.y) < o.r + r + 400)
    && !WORLD.ebunkers.some(o => dist(x, y, o.x, o.y) < o.r + r + 400) && !(WORLD.ebase && dist(x, y, WORLD.ebase.x, WORLD.ebase.y) < 1800) && roadDist(x, y, r + 40)[0] > r + 20;
  const add = (b) => { if (overlapsB(b, 40)) return false; b.id = bid++; setDoor(b, 1); WORLD.buildings.push(b); const r = Math.hypot(b.w, b.h) / 2; WORLD.bhash.insert(b, b.x - r, b.y - r, b.x + r, b.y + r);
    for (const t of WORLD.thash.query(b.x - r - 40, b.y - r - 40, b.x + r + 40, b.y + r + 40)) if (dist(t.x, t.y, b.x, b.y) < r + 40) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
    const dx = b.door.x + b.door.nx * 60, dy = b.door.y + b.door.ny * 60; for (const t of WORLD.thash.query(dx - 90, dy - 90, dx + 90, dy + 90)) if (dist(t.x, t.y, dx, dy) < 90) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
    return true; };
  const pick = (n, pred, r, make) => { const out = []; for (let i = 0; i < n * 400 && out.length < n; i++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!pred(x, y) || !free(x, y, r)) continue; if (out.some(o => dist(o.x, o.y, x, y) < 2200)) continue; const b = make(x, y); if (add(b)) out.push(b); } return out; };
  const forestOrLand = (x, y) => inForest(x, y) || (!WORLD.bhash.query(x - 900, y - 900, x + 900, y + 900).length);
  WORLD.huts = pick(16, (x, y) => inForest(x, y), 60, (x, y) => ({ x, y, w: 78, h: 62, a: rng.range(0, TAU), kind: 'huette', roof: 'gable', seed: rng.int(1, 1e9), name: 'Waldhütte' }));
  WORLD.stashes = pick(5, forestOrLand, 40, (x, y) => ({ x, y, w: 54, h: 44, a: rng.range(0, TAU), kind: 'versteck', roof: 'bunker', seed: rng.int(1, 1e9), name: 'Alter Bunkereingang' }));
  const LN = ['ECLIPSE 1 · Kessler-Biochem', 'ECLIPSE 2 · Labor Hösel', 'ECLIPSE 3 · Angertal', 'ECLIPSE 4 · Lintorf', 'ECLIPSE 5 · Eggerscheidt'];
  WORLD.labs = pick(5, (x, y) => !inForest(x, y), 160, (x, y) => ({ x, y, w: 240, h: 170, a: rng.range(-0.5, 0.5), kind: 'labor', roof: 'flat', poi: true, color: '#1b5e20', brand: '#ffffff', seed: rng.int(1, 1e9) }));
  WORLD.labs.forEach((b, i) => { b.name = LN[i] || 'Labor'; b.lore = [i * 2, i * 2 + 1]; });
  WORLD.stashes.forEach((b) => { b.lore = []; });
  // Zugang zum ECLIPSE-Untergrundlabor (erst offen, wenn alle fünf Standorte entdeckt sind)
  WORLD.eclipse = pick(1, (x, y) => !inForest(x, y), 80, (x, y) => ({ x, y, w: 110, h: 90, a: rng.range(0, TAU), kind: 'eclipse', roof: 'bunker', seed: rng.int(1, 1e9), name: 'ECLIPSE · Schleuse', poi: true, color: '#311b92', brand: '#ffffff' }))[0] || null;
  if (WORLD.eclipse) WORLD.eclipse.lore = [10, 11];
};
// Innenräume der neuen Gebäude
WILD.interior = (I, kind, rng, place, along, wallV, wallH) => {
  const { W, H } = I; const zomb = (n, types) => { for (let i = 0; i < n; i++) for (let k = 0; k < 20; k++) { const x = rng.int(1, W - 2), y = rng.int(1, H - 5); if (I.grid[y][x] === 0 && !I.furn.some(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h)) { I.zombies.push(mkZombie(x * T + T / 2, y * T + T / 2, rng.pick(types), rng)); break; } } };
  const dossiers = () => (I.b.lore || []).forEach((ch, j) => { const o = place('dossier', j ? W - 3 : 2, 1) || place('dossier', rng.int(2, W - 3), rng.int(1, 3)); if (o) o.ch = ch; });
  if (kind === 'huette') {
    I.floor = 'wood'; place('bed', 1, 1); place('fridge', W - 2, 1, 0, 'farm'); place('kitchen', W - 3, 1, 0, 'farm'); place('crate', 1, H - 3, 0, 'hunt'); place('gunsafe', W - 2, H - 3, 0, 'hunt'); place('table', 5, 4);
    zomb(rng.int(0, 1), ['walker', 'crawler']);
  } else if (kind === 'versteck') {
    I.floor = 'concrete'; place('armory', 1, 1, 0, 'stash'); place('gunsafe', W - 2, 1, 0, 'stash'); place('cot', 1, 4); place('crate', W - 2, 4, 0, 'stash'); place('crate', W - 3, 4, 0, 'tools');
    I.items.push({ x: (W / 2) * T, y: 3 * T, a: 0, item: mkItem('keycard') }); dossiers(); zomb(rng.int(0, 2), ['soldier', 'crawler']);
  } else if (kind === 'eclipse') {
    I.floor = 'tile'; I.light = 0.25; wallH(7, 1, W - 2, rng.int(4, W - 6)); wallH(14, 1, W - 2, rng.int(4, W - 6)); wallV(W / 2 | 0, 1, 6, 3);
    for (let x = 2; x < W - 3; x += 4) { place('hbed', x, 9, 0, 'lab'); place('medcab', x + 2, 9, 0, 'lab'); }
    for (let x = 3; x < W - 3; x += 5) place('armory', x, 16, 0, 'ebunker'); place('gunsafe', 1, 16, 0, 'ebunker');
    const o1 = place('dossier', 2, 2) || place('dossier', 3, 3); if (o1) o1.ch = 10; const o2 = place('dossier', W - 3, 2) || place('dossier', W - 4, 3); if (o2) { o2.ch = 11; o2.final = true; o2.n = 'ECLIPSE-Hauptrechner'; }
    zomb(14, ['glow', 'glow', 'patient', 'patient', 'spucker', 'blaehling', 'springer', 'brute']);
    zomb(2, ['mutant']); const boss = mkZombie((W / 2) * T, 3 * T, 'mutant', rng); boss.hp = boss.maxhp = 3000; boss.null0 = true; boss.look.skin = '#5a2a4a'; I.zombies.push(boss);
  } else if (kind === 'labor') {
    I.floor = 'tile'; I.light = 0.35; wallV(W / 2 | 0, 1, H - 2, rng.int(3, H - 5));
    for (let y = 4; y < H - 3; y += 3) { place('hbed', 2, y, 0, 'lab'); place('medcab', 1, y, 0, 'lab'); }
    for (let x = (W / 2 | 0) + 2; x < W - 2; x += 3) place('desk', x, 4, 0, 'lab'); place('medcab', W - 2, H - 4, 0, 'lab'); dossiers();
    zomb(rng.int(4, 6), ['glow', 'glow', 'runner', 'brute', 'walker']);
  }
};
WILD.readLore = (f) => {
  const L = WILD.read(); const ch = f.ch; const [t, txt] = WILD.LORE[ch]; const isNew = !L.includes(ch);
  if (f.final && G.scene === 'interior' && G.I.zombies.some(z => z.alive && z.type === 'mutant')) { msg('Patient 0 und die Mutanten bewachen den Hauptrechner – erst alle Mutanten erledigen!', 'warn'); return; }
  if (isNew) { L.push(ch); P.caps += 60; G.stats.lore = L.length; }
  const n = L.filter(c => c < WILD.N).length;
  UI.info(`${ch < WILD.N ? 'Geheimakte ' + (ch + 1) + '/' + WILD.N : ch < 12 ? 'ECLIPSE-Untergrundlabor' : 'Fundstück'} · ${t}`, `<p class="lore">${txt}</p><p class="muted">${isNew ? '+60 D-Mark für den Fund. ' : ''}Akten: ${n}/${WILD.N} · Forschungsstandorte entdeckt: ${WILD.sites().length}/5. ${WILD.sites().length < 5 ? 'Die Labore sind auf der Karte markiert – du brauchst Labor-Schlüsselkarten.' : ''}</p>`);
  if (isNew && f.final && !G.eclipseDone) { G.eclipseDone = true; P.caps += 5000; G.stats.eclipse = 1; msg('★★★ ECLIPSE abgeschlossen! Das Gegenmittel wird verteilt. +5000 D-Mark. Die Welt geht weiter – überlebe weiter!', 'good'); }
  else if (isNew && ch < WILD.N && n === WILD.N) { P.caps += 1000; msg('★ Alle Geheimakten gefunden! +1000 D-Mark.', 'good'); }
  else if (isNew) msg(`Geheimakte gefunden (${n}/${WILD.N}) – im Menü unter „Akten“ nachlesbar.`, 'good');
};
WILD.siteFound = (b) => { const S = WILD.sites(); if (S.includes(b.id)) return; S.push(b.id); P.caps += 150;
  if (S.length >= 5) msg('★ Alle fünf ECLIPSE-Standorte entdeckt! Die Schleuse zum Untergrundlabor ist offen (Karte: ◉ ECLIPSE). Dort wartet die Endgame-Mission.', 'good');
  else msg(`Forschungsstandort entdeckt (${S.length}/5) · +150 D-Mark. Ein Teil des Zugangscodes zum Untergrundlabor gehört dir.`, 'good'); };
WILD.loreHTML = () => { const L = WILD.read(); const S = WILD.sites().length; return `<p class="muted">Projekt ECLIPSE: Finde die fünf geheimen Forschungsstandorte (⚗ auf der Karte, Labor-Schlüsselkarte nötig). Wer alle fünf entdeckt, öffnet das Untergrundlabor. Standorte: <b>${S}/5</b>${G.eclipseDone ? ' · ECLIPSE abgeschlossen ✔' : ''}</p>` + WILD.LORE.map(([t, txt], i) => L.includes(i) ? `<div class="talkh">${i + 1}. ${t}</div><p class="lore">${txt}</p>` : `<div class="talkh muted">${i + 1}. ???</div>`).join(''); };

// ---------- Reisende Händler: ziehen mit zwei Wachen zwischen den Siedlungen umher ----------
WILD.caravans = []; WILD.resc = null;
const CV_NAMES = ['Ömer', 'Gisela', 'Bruno'];
WILD.initCaravans = () => {
  const S = WORLD.safes; WILD.caravans = []; if (S.length < 2) return;
  for (let i = 0; i < 3; i++) { const from = (i * 2 + 1) % S.length, to = (from + 1 + i) % S.length; const s = S[from]; const t = i / 3;
    const mk = (role, k) => ({ name: role === 'trader' ? CV_NAMES[i] : 'Wache', role, x: s.x, y: s.y, a: 0, w: role === 'trader' ? null : ['g36', 'ak', 'mp5'][k], ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0,
      look: role === 'trader' ? { skin: ['#c99a74', '#e0b48c', '#b88a64'][i], shirt: ['#7a5a2a', '#5a2a4a', '#2a4a5a'][i], pants: '#3a3020', hair: '#4a3a2a', backpack: '#6a4a22', cap: true, capC: '#8a6a3a' } : { skin: '#c99a74', shirt: '#3d3f36', pants: '#2e302a', hair: '#2a1a0a', vest: '#2a2c22', helmet: true } });
    const cv = { i, at: from, to, x: s.x, y: s.y, wait: 30 + i * 50, mem: [mk('trader'), mk('guard', i % 3), mk('guard', (i + 1) % 3)] };
    // schon unterwegs: Startpunkt entlang der Strecke
    const d = S[to]; cv.x = s.x + (d.x - s.x) * t; cv.y = s.y + (d.y - s.y) * t; WILD.caravans.push(cv); }
};
WILD.SHOP = (cv) => ({ n: 'Reisender Händler ' + cv.mem[0].name, tabs: ['waffen', 'munition', 'ruestung', 'versorgung', 'ausruestung'], disc: 0.85, sell: 1.25 });
function cvUpdate(cv, dt) {
  const S = WORLD.safes; const dest = S[cv.to]; const d = dist(cv.x, cv.y, dest.x, dest.y); let moving = false, a = Math.atan2(dest.y - cv.y, dest.x - cv.x);
  if (cv.wait > 0) { cv.wait -= dt; if (cv.wait <= 0) { cv.at = cv.to; let n = cv.to; while (n === cv.to) n = R.int(0, S.length - 1); cv.to = n; } }
  else if (d > dest.r * 0.55) { const busy = WILD.near(cv) && (G.panel === 'shop' && G.shopKind && G.shopKind.cv === cv); if (!busy) { const k = Math.min(d, 62 * dt); cv.x += Math.cos(a) * k; cv.y += Math.sin(a) * k; moving = true; } }
  else cv.wait = R.range(90, 160);
  const ca = Math.cos(a), sa = Math.sin(a);
  cv.mem.forEach((m, j) => { const off = j === 0 ? [0, 0] : [-38, j === 1 ? 26 : -26]; const tx = cv.x + ca * off[0] - sa * off[1], ty = cv.y + sa * off[0] + ca * off[1];
    m.mv = moving; if (moving) { m.a = a; m.ph += dt * 15; } m.x = tx; m.y = ty; m.kick = Math.max(0, m.kick - dt * 6); m.fireT -= dt; });
  // Wachen verteidigen den Händler
  if (G.scene !== 'world' || dist2(cv.x, cv.y, P.x, P.y) > 2600 * 2600) return;
  for (const g of cv.mem) { if (!g.w) continue; let tg = null, td = 480; for (const z of G.zombies) { if (!z.alive || z.ghost || z.T.animal) continue; const dz = dist(g.x, g.y, z.x, z.y); if (dz < td) { td = dz; tg = z; } }
    if (tg) { g.a = Math.atan2(tg.y - g.y, tg.x - g.x); if (g.fireT <= 0) { g.fireT = R.range(0.35, 0.7); g.kick = 1; AUDIO.S.shot(g.w); G.tracers.push({ x0: g.x + Math.cos(g.a) * 18, y0: g.y + Math.sin(g.a) * 18, x1: tg.x, y1: tg.y, life: 0.05 }); if (R() < 0.7) hitZombie(tg, 34, Math.cos(g.a), Math.sin(g.a), 50, G.zombies); } } }
}
WILD.near = (cv) => dist2(cv.x, cv.y, P.x, P.y) < 300 * 300;

// ---------- Überlebende retten: eingekesselt von Zombies, danach Teil des Teams ----------
const SV_NAMES = ['Jonas', 'Aylin', 'Marek', 'Heike', 'Bastian', 'Nele', 'Yusuf', 'Rosi', 'Pawel', 'Tamara', 'Ingo', 'Selin'];
const SV_GUNS = ['glock', 'p99', 'revolver', 'shotgun', 'mp5', 'k98'];
WILD.rescued = () => (G.rescued = G.rescued || []);
WILD.addRescued = (r, i) => { if (!WORLD.npcs) WORLD.npcs = []; const id = 100 + i; if (WORLD.npcs.some(n => n.id === id)) return WORLD.npcs.find(n => n.id === id); const s = WORLD.safes[0];
  const n = { id, name: r.name, x: s.x, y: s.y, hx: s.x, hy: s.y, a: 0, w: r.w, w0: r.w, cost: 0, hp: 100, mode: 'bunker', ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0, look: r.look, rescued: true }; WORLD.npcs.push(n); return n; };
WILD.dropRescued = () => { if (WORLD.npcs) WORLD.npcs = WORLD.npcs.filter(n => !n.rescued); };
function rescSpawn() {
  if (WILD.rescued().length >= SV_NAMES.length || G.scene !== 'world' || inSafe()) return;
  for (let k = 0; k < 30; k++) { const a = R.range(0, TAU), d = R.range(1100, 1700); const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (!inYellow(x, y) || inWater(x, y) || nearWater(x, y, 80) || SURV.inBase(x, y, 300) || safeAt(x, y) >= 0 || polyEdgeDist(x, y, GEO.yellow) < 700) continue;
    if (WORLD.bhash.query(x - 60, y - 60, x + 60, y + 60).some(b => pointInOBB(x, y, b, 30))) continue;
    const used = WILD.rescued().map(r => r.name); const name = R.pick(SV_NAMES.filter(n => !used.includes(n)));
    const look = { skin: R.pick(['#c99a74', '#e0b48c', '#8a5a3a', '#b88a64', '#f1cfb0']), shirt: R.pick(['#5a3a2a', '#2a4a6a', '#6a2a2a', '#3a5a3a', '#7a6a3a']), pants: R.pick(['#2e2e34', '#3a3020', '#1e2a3a']), hair: R.pick(['#3a2a1a', '#1a1a1a', '#8a6a3a', '#b0a070']), backpack: R() < 0.5 ? '#5a4a2a' : null };
    WILD.resc = { name, x, y, a: R.range(0, TAU), w: R.pick(SV_GUNS), look, ph: 0, mv: false, sp: false, kick: 0, sn: false, mat: false, t: 0, n: Math.min(10, 5 + Math.floor(G.day / 2)) };
    msg(`📻 Funkspruch: „Hilfe! Hier ist ${name}, ich sitze fest, überall Zombies!“ – Signal auf der Karte (SOS).`, 'warn'); AUDIO.S.empty(); return; }
}
function rescUpdate(dt) {
  const r = WILD.resc; if (!r) return; r.t += dt;
  const d = dist(r.x, r.y, P.x, P.y);
  if (!r.mat && G.scene === 'world' && d < 1900) { r.mat = true; for (let i = 0; i < r.n; i++) { const a = i / r.n * TAU + R.range(-0.3, 0.3), dd = R.range(70, 170); const x = r.x + Math.cos(a) * dd, y = r.y + Math.sin(a) * dd; if (inWater(x, y)) continue; const rr = R(); const z = mkZombie(x, y, rr < 0.7 ? 'walker' : rr < 0.9 ? 'runner' : 'brute'); z.siege = r; z.state = 'wander'; G.zombies.push(z); } }
  if (r.mat && d > 3500 && !WILD.siegeLeft()) r.mat = false;
  // Überlebende(r) dreht sich zu den nächsten Zombies und duckt sich
  let best = null, bd = 400; for (const z of G.zombies) if (z.alive && z.siege === r) { const dz = dist(z.x, z.y, r.x, r.y); if (dz < bd) { bd = dz; best = z; } }
  if (best) r.a = Math.atan2(best.y - r.y, best.x - r.x); else if (d < 400) r.a = Math.atan2(P.y - r.y, P.x - r.x);
  if (r.t > 900 && d > 2500) { msg(`📻 Der Funkkontakt zu ${r.name} ist abgerissen …`, 'warn'); for (const z of G.zombies) if (z.siege === r) z.siege = null; WILD.resc = null; }
}
WILD.siegeLeft = () => { const r = WILD.resc; if (!r) return 0; return G.zombies.filter(z => z.alive && z.siege === r && dist2(z.x, z.y, r.x, r.y) < 700 * 700).length; };
WILD.rescue = () => {
  const r = WILD.resc; if (!r) return; const L = WILD.rescued(); const rec = { name: r.name, look: r.look, w: r.w }; L.push(rec); WILD.resc = null;
  for (const z of G.zombies) if (z.siege === r) z.siege = null;
  const n = WILD.addRescued(rec, L.length - 1); const fol = npcFollowers().length < NPC_MAX_FOLLOW; n.mode = fol ? 'follow' : (myPlot() ? 'base' : 'bunker'); n.x = r.x; n.y = r.y; if (!fol) { const [x, y] = npcHomeSpot(n); n.x = x; n.y = y; }
  P.caps += 40; G.stats.rescued = (G.stats.rescued || 0) + 1; AUDIO.S.buy();
  msg(`${r.name}: „Danke! Ich bin dabei.“ ${fol ? 'Kommt mit dir.' : n.mode === 'base' ? 'Bewacht jetzt deine Basis.' : 'Wartet im Bunker.'} (Team-Menü: Basis bewachen, mitkommen, Waffe geben)`, 'good'); save(true);
};
function npcHomeSpot(n) { if (n.mode === 'base') { const pl = myPlot(); if (pl) { const a = n.id * 1.3 + 0.2; return [pl.x + Math.cos(a) * pl.r * 0.45, pl.y + Math.sin(a) * pl.r * 0.45]; } } return npcBunkerSpot(n); }

// ---------- Auto als mobile Basis: Kofferraum und im Auto schlafen ----------
const TRUNK = { wohnmobil: 40, polo: 8, golf: 10, kombi: 18, mercedes: 12, transporter: 28, polizei: 12, motorrad: 4, lkw: 36, wolf: 18 };
WILD.trunkOf = (c) => { const rec = FLEET.recOf(c); if (!rec) return null; const i = fleet().indexOf(rec); const T = (G.trunks = G.trunks || {}); return { list: T[i] || (T[i] = []), max: TRUNK[c.model] || 10, i }; };
WILD.carMenu = (c) => {
  G.menuCar = c; const tr = WILD.trunkOf(c); const h = G.time / 60; const cam = VEH.camper(c); const night = h >= (cam ? 18 : 19) || h < 6; const T = VEH.tr();
  const tow = T ? (T.car === c ? '<button class="btn" onclick="VEH.toggleTow()">🔗 Anhänger abkoppeln</button> <button class="btn" onclick="VEH.openTrailer()">📦 Anhänger (' + (G.trailerInv || []).length + '/' + TRAILER_MAX + ')</button>' : VEH.canTow(c) && VEH.nearTrailer(c) ? '<button class="btn" onclick="VEH.toggleTow()">🔗 Anhänger ankoppeln</button>' : '') : '';
  UI.info((cam ? 'Wohnmobil' : 'Dein Auto') + ' · mobile Basis', `<p class="muted">${cam ? 'Dein Wohnmobil ist eine fahrende Basis: großer Stauraum und ein richtiges Bett – ab 18 Uhr schlafen, dabei heilst du vollständig.' : 'Dein Auto ist deine Basis unterwegs: Vorräte im Kofferraum bleiben für immer gespeichert, und nachts kannst du darin übernachten (speichert das Spiel).'}</p>
    <p><b>Zustand:</b> ${Math.round(c.hp)} % · ${VEH.state(c)} · ${c.fuel.toFixed(1)}/${c.maxFuel} L</p>
    <div class="mbtn" style="flex-wrap:wrap"><button class="btn" onclick="WILD.openTrunk()">🧳 Kofferraum (${tr ? tr.list.length : 0}/${tr ? tr.max : 0})</button> <button class="btn" onclick="WILD.carSleep()" ${night ? '' : 'disabled'}>🌙 ${cam ? 'Im Wohnmobil' : 'Im Auto'} schlafen${night ? '' : cam ? ' (ab 18 Uhr)' : ' (ab 19 Uhr)'}</button>
    <button class="btn" onclick="VEH.fixTire(G.menuCar); WILD.carMenu(G.menuCar)">⭘ Reifen wechseln (Ersatzreifen: ${invCount('reifen')})</button> <button class="btn" onclick="VEH.service(G.menuCar); WILD.carMenu(G.menuCar)">⚙ Motor warten (Werkzeug + Motoröl: ${invCount('motoroel')})</button> ${tow}</div>`);
};
WILD.openTrunk = () => { const c = G.menuCar; const tr = c && WILD.trunkOf(c); if (!tr) return; UI.openLoot(tr.list, `Kofferraum (${(CARSHOP[c.model] || { n: c.model }).n})`, true, tr.max); };
WILD.carSleep = () => {
  const c = G.menuCar; if (!c) return; const near = G.zombies.filter(z => z.alive && !z.T.animal && dist2(z.x, z.y, c.x, c.y) < 450 * 450).length;
  if (near > (VEH.camper(c) ? 2 : 0)) { msg(`Zu gefährlich – ${near} Zombie${near > 1 ? 's' : ''} in der Nähe. Fahr erst weg.`, 'warn'); return; }
  UI.close(); G.carSlept = true; if (VEH.camper(c)) { G.camperSlept = true; } goSleep(false); if (G.camperSlept) { P.hp = 100; G.camperSlept = false; }
};

// ---------- Gemeinsames Update, Interaktion, Karte ----------
let rescT = 120;
WILD.update = (dt) => {
  if (!WILD.caravans.length && WORLD.safes && WORLD.safes.length > 1) WILD.initCaravans();
  for (const cv of WILD.caravans) cvUpdate(cv, dt);
  if (G.scene === 'world') { rescT -= dt; if (rescT <= 0) { rescT = R.range(180, 360); if (!WILD.resc && R() < 0.7) rescSpawn(); } }
  rescUpdate(dt);
};
WILD.walkers = () => { const out = []; for (const cv of WILD.caravans) out.push(...cv.mem); if (WILD.resc) out.push(WILD.resc); return out.concat(QST.walkers(), SEC.walkers()); };
WILD.interact = () => {
  for (const cv of WILD.caravans) { const t = cv.mem[0]; if (dist2(t.x, t.y, P.x, P.y) < 70 * 70) return { t: 'caravan', cv, label: `[E] Reisender Händler ${t.name}: Handeln (−15 % beim Kauf, +25 % beim Verkauf)` }; }
  const r = WILD.resc; if (r && dist2(r.x, r.y, P.x, P.y) < 70 * 70) { const n = WILD.siegeLeft(); return n ? { t: 'locked', label: `${r.name}: „Erst die Zombies! Es sind noch ${n}!“` } : { t: 'rescue', label: `[E] ${r.name} retten und ins Team holen` }; }
  return null;
};
WILD.openCaravan = (cv) => { const SK = WILD.SHOP(cv); SK.cv = cv; if (EV.is('caravan') && EV.cur.cv === cv) { SK.disc = 0.7; SK.n += ' · Sonderangebot −30 %'; } G.shopKind = SK; UI.shopTab = SK.tabs[0]; UI.open('shop'); };
WILD.mapMarks = () => { const out = []; for (const cv of WILD.caravans) out.push({ x: cv.x, y: cv.y, t: '$', l: 'Händler', c: '#ffd54f' }); if (WILD.resc) out.push({ x: WILD.resc.x, y: WILD.resc.y, t: 'SOS', l: WILD.resc.name, c: '#4fc3f7' }); for (const b of WORLD.labs || []) out.push({ x: b.x, y: b.y, t: '⚗', l: (WILD.sites().includes(b.id) ? '✔ ' : '') + b.name, c: '#81c784' }); if (WORLD.eclipse && WILD.sites().length >= 5) out.push({ x: WORLD.eclipse.x, y: WORLD.eclipse.y, t: '◉', l: 'ECLIPSE', c: '#b388ff' }); return out.concat(SYS.mapMarks(), SEC.mapMarks(), EV.mapMarks(), QST.mapMarks(), W2.mapMarks(), XTR.mapMarks(), FAC.mapMarks(), SOC.mapMarks(), DET.mapMarks()); };

WILD.reset = () => { G.lore = []; G.labsOpen = []; G.sites = []; G.eclipseDone = false; G.rescued = []; G.trunks = {}; WILD.resc = null; WILD.dropRescued(); rescT = 120; };
WILD.save = () => { const ser = it => it ? { id: it.id, q: it.q, ammo: it.ammo, fuel: it.fuel, tr: it.tr, lg: it.lg } : null; const tr = {}; for (const k in G.trunks || {}) if (G.trunks[k].length) tr[k] = G.trunks[k].map(ser).filter(Boolean);
  return { lore: G.lore || [], labs: G.labsOpen || [], sites: G.sites || [], ecl: G.eclipseDone ? 1 : 0, resc: (G.rescued || []).map(r => [r.name, r.w, r.look]), trunks: tr }; };
WILD.load = (d) => { WILD.reset(); if (!d) return; G.lore = (d.lore || []).filter(n => n >= 0 && n < WILD.LORE.length); G.labsOpen = d.labs || []; G.sites = d.sites || []; G.eclipseDone = !!d.ecl;
  G.rescued = (d.resc || []).filter(r => Array.isArray(r) && typeof r[0] === 'string').map(([name, w, look]) => ({ name, w: ITEMS[w] && ITEMS[w].w ? w : 'glock', look: look || {} })); G.rescued.forEach((r, i) => WILD.addRescued(r, i));
  const de = o => o && ITEMS[o.id] ? Object.assign({ id: o.id, q: o.q || 1 }, o.ammo !== undefined ? { ammo: o.ammo } : {}, o.fuel !== undefined ? { fuel: o.fuel } : {}, XTR.ex(o)) : null;
  G.trunks = {}; for (const k in d.trunks || {}) G.trunks[k] = d.trunks[k].map(de).filter(Boolean); };
WILD.spawnRescue = () => rescSpawn();
