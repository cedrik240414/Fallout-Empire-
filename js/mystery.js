// ===== Etappe 8a: Mysterien 21–40, der geheime Weltuntergangskalender (081), der unsichtbare Künstler (082), Mysterien-Journal =====
'use strict';
const MYS = SEC.mod({ name: 'mys', o: {}, t: 0, ringT: 0, laughT: 0, ghost: null, lights: 0, cal: [], art: [], trailT: 0 });
const ms = () => G.mys || (G.mys = MYS.fresh());
MYS.fresh = () => ({ seen: {}, kn: {}, st: {}, cal: {}, art: {}, trail: [] });
const mesc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hourNow = () => G.time / 60;
const angD = (a, b) => { const d = a - b; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
const dirName = (x, y) => { const a = Math.atan2(y - P.y, x - P.x); return ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
const pname = () => (typeof NET !== 'undefined' && NET.user) || 'Überlebende/r';
const tone = (a, b, d, v, t) => { if (AUDIO.ok && AUDIO.tone) AUDIO.tone(a, b, d, v, t); };

// ---------- Journal-Texte ----------
MYS.TXT = {
  m21: ['Der Schatten ohne Besitzer', 'Ein Schatten glitt nachts an einer Hauswand entlang – niemand war da, der ihn hätte werfen können. Im Licht meiner Lampe löste er sich auf.'],
  m22: ['Der zweite Fußabdruck', 'Neben meinen Spuren liefen frische Fußabdrücke parallel – und endeten mitten an einer Wand.'],
  m23: ['Das klingelnde Telefon', 'In einer Telefonzelle klingelte ein Telefon ohne Leitung. Am anderen Ende sprach jemand mit meiner Stimme.'],
  m24: ['Die Stadt mit Licht', 'Für einige Sekunden brannten in einer fernen Siedlung alle Lichter. Vor Ort: abgeklemmte, verrostete Leitungen.'],
  m25: ['Der Mann am Fenster', 'Eine Gestalt stand im Fenster eines leeren Wohnblocks. Als ich näher kam, war das Fenster leer.'],
  m26: ['Das Kinderlachen', 'Nachts war leises Kinderlachen zu hören. Unter losen Dielen lag eine alte Spieluhr.'],
  m27: ['Die falsche Wettervorhersage', 'Ein altes Radio kündigte Regen an, obwohl der Himmel klar war. Minuten später zog ein seltsamer Sturm auf.'],
  m28: ['Die bewegte Statue', 'Die Statue steht jeden Tag ein wenig anders. Auf den Fotos zeigte ihr Arm zusammen auf einen verborgenen Ort.'],
  m29: ['Der leere Konvoi', 'Nachts fuhren Autos ohne Fahrer an mir vorbei – lautlos. Hinter der Kurve: keine Reifenspuren.'],
  m30: ['Die Stimme im Wind', 'Bei Westwind trägt der Wind auf dem Feld eine kaum verständliche Durchsage heran.'],
  m31: ['Die Tür, die zurückführt', 'Eine unscheinbare Tür führte mich immer wieder an den Anfang desselben Flurs.'],
  m32: ['Das rote Fenster', 'Ein Fenster leuchtete nachts rot. Von wo ich es auch ansah – das Licht schien mir zu folgen.'],
  m33: ['Der falsche Name', 'Auf einem alten Grabstein stand ein Name, der jedes Mal ein anderer war.'],
  m34: ['Die unendliche Treppe', 'Ich stieg Stufe um Stufe nach oben – und stand plötzlich wieder im Erdgeschoss.'],
  m35: ['Der stumme Vogel', 'Ein schwarzer Vogel wartete reglos. Erst als ich ihm etwas Wertvolles hinlegte, flog er davon.'],
  m36: ['Das Radio um 03:33', 'Um 03:33 Uhr sendete ein Radio eine Zahlenfolge. Die Zahlen führten zu einem Ort, der auf keiner Karte steht.'],
  m37: ['Die verschwundene Hütte', 'Im dichten Nebel stand plötzlich eine Hütte. Als es aufklarte, war sie verschwunden.'],
  m38: ['Der doppelte Mond', 'Für ein paar Sekunden standen zwei Monde am Himmel. Das Teleskop zeigte ein unbekanntes Objekt.'],
  m39: ['Das Licht unter dem Eis', 'Unter dem Eis bewegte sich ein Licht. Als ich ein Loch schlug, verschwand es.'],
  m40: ['Die letzte Durchsage', 'Ein Bahnhofslautsprecher kündigte einen Zug an, der vor Jahren gestrichen wurde.'],
  c81: ['Der geheime Weltuntergangskalender', 'Sechs Kalender, überall dieselben Markierungen. Zusammengesetzt ergeben sie eine Zeitlinie der Katastrophe.'],
  a82: ['Der unsichtbare Künstler', 'Jeden Tag tauchte irgendwo eine neue Zeichnung auf. Zusammengesetzt wurden sie zu einer Karte.'],
};
MYS.log = (key, extra) => {
  const S = ms(); if (S.seen[key]) return false; S.seen[key] = G.day; const t = (MYS.TXT[key] || (typeof NPC !== 'undefined' && NPC.TXT[key]) || (typeof PLC !== 'undefined' && PLC.TXT[key]) || [key, ''])[0];
  const cat = key[0] === 'n' ? 'Begegnung' : key[0] === 'p' ? 'Geheimer Ort' : 'Mysterium';
  msg(`🔮 ${cat}: „${t}“ – im Rätsel-Journal (F7) notiert.${extra ? ' ' + extra : ''}`, 'good'); CHR.log(`${cat}: ${t}.`); SYS.chron('myst', t); AUDIO.tone && tone(660, 990, 0.4, 0.05, 'sine'); save(true); return true;
};

// ---------- Platzierung ----------
function wallSpot(rng, b, side, off) { const ux = Math.cos(b.a), uy = Math.sin(b.a); const n = side === 0 ? [-b.door.nx, -b.door.ny] : side === 1 ? [-b.door.ny, b.door.nx] : [b.door.ny, -b.door.nx];
  const half = Math.abs(n[0] * ux + n[1] * uy) > 0.7 ? b.w / 2 : b.h / 2; return { x: b.x + n[0] * (half + off), y: b.y + n[1] * (half + off), a: Math.atan2(n[1], n[0]), b }; }
MYS.used = [];
MYS.far = (x, y, d) => !MYS.used.some(o => dist(o[0], o[1], x, y) < d);
MYS.take = (x, y) => MYS.used.push([x, y]);
MYS.freeLand = (x, y, r) => inYellow(x, y) && !inWater(x, y) && safeAt(x, y) < 0 && !WORLD.plots.some(o => dist(x, y, o.x, o.y) < o.r + 250) && !WORLD.bhash.query(x - r - 40, y - r - 40, x + r + 40, y + r + 40).some(b => pointInOBB(x, y, b, r));
MYS.nearB = (rng, kinds, minD, off = 3, side) => { const L = WORLD.buildings.filter(b => kinds.includes(b.kind) && b.door && inYellow(b.x, b.y) && safeAt(b.x, b.y) < 0); for (let k = 0; k < 600; k++) { const b = rng.pick(L); if (!b) break; const s = wallSpot(rng, b, side ?? rng.int(0, 2), off);
  if (!MYS.far(s.x, s.y, minD) || inWater(s.x, s.y)) continue; if (off > 20 && !MYS.freeLand(s.x, s.y, 16)) continue; MYS.take(s.x, s.y); return s; } return null; };
MYS.land = (rng, pred, minD, r = 30) => { for (let k = 0; k < 3000; k++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!MYS.freeLand(x, y, r) || (pred && !pred(x, y)) || !MYS.far(x, y, minD)) continue; MYS.take(x, y); return { x, y, a: rng.range(0, TAU) }; } return null; };
MYS.side = (rng, minD) => { for (let k = 0; k < 2000; k++) { const sg = rng.pick(WORLD.segs); if (!sg || sg.t === 3 || sg.t === 0) continue; const k2 = rng(); const dx = sg.bx - sg.ax, dy = sg.by - sg.ay, l = Math.hypot(dx, dy) || 1; const s = rng() < 0.5 ? 1 : -1;
  const x = sg.ax + dx * k2 - dy / l * s * (sg.w / 2 + 16), y = sg.ay + dy * k2 + dx / l * s * (sg.w / 2 + 16); if (!inYellow(x, y) || safeAt(x, y) >= 0 || inWater(x, y) || !MYS.far(x, y, minD) || WORLD.bhash.query(x - 30, y - 30, x + 30, y + 30).some(b => pointInOBB(x, y, b, 14))) continue; MYS.take(x, y); return { x, y, a: Math.atan2(dy, dx), sg }; } return null; };
MYS.water = (rng) => { for (let k = 0; k < 4000; k++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!inYellow(x, y) || !inWater(x, y)) continue; if (!inWater(x + 40, y) || !inWater(x - 40, y) || !inWater(x, y + 40) || !inWater(x, y - 40)) continue; return { x, y, a: 0 }; } return null; };

