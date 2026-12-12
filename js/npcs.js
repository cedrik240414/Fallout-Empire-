// ===== Etappe 8c: Besondere Begegnungen – NPCs 41–60 =====
'use strict';
const NPC = SEC.mod({ name: 'npc', list: [], fx: [], bus: null, box: null });
const nst = (id) => { const S = ms(); S.np = S.np || {}; return S.np[id] || (S.np[id] = {}); };
NPC.TXT = {
  n41: ['Der wandernde Fotograf', 'Anton fotografiert verlassene Gebäude – und schenkt mir Fotos von Orten, an denen ich nie war.'],
  n42: ['Der namenlose Musiker', 'Ein alter Mann mit Geige. Jedes Mal spielt er ein anderes Stück.'],
  n43: ['Der falsche Händler', 'Gustav verkauft Konserven und Verbandszeug – und manchmal einen rostigen Schlüssel.'],
  n44: ['Der letzte Postbote', 'Willi trägt noch immer Briefe aus. Ich habe ihm geholfen, die Empfänger zu finden.'],
  n45: ['Der einsame Koch', 'Emil kocht jeden Abend Erbseneintopf. Für seltene Zutaten erzählt er Geschichten.'],
  n46: ['Der maskierte Reisende', 'Ein Fremder mit Maske, der nie spricht. Er hinterlässt kleine Gegenstände mit Symbolen.'],
  n47: ['Der alte Mechaniker', 'Horst kann angeblich alles reparieren. Sein Werkzeugkasten ist leer – mit meinem ging es.'],
  n48: ['Der Schachspieler', 'Herr Lindqvist spielt im leeren Café gegen sich selbst. Ich habe ihn geschlagen.'],
  n49: ['Die unbekannte Krankenschwester', 'Nachts am Krankenhaus: eine Schwester, die mich zu einem versteckten Raum führte.'],
  n50: ['Der falsche Soldat', 'Jürgen Falk erzählt jedes Mal eine andere Geschichte. Er weiß selbst nicht mehr, wer er ist.'],
  n51: ['Der Sammler', 'Kurt sammelt Alltagsgegenstände. Für eine komplette Sammlung gab es einen goldenen Gartenzwerg.'],
  n52: ['Der Mann mit dem Regenschirm', 'Er wartet bei Sonnenschein im Regenmantel an der Haltestelle. Dann kam ein leerer Bus.'],
  n53: ['Die alte Funkerin', 'Margot funkt seit Jahren an Karl. Ich habe herausgefunden, wer Karl war.'],
  n54: ['Der kleine Gärtner', 'Paul pflegt Blumen in den Ruinen. Sein Mondsamen wächst nur an einem einzigen Ort.'],
  n55: ['Der reisende Puppenspieler', 'Seine Puppen spielen Szenen aus der Vergangenheit von Ratingen.'],
  n56: ['Der namenlose Boxer', 'Im Hinterhof trainiert ein Boxer. Ich bin gegen ihn angetreten.'],
  n57: ['Der letzte Lehrer', 'Herr Brandt unterrichtet Überlebende – und gibt mir Rätsel auf.'],
  n58: ['Der Mann mit den vielen Schlüsseln', 'Dutzende Schlüssel – nur einer passt zur Tür neben ihm.'],
  n59: ['Der Nachtwächter', 'Ich bin dem Nachtwächter auf seiner Runde gefolgt und habe einen geheimen Wartungsweg entdeckt.'],
  n60: ['Der Mann, der sich erinnert', 'Ede vergisst nichts – weder Hilfe noch Diebstahl.'],
};
const LK = (skin, shirt, pants, hair, extra) => Object.assign({ skin, shirt, pants, hair }, extra || {});
const say = (n, html) => UI.info(`🗨 ${n.name}`, html);
const btn = (id, a, t) => `<button class="btn" style="margin:4px 4px 0 0" onclick="NPC.act('${id}','${a}')">${t}</button>`;
const giveIt = (id, q) => { const it = mkItem(id, q || 1); if (!invAdd(it)) { const g = { x: P.x, y: P.y, a: 0, item: it }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); } };
const sq = (x, y, r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
const MELO = [['„Abschied vom Anger“', [392, 440, 494, 523, 494, 440, 392, 330]], ['„Der letzte Walzer in Lintorf“', [523, 659, 784, 659, 523, 587, 659, 523]], ['„Regen über Hösel“', [330, 294, 262, 294, 330, 330, 330, 0]], ['„Kalkumer Nocturne“', [262, 330, 392, 523, 392, 330, 262, 196]], ['„Lied ohne Namen“', [440, 523, 587, 523, 440, 392, 440, 349]]];
const CHESS = [['Weiß: König g1, Dame d1, Turm f1 · Schwarz: König g8, Bauern f7, g7, h7', ['Dd8#', 'Tf8+', 'Dh5'], 0], ['Weiß: Turm b7, Turm a1, König c1 · Schwarz: König h8', ['Tb8+', 'Ta8#', 'Th1+'], 1], ['Weiß: König f6, Dame g1 · Schwarz: König h8', ['Dg8+', 'Dh2+', 'Dg7#'], 2]];
const RIDD = [['Je mehr du davon nimmst, desto mehr lässt du zurück. Was ist es?', ['Schritte', 'Münzen', 'Zeit'], 0], ['Was hat Zähne, kann aber nicht beißen?', ['Ein Zombie ohne Kiefer', 'Ein Kamm', 'Eine Säge'], 1], ['Ich habe Städte, aber keine Häuser; Flüsse, aber kein Wasser. Was bin ich?', ['Eine Karte', 'Ein Traum', 'Ein Bunker'], 0], ['Was wird nasser, je mehr es trocknet?', ['Ein Schwamm', 'Ein Handtuch', 'Regen'], 1], ['Welche Zahl folgt? 2 – 3 – 5 – 7 – 11 – ?', ['12', '13', '15'], 1]];
const STORIES = ['Vor dem Ende war ich Koch im Hotel Angertal. Unter dem Hotel gab es ein Kino, nur für den Direktor. Ich habe ihm dort Popcorn gebracht – er sah sich immer denselben Film an.', 'Meine Frau hat Eintopf gehasst. Ich koche ihn trotzdem jeden Abend. Damit sie mich findet, wenn sie den Geruch erkennt.', 'Am letzten Tag kamen Soldaten ins Restaurant und kauften alle Konserven. Alle. Sie wussten es vorher.', 'Manchmal kocht nachts jemand in meiner Küche. Morgens ist der Topf leer und sauber. Ich habe aufgehört, nachzusehen.'];
const PUPPET = ['Die Puppen spielen den Bau der Textilfabrik Cromford – der Puppenspieler summt dazu.', 'Ein Ritter verteidigt eine Wasserburg gegen Belagerer. Am Ende öffnet er das Tor freiwillig.', 'Eine Familie flieht im Krieg in einen Bunker. Als sie herauskommen, ist alles anders.', 'Ein Zug fährt durch die Nacht, alle Fenster erleuchtet, niemand steigt aus.', 'Eine Puppe, die aussieht wie du, steht allein auf einer leeren Straße. Der Vorhang fällt.'];
const SOLD = [['Fallschirmjäger', 'Oberfeldwebel', 'in Afghanistan'], ['Panzergrenadier', 'Hauptmann', 'in Munster'], ['Marineflieger', 'Gefreiter', 'auf einer Fregatte'], ['Sanitäter', 'Stabsarzt', 'im Kosovo'], ['Pionier', 'Leutnant', 'beim Hochwasser an der Ahr']];

NPC.DEF = [
  { id: 'n41', name: 'Anton (Fotograf)', look: LK('#e0b48c', '#5a4a3a', '#3a3a3a', '#7a5a3a', { cap: true, capC: '#3a3a3a', backpack: '#4a3a22' }), at: (r) => MYS.nearB(r, ['house', 'apartment'], 2500, 50), wander: 260,
    talk(n, st) { if (st.d === G.day) return say(n, '<p>„Heute habe ich nichts Neues. Licht ist schlecht. Komm morgen wieder.“</p>'); st.d = G.day; const p = PLC.reveal('Antons Foto') || SEC.reveal('Antons Foto');
      say(n, `<p>„Ah, ein lebendes Motiv! Hier – das hab ich neulich geschossen. Kennst du den Ort?“</p>${p ? `<div class="paper">📷 Ein Foto: <b>${mesc(p.n || p.name)}</b></div>` : '<p>Er zeigt dir Fotos von Orten, die du alle schon kennst.</p>'}`); MYS.log('n41'); } },
  { id: 'n42', name: 'Der alte Musiker', look: LK('#e8c0a0', '#2a2a2a', '#2a2a2a', '#d8d8d8', { cap: true, capC: '#1a1a1a' }), at: (r) => MYS.nearB(r, ['church', 'bank', 'museum', 'shop', 'apartment'], 2500, 60),
    talk(n, st) { const m = MELO[(G.day + (st.c = (st.c || 0) + 1)) % MELO.length]; m[1].forEach((f, i) => f && setTimeout(() => tone(f, f * 1.003, 0.32, 0.05, 'triangle'), i * 330)); P.stam = 100; say(n, `<p>Er hebt die Geige und spielt ${m[0]}. Ein anderes Stück als beim letzten Mal.</p><p class="muted">Du fühlst dich erholt (Ausdauer voll).</p>`); MYS.log('n42'); } },
  { id: 'n43', name: 'Gustav (Händler)', look: LK('#c99a74', '#6a5a2a', '#3a3020', '#2a1a0a', { backpack: '#6a4a22' }), at: (r) => MYS.nearB(r, ['kiosk', 'gas', 'shop', 'supermarket'], 2000, 50),
    talk(n) { const key = G.day % 2 === 1 && !invCount('rostschluessel'); const list = [['wasser', 8], ['suppe', 12], ['verband', 18], ['batterie', 14], ['klebeband', 22], ['kamera', 160]].concat(key ? [['rostschluessel', 180]] : []);
      G.shopKind = { n: 'Gustavs Ramschladen' + (key ? ' – da liegt ein rostiger Schlüssel zwischen den Dosen' : ''), tabs: ['ausruestung'], disc: 1, sell: 0.9, list }; UI.shopTab = 'ausruestung'; UI.open('shop'); if (key) MYS.log('n43'); } },
  { id: 'n44', name: 'Willi (Postbote)', look: LK('#e0b48c', '#f9a825', '#1e3a5a', '#8a8a8a', { cap: true, capC: '#1e3a5a', backpack: '#f9a825' }), at: (r) => MYS.nearB(r, ['house'], 2500, 50), route: 380,
    talk(n, st) { const del = st.del || {}; const k = Object.keys(del).length;
      if (!st.got) { st.got = 1; giveIt('briefe', 3); return say(n, '<p>„Drei Briefe, seit Jahren unzustellbar. An Emil den Koch, an Margot die Funkerin und an Herrn Brandt den Lehrer. Hilfst du mir? Ich hab so kaputte Knie.“</p><p class="muted">Du erhältst 3 Briefe.</p>'); }
      if (k >= 3 && !st.paid) { st.paid = 1; P.caps += 150; MYS.log('n44'); return say(n, '<p>„Alle zugestellt? Nach all den Jahren …“ Er wischt sich über die Augen. „Hier, mein letzter Lohn. Ich brauch ihn nicht mehr.“</p><p class="muted">+150 D-Mark</p>'); }
      say(n, `<p>„${k ? `Schon ${k} von 3 zugestellt!` : 'Die Briefe! Emil, Margot und Herr Brandt.'} Danke dir.“</p>`); } },
  { id: 'n45', name: 'Emil (Koch)', look: LK('#e8c0a0', '#eceff1', '#3a3a3a', '#5a3a1a'), at: (r) => MYS.nearB(r, ['house', 'apartment'], 2500, 70), fire: true,
    talk(n, st) { const h = hourNow(); const ing = ['fisch', 'rohfleisch', 'ei', 'apfel', 'kartoffel'].filter(i => invCount(i)); const s = st.s || 0;
      say(n, `<p>„${h >= 17 && h < 23 ? 'Riechst du das? Erbseneintopf. Wie jeden Abend.' : 'Heute Abend gibt es wieder Erbseneintopf. Wie jeden Abend.'}“</p>${s < STORIES.length && ing.length ? btn('n45', 'give', `Seltene Zutat geben (${ITEMS[ing[0]].n})`) : s >= STORIES.length ? '<p class="muted">Er hat dir alle seine Geschichten erzählt.</p>' : '<p class="muted">Für seltene Zutaten (Fisch, rohes Fleisch, Ei, Apfel, Kartoffel) erzählt er eine Geschichte.</p>'}${invCount('briefe') && !(nst('n44').del || {}).n45 ? btn('n45', 'brief', 'Brief von Willi übergeben') : ''}`); },
    act(n, st, a) { if (a === 'brief') return deliver('n45', n, '„Ein Brief … von meiner Frau? Datiert vor dem Ende.“ Er liest ihn wieder und wieder.');
      const id = ['fisch', 'rohfleisch', 'ei', 'apfel', 'kartoffel'].find(i => invCount(i)); if (!id) return; invTake(id, 1); const s = st.s = (st.s || 0) + 1; giveIt('eintopf', 2); say(n, `<p>„Oh, ${ITEMS[id].n}! Danke. Setz dich, ich erzähl dir was:“</p><div class="paper">${STORIES[s - 1]}</div><p class="muted">Er gibt dir 2× Erbseneintopf.</p>`); MYS.log('n45'); } },
  { id: 'n46', name: 'Der Maskierte', look: LK('#2a2a2a', '#1a1a1a', '#1a1a1a', '#1a1a1a', { cap: true, capC: '#1a1a1a', backpack: '#2a2a2a' }), at: (r) => MYS.nearB(r, ['house', 'industrial', 'apartment'], 2500, 50), multi: 5, silent: true,
    vis(n, st) { return st.d !== G.day; }, talk(n) { say(n, '<p>Er sagt nichts. Hinter der Maske: nur Dunkelheit. Er deutet auf den Boden.</p>'); } },
  { id: 'n47', name: 'Horst (Mechaniker)', look: LK('#c99a74', '#2a3a5a', '#2a3a5a', '#8a8a8a', { cap: true, capC: '#c62828' }), at: (r) => MYS.nearB(r, ['garage', 'gas'], 2000, 50),
    talk(n) { say(n, `<p>„Ich repariere ALLES. Autos, Boote, Herzen.“ Er öffnet seinen Werkzeugkasten – leer. „…Hast du zufällig Werkzeug?“</p>${invCount('werkzeug') ? btn('n47', 'fix', 'Werkzeugkasten geben – alle eigenen Autos in der Nähe reparieren') : '<p class="muted">Du brauchst einen Werkzeugkasten.</p>'}`); },
    act(n, st, a) { if (a !== 'fix' || !invCount('werkzeug')) return; invTake('werkzeug', 1); let k = 0; for (const c of WORLD.cars) if (c.own && !c.wreck && dist2(c.x, c.y, n.x, n.y) < 900 * 900) { c.hp = 100; if (c.tires) c.tires = c.tires.map(() => 1); k++; } AUDIO.S.pickup(); say(n, `<p>Er pfeift, klopft, flucht. ${k ? `${k} Auto${k > 1 ? 's' : ''} wie neu!` : 'Kein eigenes Auto in der Nähe – er repariert stattdessen eine alte Uhr und schenkt sie dir.'}</p>`); if (!k) giveIt('uhr'); MYS.log('n47'); } },
  { id: 'n48', name: 'Herr Lindqvist (Schach)', look: LK('#f0c8a0', '#4a3a5a', '#2a2a2a', '#c8c8c8'), at: (r) => MYS.nearB(r, ['bakery', 'fastfood', 'kiosk'], 2000, 50), table: true,
    talk(n, st) { if (st.won) return say(n, '<p>„Revanche? Später. Ich muss erst verstehen, wie du das gemacht hast.“</p>'); if (st.lost === G.day) return say(n, '<p>„Morgen wieder. Ich spiele heute lieber gegen mich selbst – da gewinne ich wenigstens.“</p>');
      const c = CHESS[(st.p || 0) % CHESS.length]; say(n, `<p>„Eine Partie? Ich gebe dir eine Stellung. Matt in einem Zug.“</p><div class="paper">${c[0]}</div>${c[1].map((m, i) => btn('n48', 'm' + i, m)).join('')}`); },
    act(n, st, a) { const c = CHESS[(st.p || 0) % CHESS.length]; if (+a.slice(1) === c[2]) { st.won = 1; giveIt('schachfigur'); say(n, '<p>„Matt. Ha! Niemand hat mich in zwanzig Jahren geschlagen.“ Er reicht dir eine geschnitzte Figur.</p><p class="muted">Du erhältst: Geschnitzte Schachfigur.</p>'); MYS.log('n48'); } else { st.lost = G.day; st.p = (st.p || 0) + 1; say(n, '<p>„Nein, nein. Das ist kein Matt. Morgen wieder!“</p>'); } } },
  { id: 'n49', name: 'Schwester Agathe', look: LK('#f0c8a0', '#eceff1', '#eceff1', '#3a2a1a', { cap: true, capC: '#eceff1' }), at: (r) => MYS.nearB(r, ['hospital'], 500, 60) || MYS.nearB(r, ['pharmacy'], 2000, 60),
    vis(n, st) { const h = hourNow(); return (h >= 19 || h < 5) && !ms().st.n49; },
    talk(n, st) { if (n.lead) return; const p = PLC.byId('p14'); if (!p) { MYS.log('n49'); return say(n, '<p>„Sie sollten nicht hier sein.“ Dann ist sie verschwunden.</p>'); } n.lead = { x: p.x + Math.cos(p.a) * 70, y: p.y + Math.sin(p.a) * 70 }; say(n, '<p>„Folgen Sie mir. Leise.“ Sie dreht sich um und geht.</p>'); } },
  { id: 'n50', name: 'Jürgen Falk', look: LK('#c99a74', '#556b2f', '#4b5320', '#2a1a0a', { vest: '#3a3f22', helmet: true }), w: 'g36', at: (r) => MYS.nearB(r, ['house', 'police', 'fire'], 2500, 60), wander: 120,
    talk(n, st) { st.m = (st.m || 0) + 1; const s = SOLD[(st.m * 3 + G.day) % SOLD.length];
      say(n, `<p>„Stillgestanden! Jürgen Falk, ${s[1]}, ${s[0]}. Ich war ${s[2]} – hab da Sachen gesehen, das glaubst du nicht.“</p>${st.m >= 3 && !st.c ? btn('n50', 'lie', '„Letztes Mal warst du noch was ganz anderes!“') : st.c ? '<p class="muted">Er nickt dir still zu.</p>' : ''}`); },
    act(n, st) { if (st.c) return; st.c = 1; giveIt('bwweste'); say(n, '<p>Er wird ganz still. „…Ich weiß es nicht. Ich weiß nicht, wer ich war. Sie haben mich im Krankenhaus … operiert. Danach war alles weg.“ Er drückt dir seine Weste in die Hand. „Nimm. Ich bin kein Soldat.“</p>'); MYS.log('n50'); } },
  { id: 'n51', name: 'Kurt (Sammler)', look: LK('#e0b48c', '#7a5a2a', '#3a3a3a', '#5a5a5a', { backpack: '#5a3a22' }), at: (r) => MYS.nearB(r, ['house', 'apartment'], 2500, 50),
    talk(n, st) { const W = ['uhr', 'handy', 'zigaretten', 'schmuck', 'batterie']; const h = st.h = st.h || {}; if (st.done) return say(n, '<p>„Meine Sammlung ist komplett. Danke dir, Freund.“</p>');
      say(n, `<p>„Ich sammle die kleinen Dinge des alten Lebens. Eins von jedem:“</p><div class="paper">${W.map(i => `${h[i] ? '✔' : '☐'} ${ITEMS[i].n}`).join('<br>')}</div>${W.some(i => !h[i] && invCount(i)) ? btn('n51', 'give', 'Passendes abgeben') : ''}`); },
    act(n, st) { const W = ['uhr', 'handy', 'zigaretten', 'schmuck', 'batterie']; const h = st.h = st.h || {}; for (const i of W) if (!h[i] && invCount(i)) { invTake(i, 1); h[i] = 1; } if (W.every(i => h[i])) { st.done = 1; giveIt('goldzwerg'); say(n, '<p>„Komplett! Wunderbar!“ Er überreicht dir feierlich einen goldenen Gartenzwerg. „Das ungewöhnlichste Stück meiner Sammlung. Pass gut auf ihn auf.“</p>'); MYS.log('n51'); } else NPC.talkId('n51'); } },
  { id: 'n52', name: 'Mann mit Regenschirm', look: LK('#e0b48c', '#3a3a5a', '#2a2a2a', '#4a4a4a', { jacket: '#d8b020', cap: true, capC: '#2a2a2a' }), at: (r) => MYS.side(r, 2500),
    vis(n, st) { return st.d !== G.day; }, talk(n) { say(n, '<p>„Der Bus kommt gleich. Er kommt immer, wenn man nur lange genug wartet.“ Er spannt seinen Schirm auf – bei strahlendem Sonnenschein.</p>'); } },
  { id: 'n53', name: 'Margot (Funkerin)', look: LK('#f0c8a0', '#6a3a5a', '#3a3a3a', '#d8d8d8'), at: (r) => MYS.nearB(r, ['house'], 2500, 50), radio: true,
    talk(n, st) { const b = invCount('briefe') && !(nst('n44').del || {}).n53;
      if (st.done) return say(n, '<p>Sie funkt nicht mehr. „Karl hätte gewollt, dass ich weitermache. Mit dem Leben, meine ich.“</p>');
      if (nst('n53').karl) return say(n, `<p>„Karl, bitte kommen …“</p>${btn('n53', 'karl', '„Ich weiß, wer Karl war.“')}${b ? btn('n53', 'brief', 'Brief von Willi übergeben') : ''}`);
      st.ask = 1; say(n, `<p>„Karl, bitte kommen. Hier ist Margot. Karl, bitte kommen …“ Sie sieht dich an. „Er antwortet nie. Seit Jahren. Er war Funker auf dem alten Mast im Wald.“</p><p class="muted">Vielleicht findest du dort etwas über Karl (Karte: ✉).</p>${b ? btn('n53', 'brief', 'Brief von Willi übergeben') : ''}`); },
    act(n, st, a) { if (a === 'brief') return deliver('n53', n, '„Von Karl? Nein … vom Amt. Eine Rechnung von damals.“ Sie lacht zum ersten Mal seit Jahren.'); if (a === 'karl' && !st.done) { st.done = 1; giveIt('kofferradio'); say(n, '<p>Du erzählst ihr von der Gedenktafel am Mast: Karl hat bis zuletzt Notrufe weitergeleitet.</p><p>„Dann hat er mich gehört“, flüstert sie. „Die ganze Zeit.“ Sie schaltet das Funkgerät aus und gibt dir ihr altes Radio.</p>'); MYS.log('n53'); } } },
  { id: 'n54', name: 'Paul (Gärtner)', look: LK('#f0c8a0', '#4a7a3a', '#5a4a2a', '#c8a060', { cap: true, capC: '#4a7a3a' }), at: (r) => MYS.nearB(r, ['house', 'apartment'], 2500, 60), flowers: true, small: true,
    talk(n, st) { if (!st.g) { st.g = 1; giveIt('mondsamen'); return say(n, '<p>„Psst. Die hier wachsen sogar zwischen Trümmern.“ Er drückt dir einen silbrigen Samen in die Hand. „Ein Mondsamen. Wächst nur an einem Ort – beim alten Brunnen im Wald. Ich hab ihn dir auf der Karte markiert.“</p>'); }
      say(n, `<p>„${ms().st.moon ? 'Du hast ihn wachsen lassen! Er leuchtet nachts, oder?' : 'Hast du den Samen schon gepflanzt? Beim Brunnen (Karte: ✿).'}“</p>`); } },
  { id: 'n55', name: 'Der Puppenspieler', look: LK('#e0b48c', '#8a2a5a', '#2a2a2a', '#3a2a1a', { cap: true, capC: '#8a2a5a' }), at: (r) => MYS.nearB(r, ['house', 'apartment', 'shop'], 2200, 70), multi: 4, cart: true,
    talk(n, st) { const i = (st.s = (st.s || 0) + 1) - 1; say(n, `<p>„Willkommen, willkommen! Die Vorstellung beginnt!“</p><div class="paper">🎭 ${PUPPET[i % PUPPET.length]}</div>`); MYS.log('n55'); } },
  { id: 'n56', name: 'Der Boxer', look: LK('#8a5a3a', '#c62828', '#1a1a1a', '#0a0a0a'), at: (r) => MYS.nearB(r, ['apartment', 'industrial'], 2500, 40), punch: true,
    talk(n, st) { say(n, `<p>Er schlägt auf einen Sandsack ein. „Lust auf drei Runden? Nur Reaktion – wer zuerst trifft, gewinnt die Runde.“</p>${btn('n56', 'go', 'Antreten')}${st.w ? `<p class="muted">Siege bisher: ${st.w}</p>` : ''}`); },
    act(n) { NPC.box = { r: 0, w: 0, l: 0 }; NPC.boxRound(); } },
  { id: 'n57', name: 'Herr Brandt (Lehrer)', look: LK('#f0c8a0', '#5a4a3a', '#3a3a3a', '#8a8a8a', { cap: false }), at: (r) => MYS.nearB(r, ['school'], 600, 60) || MYS.nearB(r, ['house'], 2500, 60),
    talk(n, st) { const b = invCount('briefe') && !(nst('n44').del || {}).n57; const q = st.q || 0; if (q >= RIDD.length) return say(n, `<p>„Du hast alle meine Rätsel gelöst. Setz dich doch zu den anderen in die Klasse.“</p>${b ? btn('n57', 'brief', 'Brief von Willi übergeben') : ''}`);
      const r = RIDD[q]; say(n, `<p>„Ah, ein neuer Schüler! Rätsel Nummer ${q + 1}:“</p><div class="paper">${r[0]}</div>${r[1].map((t, i) => btn('n57', 'a' + i, t)).join('')}${b ? '<br>' + btn('n57', 'brief', 'Brief von Willi übergeben') : ''}`); },
    act(n, st, a) { if (a === 'brief') return deliver('n57', n, '„Mein Zeugnis vom Lehramt! Das hatte ich nie abgeholt.“'); const r = RIDD[st.q || 0]; if (!r) return; if (+a.slice(1) === r[2]) { st.q = (st.q || 0) + 1; P.caps += 25; say(n, `<p>„Richtig! Eine Eins.“ (+25 D-Mark)</p>${btn('n57', 'next', 'Nächstes Rätsel')}`); if (st.q >= 3) MYS.log('n57'); } else say(n, '<p>„Leider falsch. Denk noch mal drüber nach.“</p>'); } },
  { id: 'n58', name: 'Der Schlüsselmann', look: LK('#e0b48c', '#3a4a3a', '#3a3020', '#5a4a3a', { backpack: '#3a3020' }), at: (r) => MYS.nearB(r, ['house', 'garage'], 2500, 60), door: true,
    talk(n, st) { if (st.open) return say(n, '<p>„Na, die Tür ist offen. Was noch?“ Er klimpert mit dem Schlüsselbund.</p>'); say(n, `<p>„Dutzende Schlüssel. Einer davon passt zur Tür da drüben. Welchen probierst du?“</p>${Array.from({ length: 12 }, (_, i) => btn('n58', 'k' + i, '🔑' + (i + 1))).join('')}`); },
    act(n, st, a) { if (+a.slice(1) === n.key) { st.open = 1; dropItems(n.dx, n.dy, 'stash', 3, 20); AUDIO.S.door(); say(n, '<p>Klick! Die Tür springt auf. Dahinter: ein vergessener Vorratsraum.</p>'); MYS.log('n58'); } else { AUDIO.S.empty(); say(n, `<p>„Der nicht.“ (Schlüssel ${+a.slice(1) + 1} passt nicht.)</p>${Array.from({ length: 12 }, (_, i) => btn('n58', 'k' + i, '🔑' + (i + 1))).join('')}`); } } },
  { id: 'n59', name: 'Der Nachtwächter', look: LK('#c99a74', '#1e2a3a', '#1e2a3a', '#3a3a3a', { cap: true, capC: '#1e2a3a' }), at: (r) => MYS.nearB(r, ['industrial', 'office', 'apartment'], 2500, 80), patrol: 420,
    vis() { const h = hourNow(); return h >= 20 || h < 5; }, talk(n) { say(n, '<p>„Ich drehe meine Runde. Jede Nacht dieselbe. Wer mir folgt, sieht Dinge, die andere nicht sehen.“</p>'); } },
  { id: 'n60', name: 'Ede', look: LK('#c99a74', '#5a5a4a', '#3a3a3a', '#6a5a4a', { backpack: '#5a4a2a' }), at: (r) => MYS.nearB(r, ['house', 'apartment'], 2500, 60),
    talk(n, st) { const m = ms().st.mem || 0; const food = P.inv.find(i => i && ITEMS[i.id].cat === 'food');
      if (m === 1) { const gift = st.gd !== G.day; if (gift) { st.gd = G.day; const it = rollLoot('stash', R, 1)[0]; if (it && !invAdd(it)) dropAt(it); } return say(n, `<p>„Du! Du hast mir damals was zu essen gegeben. Das vergesse ich nie.“${gift ? ' Er steckt dir etwas zu.' : ''}</p>`); }
      if (m === 2) return say(n, '<p>„Du. Dich kenne ich. Du hast mir meinen Beutel geklaut.“ Er dreht dir den Rücken zu. „Verschwinde.“</p>');
      say(n, `<p>„Hast du … hast du was zu essen? Ich hab seit Tagen nichts.“</p>${food ? btn('n60', 'feed', `${ITEMS[food.id].n} geben`) : ''}${btn('n60', 'steal', 'Seinen Beutel nehmen')}`); },
    act(n, st, a) { const S = ms().st; if (S.mem) return; if (a === 'feed') { const food = P.inv.find(i => i && ITEMS[i.id].cat === 'food'); if (!food) return; invTake(food.id, 1); S.mem = 1; say(n, '<p>Er isst gierig. „Danke. Ich heiße Ede. Und Ede vergisst nie was.“</p>'); }
      else { S.mem = 2; P.caps += 60; giveIt('zigaretten'); say(n, '<p>Du reißt ihm den Beutel weg: 60 D-Mark und Zigaretten. Er starrt dich an. „Das merk ich mir.“</p>'); } MYS.log('n60'); } },
];
function deliver(id, n, txt) { if (!invCount('briefe')) return; invTake('briefe', 1); const w = nst('n44'); (w.del = w.del || {})[id] = 1; say(n, `<p>${txt}</p><p class="muted">Brief zugestellt (${Object.keys(w.del).length}/3). Willi wird sich freuen.</p>`); }
NPC.byId = (id) => NPC.list.find(n => n.id === id) || null;
NPC.gen = (seed) => {
  const rng = RNG(((seed || 1) ^ 0x4e9c1) >>> 0); NPC.list = [];
  for (const d of NPC.DEF) { const s = d.at(rng); if (!s) continue; const n = { id: d.id, d, name: d.name, x: s.x, y: s.y, a: s.a + Math.PI, hx: s.x, hy: s.y, w: d.w || null, look: d.look, role: 'mys', ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0, qlbl: '✦ ' + d.name, t: 0 };
    if (d.multi) { n.spots = [[s.x, s.y]]; for (let i = 1; i < d.multi; i++) { const q = d.at(rng); if (q) n.spots.push([q.x, q.y]); } }
    if (d.route) n.wp = sq(s.x, s.y, d.route).filter(([x, y]) => !inWater(x, y)); if (d.patrol) n.wp = sq(s.x, s.y, d.patrol); if (n.wp) n.wi = 0;
    if (d.door) { n.key = rng.int(0, 11); n.dx = s.x + Math.cos(s.a) * 70 - Math.sin(s.a) * 40; n.dy = s.y + Math.sin(s.a) * 70 + Math.cos(s.a) * 40; }
    NPC.list.push(n); }
  NPC.karl = MYS.land(rng, (x, y) => inForest(x, y), 1500); NPC.moon = MYS.land(rng, (x, y) => inForest(x, y), 1500);
};
const npcVis = (n) => { const st = nst(n.id); if (n.d.vis && !n.d.vis(n, st)) return false; return true; };
NPC.walkers = () => G.scene === 'world' ? NPC.list.filter(n => npcVis(n) && Math.abs(n.x - P.x) < 3000 && Math.abs(n.y - P.y) < 3000) : [];
NPC.talkId = (id) => { const n = NPC.byId(id); if (n) n.d.talk(n, nst(id)); };
NPC.act = (id, a) => { const n = NPC.byId(id); if (!n) return; if (a === 'next') return NPC.talkId(id); if (n.d.act) n.d.act(n, nst(id), a); };
NPC.interact = () => {
  if (G.scene !== 'world' || P.car) return null;
  for (const n of NPC.list) { if (!npcVis(n) || dist2(n.x, n.y, P.x, P.y) > 70 * 70) continue; return { t: 'det', label: n.d.silent ? `${n.name} – er sieht dich nur an` : `[E] Mit ${n.name} sprechen`, tap: () => { n.a = Math.atan2(P.y - n.y, P.x - n.x); n.d.talk(n, nst(n.id)); } }; }
  const S = ms().st;
  if (NPC.karl && nst('n53').ask && dist2(NPC.karl.x, NPC.karl.y, P.x, P.y) < 55 * 55) return { t: 'det', label: '[E] Gedenktafel am alten Funkmast lesen', tap: () => { nst('n53').karl = 1; UI.info('🪦 Gedenktafel', '<div class="paper">KARL BRENNER<br>Funker des Katastrophenschutzes.<br>Er leitete die Notrufe weiter, bis der Strom ausfiel.<br><i>„Margot, ich höre dich.“</i></div>'); } };
  if (NPC.moon && nst('n54').g && dist2(NPC.moon.x, NPC.moon.y, P.x, P.y) < 60 * 60) { if (S.moon) return null; if (S.moonD !== undefined) return G.day > S.moonD ? { t: 'det', label: '[E] Die Mondblume ernten', tap: () => { S.moon = 1; giveIt('mondblume'); msg('🌙 Die Mondblume leuchtet silbern in deiner Hand.', 'good'); MYS.log('n54'); } } : { t: 'locked', label: 'Der Mondsamen keimt. Komm morgen wieder.' };
    return invCount('mondsamen') ? { t: 'det', label: '[E halten] Den Mondsamen am alten Brunnen pflanzen', dur: 2.5, verb: 'Pflanze', title: 'den Samen', tap: () => { }, fin: () => { invTake('mondsamen', 1); S.moonD = G.day; msg('Du pflanzt den Samen. Morgen sollte etwas wachsen.', 'good'); } } : { t: 'locked', label: 'Ein alter Brunnen im Wald. Hier soll der Mondsamen wachsen.' }; }
  for (const n of NPC.list) if (n.id === 'n58' && !nst('n58').open && dist2(n.dx, n.dy, P.x, P.y) < 50 * 50) return { t: 'locked', label: '🔒 Eine verschlossene Tür. Der Mann mit den Schlüsseln steht gleich daneben …' };
  if (S.n59 && NPC.tun) for (let i = 0; i < 2; i++) { const h = NPC.tun[i], o = NPC.tun[1 - i]; if (dist2(h.x, h.y, P.x, P.y) < 50 * 50) return { t: 'det', label: '[E] Wartungsweg benutzen', tap: () => { P.x = o.x + 40; P.y = o.y; fade(); msg('Du kriechst durch den engen Wartungsgang …'); } }; }
  return null;
};
NPC.update = (dt) => {
  if (G.scene !== 'world' || G.mode !== 'play') return; const h = hourNow();
  for (const n of NPC.list) { if (Math.abs(n.x - P.x) > 3500 || Math.abs(n.y - P.y) > 3500) continue; const st = nst(n.id); const d = n.d; n.mv = false; n.kick = Math.max(0, n.kick - dt * 6);
    let tx = null, ty = null, sp = 55;
    if (n.spots) { const s = n.spots[(G.day * 3 + (d.cart ? 1 : 0)) % n.spots.length]; if (dist2(n.x, n.y, s[0], s[1]) > 400 * 400) { n.x = s[0]; n.y = s[1]; } }
    if (d.wander) { n.t -= dt; if (n.t <= 0) { n.t = R.range(5, 12); n.tx = n.hx + R.range(-d.wander, d.wander); n.ty = n.hy + R.range(-d.wander, d.wander); if (inWater(n.tx, n.ty)) { n.tx = n.hx; n.ty = n.hy; } } tx = n.tx; ty = n.ty; }
    if (n.wp && npcVis(n)) { const w = n.wp[n.wi]; tx = w[0]; ty = w[1]; sp = d.patrol ? 70 : 60; if (dist2(n.x, n.y, w[0], w[1]) < 20 * 20) { if (d.patrol) { const fol = dist2(n.x, n.y, P.x, P.y) < 230 * 230; n.fol = fol ? (n.fol || 0) + 1 : 0; if (n.fol >= 5 && !ms().st.n59) { ms().st.n59 = 1; NPC.tunnel(n); MYS.log('n59', 'Er öffnet eine unscheinbare Luke – ein Wartungsweg (Karte: ⇄).'); } } n.wi = (n.wi + 1) % n.wp.length; } }
    if (n.lead) { tx = n.lead.x; ty = n.lead.y; sp = 80; if (dist2(n.x, n.y, tx, ty) < 30 * 30) { if (dist2(n.x, n.y, P.x, P.y) < 260 * 260) { ms().st.n49 = 1; PLC.know('p14'); msg('Die Schwester zeigt auf eine Stahltür. „Hier. Er wartet nicht mehr.“ Als du dich umdrehst, ist sie fort. Die Tür ist offen.', 'warn'); MYS.log('n49'); } n.lead = null; } else if (dist2(n.x, n.y, P.x, P.y) > 500 * 500) sp = 0; }
    if (d.id === 'n46' && st.d !== G.day && dist2(n.x, n.y, P.x, P.y) < 130 * 130) { st.d = G.day; const g = { x: n.x, y: n.y, a: 0, item: mkItem('symbol') }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); msg('Der Maskierte legt etwas auf den Boden – und ist im nächsten Moment verschwunden.', 'warn'); }
    if (d.id === 'n52' && st.d !== G.day) { if (dist2(n.x, n.y, P.x, P.y) < 170 * 170) { st.w = (st.w || 0) + dt; if (st.w > 20 && !NPC.bus) { NPC.bus = { n, t: 0 }; tone(180, 160, 1.5, 0.05, 'sawtooth'); } } else st.w = 0; }
    if (tx !== null && sp > 0) { const dx = tx - n.x, dy = ty - n.y, l = Math.hypot(dx, dy); if (l > 8) { const v = Math.min(l, sp * dt); n.x += dx / l * v; n.y += dy / l * v; n.a = Math.atan2(dy, dx); n.mv = true; n.ph += dt * 12; } }
    if (!n.mv && dist2(n.x, n.y, P.x, P.y) < 260 * 260) n.a = Math.atan2(P.y - n.y, P.x - n.x);
    if (d.punch && !n.mv) { n.kick = Math.max(n.kick, Math.sin(MYS.t * 8) > 0.6 ? 1 : 0); } }
  if (NPC.bus) { const b = NPC.bus; b.t += dt; if (b.t > 14) { nst('n52').d = G.day; NPC.bus = null; msg('Der Mann mit dem Regenschirm steigt ein. Der Bus fährt ab – und verschwindet hinter der Ecke, ohne Motorengeräusch.', 'warn'); MYS.log('n52'); } }
};
NPC.tunnel = (n) => { const a = n.wp[0]; const far = SEC.list[0] || WORLD.bunker; NPC.tun = [{ x: a[0] + 30, y: a[1] }, { x: far.x + 160, y: far.y + 60 }]; ms().st.tun = NPC.tun; };
NPC.objs = () => {
  if (G.scene !== 'world') return []; const out = [];
  for (const n of NPC.list) { if (Math.abs(n.x - P.x) > 2600 || Math.abs(n.y - P.y) > 2600) continue; const d = n.d;
    if (d.fire) out.push({ key: n.id + 'f', k: 'cookfire', x: n.hx + 40, y: n.hy + 20, a: 0 }); if (d.table) out.push({ key: n.id + 't', k: 'chesstable', x: n.hx + 26, y: n.hy, a: 0 }); if (d.radio) out.push({ key: n.id + 'r', k: 'radiotable', x: n.hx + 30, y: n.hy + 10, a: 0 });
    if (d.flowers) out.push({ key: n.id + 'b', k: 'flowers', x: n.hx + 34, y: n.hy + 24, a: 0 }); if (d.cart && npcVis(n)) out.push({ key: n.id + 'c', k: 'puppetcart', x: n.x + 50, y: n.y, a: 0 }); if (d.punch) out.push({ key: n.id + 'p', k: 'sandbag', x: n.hx + 30, y: n.hy, a: 0 });
    if (d.door) out.push({ key: n.id + 'd' + (nst(n.id).open ? 'o' : ''), k: nst(n.id).open ? 'shedopen' : 'shed', x: n.dx, y: n.dy, a: 0 }); if (d.id === 'n52') out.push({ key: 'busstop', k: 'busstop', x: n.hx + 20, y: n.hy + 10, a: n.a }); }
  if (NPC.bus) { const b = NPC.bus, n = b.n; const k = b.t < 5 ? 1 - b.t / 5 : b.t < 10 ? 0 : (b.t - 10) / 4; const a = n.a + Math.PI / 2; out.push({ key: 'gbus', k: 'ghostbus', x: n.hx + Math.cos(a) * 800 * (b.t < 10 ? -k : k) + Math.cos(n.a) * 70, y: n.hy + Math.sin(a) * 800 * (b.t < 10 ? -k : k) + Math.sin(n.a) * 70, a }); }
  if (NPC.karl && nst('n53').ask) out.push({ key: 'karl', k: 'mast', x: NPC.karl.x, y: NPC.karl.y, a: 0 }); if (NPC.moon && nst('n54').g) out.push({ key: 'moon' + (ms().st.moonD !== undefined ? 'p' : '') + (ms().st.moon ? 'h' : ''), k: ms().st.moonD !== undefined && !ms().st.moon ? 'moonflower' : 'well', x: NPC.moon.x, y: NPC.moon.y, a: 0 });
  if (ms().st.n59 && NPC.tun) NPC.tun.forEach((t, i) => out.push({ key: 'tun' + i, k: 'hatch', x: t.x, y: t.y, a: 0 }));
  return out;
};
NPC.mapMarks = () => { const out = []; for (const n of NPC.list) if (ms().seen[n.id]) out.push({ x: n.hx, y: n.hy, t: '✦', l: n.name, c: '#b39ddb' });
  if (NPC.karl && nst('n53').ask && !nst('n53').karl) out.push({ x: NPC.karl.x, y: NPC.karl.y, t: '✉', l: 'Karls Funkmast', c: '#90caf9' }); if (NPC.moon && nst('n54').g && !ms().st.moon) out.push({ x: NPC.moon.x, y: NPC.moon.y, t: '✿', l: 'Alter Brunnen (Mondsamen)', c: '#c5e1a5' });
  if (ms().st.n59 && NPC.tun) NPC.tun.forEach(t => out.push({ x: t.x, y: t.y, t: '⇄', l: 'Wartungsweg', c: '#bcaaa4' })); return out; };
