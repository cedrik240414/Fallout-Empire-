'use strict';
// ===== Paket 3d: Waffen mit Eigenschaften, legendäre Gegenstände mit Geschichte, Sammlerstücke, Baupläne =====
const XTR = { spots: [] };

// ---------- Waffen-Eigenschaften ----------
XTR.TR = {
  praezise: { n: 'Präzise', gun: 1, d: 'streut viel weniger', f: w => { w.spread *= 0.55; w.recoil *= 0.7; } },
  schnell: { n: 'Schnellfeuer', d: '+25 % Feuerrate', f: w => { w.rate *= 1.25; } },
  wuchtig: { n: 'Wuchtig', d: '+25 % Schaden', f: w => { w.dmg *= 1.25; if (w.knock) w.knock *= 1.3; } },
  erweitert: { n: 'Großes Magazin', gun: 1, d: '+50 % Magazin', f: w => { w.mag = Math.ceil(w.mag * 1.5); } },
  leise: { n: 'Gedämpft', d: 'halb so laut', f: w => { w.noise *= 0.5; } },
  flink: { n: 'Flinkes Nachladen', gun: 1, d: '35 % schneller nachladen', f: w => { w.reload *= 0.65; } },
  weit: { n: 'Weitreichend', d: '+30 % Reichweite', f: w => { w.range *= w.type === 'gun' ? 1.35 : 1.25; } },
  scharf: { n: 'Rasiermesserscharf', melee: 1, d: '+35 % Schaden, leise', f: w => { w.dmg *= 1.35; w.noise *= 0.7; } },
  verschlissen: { n: 'Verschlissen', bad: 1, d: '−15 % Schaden, streut mehr', f: w => { w.dmg *= 0.85; if (w.spread) w.spread *= 1.3; } },
};
// Legendäre Waffen: jede gibt es genau einmal, am Grab ihres letzten Besitzers
XTR.LEG = {
  foerster: { base: 'k98', n: '„Alter Förster“', tr: ['praezise', 'wuchtig'], near: 'hut', who: 'Heinrich Brandt, Förster',
    st: 'Heinrich Brandt war 41 Jahre Förster im Angertal. Als die Infizierten in den Wald kamen, hat er drei Tage lang vom Hochsitz aus die Kinder der Waldschule gedeckt, bis der Bus sie geholt hat. Seine Mauser hat er nie verfehlen lassen – sagt man.' },
  waerterin: { base: 'shotgun', n: '„Die Wärterin“', tr: ['schnell', 'flink'], near: 'prison', who: 'Petra Kowalski, Justizvollzug',
    st: 'Petra Kowalski hatte Nachtschicht in der JVA, als der Strom ausfiel und alle Zellen gleichzeitig aufsprangen. Sie hat den Haupttrakt allein gehalten, bis die Kollegen draußen waren. Ins Schaft-Holz hat sie 23 Kerben geritzt.' },
  kapitaen: { base: 'deagle', n: '„Kapitänsrecht“', tr: ['wuchtig', 'weit'], near: 'airport', who: 'Flugkapitän J. Hartmann',
    st: 'Die letzte Maschine aus Düsseldorf sollte nie starten. Kapitän Hartmann hat die Passagiere trotzdem an Bord gebracht und auf dem Rollfeld verteidigt. Das Flugzeug kam nie in die Luft – aber jeder Passagier kam heil in den Bunker.' },
  loeschzug: { base: 'axt', n: '„Löschzug 2“', tr: ['scharf', 'schnell'], near: 'power', who: 'Brandmeister Ole Siebert',
    st: 'Als das Kraftwerk brannte, ist Ole Siebert mit seinem Löschzug als Einziger noch hineingegangen. Er hat die Notabschaltung gezogen, sonst wäre halb Ratingen in die Luft geflogen. Seine Axt lag neben ihm, die Klinge frisch geschliffen.' },
  sushi: { base: 'katana', n: '„Meister Kenjis Klinge“', tr: ['scharf', 'weit'], near: 'mall', who: 'Kenji Watanabe, Koch',
    st: 'Kenji führte den kleinen Sushi-Stand im Einkaufszentrum. Das Schwert hing 30 Jahre als Deko über der Theke – bis zu dem Tag, an dem die Rolltreppe voller Infizierter war. Die Kinder aus dem Spielparadies erzählen heute noch von ihm.' },
  patrouille: { base: 'g36', n: '„Letzte Patrouille“', tr: ['praezise', 'erweitert'], near: 'military', who: 'Oberfeldwebel Aylin Demir',
    st: 'Oberfeldwebel Demir hat ihrem Zug befohlen zu fliehen und ist allein am Kontrollpunkt geblieben, um die Straße zu sperren. Im Funkprotokoll steht nur ihr letzter Satz: „Ich halte das hier. Sagt meiner Mutter, ich hab aufgeräumt.“' },
  platzwart: { base: 'baseball', n: '„Platzwart“', tr: ['wuchtig', 'schnell'], near: 'camp', who: 'Jupp Krämer, Platzwart',
    st: 'Jupp Krämer hat den Campingplatz 30 Jahre lang geführt und nie jemanden ohne Anmeldung reingelassen. Daran hat auch die Apokalypse nichts geändert. Mit Nägeln gespickt und mit „Ruhezeit ab 22 Uhr“ beschriftet.' },
  bankraub: { base: 'mp5', n: '„Bankraub ’98“', tr: ['leise', 'schnell'], near: 'bank', who: 'unbekannt',
    st: 'Diese Maschinenpistole wurde beim ungeklärten Bankraub von 1998 benutzt und nie gefunden. Jetzt lag sie im Bankschließfach Nr. 117 – zusammen mit einem Abschiedsbrief und 40.000 alten D-Mark, die heute niemandem mehr etwas nützen.' },
};
// Sammlerstücke: drei Sets à 8
XTR.SETS = {
  post: { n: 'Ratinger Ansichtskarten', k: 'c_post', it: ['Marktplatz', 'Cromford', 'Blauer See', 'Dumeklemmer', 'St. Peter und Paul', 'Haus zum Haus', 'Wasserburg Linnep', 'Poensgenpark'],
    bonus: 'Alle unentdeckten Missionen (?) erscheinen auf der Karte · +800 D-Mark', caps: 800 },
  zwerg: { n: 'Gartenzwerge', k: 'c_zwerg', it: ['Gärtner Gustav', 'Angler Otto', 'Schläfer Siggi', 'Wanderer Willi', 'Rocker Rudi', 'Professor Paul', 'Zwergin Zita', 'Pilz-Peter'],
    bonus: 'Glückszwerg: Durchsuchen 30 % schneller · +1000 D-Mark', caps: 1000 },
  platte: { n: 'Schallplatten', k: 'c_platte', it: ['Die Rostigen – Strahlemann', 'Kalle & die Kanister – Benzin im Blut', 'Neon Ratingen – Nachtschicht', 'Bunkerkinder – Tief unten', 'Angertal Allstars – Waldfest', 'Sirene 7 – Alarm!', 'Die Funkstille – Kein Empfang', 'Mutti Mutant – Glühwürmchen'],
    bonus: 'Goldene Schallplatte (2000 D-Mark wert) · +600 D-Mark', caps: 600 },
};
XTR.BP = { solar: 'Solarpanel', turret: 'Selbstschussanlage', efence: 'Elektrozaun' };