MYS.gen = (seed) => {
  const rng = RNG((seed ^ 0x77a1e) >>> 0); MYS.used = SEC.list.map(b => [b.x, b.y]); const o = MYS.o = {};
  o.m21 = MYS.nearB(rng, ['house', 'apartment'], 3000, 4); o.m22 = MYS.nearB(rng, ['house', 'industrial'], 3000, 2); o.m23 = MYS.side(rng, 3000);
  o.m24 = MYS.nearB(rng, ['apartment'], 3000, 30); o.m25 = MYS.nearB(rng, ['apartment', 'office'], 3000, 2); o.m26 = MYS.nearB(rng, ['house'], 3000, 40);
  o.m27 = MYS.nearB(rng, ['kiosk', 'bakery', 'shop', 'gas', 'fastfood'], 2000, 40); o.m28 = MYS.nearB(rng, ['museum', 'church', 'school', 'bank'], 1500, 70); o.m29 = MYS.side(rng, 3000);
  o.m30 = MYS.land(rng, (x, y) => !inForest(x, y) && !WORLD.bhash.query(x - 500, y - 500, x + 500, y + 500).length, 3000); o.m32 = MYS.nearB(rng, ['apartment', 'office', 'industrial'], 3000, 2);
  o.m33 = MYS.nearB(rng, ['church'], 500, 90) || MYS.nearB(rng, ['house'], 3000, 60); o.m35 = MYS.land(rng, (x, y) => !inForest(x, y), 3000); o.m36 = MYS.land(rng, (x, y) => inForest(x, y), 3000);
  o.m38 = null; o.m39 = MYS.water(rng); o.m40 = MYS.nearB(rng, ['station'], 1000, 40) || MYS.nearB(rng, ['industrial'], 3000, 40);
  if (o.m29) { const sg = o.m29.sg; o.m29.ax = sg.ax; o.m29.ay = sg.ay; const l = Math.hypot(sg.bx - sg.ax, sg.by - sg.ay) || 1; o.m29.dx = (sg.bx - sg.ax) / l; o.m29.dy = (sg.by - sg.ay) / l; delete o.m29.sg; }
  if (o.m23) delete o.m23.sg; if (o.m28) { o.m28.bx = o.m28.x; o.m28.by = o.m28.y; }
  for (const k in o) if (o[k] && o[k].b) { o[k].bk = o[k].b.kind; delete o[k].b; }
  MYS.cal = []; for (const k of ['house', 'apartment', 'office', 'school', 'police', 'hospital']) { const s = MYS.nearB(rng, [k], 2500, 2) || MYS.nearB(rng, ['house', 'apartment'], 2500, 2); if (s) MYS.cal.push(s); }
  MYS.art = []; for (let i = 0; i < 9; i++) { const s = MYS.nearB(rng, ['house', 'apartment', 'industrial', 'garage', 'office', 'supermarket'], 2200, 2); if (s) MYS.art.push(s); }
  MYS.artCache = MYS.land(rng, (x, y) => inForest(x, y), 2000);
};

