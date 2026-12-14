// ===== Etappe 8b: Geheime Orte 001–020 (+ Tür, die zurückführt · unendliche Treppe · verschwundene Hütte) =====
'use strict';
const PLC = SEC.mod({ name: 'plc', list: [], kp: '', pick: [] });
const pst = (id) => { const S = ms(); S.pl = S.pl || {}; return S.pl[id] || (S.pl[id] = {}); };
const PL_ID = 810000;
PLC.TXT = {
  p1: ['Das Zimmer hinter dem Bücherregal', 'Hinter einem verschiebbaren Regal: ein gedeckter Tisch, vier Stühle, vier Familienfotos. In der richtigen Reihenfolge öffneten sie den Safe.'],
  p2: ['Das vergessene Privatkino', 'Zwölf Sitze, ein Projektor. Der Film zeigte Orte dieser Welt – darunter einen, den ich noch nie gesehen hatte.'],
  p3: ['Die Uhr ohne Zeiger', 'Ich habe die zeigerlose Uhr auf 3:15 gestellt. Eine Wendeltreppe führte zu alten Karten und Tagebüchern.'],
  p4: ['Der Tunnel, der nicht existiert', 'Hinter einer rissigen Wand: ein identischer Bahnhof. Die Plakate zeigen Ereignisse, die noch nicht passiert sind.'],
  p5: ['Der Beobachtungsraum', 'Ein Raum voller Monitore. Auf einem davon war ich selbst zu sehen – dort, wo keine Kamera ist.'],
  p6: ['Die verschlossene Krypta', 'Unter der Kirche: verschlossene Särge. Auf einem stand mein Name. (Nur ein makabrer Scherz … hoffentlich.)'],
  p7: ['Das Puppenzimmer', 'Jedes Mal, wenn ich zurückkam, saßen die Puppen anders. Ihre Buchstaben ergaben: NICHT ALLEIN.'],
  p8: ['Der Bunker im Bunker', 'Hinter einer losen Wand: ein zweiter, älterer Bunker. Seine Bewohner wussten vorher, was passieren würde.'],
  p9: ['Das Unterwasserzimmer', 'Hinter einem riesigen Sichtfenster: dunkles Wasser – und eine Silhouette, die langsam vorbeischwamm.'],
  p10: ['Die Hütte ohne Eingang', 'Der Eingang lag unter einem Teppich. Darunter: ein winziger Raum mit einem unberührten Weihnachtsessen.'],
  p11: ['Das Hotelzimmer 0', 'Mit der richtigen Aufzug-Kombination erschien eine Etage mit nur einem Zimmer: Nummer 0.'],
  p12: ['Die Höhlenmalerei', 'Uralte Zeichnungen erzählen die Geschichte der Region. Die letzte zeigt eine moderne Stadt.'],
  p13: ['Gleis 13', 'Ein Zug ohne Fahrplan hält hier. Seine Türen öffneten sich nur kurz – und er brachte mich woandershin.'],
  p14: ['Der letzte Operationssaal', 'Ein versteckter OP-Saal. Die Patientenakte trägt den Namen eines Mannes, den ich kenne.'],
  p15: ['Der Waldbeobachter', 'Auf den Karten im Turm sind Wege eingezeichnet – meine Wege. Datiert vor drei Jahren.'],
  p16: ['Das Museum der Zukunft', 'Ausstellungsstücke, die es noch nicht geben dürfte. Eines davon habe ich selbst schon gebaut.'],
  p17: ['Der Aufzug ohne Ziel', 'Nach einer langen Fahrt öffnete sich die Tür zu einer künstlich beleuchteten Landschaft unter der Erde.'],
  p18: ['Das Klassenzimmer 404', 'Ein Raum, der in keinem Bauplan steht. Die Lösung der Tafelaufgabe öffnete einen Schrank.'],
  p19: ['Das falsche Sternbild', 'Das Teleskop zeigte eine Lichtquelle, die es in dieser Welt nicht geben dürfte.'],
  p20: ['Das Archiv ohne Ende', 'Endlose Regalreihen. In einem Ordner namens „Spielerakten“ lag eine Akte über mich.'],
};
// ---------- Bau-Helfer für Innenräume ----------
const Tc = (v) => (v + 0.5) * T;
const o_ = (k, x, y, extra) => Object.assign({ k, x: Tc(x), y: Tc(y), a: 0 }, extra || {});
function openCells(I, cells) { let ch = false; for (const [x, y] of cells) if (I.grid[y] && I.grid[y][x] === 1) { I.grid[y][x] = 0; ch = true; } if (ch) { I.rev = (I.rev || 0) + 1; I.cv = null; } }
const tp = (x, y, a) => { P.x = Tc(x); P.y = Tc(y); if (a !== undefined) P.a = a; fade(); };
PLC.keypad = (title, code, ok, hint) => { PLC.kp = ''; PLC.kpOk = ok; PLC.kpCode = code; const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map(k => `<button class="btn kpb" onclick="PLC.key('${k}')">${k}</button>`).join('');
  UI.info(title, `<div id="kpd" class="kpd">${'·'.repeat(code.length)}</div><div class="kpg">${keys}</div>${hint ? `<p class="muted">${hint}</p>` : ''}`); };
PLC.key = (k) => { const el = document.getElementById('kpd'); if (!el) return; const L = PLC.kpCode.length;
  if (k === 'C') PLC.kp = ''; else if (k === 'OK') { if (PLC.kp === PLC.kpCode) { UI.close(); AUDIO.S.door(); PLC.kpOk(); return; } PLC.kp = ''; AUDIO.S.empty(); el.textContent = 'FALSCH'; el.classList.add('bad'); setTimeout(() => { el.classList.remove('bad'); el.textContent = '·'.repeat(L); }, 700); return; } else if (PLC.kp.length < L) PLC.kp += k;
  el.textContent = (PLC.kp + '·'.repeat(L)).slice(0, L); tone(900 + (+k || 0) * 40, 900, 0.05, 0.05, 'square'); };
const lootOnce = (st, key, table, n, title) => { if (!st[key]) st[key] = rollLoot(table, R, n); const L = st['L' + key] = st['L' + key] || st[key].map(i => i); UI.openLoot(L, title); };