XTR.st = () => (G.xtr = G.xtr || { col: [], lg: [], bp: [], sets: [] });
XTR.ex = (o) => { const r = {}; if (o && Array.isArray(o.tr)) r.tr = o.tr.filter(k => XTR.TR[k]).slice(0, 2); if (o && o.lg && XTR.LEG[o.lg]) r.lg = o.lg; if (r.tr && !r.tr.length) delete r.tr; return r; };
const XW = new WeakMap();
XTR.w = (it) => { const d = ITEMS[it.id].w; if (!d || (!it.tr && !it.lg)) return d; let c = XW.get(it); if (c && c.k === (it.tr || []).join() + it.lg) return c.w;
  const w = Object.assign({}, d); for (const k of it.tr || []) XTR.TR[k] && XTR.TR[k].f(w); if (it.lg) w.dmg *= 1.15; XW.set(it, { k: (it.tr || []).join() + it.lg, w }); return w; };
XTR.name = (it) => { if (!it) return ''; const n = ITEMS[it.id].n; if (it.lg && XTR.LEG[it.lg]) return n + ' ' + XTR.LEG[it.lg].n; if (it.tr && it.tr.length) return n + ' (' + it.tr.map(k => XTR.TR[k].n).join(', ') + ')'; return n; };
XTR.cls = (it) => it && it.lg ? 'leg' : it && it.tr && it.tr.some(k => !XTR.TR[k].bad) ? 'trt' : '';
XTR.desc = (it) => { const o = []; if (it.tr) o.push(it.tr.map(k => `${XTR.TR[k].n}: ${XTR.TR[k].d}`).join(' · ')); if (it.lg) o.push('★ Legendär (+15 % Schaden). ' + XTR.LEG[it.lg].st); return o.join(' · '); };
// Zufällige Eigenschaften für gefundene Waffen (Math.random: ändert die Weltgenerierung nicht)
XTR.roll = (it) => { const d = ITEMS[it.id]; if (!d.w || it.lg || it.tr) return it; const r = Math.random(); const pool = Object.keys(XTR.TR).filter(k => !XTR.TR[k].bad && !(XTR.TR[k].gun && d.w.type !== 'gun') && !(XTR.TR[k].melee && d.w.type === 'gun'));
  const pick = () => pool[Math.floor(Math.random() * pool.length)];
  if (r < 0.06) { const a = pick(); let b = pick(); while (b === a) b = pick(); it.tr = [a, b]; } else if (r < 0.28) it.tr = [pick()]; else if (r < 0.36) it.tr = ['verschlissen'];
  return it; };