// ---------- Zeitlinie (081) & Künstlerkarte (082) ----------
const CALT = ['13. März – „Probe K7 entwendet. Niemand darf davon erfahren.“', '2. April – „Erste Fälle im Kreiskrankenhaus. Offiziell: Grippe.“', '19. April – „Sperrung der Autobahn. Militär übernimmt.“', '24. April – „Die Sirenen verstummen. Bunker versiegelt.“', '1. Mai – „Funkstille. Wer das liest: Ihr seid nicht die Ersten.“', '13. Mai – rot umkreist: „TAG NULL“. Darunter, in anderer Schrift: „Sie wussten es vorher.“'];

// ---------- Interaktion ----------
const mnear = (o, r) => o && Math.abs(o.x - P.x) < r && Math.abs(o.y - P.y) < r && dist2(o.x, o.y, P.x, P.y) < r * r;
MYS.interact = () => {
  if (G.scene !== 'world' || P.car) return null; const o = MYS.o, S = ms(), st = S.st;
  if (mnear(o.m23, 45)) return { t: 'det', label: st.m23 === G.day ? 'Telefonzelle – der Hörer baumelt still' : '[E] ☎ Den Hörer abnehmen', tap: () => { if (st.m23 === G.day) return; st.m23 = G.day; const L = [`„…${pname()}? Bist du das? Ich bin's. Ich bin du. Geh nicht in den Wald heute Nacht.“`, '„…die Uhr ohne Zeiger … sie zeigt die Wahrheit, wenn du sie richtig stellst…“', `„Hörst du mich? Ich habe es auch nicht geglaubt. ${pname()}, lauf.“`, '„…drei Uhr dreiunddreißig. Drei Uhr dreiunddreißig. Drei Uhr…“'];
    UI.info('☎ Telefonzelle', `<p>Rauschen. Dann eine Stimme – <b>deine eigene</b>:</p><div class="paper">${mesc(R.pick(L))}</div><p class="muted">Die Leitung ist tot. Das Kabel ist seit Jahren durchtrennt.</p>`); tone(300, 200, 1.2, 0.05, 'sine'); MYS.log('m23'); } };
  if (mnear(o.m24, 60) && st.m24) return { t: 'det', label: '[E] Hausanschlusskasten untersuchen', tap: () => { UI.info('⚡ Hausanschluss', '<p>Die Leitungen sind abgeklemmt, die Kupferkabel längst gestohlen. Hier kann seit Jahren kein Licht gebrannt haben.</p>'); MYS.log('m24'); } };
  if (mnear(o.m26, 50) && !st.m26) return { t: 'det', label: '[E halten] Lose Dielen anheben', dur: 3, verb: 'Hebe', title: 'die Dielen', tap: () => { }, fin: () => { st.m26 = 1; const it = mkItem('spieluhr'); if (!invAdd(it)) dropAt(it); tone(1500, 1500, 0.15, 0.05, 'sine'); MYS.log('m26', 'Du findest eine alte Spieluhr.'); } };
  if (mnear(o.m27, 50)) return { t: 'det', label: '[E] 📻 Altes Radio einschalten', tap: () => { if (st.m27t > 0) { msg('Nur Rauschen …'); return; } if (G.weather.kind === 'klar' && !st.m27) { st.m27t = 75; msg('📻 „…und für heute erwarten wir starken Regen mit Sturmböen. Bleiben Sie in Ihren Häusern…“ – Der Himmel ist völlig klar.', 'warn'); } else msg('📻 Rauschen. Dann, ganz leise: „…Regen…“'); } };
  if (o.m28 && mnear(MYS.statue(), 60)) return { t: 'det', label: invCount('kamera') ? '[E] 📷 Die Statue fotografieren' : 'Die Statue – sie steht anders als gestern? (Mit einer Kamera könntest du es beweisen)', tap: () => { if (!invCount('kamera')) return; const L = st.m28 = st.m28 || []; if (L.includes(G.day)) { msg('Heute hast du sie schon fotografiert.'); return; } L.push(G.day); tone(1800, 800, 0.08, 0.06, 'square');
      if (L.length < 4) msg(`📷 Foto ${L.length}/4: Der ausgestreckte Arm zeigt diesmal Richtung ${['Norden', 'Osten', 'Süden', 'Westen'][G.day % 4]}.`, 'good'); else { msg('📷 Du legst die vier Fotos nebeneinander: Die Arme bilden zusammen einen Pfeil!', 'good'); if (typeof PLC !== 'undefined') PLC.reveal('Die Fotos der Statue'); MYS.log('m28'); } } };
  if (mnear(o.m33, 50)) return { t: 'det', label: '[E] Den alten Grabstein lesen', tap: () => { const pool = [...(WORLD.npcs || []).map(n => n.name), ...CV_NAMES, ...SOSN, ...(typeof NPC !== 'undefined' ? NPC.list.map(n => n.name) : [])]; if (typeof NET !== 'undefined' && NET.players) for (const r of NET.players.values()) if (r.name) pool.push(r.name); const n = R.pick(pool) || pname();
    UI.info('✝ Grabstein', `<div class="paper" style="text-align:center">Hier ruht<br><b style="font-size:20px">${mesc(n)}</b><br>† ${R.int(1, 28)}.${R.int(1, 12)}. – ?</div><p class="muted">Gestern stand hier noch ein anderer Name. Ganz sicher.</p>`); if (st.m33n && st.m33n !== n) MYS.log('m33'); st.m33n = n; } };
  if (mnear(o.m35, 50) && !st.m35) return { t: 'det', label: '[E] Dem schwarzen Vogel etwas hinlegen', tap: () => { const it = P.inv.filter(i => i && i !== P.weapon && ITEMS[i.id].v >= 250 && ITEMS[i.id].cat !== 'weapon').sort((a, b) => ITEMS[b.id].v - ITEMS[a.id].v)[0];
    if (!it) { msg('Der Vogel starrt dich an. Er scheint etwas Wertvolles zu erwarten (ab 250 D-Mark Wert).', 'warn'); return; } invRemove(it); st.m35 = 1; tone(1200, 400, 0.6, 0.06, 'triangle'); dropItems(o.m35.x, o.m35.y, 'stash', 3, 25); dropItems(o.m35.x, o.m35.y, 'ebunker', 1, 25); MYS.log('m35', `Er nimmt ${ITEMS[it.id].n} und fliegt davon – darunter liegt ein vergrabenes Versteck!`); } };
  if (mnear(o.m36, 50)) return { t: 'det', label: '[E] Das Funkgerät im Baum untersuchen', tap: () => { const h = hourNow(); if (h >= 3.45 && h < 3.75) MYS.numbers(); else msg('Nur Rauschen. Auf dem Gerät klebt ein vergilbter Zettel: „03:33“.'); } };
  if (o.m39 && mnear(o.m39, 140) && MYS.cold() && !st.m39) return (invCount('axt') || invCount('brechstange')) ? { t: 'det', label: '[E halten] Ein Loch ins Eis schlagen', dur: 4, verb: 'Schlage', title: 'ins Eis', tap: () => { }, fin: () => { st.m39 = 1; AUDIO.S.crash(); const it = mkItem('leuchtstein'); if (!invAdd(it)) dropAt(it); MYS.log('m39', 'Im Wasser treibt ein seltsam warmer, leuchtender Stein.'); } } : { t: 'locked', label: 'Unter dem Eis bewegt sich ein Licht … Mit einer Axt oder Brechstange könntest du ein Loch schlagen.' };
  if (mnear(o.m40, 60)) return { t: 'det', label: '[E] Den Bahnhofslautsprecher anhören', tap: () => MYS.announce(true) };
  for (let i = 0; i < MYS.cal.length; i++) if (mnear(MYS.cal[i], 40)) return { t: 'det', label: '[E] 📅 Alten Wandkalender ansehen', tap: () => MYS.readCal(i) };
  for (let i = 0; i < MYS.art.length; i++) if (MYS.artVis(i) && mnear(MYS.art[i], 40)) return { t: 'det', label: S.art[i] ? 'Zeichnung (abgezeichnet)' : '[E] ✎ Die Zeichnung an der Wand abzeichnen', tap: () => MYS.copyArt(i) };
  if (MYS.artCache && Object.keys(S.art).length >= 9 && !st.a82c && mnear(MYS.artCache, 55)) return { t: 'det', label: '[E halten] Am Kreuz der Karte graben', dur: 4, verb: 'Grabe', title: 'am Kreuz', tap: () => { }, fin: () => { st.a82c = 1; dropItems(MYS.artCache.x, MYS.artCache.y, 'gb2', 3, 25); const g = { x: MYS.artCache.x, y: MYS.artCache.y, a: 0, item: mkItem('pinsel') }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); msg('Eine Kiste voller Ausrüstung – und ein farbverschmierter Pinsel. Wer war das?', 'good'); } };
  return null;
};
const dropAt = (it) => { const g = { x: P.x, y: P.y, a: 0, item: it }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); };
MYS.cold = () => G.weather.snow > 0.25 || G.weather.kind === 'schnee' || EV.is('winter');
MYS.statue = () => { const o = MYS.o.m28; if (!o) return null; const r = RNG((G.day * 7919 + 13) >>> 0); return { x: o.bx + r.range(-30, 30), y: o.by + r.range(-30, 30), a: o.a + r.range(-0.8, 0.8) }; };
MYS.numbers = () => { const p = typeof PLC !== 'undefined' ? PLC.byId('p13') : null; msg(`📻 03:33 Uhr. Eine monotone Frauenstimme: „Drei. Drei. Drei. … ${p ? (p.x / 100 | 0) + ' – ' + (p.y / 100 | 0) : '51 – 17'} … Gleis dreizehn. Ende.“`, 'warn'); if (p) PLC.know('p13'); MYS.log('m36'); };
MYS.announce = (manual) => { const h = hourNow(); if (!manual && !(h >= 22 || h < 4)) return; msg('🔊 „Achtung an Gleis 2: Der Regionalexpress nach Kettwig fährt ein. Bitte Vorsicht bei der Einfahrt.“ – Diese Linie wurde vor Jahren eingestellt.', 'warn'); tone(523, 659, 0.4, 0.06, 'sine'); setTimeout(() => tone(659, 784, 0.4, 0.06, 'sine'), 420); MYS.log('m40'); };
MYS.readCal = (i) => { const S = ms(); S.cal[i] = 1; const n = Object.keys(S.cal).length; const got = CALT.filter((t, j) => S.cal[j]);
  UI.info('📅 Wandkalender', `<p>Ein Kalender des Katastrophenjahres. Dieselben roten Kreise wie auf den anderen – aber hier steht eine Notiz am Rand:</p><div class="paper">${mesc(CALT[i] || CALT[0])}</div><p class="muted">Kalender gefunden: ${n}/${MYS.cal.length}</p>` + (n >= MYS.cal.length ? `<p><b>Die Zeitlinie ist vollständig:</b></p><div class="paper">${got.map(mesc).join('<br>')}</div>` : ''));
  if (n >= MYS.cal.length) MYS.log('c81'); save(true); };