// ---------- Die Orte ----------
const POS = ['house', 'apartment'];
PLC.DEF = [
  { id: 'p1', n: 'Herrenhaus Blankenstein', ent: 'facade', at: (r) => MYS.nearB(r, ['house'], 3000, 60), isz: [16, 12],
    lock: () => invCount('rostschluessel') ? null : '🔒 Herrenhaus Blankenstein – das rostige Schloss braucht einen passenden alten Schlüssel (ein Händler soll so etwas haben).',
    build(I, rng, place, along, wallV, wallH) { I.floor = 'wood'; wallH(5, 1, I.W - 2, -9); along('shelf', 1, 6, I.W - 1, I.H - 2, 4, 'school'); place('sofa', 2, 9); place('plant', 13, 9); place('table', 7, 2); },
    sync(I, st) { if (st.open) openCells(I, [[7, 5], [8, 5]]); },
    objs(I, st) { const L = [o_('bookcase', 7.5, 5.6, { a: -Math.PI / 2, key: st.open ? 'o' : 'c', l: st.open ? null : '[E halten] Das Bücherregal verschieben', dur: 3, fin: () => { st.open = 1; AUDIO.S.door(); G.cam.shake = 2; msg('Das Regal gleitet zur Seite – dahinter liegt ein verborgenes Zimmer!', 'good'); } })];
      for (const [x, y] of [[6.5, 2], [9.5, 2], [6.5, 3.4], [9.5, 3.4]]) L.push(o_('chair', x, y)); for (let i = 0; i < 4; i++) L.push(o_('photo', 3 + i * 3, 1, { a: Math.PI / 2, l: '[E] Familienfotos betrachten', tap: () => PLC.photos(st) }));
      L.push(o_('safe', 13.5, 1.2, { a: Math.PI / 2, key: st.solved ? 'o' : 'c', l: st.solved ? '[E] Safe öffnen' : 'Ein Safe ohne Schloss. Irgendetwas im Raum muss ihn öffnen.', tap: () => { if (st.solved) lootOnce(st, 'safe', 'gb2', 4, 'Safe im Herrenhaus'); } })); return L; } },
  { id: 'p2', n: 'Hotel Angertal – Kellertreppe', ent: 'cellar', at: (r) => MYS.nearB(r, ['apartment', 'office'], 3000, 40), isz: [14, 12],
    build(I) { I.floor = 'carpet'; I.light = 0.15; },
    objs(I, st) { const L = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) L.push(o_('seat', 3 + c * 2.3, 4 + r * 2, { a: -Math.PI / 2 })); L.push(o_('screen', 6.5, 1, { a: Math.PI / 2 }));
      L.push(o_('projector', 6.5, 10, { l: '[E] Den alten Projektor anwerfen', tap: () => { tone(80, 90, 2, 0.05, 'sawtooth'); const p = PLC.reveal('Der Film im Privatkino') || SEC.reveal('Der Film im Privatkino'); UI.info('🎞 Privatkino', `<p>Der Projektor rattert. Schwarzweiße Aufnahmen: der Bunker, die Brücke, die Hauptstraße … Orte, die du kennst.</p><p>Dann ein Gebäude, das du noch nie gesehen hast.${p ? ` Du erkennst die Gegend: <b>${mesc(p.n)}</b> (Karte).` : ''}</p>`); MYS.log('p2'); } })); return L; } },
  { id: 'p3', n: 'Alter Uhrenturm', ent: 'clocktower', at: (r) => MYS.nearB(r, ['church', 'bank', 'museum', 'school'], 1500, 100) || MYS.land(r, null, 3000), isz: [12, 12],
    build(I, rng, place, along, wallV, wallH) { I.floor = 'wood'; wallH(5, 1, I.W - 2, -9); place('table', 4, 2); place('shelf', 7, 1, 0, 'desk'); place('crate', 1, 9, 0, 'tools'); },
    sync(I, st) { if (st.open) openCells(I, [[5, 5], [6, 5]]); },
    objs(I, st) { return [o_('bigclock', 5.5, 5.6, { a: -Math.PI / 2, key: st.open ? 'o' : 'c', l: st.open ? null : '[E] Die Uhr ohne Zeiger einstellen', tap: () => PLC.clock(st) }),
      o_('note', 1.2, 7, { l: '[E] Gekritzel an der Wand lesen', tap: () => UI.info('📝 Wandkritzelei', '<div class="paper">„Als die Glocke <b>dreimal</b> schlug, fuhr der letzte Zug.“</div>') }),
      o_('note', 10.8, 9, { l: '[E] Zettel lesen', tap: () => UI.info('📝 Zettel', '<div class="paper">„…und eine <b>Viertelstunde</b> später war die Stadt still.“</div>') }),
      o_('maps', 5, 2, { l: st.open ? '[E] Karten und Tagebücher durchsehen' : null, tap: () => { const a = PLC.reveal('Alte Karten'), b = PLC.reveal('Alte Karten'), c = SEC.reveal('Alte Karten'); UI.info('🗺 Karten & Tagebücher', `<p>Handgezeichnete Karten der Region, Tagebücher eines Uhrmachers. Markiert: ${[a, b, c].filter(Boolean).map(x => mesc(x.n || x.name)).join(', ') || 'nichts Neues'}.</p>`); MYS.log('p3'); } })]; } },
  { id: 'p4', n: 'Rissige Wand an der U-Bahn', ent: 'crackwall', at: (r) => MYS.nearB(r, ['ubahn'], 800, 3) || MYS.nearB(r, ['station'], 800, 3), isz: [22, 10],
    build(I, rng, place) { I.floor = 'tile'; I.light = 0.2; place('train', 1, 1); },
    objs(I, st) { const L = []; const ev = [`Tag ${G.day + 2}: „Großer Sturm über Ratingen“`, `Tag ${G.day + 4}: „Mega-Konvoi zieht durch die Stadt“`, `Tag ${G.day + 6}: „Eröffnung: Neue Siedlung am Blauen See“`, `Tag ${G.day + 9}: „Die Sirenen heulen wieder“`];
      ev.forEach((t, i) => L.push(o_('poster:' + i, 3 + i * 4.3, 8.6, { a: -Math.PI / 2, l: '[E] Werbeplakat lesen', tap: () => { st.r = st.r || {}; st.r[i] = 1; UI.info('🪧 Plakat', `<div class="paper" style="text-align:center;font-size:18px">${mesc(t)}</div><p class="muted">Das Plakat ist neu. Das Datum liegt in der Zukunft.</p>`); if (Object.keys(st.r).length >= 2) MYS.log('p4'); } }))); return L; } },
  { id: 'p5', n: 'Stahltür „Kontrollraum B“', ent: 'steeldoor', at: (r) => MYS.nearB(r, ['police', 'industrial', 'power'], 3000, 40), isz: [14, 10],
    build(I, rng, place) { I.floor = 'tile'; I.light = 0.12; place('desk', 2, 4, 0, 'desk'); place('desk', 9, 4, 0, 'desk'); },
    objs(I) { const L = []; for (let i = 0; i < 6; i++) L.push(o_('monitor', 1.5 + i * 2, 1, { a: Math.PI / 2, l: '[E] Die Monitore ansehen', tap: PLC.monitors })); return L; } },
  { id: 'p6', n: 'Kryptatreppe', ent: 'cryptstairs', at: (r) => MYS.nearB(r, ['church'], 500, 50) || MYS.nearB(r, ['house'], 3000, 60), isz: [14, 10],
    build(I) { I.floor = 'stone'; I.light = 0.08; },
    objs(I, st) { const names = ['Familie von Blankenstein', 'Pfarrer Albertus', 'unbekannt', pname(), 'H. Krämer', 'Schwester Agathe']; return names.map((n, i) => o_('coffin', 2 + (i % 3) * 4, 2 + ((i / 3) | 0) * 4, { l: '[E] Inschrift lesen', tap: () => { UI.info('⚰ Sarg', `<div class="paper" style="text-align:center">${mesc(n)}</div>` + (i === 3 ? '<p class="muted">Dein Name. Darunter, frisch eingeritzt: „Noch nicht.“ – Ein makabrer Scherz, keine Vorhersage.</p>' : '')); if (i === 3) MYS.log('p6'); } })); } },
  { id: 'p7', n: 'Dachboden-Aufgang', ent: 'ladder', at: (r) => MYS.nearB(r, ['house'], 3000, 4), isz: [12, 10], onEnter(I, st) { st.v = (st.v || 0) + 1; },
    build(I) { I.floor = 'wood'; I.light = 0.15; },
    objs(I, st) { const r = RNG(((st.v || 1) * 7717) >>> 0); const L = []; const word = ['NICHT', 'ALL', 'EIN'][Math.min(2, (st.v || 1) - 1)];
      for (let i = 0; i < 8; i++) L.push(o_('doll', r.range(1.5, 9.5), r.range(1.5, 7.5), { a: r.range(0, TAU), key: 'v' + st.v, l: '[E] Puppe genauer ansehen', tap: () => { st.w = st.w || {}; st.w[st.v] = word; const got = ['NICHT', 'ALL', 'EIN'].filter(w => Object.values(st.w).includes(w));
        UI.info('🪆 Puppe', `<p>In ihren Händen: ein Kärtchen mit den Buchstaben <b>${word}</b>.</p><p class="muted">${st.v === 1 ? 'Vielleicht sitzen sie anders, wenn du wiederkommst …' : 'Sie sitzen anders als beim letzten Mal.'} Gefunden: ${got.join(' · ')}</p>`); if (got.length >= 3) MYS.log('p7', 'Die Nachricht lautet: NICHT ALLEIN.'); } })); return L; } },
  { id: 'p8', n: 'Lose Wand', ent: null, inGB: 2, isz: [16, 12],
    build(I, rng, place) { I.floor = 'concrete'; I.light = 0.12; place('cot', 1, 1); place('cot', 3, 1); place('armory', 12, 1, 0, 'military'); place('crate', 14, 8, 0, 'ebunker'); },
    objs(I) { const docs = ['Dienstplan, datiert <b>drei Monate vor</b> dem ersten Ausbruch: „Vorräte für 5 Jahre einlagern. Zivilisten nicht informieren.“', 'Funkspruch-Abschrift: „Probe K7 verhält sich wie vorhergesagt. Evakuierung der Führungsebene planen.“', 'Ein Kalender – derselbe rote Kreis wie auf den anderen Kalendern: 13. Mai, „TAG NULL“.'];
      return docs.map((d, i) => o_('dossier2', 4 + i * 3, 6, { l: '[E] Dokument lesen', tap: () => { UI.info('📁 Dokument', `<div class="paper">${d}</div>`); pst('p8').r = (pst('p8').r || 0) | (1 << i); if (pst('p8').r === 7) MYS.log('p8'); } })); } },
  { id: 'p9', n: 'Geflutetes Pumpenhaus', ent: 'floodhatch', at: (r) => MYS.land(r, (x, y) => nearWater(x, y, 160), 2500, 20), isz: [14, 10],
    build(I) { I.floor = 'concrete'; I.light = 0.06; },
    objs(I) { return [o_('bigwindow', 6.5, 0.9, { a: Math.PI / 2, l: '[E] Durch das Sichtfenster schauen', tap: () => { UI.info('🌊 Sichtfenster', '<p>Dahinter: schwarzes, endloses Wasser. Etwas Riesiges zieht langsam vorbei – ein Schatten, länger als ein Bus. Dann nur noch Dunkelheit.</p>'); MYS.log('p9'); } }), { k: 'fishsil', x: Tc(1 + ((MYS.t * 0.6) % 12)), y: Tc(0.2), a: 0 }]; } },
  { id: 'p10', n: 'Hütte ohne Tür', ent: 'nodoorhut', at: (r) => MYS.land(r, (x, y) => inForest(x, y), 3000, 50), isz: [8, 7], carpet: true,
    build(I, rng, place) { I.floor = 'wood'; I.light = 0.3; place('table', 3, 2); },
    objs(I, st) { return [o_('xmas', 3.5, 2.5, { l: st.ate ? null : '[E] Das Weihnachtsessen ansehen', tap: () => { if (st.ate) return; st.ate = 1; for (const id of ['eintopf', 'brot', 'apfel', 'schoko']) { const it = mkItem(id, 2); if (!invAdd(it)) I.items.push({ x: P.x, y: P.y, a: 0, item: it }); } MYS.log('p10', 'Alles ist unberührt – du packst etwas davon ein.'); } })]; } },
  { id: 'p11', n: 'Hotel Zur Post', ent: 'facade', at: (r) => MYS.nearB(r, ['apartment'], 3000, 60), isz: [14, 12],
    build(I, rng, place, along, wallV, wallH) { I.floor = 'carpet'; wallH(6, 1, I.W - 2, -9); place('sofa', 2, 9); place('plant', 1, 7); place('plant', 12, 7); place('bed', 10, 1); place('nightstand', 9, 1, 0, 'night'); },
    objs(I, st) { return [o_('elevator', 6.5, 6.6, { a: -Math.PI / 2, l: '[E] Aufzug – Stockwerk wählen', tap: () => PLC.keypad('🛗 Aufzug', '1001', () => { tp(6.5, 4.5, -Math.PI / 2); msg('Ding. Die Tür öffnet sich zu einer Etage, die es nicht geben dürfte: ein einziges Zimmer. Nummer 0.', 'warn'); MYS.log('p11'); }, 'Vier Tasten. Am Spiegel steht mit Lippenstift: „Wie der Page fährt: eins – null – null – eins“') }),
      o_('elevator', 6.5, 5.4, { a: Math.PI / 2, l: '[E] Zurück ins Foyer', tap: () => tp(6.5, 8, Math.PI / 2) }), o_('roomzero', 3, 2, { l: '[E] Gästebuch auf dem Tisch', tap: () => { UI.info('📖 Gästebuch Zimmer 0', `<div class="paper">Letzter Eintrag: „${mesc(pname())} – angereist Tag ${G.day}.“<br>Die Tinte ist noch feucht.</div>`); if (!st.l) { st.l = 1; dropItems(P.x, P.y, 'gb1', 2, 20); } } })]; } },
  { id: 'p12', n: 'Höhleneingang', ent: 'cave', at: (r) => MYS.land(r, (x, y) => inForest(x, y), 3000, 40), isz: [16, 10],
    build(I) { I.floor = 'stone'; I.light = 0.05; },
    objs(I, st) { const T6 = ['Jäger mit Speeren jagen Hirsche am Fluss.', 'Ein Dorf aus Hütten an einem Bach – die Anger.', 'Eine Burg auf einem Hügel, Ritter davor.', 'Fabriken mit rauchenden Schloten, eine Eisenbahn.', 'Menschen fliehen vor gebückten Gestalten.', 'Eine moderne Stadt mit Hochhäusern – und darüber eine schwarze Sonne. Die Farbe ist <b>frisch</b>.'];
      return T6.map((t, i) => o_('cavepaint:' + i, 1 + i * 2.6, i % 2 ? 8.6 : 0.4, { a: i % 2 ? -Math.PI / 2 : Math.PI / 2, l: '[E] Höhlenmalerei betrachten', tap: () => { st.r = (st.r || 0) | (1 << i); UI.info('🎨 Höhlenmalerei', `<p>${t}</p>`); if (i === 5 && st.r === 63) MYS.log('p12'); else if (i === 5) msg('Die anderen Bilder müsstest du dir auch noch ansehen …'); } })); } },
  { id: 'p13', n: 'Wartungsschild „Gleis 13“', ent: 'msign', at: (r) => { for (let k = 0; k < 800; k++) { const sg = r.pick(WORLD.segs); if (!sg || sg.t !== 3) continue; const l = Math.hypot(sg.bx - sg.ax, sg.by - sg.ay) || 1; const x = sg.ax - (sg.by - sg.ay) / l * 46, y = sg.ay + (sg.bx - sg.ax) / l * 46; if (!inYellow(x, y) || inWater(x, y) || safeAt(x, y) >= 0 || !MYS.far(x, y, 1500)) continue; MYS.take(x, y); return { x, y, a: Math.atan2(sg.by - sg.ay, sg.bx - sg.ax) }; } return null; }, isz: [18, 8],
    build(I) { I.floor = 'tile'; I.light = 0.15; },
    objs(I) { const here = (G.time % 30) < 6; const L = [o_('sign13', 9, 6.6, { a: -Math.PI / 2, l: here ? null : '[E] Fahrplan lesen', tap: () => msg('Gleis 13 – kein Fahrplan. Jemand hat dazugekritzelt: „alle halbe Stunde, nur kurz“.') })];
      if (here) { L.push(o_('gtrain', 9, 1.5)); L.push(o_('trdoor', 9, 3, { l: '[E] Einsteigen – die Türen schließen gleich!', tap: PLC.ride13 })); } return L; } },
  { id: 'p14', n: 'Stahltür am Krankenhaus', ent: 'steeldoor', at: (r) => MYS.nearB(r, ['hospital'], 500, 40) || MYS.nearB(r, ['pharmacy'], 3000, 40), isz: [14, 10],
    lock: () => ms().st.n49 ? null : '🔒 Eine Stahltür ohne Klinke. Man erzählt von einer Krankenschwester, die nachts hier herumgeht …',
    build(I, rng, place) { I.floor = 'tile'; I.light = 0.2; place('medcab', 1, 1, 0, 'hospital'); place('medcab', 12, 1, 0, 'hospital'); place('hbed', 2, 6, 0, 'hospital'); },
    objs(I) { return [o_('optable', 6.5, 4), o_('file', 10, 7, { l: '[E] Patientenakte lesen', tap: () => { const n = (typeof NPC !== 'undefined' && NPC.byId('n50')) ? NPC.byId('n50').name : 'Jürgen Falk'; UI.info('📋 Patientenakte', `<div class="paper">Patient: <b>${mesc(n)}</b><br>Eingriff: experimentell (K7)<br>Status: „entlassen – Gedächtnislücken zu erwarten“</div><p class="muted">Den Namen kennst du – vom Soldaten, der sich ständig widerspricht.</p>`); MYS.log('p14'); } })]; } },
  { id: 'p15', n: 'Alter Aussichtsturm', ent: 'watchtower', at: (r) => MYS.land(r, (x, y) => inForest(x, y), 3000, 40), isz: [8, 8],
    build(I) { I.floor = 'wood'; I.light = 0.4; },
    objs(I) { return [o_('binocs', 2, 1, { a: Math.PI / 2 }), o_('bigmap', 5, 3.5, { l: '[E] Die Karten auf dem Tisch ansehen', tap: () => { const tr = ms().trail.slice(-6); const b = I.b;
      UI.info('🗺 Beobachtungskarte', `<p>Bleistiftlinien, Datum: <b>vor drei Jahren</b>. Eingezeichnet sind Bewegungen – du erkennst sie:</p><div class="paper">${tr.length ? tr.map(p => `Tag ${p[2]}: ${Math.round(dist(p[0], p[1], b.x, b.y) / 100) * 10} m Richtung ${['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][((Math.round(Math.atan2(p[1] - b.y, p[0] - b.x) / (Math.PI / 4)) % 8) + 8) % 8]}`).join('<br>') : '…eine einzelne Linie, die genau hier am Turm endet.'}</div><p class="muted">Das sind deine Wege.</p>`); MYS.log('p15'); } })]; } },
  { id: 'p16', n: 'Museum – Nebeneingang', ent: 'steeldoor', at: (r) => MYS.nearB(r, ['museum'], 500, 40) || MYS.nearB(r, ['school', 'bank'], 3000, 40), isz: [16, 10],
    build(I) { I.floor = 'wood'; I.light = 0.35; },
    objs(I, st) { const E = ['„Boot aus Brettern, Panzertape und einem Kanister – Überlebende, Ratingen“', '„Nachtsichtgerät, Bauart Nachtfalke – Fundort: Geheimbunker“', '„Trophäe eines Wurzelgängers – erlegt Tag 31“', '„Flagge einer Siedlung, die es noch nicht gibt“', '„Funkgerät, das 03:33 Uhr sendet“', `„Tagebuch von ${pname()}, Band 3“`];
      return E.map((t, i) => o_('exhibit', 2 + (i % 3) * 5, 2.5 + ((i / 3) | 0) * 4, { l: '[E] Schild lesen', tap: () => { st.r = (st.r || 0) | (1 << i); UI.info('🏛 Ausstellungsstück', `<div class="paper">${mesc(t)}</div>`); if (i === 0) msg('So ein Boot kannst du selbst bauen …'); if ((st.r & 1) && Object.keys(st.r.toString(2).replace(/0/g, '')).length >= 3) MYS.log('p16'); } })); } },
  { id: 'p17', n: 'Förderturm', ent: 'minehead', at: (r) => MYS.land(r, (x, y) => !inForest(x, y), 3000, 50), isz: [8, 8],
    build(I) { I.floor = 'concrete'; I.light = 0.2; },
    objs() { return [o_('liftbtn', 4, 1, { a: Math.PI / 2, l: '[E] Den einzigen, unbeschrifteten Knopf drücken', tap: PLC.ride17 })]; } },
  { id: 'p17b', n: 'Die Tiefe', ent: null, hidden: true, isz: [30, 22], light: true,
    build(I, rng, place) { I.floor = 'grass'; I.light = 1; for (let i = 0; i < 26; i++) place('plant', rng.int(1, I.W - 2), rng.int(1, I.H - 4)); place('crate', 3, 3, 0, 'gb2'); place('crate', 25, 4, 0, 'gb1'); },
    objs() { return [o_('pond', 15, 9), o_('sunlamp', 8, 6), o_('sunlamp', 22, 12), o_('sunlamp', 14, 16)]; } },
  { id: 'p18', n: 'Schule – Raum 404', ent: 'steeldoor', at: (r) => MYS.nearB(r, ['school'], 500, 40) || MYS.nearB(r, ['office'], 3000, 40), isz: [14, 10],
    build(I, rng, place) { I.floor = 'tile'; for (let x = 2; x < 12; x += 4) for (let y = 4; y < 8; y += 3) place('desk', x, y, 0, 'school'); },
    objs(I, st) { return [o_('board', 6.5, 0.8, { a: Math.PI / 2, l: '[E] Die Tafel lesen', tap: () => UI.info('🧮 Tafel', '<div class="paper" style="font-size:20px;text-align:center">12 × 12 × 9 + 11 = ?</div><p class="muted">Darunter: „Die Lösung öffnet den Schrank.“</p>') }),
      o_('cab', 12.5, 1.2, { a: Math.PI / 2, key: st.open ? 'o' : 'c', l: st.open ? '[E] Schrank öffnen' : '[E] Zahlenschloss am Schrank', tap: () => st.open ? lootOnce(st, 'cab', 'gb1', 3, 'Schrank in Raum 404') : PLC.keypad('🔢 Zahlenschloss', '1307', () => { st.open = 1; MYS.log('p18'); lootOnce(st, 'cab', 'gb1', 3, 'Schrank in Raum 404'); }) })]; } },
  { id: 'p19', n: 'Sternwarte', ent: 'dome', at: (r) => MYS.land(r, (x, y) => !inForest(x, y) && !WORLD.bhash.query(x - 400, y - 400, x + 400, y + 400).length, 3000, 50), isz: [12, 12],
    build(I) { I.floor = 'wood'; I.light = 0.25; },
    objs() { return [o_('telescope', 6, 5, { l: '[E] Durch das Teleskop schauen', tap: PLC.telescope }), o_('starchart', 1, 6, { a: 0, l: '[E] Sternkarte ansehen', tap: () => UI.info('✦ Sternkarte', '<p>Ein Sternbild ist von Hand eingezeichnet: „Der Wächter“. Sieben Sterne in Form eines Auges. Am echten Himmel gibt es dieses Sternbild nicht.</p>') })]; } },
  { id: 'p20', n: 'Stadtarchiv – Nebeneingang', ent: 'steeldoor', at: (r) => MYS.nearB(r, ['office', 'bank'], 3000, 40), isz: [12, 24],
    build(I, rng, place) { I.floor = 'tile'; I.light = 0.15; for (let y = 3; y < 21; y += 3) { place('shelf', 1, y, 0, 'desk'); place('shelf', 8, y, 0, 'desk'); } },
    tick(I, st) { if (P.y < Tc(1.6)) { st.loop = (st.loop || 0) + 1; tp(P.x / T - 0.5, I.H - 4); msg(st.loop >= 2 ? 'Die Regale nehmen kein Ende … Moment, da liegt ein Ordner, der vorher nicht da war.' : 'Die Regalreihen hören einfach nicht auf …', 'warn'); } },
    objs(I, st) { return (st.loop || 0) >= 2 ? [o_('folder', 5.5, 12, { l: '[E] Ordner „Spielerakten“ öffnen', tap: () => { const c = G.chr || {}; const bg = CHR.BG[c.bg]; const k = G.sys ? Object.values(G.sys.kills || {}).reduce((a, b) => a + b, 0) : 0;
      UI.info('📂 Spielerakten', `<div class="paper">AKTE ${(Math.abs(G.seed || 7) % 9000) + 1000}<br>Name: ${mesc(pname())}<br>Herkunft: ${mesc(c.home || '?')}<br>Früherer Beruf: ${mesc(bg ? bg.n : 'unbekannt')}<br>Tage überlebt: ${G.day}<br>Bestätigte Abschüsse: ${k}<br>Bemerkung: <i>„Beobachtung fortsetzen. Subjekt ahnt nichts.“</i></div><p class="muted">Eine fiktive Akte … oder?</p>`); MYS.log('p20'); } })] : []; } },
  // Mysterien 31, 34, 37 als begehbare Orte
  { id: 'm31', n: 'Verwaltungsgebäude', ent: 'facade', at: (r) => MYS.nearB(r, ['office', 'industrial'], 3000, 60), isz: [8, 18], myst: true,
    build(I) { I.floor = 'tile'; I.light = 0.2; },
    tick(I, st) { if (P.y < Tc(1.4)) { st.loop = (st.loop || 0) + 1; tp(3.5, I.H - 3, -Math.PI / 2); msg(st.loop >= 3 ? 'Schon wieder am Anfang. Diese Tür führt immer zurück.' : 'Hinter der Tür … wieder der Anfang des Flurs?', 'warn'); if (st.loop >= 3) MYS.log('m31'); } },
    objs() { return [o_('mdoor', 3.5, 0.6, { a: Math.PI / 2 })]; } },
  { id: 'm34', n: 'Treppenhaus Block 7', ent: 'facade', at: (r) => MYS.nearB(r, ['apartment'], 3000, 60), isz: [8, 20], myst: true,
    build(I) { I.floor = 'concrete'; I.light = 0.15; },
    tick(I, st) { if (P.y < Tc(1.4)) { st.f = (st.f || 0) + 1; tp(3.5, I.H - 3, -Math.PI / 2); msg(st.f >= 4 ? `Stockwerk ${st.f * 3}? Nein – Erdgeschoss. Die Treppe hört nie auf.` : `Stockwerk ${st.f * 3} … und weiter nach oben.`, 'warn'); if (st.f >= 4) MYS.log('m34'); } },
    objs(I) { const L = []; for (let y = 2; y < I.H - 3; y += 1.5) L.push({ k: 'step', x: Tc(3.5), y: Tc(y), a: 0, key: 's' + y }); return L; } },
  { id: 'm37', n: 'Hütte im Nebel', ent: 'fhut', at: (r) => MYS.land(r, (x, y) => inForest(x, y), 3000, 50), isz: [10, 8], myst: true, fog: true,
    build(I, rng, place) { I.floor = 'wood'; I.light = 0.4; place('cot', 1, 1); place('kitchen', 7, 1, 0, 'farm'); place('table', 4, 3); },
    onEnter() { MYS.log('m37'); }, objs() { return [o_('oldphoto', 5, 3.5, { l: '[E] Das Foto auf dem Tisch', tap: () => UI.info('🖼 Foto', '<p>Eine Familie vor genau dieser Hütte. Auf der Rückseite: „Wenn der Nebel kommt, sind wir zu Hause.“</p>') })]; } },
];
PLC.byId = (id) => PLC.list.find(p => p.id === id) || null;
PLC.gen = (seed) => {
  const rng = RNG(((seed || 1) ^ 0x51ac3) >>> 0); PLC.list = [];
  PLC.DEF.forEach((d, i) => { let s = null; if (d.at) s = d.at(rng); if (d.inGB) { const gb = SEC.list.find(b => b.gi === d.inGB); if (!gb) return; s = { x: gb.x, y: gb.y, a: gb.a }; } if (!s && !d.hidden) return; s = s || { x: 0, y: 0, a: 0 };
    const p = Object.assign({ id: d.id, d, i, n: d.n, x: s.x, y: s.y, a: s.a || 0 }, {}); p.b = { id: PL_ID + i, kind: 'mys', v: d.id, name: d.n, x: s.x, y: s.y, a: s.a || 0, w: 40, h: 40, seed: rng.int(1, 1e9), isz: d.isz, win: !!d.fun || ['p1', 'p3', 'p7', 'p11', 'p15', 'p16', 'p18', 'p19', 'm31', 'm37'].includes(d.id), build: (...a) => d.build(...a), door: { x: s.x + Math.cos(s.a || 0) * 30, y: s.y + Math.sin(s.a || 0) * 30, nx: Math.cos(s.a || 0), ny: Math.sin(s.a || 0) } };
    if (d.carpet) { p.cx = s.x + Math.cos(s.a) * 80; p.cy = s.y + Math.sin(s.a) * 80; p.b.door = { x: p.cx, y: p.cy, nx: Math.cos(s.a), ny: Math.sin(s.a) }; }
    PLC.list.push(p); });
  const a = PLC.byId('p17'), b = PLC.byId('p17b'); if (a && b) { b.b.door = a.b.door; b.x = a.x; b.y = a.y; }
};
PLC.bld = (id) => { const p = PLC.list.find(p => p.b.id === id); return p ? p.b : null; };
PLC.cur = () => G.scene === 'interior' && G.I && G.I.b && G.I.b.kind === 'mys' ? PLC.byId(G.I.b.v) : null;
PLC.know = (id) => { ms().kn[id] = 1; };
PLC.reveal = (why) => { const S = ms(); const c = PLC.list.filter(p => !p.d.hidden && !p.d.fun && !p.d.inGB && !p.d.myst && !S.kn[p.id] && !(S.pl && S.pl[p.id] && S.pl[p.id].in)).sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; if (!c) return null; S.kn[c.id] = 1;
  msg(`🗺 ${why || 'Hinweis'}: „${c.n}“ liegt etwa ${Math.round(dist(c.x, c.y, P.x, P.y) / 100) * 10} m im ${dirName(c.x, c.y)} (Karte: ◈).`, 'good'); return c; };
PLC.enter = (p) => { const st = pst(p.id); st.in = 1; ms().kn[p.id] = 1; enterBuilding(p.b); if (p.d.onEnter) p.d.onEnter(G.I, st); if (p.d.sync) p.d.sync(G.I, st); };
PLC.vis = (p) => !p.d.fog || G.weather.fog > 0.45;
PLC.interact = () => {
  if (G.scene !== 'world' || P.car) return null;
  for (const p of PLC.list) { if (p.d.inGB || p.d.hidden) continue; const ex = p.d.carpet ? { x: p.cx, y: p.cy } : p;
    if (p.d.carpet && mnear(p, 70)) return { t: 'locked', label: 'Eine kleine Hütte – ohne Tür, ohne Fenster. Seltsam … und der Teppich davor?' };
    if (!mnear(ex, p.d.carpet ? 45 : 60) || !PLC.vis(p)) continue; const lk = p.d.lock && p.d.lock(); if (lk) return { t: 'locked', label: lk };
    return { t: 'det', label: p.d.carpet ? '[E] Den Teppich anheben' : `[E] ${p.n} betreten`, tap: () => PLC.enter(p) }; }
  return null;
};
PLC.interactI = () => {
  const p = PLC.cur(); if (!p) { if (G.scene === 'interior' && G.I && G.I.b && G.I.b.kind === 'gbunker' && G.I.b.gi === 2) { const lw = { x: 20.7 * T, y: 14.5 * T }; const q = PLC.byId('p8'); if (q && dist(lw.x, lw.y, P.x, P.y) < 46) return { t: 'det', label: pst('p8').in ? '[E] Durch die lose Wand in den alten Bunker' : '[E halten] Die lose Wand untersuchen', dur: pst('p8').in ? undefined : 3, verb: 'Untersuche', title: 'die Wand', tap: () => { if (pst('p8').in) PLC.goInner(q); }, fin: () => PLC.goInner(q) }; } return null; }
  let best = null, bd = 48; for (const o of PLC.objsI()) { if (!o.l) continue; const d = dist(o.x, o.y, P.x, P.y); if (d < (o.r || 46) && d < bd) { bd = d; best = o; } }
  if (!best) return null; return { t: 'det', label: best.l, tap: best.tap || (() => { }), dur: best.dur, fin: best.fin, verb: 'Bewege', title: '' };
};
PLC.goInner = (q) => { const back = G.I.b; exitBuilding(); PLC.enter(q); G.I.backTo = back; msg('Hinter der losen Wand: ein zweiter, viel älterer Bunker.', 'warn'); };
PLC.objsI = () => { const p = PLC.cur(); if (!p) { if (G.scene === 'interior' && G.I && G.I.b && G.I.b.kind === 'gbunker' && G.I.b.gi === 2) return [{ key: 'p8w', k: 'loosewall', x: 20.75 * T, y: 14.5 * T, a: 0 }]; return []; }
  const st = pst(p.id); return (p.d.objs ? p.d.objs(G.I, st) : []).map((o, i) => Object.assign(o, { key: p.id + ':' + i + ':' + o.k + ':' + (o.key || '') })); };
PLC.objs = () => { if (G.scene !== 'world') return []; const out = []; for (const p of PLC.list) { if (p.d.inGB || p.d.hidden || !p.d.ent || !PLC.vis(p)) continue; out.push({ key: 'pl' + p.id, k: p.d.ent, x: p.x, y: p.y, a: p.a }); if (p.d.carpet) out.push({ key: 'plc' + p.id, k: 'carpet', x: p.cx, y: p.cy, a: p.a }); } return out; };
PLC.mapMarks = () => { const S = ms(), out = []; for (const p of PLC.list) if (!p.d.hidden && !p.d.fun && !p.d.inGB && (S.kn[p.id] || (S.pl && S.pl[p.id] && S.pl[p.id].in))) out.push({ x: p.x, y: p.y, t: '◈', l: p.n, c: '#ce93d8' }); return out; };
PLC.update = (dt) => { const p = PLC.cur(); if (p) { const st = pst(p.id); if (p.d.sync) p.d.sync(G.I, st); if (p.d.tick) p.d.tick(G.I, st, dt); }
  if (PLC.ride && (PLC.ride.t -= dt) <= 0) { const f = PLC.ride.f; PLC.ride = null; f(); } };
PLC.reset = () => { PLC.ride = null; };

// ---------- Rätsel-Funktionen ----------
const PHOTOS = [['Vier Personen am gedeckten Tisch – Vater, Mutter, Sohn, Tochter.', 4], ['Drei Personen. Der Stuhl des Vaters ist leer.', 3], ['Zwei Personen – Mutter und Tochter. Zwei Stühle leer.', 2], ['Nur noch das Mädchen. Es lächelt in die Kamera.', 1]];
PLC.photos = (st) => { if (st.solved) { UI.info('🖼 Familienfotos', '<p>Die Fotos hängen in der richtigen Reihenfolge. Der Safe ist offen.</p>'); return; } PLC.pick = []; const ord = st.ord || (st.ord = [2, 0, 3, 1]);
  UI.info('🖼 Vier Familienfotos', `<p>Auf jedem Foto fehlt eine Person mehr. Hänge sie in die richtige Reihenfolge (zuerst anklicken = ganz links):</p>${ord.map(i => `<button class="btn" style="display:block;margin:6px 0;text-align:left;width:100%" onclick="PLC.pickPhoto(${i}, this)">${PHOTOS[i][0]}</button>`).join('')}<p id="phs" class="muted"></p>`); };
PLC.pickPhoto = (i, el) => { if (PLC.pick.includes(i)) return; PLC.pick.push(i); el.disabled = true; el.textContent = PLC.pick.length + '. ' + el.textContent; if (PLC.pick.length < 4) return; const st = pst('p1');
  if (PLC.pick.join() === '0,1,2,3') { st.solved = 1; UI.close(); AUDIO.S.door(); msg('Klick. Hinter dir springt die Safetür auf.', 'good'); MYS.log('p1'); } else { document.getElementById('phs').textContent = 'Nichts passiert. Vielleicht eine andere Reihenfolge …'; setTimeout(() => PLC.photos(st), 900); } };
PLC.clock = (st) => { PLC.ch = PLC.ch || 12; PLC.cm = PLC.cm || 0; const draw = () => UI.info('🕰 Uhr ohne Zeiger', `<p>Du kannst die Zeit am Uhrwerk dahinter einstellen.</p><div class="kpd">${String(PLC.ch).padStart(2, '0')}:${String(PLC.cm).padStart(2, '0')}</div>
  <p style="text-align:center"><button class="btn" onclick="PLC.ch=PLC.ch%12+1;PLC.clockDraw()">Stunde +</button> <button class="btn" onclick="PLC.cm=(PLC.cm+15)%60;PLC.clockDraw()">Minuten +15</button> <button class="btn" onclick="PLC.clockSet()">Einstellen</button></p>`); PLC.clockDraw = draw; draw(); };
PLC.clockSet = () => { const st = pst('p3'); if (PLC.ch === 3 && PLC.cm === 15) { st.open = 1; UI.close(); AUDIO.S.door(); G.cam.shake = 3; msg('Ein tiefer Gong – die Wand hinter der Uhr gleitet auf. Eine Wendeltreppe führt nach oben!', 'good'); } else { tone(200, 180, 0.6, 0.05, 'sine'); msg('Ein dumpfes Klacken. Nichts passiert.'); } };
PLC.monitors = () => { const g = (P.cloth && P.cloth.jacket && ITEMS[P.cloth.jacket.id]) ? ITEMS[P.cloth.jacket.id].n : (P.cloth && P.cloth.shirt && ITEMS[P.cloth.shirt.id]) ? ITEMS[P.cloth.shirt.id].n : 'zerrissener Kleidung';
  const s = WORLD.safes[1] || WORLD.safes[0]; UI.info('📺 Monitore', `<p>Monitor 1: der Bunkereingang. Leer.<br>Monitor 2: ${mesc(s ? s.n : 'eine Siedlung')} – Menschen am Feuer.<br>Monitor 3: eine Kreuzung, Zombies schlurfen vorbei.<br>Monitor 4: Rauschen.<br>Monitor 5: ein Wald bei Nacht.<br><b>Monitor 6: eine Gestalt in ${mesc(g)}, die gerade auf einen Monitor starrt.</b></p><p class="muted">Du drehst dich um. Hier ist keine Kamera.</p>`); MYS.log('p5'); };
PLC.ride13 = () => { const tg = PLC.list.filter(p => !p.d.hidden && !p.d.inGB && p.id !== 'p13'); const t = R.pick(tg); exitBuilding(); tone(400, 300, 1.2, 0.05, 'sawtooth'); fade(); if (t) { P.x = t.x + Math.cos(t.a) * 120; P.y = t.y + Math.sin(t.a) * 120; ms().kn[t.id] = 1; msg(`🚆 Der Zug fährt ohne Halt durch die Dunkelheit … und setzt dich irgendwo ab. Ganz in der Nähe: „${t.n}“.`, 'warn'); } MYS.log('p13'); };
PLC.ride17 = () => { if (PLC.ride) return; msg('Die Kabine ruckt. Dann fällt sie – lange. Sehr lange …', 'warn'); G.cam.shake = 6; tone(120, 60, 5, 0.06, 'sawtooth'); PLC.ride = { t: 5, f: () => { const q = PLC.byId('p17b'); if (!q) return; exitBuilding(); PLC.enter(q); msg('Die Tür öffnet sich: eine weite Landschaft unter der Erde, beleuchtet von riesigen Lampen. Gras. Wasser. Stille.', 'good'); MYS.log('p17'); } }; };
PLC.telescope = () => { const h = hourNow(); if (h > 6 && h < 20) { msg('Tagsüber siehst du nur blauen Himmel.'); return; } const S = ms(); const o = MYS.o.m39; S.kn.light = 1;
  UI.info('🔭 Teleskop', `<p>Du richtest das Teleskop auf das falsche Sternbild „Der Wächter“. Dort, wo das Auge sein müsste, flackert eine Lichtquelle – nicht am Himmel, sondern <b>in der Welt</b>, gespiegelt in den Wolken: ${o ? `etwa ${Math.round(dist(o.x, o.y, P.x, P.y) / 100) * 10} m im ${dirName(o.x, o.y)}, über dem Wasser` : 'irgendwo über dem See'}.</p>` + (S.st.m38 ? '<p>Und du siehst es wieder: ein zweites, mondgroßes Objekt, das langsam über den Himmel zieht. Kein Mond. Kein Satellit.</p>' : '')); MYS.log('p19'); if (S.st.m38) MYS.log('m38'); };

// ---------- 3D-Modelle ----------
QM.facade = (bx, g) => { bx(90, 70, 14, '#8a7a6a', 0, 0, 0, Math.PI / 2); bx(96, 6, 18, '#5a4a3a', 0, 70, 0, Math.PI / 2); bx(4, 46, 26, '#4a2e1a', 7.5, 0, 0); bx(4, 4, 4, '#c9a227', 9.5, 24, 8); for (const z of [-30, 30]) { bx(2, 18, 16, '#223', 7.2, 36, z); bx(2.4, 2, 16, '#6a5a4a', 7.4, 35, z); } bx(2, 8, 40, '#3a3020', 8, 52, 0); };
QM.cellar = (bx, g) => { bx(40, 2, 30, '#111', 0, 0); for (let i = 0; i < 4; i++) bx(8, 2, 28, '#6a6a64', -14 + i * 8, -i * 2 + 0.5); for (const z of [-16, 16]) { bx(44, 3, 3, '#555', 0, 26, z); for (const x of [-20, 20]) bx(3, 26, 3, '#555', x, 0, z); } bx(16, 10, 2, '#7a1a1a', 0, 34, -16); };
QM.clocktower = (bx, g) => { bx(60, 200, 60, '#8a7a6a'); const r = new THREE.Mesh(new THREE.ConeGeometry(48, 60, 4), lam2('#4a3a2a')); r.position.y = 230; r.rotation.y = Math.PI / 4; g.add(r); const c = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 2, 20), lam2('#efe6c8')); c.rotation.z = Math.PI / 2; c.position.set(31, 160, 0); g.add(c); bx(4, 46, 26, '#4a2e1a', 30.5, 0, 0); };
QM.crackwall = (bx, g) => { bx(2, 60, 40, '#6a6a64', 0, 0); for (let i = 0; i < 6; i++) bx(2.6, 14, 2, '#1a1a1a', 1, 8 + i * 8, -8 + (i % 3) * 6, 0, 0, 0.4); };
QM.steeldoor = (bx, g) => { bx(16, 60, 50, '#6e6e68', -8, 0); bx(2, 44, 26, '#5a6066', 1, 0); bx(2.4, 3, 3, '#e53935', 1.4, 48, 10); bx(2.4, 8, 18, '#f9a825', 1.2, 52, 0); };
QM.cryptstairs = (bx, g) => { bx(46, 6, 40, '#6a6660'); bx(30, 1, 30, '#111', 0, 6); bx(4, 50, 4, '#5a5650', -18, 0); bx(4, 4, 20, '#5a5650', -18, 38); };
QM.ladder = (bx, g) => { for (const z of [-10, 10]) bx(3, 110, 3, '#6d4c2f', -12, 0, z, 0, -0.18); for (let i = 0; i < 9; i++) bx(3, 2, 20, '#6d4c2f', -10 + i * 2.1, 10 + i * 11, 0, 0, -0.18); bx(4, 30, 30, '#2a2a2a', -2, 100); };
QM.floodhatch = (bx, g) => { bx(36, 10, 36, '#5a6066'); bx(28, 2, 28, '#2a3a4a', 0, 10); bx(4, 30, 4, '#7a7a70', -16, 10); };
QM.nodoorhut = (bx, g) => { bx(70, 50, 56, '#6d4c2f'); const r = new THREE.Mesh(new THREE.ConeGeometry(52, 30, 4), lam2('#3a2a1a')); r.position.y = 65; r.rotation.y = Math.PI / 4; g.add(r); for (let i = 0; i < 5; i++) bx(71, 1, 57, '#5a3c22', 0, 8 + i * 9); };
QM.carpet = (bx, g) => { bx(36, 1, 24, '#7a1a1a'); bx(30, 1.2, 18, '#a0522d'); bx(6, 1.4, 6, '#c9a227'); };
QM.cave = (bx, g) => { const rk = (r, x, y, z, c) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), lam2(c)); m.position.set(x, y, z); g.add(m); }; rk(40, -10, 20, -40, '#6e6a62'); rk(40, -10, 20, 40, '#75716a'); rk(36, -20, 56, 0, '#68645c'); const h = new THREE.Mesh(new THREE.BoxGeometry(2, 40, 34), basic('#050505')); h.position.set(18, 20, 0); g.add(h); };
QM.msign = (bx, g) => { bx(3, 60, 3, '#777', 0, 0); bx(2, 22, 34, '#eceff1', 0, 44); bx(2.2, 6, 34, '#1565c0', 0, 58); bx(2.3, 8, 8, '#c62828', 0, 46); };
QM.watchtower = (bx, g) => { for (const [x, z] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) bx(5, 220, 5, '#5a4026', x * 0.8, 0, z * 0.8); bx(60, 4, 60, '#6d4c2f', 0, 200); for (const s of [-1, 1]) { bx(60, 24, 3, '#6d4c2f', 0, 204, s * 29); bx(3, 24, 60, '#6d4c2f', s * 29, 204); } const r = new THREE.Mesh(new THREE.ConeGeometry(46, 30, 4), lam2('#3a2a1a')); r.position.y = 245; r.rotation.y = Math.PI / 4; g.add(r); };
QM.minehead = (bx, g) => { for (const z of [-20, 20]) { bx(5, 190, 5, '#555', -30, 0, z, 0, 0.15); bx(5, 190, 5, '#555', 30, 0, z, 0, -0.15); } const w = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 4, 16), lam2('#333')); w.rotation.x = Math.PI / 2; w.position.y = 190; g.add(w); bx(40, 50, 40, '#6a6a64', 0, 0); bx(2, 40, 26, '#2a2a2a', 21, 0); };
QM.dome = (bx, g) => { bx(70, 50, 70, '#d8d4cc'); const d = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam2('#b0bec5')); d.position.y = 50; g.add(d); bx(10, 30, 6, '#222', 20, 80, 0, 0, 0.6); bx(2, 40, 26, '#4a2e1a', 35.5, 0); };
QM.fhut = (bx, g) => { bx(70, 46, 56, '#5a4a3a'); const r = new THREE.Mesh(new THREE.ConeGeometry(52, 34, 4), lam2('#2a2a2a')); r.position.y = 62; r.rotation.y = Math.PI / 4; g.add(r); bx(2, 36, 22, '#3a2a1a', 35.5, 0); bx(2, 12, 12, '#ffe082', 35.5, 26, 18); };
QM.loosewall = (bx, g) => { bx(4, 70, 50, '#7a7a74', 0, 0); for (let i = 0; i < 4; i++) bx(4.6, 2, 30, '#3a3a36', 0, 14 + i * 14, 0, 0.1 * i); };
QM.bookcase = (bx, g, lam, n, o, arg) => { const sh = o ? -40 : 0; bx(14, 70, 60, '#5a3c22', 0, 0, sh); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) bx(10, 12, 7, ['#8a2a2a', '#2a4a6a', '#4a6a2a', '#c9a227'][(i + j) % 4], 3, 6 + i * 16, sh - 22 + j * 9); };
QM.chair = (bx, g) => { bx(16, 2, 16, '#6d4c2f', 0, 16); for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) bx(2, 16, 2, '#5a3c22', x, 0, z); bx(2, 20, 16, '#6d4c2f', -7, 18); };
QM.photo = (bx, g) => { bx(1.5, 16, 12, '#c9a227', 0.6, 46); bx(1.7, 13, 9, '#d8d0c0', 0.8, 47.5); };
QM.safe = (bx, g, lam, n, o) => { bx(26, 34, 26, '#3a3d40'); bx(1, 28, 20, o ? '#111' : '#5a5f62', 13.4, 3); bx(1.6, 4, 4, '#c9a227', 14, 18, 4); };
QM.seat = (bx, g) => { bx(20, 14, 18, '#7a1a1a'); bx(4, 22, 18, '#5a1010', -9, 10); };
QM.screen = (bx, g) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(200, 90), basic('#e8e8e0')); s.rotation.y = -Math.PI / 2; s.position.set(1, 70, 0); g.add(s); };
QM.projector = (bx, g) => { bx(30, 30, 20, '#3a3d40'); bx(22, 14, 14, '#222', 0, 30); for (const z of [-8, 8]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 2, 12), lam2('#555')); r.rotation.x = Math.PI / 2; r.position.set(0, 52, z); g.add(r); } };
QM.bigclock = (bx, g, lam, n, o) => { if (o) { bx(14, 2, 30, '#5a3c22', 0, 0); return; } const c = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 4, 24), lam2('#efe6c8')); c.rotation.z = Math.PI / 2; c.position.set(0, 60, 0); g.add(c); bx(6, 80, 60, '#5a3c22', -4, 0); };
QM.note = (bx, g) => { bx(1.5, 12, 10, '#efe6c8', 0, 50); };
QM.maps = (bx, g) => { bx(40, 1, 30, '#d8ccb0', 0, 26); bx(14, 4, 10, '#5a3c22', 10, 27, 6); };
QM.poster = (bx, g, lam, n) => { bx(1.5, 50, 36, ['#c62828', '#1565c0', '#2e7d32', '#f9a825'][n | 0] || '#c62828', 0.7, 24); bx(1.7, 30, 26, '#efe6c8', 0.9, 34); };
QM.monitor = (bx, g) => { bx(10, 30, 50, '#2a2a2a', 0, 20); const s = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), basic('#8fd18f')); s.rotation.y = Math.PI / 2; s.position.set(5.2, 35, 0); g.add(s); };
QM.coffin = (bx, g) => { bx(30, 16, 70, '#3a2a1a'); bx(26, 3, 66, '#4a3a22', 0, 16); bx(2, 1, 20, '#c9a227', 0, 19.5); bx(14, 1, 2, '#c9a227', 0, 19.5, -4); };
QM.doll = (bx, g) => { bx(8, 10, 6, ['#f8bbd0', '#bbdefb', '#fff9c4'][Math.abs(g.id) % 3], 0, 0); bx(6, 6, 6, '#f1d1b0', 0, 10); bx(7, 3, 7, '#8d6e4a', 0, 15); };
QM.dossier2 = (bx, g) => { bx(30, 26, 20, '#5a5a50'); bx(14, 1, 18, '#efe6c8', 0, 26); bx(4, 1.2, 6, '#c62828', 4, 26.2); };
QM.bigwindow = (bx, g) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(380, 70), basic('#0a2a3a')); s.rotation.y = -Math.PI / 2; s.position.set(1, 50, 0); g.add(s); bx(3, 4, 384, '#5a6066', 1, 14); bx(3, 4, 384, '#5a6066', 1, 86); };
QM.fishsil = (bx, g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(140, 26, 2), basic('#000000', 0.7)); m.position.y = 50; g.add(m); };
QM.xmas = (bx, g) => { bx(30, 1, 20, '#efe6c8', 0, 26); bx(14, 8, 10, '#8d4a1a', 0, 27); for (const x of [-12, 12]) { bx(2, 10, 2, '#efe6c8', x, 27, 8); bx(2, 3, 2, '#ffb74d', x, 37, 8); } bx(10, 12, 10, '#2e7d32', 22, 0, -12); };
QM.elevator = (bx, g) => { bx(4, 70, 44, '#9a9a94', 0, 0); bx(4.4, 60, 18, '#c0c0b8', 0.5, 0, -10); bx(4.4, 60, 18, '#c0c0b8', 0.5, 0, 10); bx(4.6, 10, 6, '#222', 0.8, 40, 26); };
QM.roomzero = (bx, g) => { bx(30, 26, 20, '#5a3c22'); bx(14, 2, 18, '#7a1a1a', 0, 26); };
QM.cavepaint = (bx, g, lam, n) => { const c = ['#8d4a1a', '#6d4c2f', '#a0522d', '#5a3c22', '#3a2a1a', '#111'][n | 0] || '#8d4a1a'; for (let i = 0; i < 5; i++) bx(1, 4 + (i * 3) % 9, 3 + (i * 5) % 10, c, 0.6, 30 + i * 4, -14 + i * 7); };
QM.sign13 = (bx, g) => { bx(3, 60, 3, '#777', 0, 0); bx(2, 20, 30, '#1565c0', 0, 50); bx(2.2, 12, 12, '#fff', 0.2, 54); };
QM.gtrain = (bx, g) => { const m = basic('#b0bec5', 0.5); const b = new THREE.Mesh(BOXG, m); b.scale.set(520, 70, 46); b.position.y = 40; g.add(b); for (let i = 0; i < 8; i++) { const w = new THREE.Mesh(BOXG, basic('#fff59d')); w.scale.set(30, 18, 1); w.position.set(-220 + i * 62, 52, 23.5); g.add(w); } };
QM.trdoor = (bx, g) => { const d = new THREE.Mesh(BOXG, basic('#fff59d', 0.7)); d.scale.set(30, 60, 2); d.position.y = 30; g.add(d); };
QM.optable = (bx, g) => { bx(30, 26, 70, '#9aa4a8'); bx(32, 3, 72, '#cfd8dc', 0, 26); const l = new THREE.Mesh(new THREE.CylinderGeometry(16, 10, 6, 16), lam2('#eceff1')); l.position.y = 110; g.add(l); };
QM.file = (bx, g) => { bx(20, 26, 16, '#5a5a50'); bx(10, 1, 14, '#e3f2fd', 0, 26); };
QM.binocs = (bx, g) => { bx(3, 40, 3, '#333', 0, 0); for (const z of [-4, 4]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 14, 10), lam2('#222')); c.rotation.z = Math.PI / 2; c.position.set(4, 44, z); g.add(c); } };
QM.bigmap = (bx, g) => { bx(50, 26, 34, '#6d4c2f'); bx(46, 1, 30, '#d8ccb0', 0, 26); for (let i = 0; i < 4; i++) bx(30, 1.2, 1, '#c62828', -6 + i * 3, 26.3, -10 + i * 6, 0.5 * i); };
QM.exhibit = (bx, g) => { bx(30, 34, 30, '#efe6c8'); const b = new THREE.Mesh(BOXG, basic('#e0f7fa', 0.25)); b.scale.set(28, 30, 28); b.position.y = 49; g.add(b); bx(12, 10, 12, '#8d6e4a', 0, 34); };
QM.liftbtn = (bx, g) => { bx(4, 20, 12, '#555', 0, 40); bx(4.6, 5, 5, '#e53935', 0.4, 47); };
QM.pond = (bx, g) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 1, 24), basic('#3a8ab0')); d.position.y = 0.6; g.add(d); };
QM.sunlamp = (bx, g) => { bx(6, 180, 6, '#555', 0, 0); const s = new THREE.Mesh(new THREE.SphereGeometry(16, 12, 8), basic('#fff8e1')); s.position.y = 190; g.add(s); const l = new THREE.PointLight('#fff3c4', 1.4, 700); l.position.y = 180; g.add(l); };
QM.board = (bx, g) => { bx(2, 50, 120, '#1b3a2a', 0.8, 34); bx(2.2, 4, 120, '#6d4c2f', 1, 32); };
QM.cab = (bx, g, lam, n, o) => { bx(20, 70, 34, '#7a7a74'); bx(1, 64, 30, o ? '#222' : '#8a8a84', 10.5, 3); bx(1.6, 6, 6, '#333', 11, 40, 10); };
QM.telescope = (bx, g) => { for (let i = 0; i < 3; i++) bx(3, 50, 3, '#333', Math.cos(i * 2.1) * 10, 0, Math.sin(i * 2.1) * 10); const t = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 70, 12), lam2('#eceff1')); t.rotation.z = -0.9; t.position.set(14, 66, 0); g.add(t); };
QM.starchart = (bx, g) => { bx(1.5, 50, 60, '#0d1b2a', 0.6, 30); for (let i = 0; i < 7; i++) bx(1.8, 3, 3, '#fff59d', 0.8, 40 + Math.sin(i) * 14, -20 + i * 7); };
QM.folder = (bx, g) => { bx(22, 26, 16, '#5a5a50'); bx(14, 3, 12, '#1565c0', 0, 26); };
QM.mdoor = (bx, g) => { bx(4, 70, 40, '#4a2e1a', 0, 0); bx(4.6, 4, 4, '#c9a227', 0.4, 34, 14); };
QM.step = (bx, g) => { bx(30, 4, 120, '#6a6a64'); };
QM.oldphoto = (bx, g) => { bx(30, 26, 20, '#6d4c2f'); bx(10, 8, 1.5, '#c9a227', 0, 26); };
XICON.rostschluessel = (c) => { c.strokeStyle = '#8d5a2a'; c.lineWidth = 5; c.beginPath(); c.arc(20, 32, 10, 0, 7); c.stroke(); c.beginPath(); c.moveTo(30, 32); c.lineTo(56, 32); c.moveTo(48, 32); c.lineTo(48, 42); c.moveTo(54, 32); c.lineTo(54, 40); c.stroke(); };