XTR.mkLeg = (k) => { const L = XTR.LEG[k]; const it = mkItem(L.base, 1); it.lg = k; it.tr = L.tr.slice(); const w = XTR.w(it); if (w.type === 'gun') it.ammo = w.mag; return it; };

// ---------- Fundorte (deterministisch, eigener Zufall) ----------
XTR.gen = (seed) => {
  const rng = RNG(seed ^ 0xc011ec); XTR.spots = [];
  const ok = (x, y) => x > 200 && y > 200 && x < GEO.W - 200 && y < GEO.H - 200 && inYellow(x, y) && !inWater(x, y) && !WORLD.bhash.query(x - 80, y - 80, x + 80, y + 80).some(b => pointInOBB(x, y, b, 25)) && !XTR.spots.some(s => dist2(s.x, s.y, x, y) < 1400 * 1400);
  const nearB = (b, d0 = 50) => { for (let i = 0; i < 40; i++) { const side = rng.range(-1, 1); const x = b.door.x + b.door.nx * rng.range(d0, d0 + 160) + b.door.ny * side * b.w * 0.4, y = b.door.y + b.door.ny * rng.range(d0, d0 + 160) - b.door.nx * side * b.w * 0.4; if (ok(x, y)) return [x, y]; } return null; };
  const kinds = (ks) => WORLD.buildings.filter(b => ks.includes(b.kind) && b.door);
  // Legenden
  const NEAR = { hut: ['huette'], prison: ['prison'], airport: ['hangar', 'airport'], power: ['power'], mall: ['mall'], military: ['military'], camp: ['camp'], bank: ['bank'] };
  for (const k in XTR.LEG) { const L = XTR.LEG[k]; let p = null; const bs = kinds(NEAR[L.near] || []); for (let t = 0; t < 6 && !p && bs.length; t++) p = nearB(bs[rng.int(0, bs.length - 1)], 120);
    if (!p && L.near === 'hut' && WORLD.huts) for (const h of WORLD.huts) { if (p) break; for (let i = 0; i < 20 && !p; i++) { const x = h.x + rng.range(-260, 260), y = h.y + rng.range(-260, 260); if (ok(x, y)) p = [x, y]; } }
    for (let t = 0; t < 4000 && !p; t++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (ok(x, y)) p = [x, y]; }
    if (p) XTR.spots.push({ id: 'lg_' + k, x: p[0], y: p[1], k: 'grave', lg: k }); }
  // Sammlerstücke: neben normalen Gebäuden verteilt
  const pool = WORLD.buildings.filter(b => b.door && !b.poi && inYellow(b.x, b.y));
  for (const s in XTR.SETS) XTR.SETS[s].it.forEach((n, i) => { let p = null; for (let t = 0; t < 60 && !p; t++) p = nearB(pool[rng.int(0, pool.length - 1)]); if (p) XTR.spots.push({ id: s + i, x: p[0], y: p[1], k: XTR.SETS[s].k, set: s, i, n, a: rng.range(0, TAU) }); });
};
XTR.taken = (s) => { const S = XTR.st(); return s.lg ? S.lg.includes(s.lg) : S.col.includes(s.id); };
XTR.objs = () => XTR.spots.filter(s => !XTR.taken(s)).map(s => ({ key: s, x: s.x, y: s.y, k: s.k, a: s.a || 0 }));
XTR.interact = () => { if (G.scene !== 'world' || P.car) return null; for (const s of XTR.spots) { if (Math.abs(s.x - P.x) > 60 || Math.abs(s.y - P.y) > 60 || XTR.taken(s)) continue; if (dist(s.x, s.y, P.x, P.y) > 50) continue;
  return { t: 'xtr', s, label: s.lg ? `[E] Grab von ${XTR.LEG[s.lg].who} – Vermächtnis nehmen` : `[E] Sammlerstück aufheben: ${s.n}` }; } return null; };