MYS.artVis = (i) => G.day >= i + 1 || !!ms().art[i];
MYS.copyArt = (i) => { const S = ms(); if (S.art[i]) { MYS.showArt(); return; } S.art[i] = 1; const n = Object.keys(S.art).length; msg(`✎ Zeichnung ${n}/9 abgezeichnet. Sie zeigt einen Teil einer größeren Karte.`, 'good'); if (n >= 9) { MYS.log('a82', 'Die Teile ergeben eine Karte – mit einem Kreuz im Wald (Karte: ✕).'); } MYS.showArt(); save(true); };
MYS.showArt = () => { const S = ms(), c = MYS.artCache; let h = '<div class="artg">'; for (let i = 0; i < 9; i++) h += `<div class="artc${S.art[i] ? ' on' : ''}">${S.art[i] ? ['〰', '⌂', '✦', '♣', '⊕', '≋', '△', '☗', '✕'][i] : '?'}</div>`; h += '</div>';
  h += Object.keys(S.art).length >= 9 && c ? `<p>Die Karte ist vollständig: Das Kreuz liegt im Wald, etwa ${Math.round(dist(c.x, c.y, P.x, P.y) / 100) * 10} m im ${dirName(c.x, c.y)}.</p>` : '<p class="muted">Jeden Tag taucht irgendwo eine neue Zeichnung an einer Hauswand auf.</p>'; UI.info('✎ Die Zeichnungen des unsichtbaren Künstlers', h); };