NPC.use = (it) => { if (it.id === 'symbol') { const n = invCount('symbol'); if (n < 5) { msg(`Ein kleiner Gegenstand mit einem eingeritzten Symbol. (${n}/5) Vielleicht ergeben mehrere zusammen einen Sinn.`); return true; } invTake('symbol', 5); const a = PLC.reveal('Die Symbole des Maskierten'), b = PLC.reveal('Die Symbole des Maskierten'); UI.info('◉ Fünf Symbole', `<p>Nebeneinandergelegt ergeben die Symbole ein Auge – und darunter zwei Pfeile.${a || b ? ' Sie zeigen auf: ' + [a, b].filter(Boolean).map(x => mesc(x.n)).join(' und ') + '.' : ''}</p>`); MYS.log('n46'); return true; }
  if (it.id === 'briefe') { msg('Briefe an Emil (Koch), Margot (Funkerin) und Herrn Brandt (Lehrer).'); return true; } if (it.id === 'mondblume') { invRemove(it); P.hp = Math.min(100, P.hp + 50); P.stam = 100; P.rad = Math.max(0, P.rad - 30); msg('🌙 Der Duft der Mondblume heilt dich (+50 Gesundheit, −30 Strahlung).', 'good'); return true; } return false; };
NPC.load = () => { const t = ms().st.tun; NPC.tun = t || null; NPC.bus = null; }; NPC.reset = () => { NPC.tun = null; NPC.bus = null; };
// ---------- Boxen (Reaktionsspiel) ----------
NPC.boxRound = () => { const B = NPC.box; if (!B) return; if (B.r >= 3) { const st = nst('n56'); const win = B.w >= 2; if (win) { st.w = (st.w || 0) + 1; P.caps += 100; MYS.log('n56'); } UI.info('🥊 Ergebnis', `<p>${win ? `Gewonnen (${B.w}:${B.l})! Der Boxer klopft dir auf die Schulter. „Nicht schlecht.“ +100 D-Mark` : `Verloren (${B.w}:${B.l}). „Komm wieder, wenn du schneller bist.“`}</p>`); NPC.box = null; return; }
  B.ready = false; B.t0 = 0; UI.info(`🥊 Runde ${B.r + 1}/3`, `<p>Warte auf das Signal … dann so schnell wie möglich zuschlagen!</p><button id="boxb" class="btn" style="font-size:22px;padding:18px 30px" onclick="NPC.punch()">…</button><p class="muted">${B.w}:${B.l}</p>`);
  clearTimeout(B.to); B.to = setTimeout(() => { if (NPC.box !== B) return; B.ready = true; B.t0 = performance.now(); const el = document.getElementById('boxb'); if (el) { el.textContent = 'JETZT!'; el.style.background = '#c62828'; } }, 900 + Math.random() * 1800); };