XTR.act = (it) => { const s = it.s, S = XTR.st();
  if (s.lg) { const item = XTR.mkLeg(s.lg); if (!invAdd(item)) { msg('Inventar voll.', 'warn'); return; } S.lg.push(s.lg); AUDIO.S.pickup(); msg(`★ Legendär: ${XTR.name(item)} gefunden! Die Geschichte steht in den Akten (X).`, 'good'); UI.info(XTR.name(item), `<p class="muted">Grab von ${XTR.LEG[s.lg].who}</p><p class="lore">${XTR.LEG[s.lg].st}</p><p class="muted">Eigenschaften: ${XTR.desc({ tr: item.tr })} · +15 % Schaden</p>`); return; }
  S.col.push(s.id); AUDIO.S.pickup(); const D = XTR.SETS[s.set]; const n = D.it.filter((_, i) => S.col.includes(s.set + i)).length;
  msg(`✦ Sammlerstück: ${s.n} (${D.n} ${n}/${D.it.length})`, 'good');
  if (n >= D.it.length && !S.sets.includes(s.set)) { S.sets.push(s.set); P.caps += D.caps; if (s.set === 'platte') { const g = mkItem('goldplatte', 1); if (!invAdd(g)) dropItem(g); } msg(`★ Set komplett: ${D.n}! ${D.bonus}`, 'good'); }
};
XTR.has = (set) => XTR.st().sets.includes(set);
XTR.mapMarks = () => XTR.spots.filter(s => !XTR.taken(s) && (s.lg ? dist2(s.x, s.y, P.x, P.y) < 1800 * 1800 : dist2(s.x, s.y, P.x, P.y) < 900 * 900)).map(s => ({ x: s.x, y: s.y, t: s.lg ? '✝' : '✦', l: s.lg ? 'Grab' : 'Sammlerstück', c: s.lg ? '#ffd54f' : '#80deea' }));
XTR.update = (dt) => {
  if (G.scene === 'world' && R() < dt * 4) for (const s of XTR.spots) { if (Math.abs(s.x - P.x) > 700 || Math.abs(s.y - P.y) > 700 || XTR.taken(s)) continue; G.parts.push({ t: 'spark', x: s.x + R.range(-6, 6), y: s.y + R.range(-6, 6), vx: 0, vy: 0, life: 0.5, col: s.lg ? '#ffd54f' : '#80deea' }); }
  XTR.base(dt);
};