// ---------- Ticks ----------
MYS.update = (dt) => {
  MYS.t += dt; const S = ms(), st = S.st, o = MYS.o; if (G.scene !== 'world' || G.mode !== 'play') return; const night = isNight(), h = hourNow();
  // Spur der letzten Wege (für den Waldbeobachter)
  MYS.trailT -= dt; if (MYS.trailT <= 0) { MYS.trailT = 60; S.trail.push([P.x | 0, P.y | 0, G.day]); if (S.trail.length > 12) S.trail.shift(); }
  // 21 Schatten
  if (o.m21 && night && st.m21 !== G.day && P.lamp && mnear(o.m21, 330)) { const s = MYS.shadowPos(); if (dist(s.x, s.y, P.x, P.y) < 330 && angD(P.a, Math.atan2(s.y - P.y, s.x - P.x)) < 0.45) { st.m21 = G.day; msg('Im Lichtkegel löst sich der Schatten einfach auf.', 'warn'); MYS.log('m21'); } }
  // 22 zweite Spur
  if (o.m22) { const st0 = { x: o.m22.x + Math.cos(o.m22.a) * 320, y: o.m22.y + Math.sin(o.m22.a) * 320 };
    if (st.m22d !== G.day && mnear(st0, 260)) { st.m22d = G.day; const a = o.m22.a + Math.PI; for (let i = 0; i < 18; i++) { const k = i / 17; const x = st0.x + (o.m22.x - st0.x) * k + Math.cos(a + Math.PI / 2) * (i % 2 ? 6 : -6), y = st0.y + (o.m22.y - st0.y) * k + Math.sin(a + Math.PI / 2) * (i % 2 ? 6 : -6); addTrack(x, y, a, 'foot', '#2e2418'); } hintOnce('m22h' + G.day, '👣 Frische Fußspuren – nicht deine. Sie führen auf das Haus zu …'); }
    if (st.m22d === G.day && mnear(o.m22, 50)) MYS.log('m22'); }
  // 23 Telefon klingelt
  if (o.m23 && st.m23 !== G.day && mnear(o.m23, 380)) { MYS.ringT -= dt; if (MYS.ringT <= 0) { MYS.ringT = 2.6; tone(440, 480, 0.35, 0.05, 'square'); setTimeout(() => tone(440, 480, 0.35, 0.05, 'square'), 450); hintOnce('ring' + G.day, '☎ Irgendwo in der Nähe klingelt ein Telefon …'); } }
  // 24 Lichter in der Ferne
  if (o.m24 && (h < 4 || h >= 23) && st.m24n !== G.day && MYS.lights <= 0) { const d = dist(o.m24.x, o.m24.y, P.x, P.y); if (d > 1800 && d < 7000 && R() < dt * 0.03) { st.m24n = G.day; st.m24 = 1; MYS.lights = 7; msg(`✦ In der Ferne, Richtung ${dirName(o.m24.x, o.m24.y)}, gehen plötzlich in einer ganzen Siedlung die Lichter an …`, 'warn'); } }
  if (MYS.lights > 0) { MYS.lights -= dt; if (MYS.lights <= 0) msg('… und gehen genauso plötzlich wieder aus. (Karte: ✦)'); }
  // 25 Mann am Fenster
  if (o.m25 && st.m25 !== G.day) { const d = dist(o.m25.x, o.m25.y, P.x, P.y); if (d < 1500 && d > 300) st.m25far = G.day; if (d < 260) { st.m25 = G.day; if (st.m25far === G.day) { msg('Das Fenster ist leer. Dahinter: ein staubiges, verlassenes Zimmer.', 'warn'); MYS.log('m25'); } } }
  // 26 Kinderlachen
  if (o.m26 && !st.m26 && night && mnear(o.m26, 520)) { MYS.laughT -= dt; if (MYS.laughT <= 0) { MYS.laughT = R.range(6, 11); for (let i = 0; i < 4; i++) setTimeout(() => tone(900 + R() * 300, 1300 + R() * 300, 0.12, 0.035, 'sine'), i * 140); hintOnce('laugh' + G.day, '👧 Leises Kinderlachen … ganz in der Nähe. Aber hier ist niemand.'); } }
  // 27 Sturm nach der Vorhersage
  if (st.m27t > 0) { st.m27t -= dt; if (st.m27t <= 0) { st.m27 = 1; const w = G.weather; w.kind = 'regen'; w.target = 1; w.fogT = 0.4; w.t = 220; G.cam.shake = 3; msg('⛈ Ein ungewöhnlicher Sturm zieht auf – genau wie das Radio vorhergesagt hat.', 'warn'); MYS.log('m27'); } }
  // 29 leerer Konvoi
  if (o.m29 && (h >= 22 || h < 4) && st.m29 !== G.day && mnear(o.m29, 900) && !MYS.ghost) { st.m29 = G.day; MYS.ghost = { t: 0 }; hintOnce('gconv' + G.day, '🚗 Motorengeräusche? Nein … Scheinwerfer, aber kein Laut.'); }
  if (MYS.ghost) { MYS.ghost.t += dt; if (MYS.ghost.t > 10) { MYS.ghost = null; if (mnear(o.m29, 1300)) MYS.log('m29', 'Die Wagen verschwinden hinter der Kurve – keine Spuren.'); } }
  // 30 Stimme im Wind
  if (o.m30 && mnear(o.m30, 420)) { const wd = MYS.wind(); if (wd === 'Westen') { if (st.m30h !== G.day * 24 + (h | 0)) { st.m30h = G.day * 24 + (h | 0); AUDIO.noise && AUDIO.ok && AUDIO.noise(1.5, 700, 1, 0.05); msg('🌬 Der Wind trägt eine Stimme heran: „…khhh… Sammelpunkt … Kalkumer … nicht … khh … zurückkehren…“', 'warn'); MYS.log('m30'); } } else hintOnce('wind' + G.day + wd, `🌬 Der Wind kommt heute aus ${wd}. Auf diesem Feld pfeift er seltsam – fast wie eine Stimme.`); }
  // 32 rotes Fenster
  if (o.m32 && night && mnear(o.m32, 1000)) { const L = st.m32 = st.m32 || []; if (!L.some(p => dist(p[0], p[1], P.x, P.y) < 220) && L.length < 3) { L.push([P.x | 0, P.y | 0]); if (L.length === 1) hintOnce('redw', '🟥 Ein Fenster leuchtet rot. Geh drumherum – das Licht scheint dir zu folgen.'); if (L.length >= 3) MYS.log('m32'); } }
  // 36 Zahlensender
  if (o.m36 && h >= 3.45 && h < 3.75 && st.m36d !== G.day && mnear(o.m36, 450)) { st.m36d = G.day; MYS.numbers(); }
  // 38 doppelter Mond
  if (night && st.m38d !== G.day && h >= 0.5 && h < 3 && R() < dt * 0.004) { st.m38d = G.day; st.m38 = 1; msg('🌕🌕 Für ein paar Sekunden stehen ZWEI Monde am Himmel. Dann ist es nur noch einer. Ein Teleskop könnte zeigen, was das war.', 'warn'); }
  // 40 Durchsage
  if (o.m40 && (h >= 22 || h < 4) && st.m40d !== G.day && mnear(o.m40, 350)) { st.m40d = G.day; MYS.announce(); }
  // 082 neue Zeichnung
  if (st.artDay !== G.day) { const prev = st.artDay; st.artDay = G.day; const i = G.day - 1; if (prev !== undefined && i >= 0 && i < MYS.art.length) { const a = MYS.art[i]; msg(`✎ Über Nacht ist irgendwo eine neue Zeichnung an einer Hauswand aufgetaucht – Richtung ${dirName(a.x, a.y)}.`); } }
};
MYS.wind = () => ['Norden', 'Osten', 'Süden', 'Westen'][(G.day * 7 + Math.floor(G.time / 240)) % 4];
MYS.shadowPos = () => { const o = MYS.o.m21; const tx = -Math.sin(o.a), ty = Math.cos(o.a); const k = Math.sin(MYS.t * 0.45) * 70; return { x: o.x + tx * k, y: o.y + ty * k, a: o.a }; };