NPC.punch = () => { const B = NPC.box; if (!B) return; clearTimeout(B.to); const ok = B.ready && performance.now() - B.t0 < 600; if (ok) { B.w++; AUDIO.S.hit && AUDIO.S.hit(); } else B.l++; B.r++; msg(ok ? '🥊 Treffer!' : B.ready ? 'Zu langsam!' : 'Zu früh!', ok ? 'good' : 'warn'); setTimeout(NPC.boxRound, 500); };
// ---------- Modelle & Icons ----------
QM.cookfire = (bx, g) => { for (let i = 0; i < 6; i++) bx(6, 4, 14, '#5a4a3a', Math.cos(i) * 10, 0, Math.sin(i) * 10, i); const f = new THREE.Mesh(new THREE.ConeGeometry(8, 18, 6), basic('#ff9800')); f.position.y = 10; g.add(f); bx(4, 30, 4, '#333', -14, 0); bx(4, 30, 4, '#333', 14, 0); bx(32, 2, 2, '#333', 0, 30); bx(16, 14, 16, '#2a2a2a', 0, 14); const l = new THREE.PointLight('#ff9800', 1, 240); l.position.y = 30; g.add(l); };
QM.chesstable = (bx, g) => { bx(30, 26, 30, '#6d4c2f'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) bx(6, 1, 6, (i + j) % 2 ? '#eee' : '#222', -9 + i * 6, 26, -9 + j * 6); bx(3, 6, 3, '#fff', -3, 27, 3); bx(3, 6, 3, '#111', 6, 27, -6); };
QM.radiotable = (bx, g) => { bx(30, 26, 20, '#5a3c22'); bx(22, 12, 14, '#3a3d40', 0, 26); bx(1, 40, 1, '#aaa', 8, 38); bx(4, 3, 1, '#ffb74d', -4, 32, 7.2); };
QM.flowers = (bx, g) => { for (let i = 0; i < 9; i++) { bx(1.5, 10, 1.5, '#4a7a3a', (i % 3 - 1) * 8, 0, ((i / 3) | 0) * 8 - 8); bx(4, 4, 4, ['#e91e63', '#ffeb3b', '#9c27b0'][i % 3], (i % 3 - 1) * 8, 10, ((i / 3) | 0) * 8 - 8); } };
QM.puppetcart = (bx, g) => { bx(70, 40, 40, '#8a2a5a'); bx(74, 4, 44, '#c9a227', 0, 40); bx(50, 40, 2, '#4a1a2a', 0, 44, 20); for (const z of [-20, 20]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 4, 12), lam2('#3a2a1a')); w.rotation.x = Math.PI / 2; w.position.set(20, 10, z); g.add(w); } bx(8, 12, 4, '#f8bbd0', -10, 64, 20); bx(8, 12, 4, '#bbdefb', 10, 64, 20); };
QM.sandbag = (bx, g) => { bx(3, 90, 3, '#555', 0, 0); bx(26, 3, 3, '#555', 12, 88); const s = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 40, 10), lam2('#8a2a2a')); s.position.set(24, 60, 0); g.add(s); };
QM.shed = (bx, g, lam, n, o) => { bx(50, 50, 40, '#7a6a5a'); bx(54, 4, 44, '#4a3a2a', 0, 50); bx(2, 40, 20, o ? '#111' : '#5a3a22', 25.5, 0); };
QM.shedopen = (bx, g, lam, n) => QM.shed(bx, g, lam, n, true);
QM.busstop = (bx, g) => { bx(3, 80, 3, '#888', 0, 0); bx(30, 30, 3, '#2e7d32', 0, 70); bx(18, 18, 3.2, '#f9a825', 0, 76); bx(50, 2, 20, '#9ad0e8', 30, 60, 0); bx(2, 60, 20, '#9ad0e8', 55, 0); };
QM.ghostbus = (bx, g) => { const m = basic('#e0e0e0', 0.35); const b = new THREE.Mesh(BOXG, m); b.scale.set(260, 80, 64); b.position.y = 46; g.add(b); for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(BOXG, basic('#fff59d', 0.6)); w.scale.set(30, 20, 1); w.position.set(-100 + i * 40, 60, 32.5); g.add(w); } };
QM.mast = (bx, g) => { for (const [x, z] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) bx(2, 260, 2, '#9a9a9a', x, 0, z); bx(30, 20, 3, '#5a5a50', 0, 30, 12); bx(26, 14, 3.2, '#c9a227', 0, 33, 12); };
QM.well = (bx, g) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 20, 14, 1, true), lam2('#7a766c')); c.position.y = 10; g.add(c); bx(3, 40, 3, '#5a4026', -18, 0); bx(3, 40, 3, '#5a4026', 18, 0); bx(40, 3, 3, '#5a4026', 0, 40); };
QM.moonflower = (bx, g) => { QM.well(bx, g); for (let i = 0; i < 5; i++) { bx(1.5, 18, 1.5, '#4a7a3a', 28 + i * 3, 0, -6 + i * 3); const f = new THREE.Mesh(new THREE.SphereGeometry(3.5, 8, 6), basic('#e0f7fa')); f.position.set(28 + i * 3, 19, -6 + i * 3); g.add(f); } const l = new THREE.PointLight('#b2ebf2', 0.8, 160); l.position.set(32, 25, 0); g.add(l); };
for (const [id, d] of Object.entries({ briefe: (c) => { c.fillStyle = '#efe6c8'; c.fillRect(10, 18, 44, 30); c.strokeStyle = '#8d6e4a'; c.beginPath(); c.moveTo(10, 18); c.lineTo(32, 36); c.lineTo(54, 18); c.stroke(); c.fillStyle = '#c62828'; c.fillRect(44, 22, 6, 6); },
  symbol: (c) => { c.fillStyle = '#5a5a50'; c.beginPath(); c.arc(32, 32, 18, 0, 7); c.fill(); c.strokeStyle = '#e0e0e0'; c.lineWidth = 2; c.beginPath(); c.ellipse(32, 32, 11, 6, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(32, 32, 3, 0, 7); c.stroke(); },
  schachfigur: (c) => { c.fillStyle = '#efe6c8'; c.beginPath(); c.arc(32, 16, 7, 0, 7); c.fill(); c.fillRect(26, 22, 12, 20); c.fillRect(20, 42, 24, 8); },
  goldzwerg: (c) => { c.fillStyle = '#c9a227'; c.beginPath(); c.moveTo(32, 6); c.lineTo(42, 26); c.lineTo(22, 26); c.fill(); c.beginPath(); c.arc(32, 32, 9, 0, 7); c.fill(); c.fillRect(22, 38, 20, 16); c.fillStyle = '#fff59d'; c.fillRect(26, 36, 12, 6); },
  mondsamen: (c) => { c.fillStyle = '#cfd8dc'; c.beginPath(); c.ellipse(32, 32, 8, 12, 0.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(30, 26, 3, 3); },
  mondblume: (c) => { c.strokeStyle = '#4a7a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 58); c.lineTo(32, 30); c.stroke(); c.fillStyle = '#e0f7fa'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(32 + Math.cos(i) * 8, 22 + Math.sin(i) * 8, 6, 4, i, 0, 7); c.fill(); } c.fillStyle = '#80deea'; c.beginPath(); c.arc(32, 22, 4, 0, 7); c.fill(); } })) XICON[id] = d;