// ---------- Baupläne ----------
XTR.hasBp = (k) => XTR.st().bp.includes(k);
XTR.learn = (it) => { const k = ITEMS[it.id].bp; if (XTR.hasBp(k)) { msg('Diesen Bauplan kennst du schon. (Verkaufen lohnt sich.)', 'warn'); return; } XTR.st().bp.push(k); invRemove(it); AUDIO.S.pickup(); msg(`📐 Bauplan gelernt: ${XTR.BP[k]} – jetzt im Baumenü (B) freigeschaltet.`, 'good'); };
XTR.sun = () => { const h = G.time / 60; return h >= 7 && h < 19 && !(G.weather && G.weather.kind === 'regen' && G.weather.rain > 0.6); };
// Selbstschussanlagen und Elektrozäune in deiner Basis
XTR.base = (dt) => {
  if (G.scene !== 'world') return; const pl = myPlot(); if (!pl) return; const st = BUILD.plots[pl.id]; if (!st) return; if (dist2(pl.x, pl.y, P.x, P.y) > 4000 * 4000) return;
  const pw = SURV.plotPowered(pl.id); if (!pw) return;
  XTR.tT = (XTR.tT || 0) - dt; const shoot = XTR.tT <= 0; if (shoot) XTR.tT = 0.45;
  for (const q of st.pieces) { const D = PIECES[q.t]; if (!D || (D.k !== 'turret' && D.k !== 'efence')) continue; const w = pieceWorld(pl, q);
    if (D.k === 'turret' && shoot) { let best = null, bd = 650 * 650; for (const z of G.zombies) { if (!z.alive || z.T.animal && z.state !== 'chase') continue; const d = dist2(z.x, z.y, w.x, w.y); if (d < bd) { bd = d; best = z; } }
      if (best) { const ax = best.x - w.x, ay = best.y - w.y, l = Math.hypot(ax, ay) || 1; q._a = Math.atan2(ay, ax); hitZombie(best, 30, ax / l, ay / l, 40, G.zombies); G.tracers.push({ x0: w.x, y0: w.y, x1: best.x, y1: best.y, life: 0.07 }); if (dist2(w.x, w.y, P.x, P.y) < 2500 * 2500) AUDIO.S.shot('mp5'); noise(w.x, w.y, 500); } }
    if (D.k === 'efence') { for (const z of G.zombies) { if (!z.alive || Math.abs(z.x - w.x) > 70 || Math.abs(z.y - w.y) > 70) continue; const lx = (z.x - w.x) * Math.cos(w.a) + (z.y - w.y) * Math.sin(w.a), ly = -(z.x - w.x) * Math.sin(w.a) + (z.y - w.y) * Math.cos(w.a);
      if (Math.abs(lx) < 55 && Math.abs(ly) < 22) { hitZombie(z, 28 * dt, 0, 0, 0, G.zombies); if (R() < dt * 6) G.parts.push({ t: 'spark', x: z.x, y: z.y, vx: R.range(-60, 60), vy: R.range(-60, 60), life: 0.25 }); } } }
  }
};

// ---------- Akten ----------
XTR.html = () => { const S = XTR.st(); let h = '<div class="talkh">✦ Sammelalbum</div>';
  for (const s in XTR.SETS) { const D = XTR.SETS[s]; const got = D.it.map((n, i) => S.col.includes(s + i) ? n : '???'); h += `<p><b>${D.n}</b> ${got.filter(n => n !== '???').length}/${D.it.length}${S.sets.includes(s) ? ' ✔' : ''}<br><span class="muted">${got.join(' · ')}</span><br><small class="muted">Set-Bonus: ${D.bonus}</small></p>`; }
  h += '<div class="talkh">✝ Gegenstände mit Geschichte</div>'; for (const k in XTR.LEG) { const L = XTR.LEG[k]; h += S.lg.includes(k) ? `<p><b>${ITEMS[L.base].n} ${L.n}</b> – ${L.who}<br><span class="lore">${L.st}</span></p>` : `<p class="muted">??? – irgendwo liegt ein Grab (✝ auf der Karte, wenn du in der Nähe bist)</p>`; }
  h += '<div class="talkh">📐 Baupläne</div><p>' + Object.keys(XTR.BP).map(k => (XTR.hasBp(k) ? '✔ ' : '✗ ') + XTR.BP[k]).join(' · ') + '</p><p class="muted">Baupläne findest du in Militärkisten, im Gefängnis, am Flughafen und nach Erdbeben.</p>'; return h; };

XTR.save = () => { const S = XTR.st(); return { col: S.col, lg: S.lg, bp: S.bp, sets: S.sets }; };
XTR.load = (d) => { G.xtr = { col: (d && d.col) || [], lg: ((d && d.lg) || []).filter(k => XTR.LEG[k]), bp: ((d && d.bp) || []).filter(k => XTR.BP[k]), sets: (d && d.sets) || [] }; };
XTR.reset = () => { G.xtr = null; };