// ---------- Objekte & Karte ----------
MYS.objs = () => {
  if (G.scene !== 'world') return []; const o = MYS.o, S = ms(), st = S.st, out = [], night = isNight(), h = hourNow(); const ad = (key, k, p, a) => { if (p) out.push({ key, k, x: p.x, y: p.y, a: a ?? p.a ?? 0 }); };
  if (o.m21 && night && st.m21 !== G.day) { const s = MYS.shadowPos(); ad('m21', 'shadowman', s, o.m21.a); }
  ad('m23', 'phonebooth', o.m23); if (o.m24) ad('m24', 'anschluss', o.m24); if (MYS.lights > 0 && o.m24) ad('m24L', 'citylights', o.m24);
  if (o.m25 && st.m25 !== G.day) ad('m25', 'silhouette', o.m25); ad('m27', 'oldradio', o.m27); ad('m28', 'statue', MYS.statue());
  if (MYS.ghost && o.m29) { const g = MYS.ghost; for (let i = 0; i < 3; i++) { const s = (g.t * 110) - i * 120 - 300; out.push({ key: 'm29c' + i, k: 'ghostcar', x: o.m29.ax + o.m29.dx * s - o.m29.dy * 22, y: o.m29.ay + o.m29.dy * s + o.m29.dx * 22, a: Math.atan2(o.m29.dy, o.m29.dx) }); } }
  if (o.m32 && night) ad('m32', 'redwin', o.m32, Math.atan2(P.y - o.m32.y, P.x - o.m32.x)); ad('m33', 'gstone', o.m33); if (o.m35 && !st.m35) ad('m35', 'crow', o.m35); ad('m36', 'numradio', o.m36);
  if (o.m39 && MYS.cold() && !st.m39) out.push({ key: 'm39', k: 'icelight', x: o.m39.x + Math.sin(MYS.t * 0.4) * 60, y: o.m39.y + Math.cos(MYS.t * 0.3) * 40, a: 0 }); ad('m40', 'speaker', o.m40);
  MYS.cal.forEach((c, i) => ad('cal' + i, 'calendar', c)); MYS.art.forEach((c, i) => { if (MYS.artVis(i)) ad('art' + i, 'drawing:' + i, c); });
  if (MYS.artCache && Object.keys(S.art).length >= 9 && !st.a82c) ad('artx', 'artx', MYS.artCache);
  return out;
};
MYS.mapMarks = () => { const o = MYS.o, S = ms(), st = S.st, out = []; if (st.m24 && o.m24) out.push({ x: o.m24.x, y: o.m24.y, t: '✦', l: 'Die Stadt mit Licht', c: '#ffe082' }); if (MYS.artCache && Object.keys(S.art).length >= 9 && !st.a82c) out.push({ x: MYS.artCache.x, y: MYS.artCache.y, t: '✕', l: 'Kreuz des Künstlers', c: '#ff8a65' }); return out; };
MYS.use = (it) => { if (it.id === 'spieluhr') { for (let i = 0; i < 8; i++) setTimeout(() => tone([1047, 988, 880, 784, 880, 988, 1047, 784][i], [1047, 988, 880, 784, 880, 988, 1047, 784][i], 0.25, 0.04, 'sine'), i * 300); msg('🎶 Die Spieluhr spielt eine traurige kleine Melodie.'); return true; } if (it.id === 'kamera') { if (typeof FUN !== 'undefined' && G.scene === 'world') { FUN.photo(); return true; } msg('📷 Sofortbildkamera – an seltsamen Orten [E] benutzen.'); return true; } return false; };
MYS.save = () => ms(); MYS.load = (d) => { G.mys = Object.assign(MYS.fresh(), d && typeof d === 'object' ? d : {}); MYS.ghost = null; MYS.lights = 0; };
MYS.reset = () => { G.mys = MYS.fresh(); MYS.ghost = null; MYS.lights = 0; };

// ---------- Rätsel-Journal (F7) ----------
MYS.journal = () => {
  const S = ms(); const sec = (title, keys, src) => { const got = keys.filter(k => S.seen[k]).length; let h = `<h3>${title} <small>${got}/${keys.length}</small></h3><div class="mj">`;
    for (const k of keys) { const t = src[k] || [k, '']; h += S.seen[k] ? `<div class="mje on"><b>${mesc(t[0])}</b><span>Tag ${S.seen[k]}</span><p>${mesc(t[1])}</p></div>` : `<div class="mje"><b>???</b><p class="muted">Noch nicht entdeckt.</p></div>`; } return h + '</div>'; };
  const mk = Array.from({ length: 20 }, (_, i) => 'm' + (21 + i)); const nk = Array.from({ length: 20 }, (_, i) => 'n' + (41 + i)); const pk = Array.from({ length: 20 }, (_, i) => 'p' + (i + 1));
  let h = sec('Mysterien', mk, MYS.TXT) + (typeof NPC !== 'undefined' ? sec('Begegnungen', nk, NPC.TXT) : '') + (typeof PLC !== 'undefined' ? sec('Geheime Orte', pk, PLC.TXT) : '') + sec('Große Rätsel', ['c81', 'a82'], MYS.TXT);
  h += `<p class="muted">Kalender: ${Object.keys(S.cal).length}/${MYS.cal.length} · Zeichnungen: ${Object.keys(S.art).length}/9 · <a href="#" onclick="MYS.showArt();return false">Zeichnungen ansehen</a></p>`;
  UI.info('🔮 Rätsel-Journal', h);
};

// ---------- 3D-Modelle ----------
const basic = (c, op) => new THREE.MeshBasicMaterial(op ? { color: c, transparent: true, opacity: op, depthWrite: false } : { color: c });
const humBox = (g, mat, s = 1, y0 = 0) => { const p = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s, d * s), mat); m.position.set(x * s, y0 + y * s, z * s); g.add(m); }; p(10, 24, 16, 0, 40, 0); p(9, 9, 9, 0, 58, 0); p(6, 22, 5, 0, 16, 5); p(6, 22, 5, 0, 16, -5); p(4, 20, 4, 0, 40, 11); p(4, 20, 4, 0, 40, -11); };
QM.shadowman = (bx, g) => { humBox(g, basic('#000000', 0.62), 1.15, 2); };
QM.silhouette = (bx, g) => { bx(2, 60, 44, '#1a1a1a', 1, 60); bx(2.4, 56, 40, '#c8b878', 1.2, 62); const m = basic('#050505'); const sg = new THREE.Group(); humBox(sg, m, 0.75); sg.position.set(2.4, 60, 0); g.add(sg); };
QM.phonebooth = (bx, g) => { bx(30, 4, 30, '#555', 0, 0); for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) bx(3, 90, 3, '#e6b800', x, 0, z); bx(32, 8, 32, '#e6b800', 0, 90); bx(1, 70, 26, '#9ad0e8', 14, 12); bx(24, 3, 1, '#111', 0, 92, 16.2); bx(8, 14, 6, '#333', -10, 45, 0); };
QM.anschluss = (bx, g) => { bx(22, 40, 14, '#7a7a70'); bx(23, 4, 15, '#5a5a50', 0, 40); for (let i = 0; i < 3; i++) bx(2, 10, 2, '#b87333', -6 + i * 6, 0, 8, 0, 0.6); };
QM.citylights = (bx, g) => { for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(BOXG, basic(i % 3 ? '#ffe082' : '#fff3c4')); m.scale.set(10, 8, 10); m.position.set((i % 8 - 4) * 70 + 20, 20 + (i % 5) * 18, ((i / 8) | 0) * 70 - 140); g.add(m); } const l = new THREE.PointLight('#ffd27a', 3, 900); l.position.y = 120; g.add(l); };
QM.oldradio = (bx, g) => { bx(60, 18, 22, '#6d4c2f'); for (const x of [-26, 26]) bx(4, 18, 20, '#4a3420', x, 0); bx(26, 14, 12, '#8d6e4a', 0, 18); bx(12, 8, 1, '#c9a227', -4, 21, 6.2); bx(1, 30, 1, '#999', 10, 32); };
QM.statue = (bx, g) => { bx(40, 30, 40, '#8a867c'); bx(30, 6, 30, '#9a968c', 0, 30); bx(14, 40, 10, '#7a9a8a', 0, 36); bx(10, 10, 10, '#7a9a8a', 0, 76); bx(30, 5, 5, '#7a9a8a', 16, 66); bx(6, 30, 6, '#7a9a8a', -4, 6 + 30, 0); };
QM.ghostcar = (bx, g) => { const m = basic('#cfd8dc', 0.28); const b = new THREE.Mesh(BOXG, m); b.scale.set(130, 30, 56); b.position.y = 22; g.add(b); const t = new THREE.Mesh(BOXG, m); t.scale.set(70, 22, 50); t.position.set(-10, 48, 0); g.add(t); for (const z of [-18, 18]) { const l = new THREE.Mesh(BOXG, basic('#fffde7')); l.scale.set(2, 6, 10); l.position.set(66, 24, z); g.add(l); } };
QM.redwin = (bx, g) => { const m = new THREE.Mesh(BOXG, basic('#ff1744')); m.scale.set(2, 34, 26); m.position.set(1, 84, 0); g.add(m); const gl = new THREE.Mesh(BOXG, basic('#ff5252', 0.25)); gl.scale.set(6, 50, 42); gl.position.set(3, 84, 0); g.add(gl); const l = new THREE.PointLight('#ff1744', 1.4, 260); l.position.set(30, 80, 0); g.add(l); };
QM.gstone = (bx, g) => { bx(8, 40, 30, '#7a7a76'); const t = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 8, 12, 1, false, 0, Math.PI), lam2('#7a7a76')); t.rotation.z = Math.PI / 2; t.rotation.y = Math.PI / 2; t.position.y = 40; g.add(t); bx(40, 3, 30, '#4a5a3a', -24, 0); };
QM.crow = (bx, g) => { bx(4, 46, 4, '#5a4632', 0, 0); bx(14, 9, 7, '#101010', 0, 47); bx(6, 6, 6, '#101010', 7, 54); bx(5, 1.5, 2, '#c9a227', 11, 55); bx(10, 2, 6, '#101010', -9, 50); };
QM.numradio = (bx, g) => { bx(4, 70, 4, '#4a3a2a', 0, 0); bx(18, 14, 10, '#3a3d40', 0, 40); bx(1, 30, 1, '#aaa', 6, 54); bx(4, 3, 1, '#76ff03', -4, 48, 5.2); };
QM.icelight = (bx, g) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 1, 16), basic('#80deea', 0.55)); d.position.y = 2; g.add(d); const l = new THREE.PointLight('#80deea', 1.5, 220); l.position.y = 20; g.add(l); };
QM.speaker = (bx, g) => { bx(4, 110, 4, '#666', 0, 0); const h = new THREE.Mesh(new THREE.ConeGeometry(9, 22, 10, 1, true), lam2('#8a8a8a')); h.rotation.z = -Math.PI / 2; h.position.set(12, 104, 0); g.add(h); bx(30, 12, 2, '#1565c0', 0, 80); };
QM.calendar = (bx, g) => { bx(1.5, 30, 22, '#efe6c8', 0.8, 40); bx(1.6, 6, 22, '#c62828', 1, 64); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) bx(1.7, 3, 3, (i + j) % 5 === 0 ? '#c62828' : '#9e9e9e', 1.1, 44 + i * 5, -7 + j * 5); };
QM.drawing = (bx, g, lam, n) => { const cols = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00acc1', '#6d4c41', '#212121']; const c = cols[n | 0] || '#e53935'; bx(1, 34, 40, '#d8d0c0', 0.6, 30); for (let i = 0; i < 5; i++) bx(1.3, 2, 14 + (i * 7) % 20, c, 0.9, 36 + i * 5, -10 + (i * 11) % 18, 0, 0); bx(1.3, 12, 2, c, 0.9, 40, 12); };
QM.artx = (bx, g) => { bx(30, 1, 5, '#e53935', 0, 1, 0, 0.785); bx(30, 1, 5, '#e53935', 0, 1, 0, -0.785); };
const lam2 = (c) => new THREE.MeshLambertMaterial({ color: c });
XICON.spieluhr = (c) => { c.fillStyle = '#8d6e4a'; c.fillRect(14, 28, 36, 22); c.fillStyle = '#c9a227'; c.fillRect(14, 26, 36, 4); c.fillStyle = '#f8bbd0'; c.beginPath(); c.arc(32, 20, 8, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(30, 6, 4, 8); };
XICON.kamera = (c) => { c.fillStyle = '#eceff1'; c.fillRect(10, 20, 44, 30); c.fillStyle = '#263238'; c.beginPath(); c.arc(32, 35, 10, 0, 7); c.fill(); c.fillStyle = '#4fc3f7'; c.beginPath(); c.arc(32, 35, 5, 0, 7); c.fill(); c.fillStyle = '#e53935'; c.fillRect(44, 23, 6, 4); };
XICON.leuchtstein = (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 22); g.addColorStop(0, '#e0f7fa'); g.addColorStop(1, '#00838f'); c.fillStyle = g; c.beginPath(); c.moveTo(32, 10); c.lineTo(50, 28); c.lineTo(40, 52); c.lineTo(22, 50); c.lineTo(14, 26); c.closePath(); c.fill(); };
XICON.pinsel = (c) => { c.strokeStyle = '#8d6e4a'; c.lineWidth = 5; c.beginPath(); c.moveTo(12, 52); c.lineTo(40, 24); c.stroke(); c.fillStyle = '#e53935'; c.beginPath(); c.ellipse(46, 18, 8, 5, -0.8, 0, 7); c.fill(); };
