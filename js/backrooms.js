// ===== Backrooms: Wer 8 Tage nicht schläft, bricht zusammen =====
// Ein endloses Labyrinth aus gelben Büroräumen, feuchtem Teppich und summenden Neonröhren.
// Der Weg zurück führt nur durch den Notausgang. Dort draußen wachst du ausgeruht wieder auf.
'use strict';
const BR = SEC.mod({ name: 'br' });
{
const bst = () => G.br || (G.br = { n: 0, in: 0, notes: {} });
BR.DAYS = 8;
BR.ID = 990000;
BR.NOTES = [
  'Wenn du das liest, hast du auch zu lange nicht geschlafen. Ich bin seit Tagen hier. Oder Stunden. Die Uhr bleibt stehen.',
  'Folge nicht dem Summen. Das Summen ist überall. Folge den Pfeilen an den Wänden … nein, es gibt keine Pfeile. Ich habe sie selbst gemalt.',
  'Sie sehen aus wie wir. Sie gehen wie wir. Aber sie blinzeln nie.',
  'Irgendwo ist eine grüne Tür. NOTAUSGANG. Ich habe sie gesehen, dann bin ich falsch abgebogen. Es riecht nach nassem Teppich. Immer.',
  'Tag 1, Tag 1, Tag 1, Tag 1, Tag 1, Tag 1, Tag 1 …',
  'Wer das Mandelwasser findet: Trink es. Es hilft gegen das Flackern im Kopf.',
];
BR.inside = () => G.scene === 'interior' && G.I && G.I.b && G.I.b.id === BR.ID;

// ---------- Labyrinth ----------
BR.build = (I, rng) => { const { W, H } = I; I.floor = 'moist'; I.wallc = '#c9b458'; I.light = 1; I.lit = 1; I.ups = 1; I.cur = 1; I.nosw = 1; I.windows = []; I.br = { notes: [], water: [] };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) I.grid[y][x] = 1; I.grid[H - 1][I.doorX] = 1;
  const C = 3, cw = (W - 1) / C | 0, ch = (H - 1) / C | 0; const seen = new Set(); const cell = (cx, cy) => { for (let y = 0; y < C - 1; y++) for (let x = 0; x < C - 1; x++) I.grid[1 + cy * C + y][1 + cx * C + x] = 0; };
  const st = [[cw >> 1, ch >> 1]]; seen.add(st[0] + ''); cell(...st[0]);
  while (st.length) { const [cx, cy] = st[st.length - 1]; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !seen.has(x + ',' + y));
    if (!nb.length) { st.pop(); continue; } const [nx, ny, dx, dy] = rng.pick(nb); seen.add(nx + ',' + ny); cell(nx, ny);
    for (let k = 0; k < C - 1; k++) { if (dx) I.grid[1 + cy * C + k][1 + cx * C + (dx > 0 ? C - 1 : -1)] = 0; else I.grid[1 + cy * C + (dy > 0 ? C - 1 : -1)][1 + cx * C + k] = 0; } st.push([nx, ny]); }
  // zusätzliche Durchbrüche: wirkt offener, wie endlose Büroflächen
  for (let i = 0; i < W * H / 9; i++) { const x = rng.int(2, W - 3), y = rng.int(2, H - 3); if (I.grid[y][x] === 1 && ((I.grid[y][x - 1] === 0 && I.grid[y][x + 1] === 0) || (I.grid[y - 1][x] === 0 && I.grid[y + 1][x] === 0))) I.grid[y][x] = 0; }
  // Start in der Mitte, Notausgang am weitesten entfernten Punkt
  const sx = 1 + (cw >> 1) * C, sy = 1 + (ch >> 1) * C; const dist0 = new Map([[sx + ',' + sy, 0]]); const q = [[sx, sy]]; let far = [sx, sy], fd = 0;
  while (q.length) { const [x, y] = q.shift(); const d = dist0.get(x + ',' + y); if (d > fd) { fd = d; far = [x, y]; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (I.grid[y + dy][x + dx] === 0 && !dist0.has(k)) { dist0.set(k, d + 1); q.push([x + dx, y + dy]); } } }
  { let be = -1; for (const [k, d] of dist0) { if (d < fd * 0.6) continue; const [x, y] = k.split(',').map(Number); const e = Math.hypot(x - sx, y - sy) * 3 + d; if (e > be) { be = e; far = [x, y]; } } }
  I.br.start = [(sx + 0.5) * T, (sy + 0.5) * T]; I.br.exit = [(far[0] + 0.5) * T, (far[1] + 0.5) * T];
  const open = [...dist0.entries()].filter(([, d]) => d > 8 && d < fd - 6).map(([k]) => k.split(',').map(Number)); const take = () => open.splice(rng.int(0, open.length - 1), 1)[0];
  for (let i = 0; i < 4 && open.length; i++) { const [x, y] = take(); I.br.notes.push({ i: rng.int(0, BR.NOTES.length - 1), x: (x + 0.5) * T, y: (y + 0.5) * T }); }
  for (let i = 0; i < 5 && open.length; i++) { const [x, y] = take(); I.items.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, a: rng.range(0, TAU), item: mkItem('mandelwasser') }); }
  for (let i = 0; i < 10 && open.length; i++) { const [x, y] = take(); I.decals.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, r: rng.range(14, 34), t: 'dirt', s: rng.int(1, 1e6) }); }
  I.br.lamps = []; for (let y = 2; y < H - 2; y += 3) for (let x = 2; x < W - 2; x += 3) if (I.grid[y][x] === 0 && rng() < 0.55) I.br.lamps.push([(x + 0.5) * T, (y + 0.5) * T]);
  I.br.open = [...dist0.keys()].map(k => k.split(',').map(Number)); };

// ---------- Zusammenbruch ----------
BR.collapse = () => { if (BR.inside() || G.mode !== 'play') return; const S = bst();
  if (P.car) { if (!BR.warnCar || BR.warnCar < performance.now()) { BR.warnCar = performance.now() + 20000; msg('Dir fallen am Steuer die Augen zu – halt sofort an und steig aus!', 'warn'); } return; }
  if (G.scene === 'interior') exitBuilding(); if (G.horde) hordeEnd(false);
  const b = { id: BR.ID, kind: 'mys', v: 'backrooms', name: 'Ebene 0', seed: (G.day * 7919 + (S.n + 1) * 104729) >>> 0, isz: [46, 46], x: P.x, y: P.y, w: 40, h: 40, a: 0, win: false, build: BR.build, door: { x: P.x, y: P.y, nx: 1, ny: 0 } };
  INTERIORS.delete(BR.ID); G.zombies = G.zombies.filter(z => z.ghost === undefined || !z.ghost); G.pending = (G.pending || []).filter(p => p.to !== 'interior');
  UI.close && UI.close(); document.body.classList.add('br-fall'); setTimeout(() => document.body.classList.remove('br-fall'), 2600);
  AUDIO.S.hurt(); msg(`Nach ${awakeDays()} Tagen ohne Schlaf brichst du zusammen …`, 'warn'); CHR.log && CHR.log(`Tag ${G.day}: Nach ${awakeDays()} Tagen ohne Schlaf zusammengebrochen.`);
  enterBuilding(b); const I = G.I; G.pending = G.pending.filter(p => p.b !== b); I.zombies = I.zombies.filter(z => z.ent);
  P.x = I.br.start[0]; P.y = I.br.start[1]; S.in = 1; S.t = 0; BR.spawnT = 25; BR.humT = 0; BR.ents(I, 3);
  setTimeout(() => { if (BR.inside()) UI.info('〰 Ebene 0', '<p>Du wachst auf. Der Teppich unter dir ist feucht. Neonröhren summen. Gelbe Tapete, so weit du siehst – Raum an Raum an Raum.</p><p>Das hier ist nicht Ratingen.</p><p class="muted">Finde den <b>Notausgang</b>. Etwas anderes ist auch hier unten.</p>'); }, 900); };
BR.ents = (I, n) => { const far = I.br.open.filter(([x, y]) => dist2((x + 0.5) * T, (y + 0.5) * T, P.x, P.y) > 420 * 420); for (let i = 0; i < n && far.length; i++) { const [x, y] = R.pick(far); const z = mkZombie((x + 0.5) * T, (y + 0.5) * T, R() < 0.3 ? 'runner' : 'walker'); z.ent = 1; z.look = Object.assign({}, z.look, { skin: '#d8d4c4', shirt: '#b8a860', pants: '#5a5440', hair: '#1a1a1a' }); z.hp *= 1.5; I.zombies.push(z); } };
BR.escape = () => { const S = bst(); S.in = 0; S.n++; S.esc = G.day; const back = G.I.b; exitBuilding(); INTERIORS.delete(BR.ID);
  G.time += 7 * 60; if (G.time >= 1440) { G.time -= 1440; G.day++; } G.sleepDay = G.day; G.halluc = false; G.tiredDay = G.day; P.stam = 100; P.hp = Math.max(P.hp, 60);
  for (const l of [G.zombies]) for (let i = l.length - 1; i >= 0; i--) if (l[i].ghost) l.splice(i, 1);
  if (!invCount('tapete')) { const it = mkItem('tapete'); if (!invAdd(it)) { const g = { x: P.x, y: P.y, a: 0, item: it }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); } }
  CHR.log && CHR.log(`Tag ${G.day}: Aus den Backrooms entkommen (${S.n}. Mal).`); AUDIO.S.door();
  UI.info('🌅 Aufgewacht', `<p>Grelles Tageslicht. Du liegst genau da, wo du zusammengebrochen bist – Stunden später, ausgeruht.</p><p>War das ein Traum? In deiner Hand hältst du einen <b>Fetzen gelber Tapete</b>. Er riecht nach nassem Teppich.</p><p class="muted">Schlaf regelmäßig in einem Bett, sonst landest du wieder dort.</p>`); };

// ---------- Update / Interaktion ----------
BR.update = (dt) => { if (G.mode !== 'play') return; const S = bst();
  if (!BR.inside()) { if (S.in) S.in = 0; if (awakeDays() >= BR.DAYS) BR.collapse(); else if (awakeDays() === BR.DAYS - 1 && S.warn !== G.day) { S.warn = G.day; msg('Du bist seit 7 Tagen wach. Noch ein Tag ohne Schlaf und du brichst zusammen!', 'warn'); } return; }
  const I = G.I; S.t = (S.t || 0) + dt;
  BR.humT -= dt; if (BR.humT <= 0) { BR.humT = 3.6; if (AUDIO.ok) { tone(118, 121, 3.7, 0.018, 'sawtooth'); tone(236, 240, 3.7, 0.006, 'square'); } }
  BR.spawnT -= dt; if (BR.spawnT <= 0) { BR.spawnT = R.range(35, 60); if (I.zombies.filter(z => z.alive).length < 4) { BR.ents(I, 1); if (R() < 0.6) msg(R.pick(['Irgendwo hinter dir: schlurfende Schritte.', 'Das Summen wird lauter …', 'Eine Gestalt am Ende des Flurs – dann ist sie weg.', 'Du hörst jemanden deinen Namen flüstern.']), 'warn'); } }
  if (R() < dt * 0.05) { I.flick = 0.4; } if (I.flick) { I.flick = Math.max(0, I.flick - dt); I.lit = I.flick > 0 && Math.sin(S.t * 60) > 0 ? 0 : 1; }
  if (dist2(I.br.exit[0], I.br.exit[1], P.x, P.y) < 240 * 240 && !S.seen) { S.seen = 1; msg('Ein grünes Leuchten zwischen den Wänden … ein NOTAUSGANG-Schild!', 'good'); } };
BR.interactI = () => { if (!BR.inside()) return null; const I = G.I;
  if (dist(I.br.exit[0], I.br.exit[1], P.x, P.y) < 50) return { t: 'det', label: '[E halten] Durch den NOTAUSGANG gehen', dur: 2, verb: 'Öffne', title: 'den Notausgang', tap: () => { }, fin: () => BR.escape() };
  for (const n of I.br.notes) if (dist(n.x, n.y, P.x, P.y) < 40) return { t: 'det', label: '[E] Einen feuchten Zettel lesen', tap: () => { bst().notes[n.i] = 1; UI.info('📝 Zettel', `<div class="paper"><div class="hand">${mesc(BR.NOTES[n.i])}</div></div><p class="muted">Gefundene Zettel: ${Object.keys(bst().notes).length}/${BR.NOTES.length}</p>`); } };
  return null; };
BR.objsI = () => { if (!BR.inside()) return []; const I = G.I, out = [{ key: 'brx', k: 'brexit', x: I.br.exit[0], y: I.br.exit[1], a: 0 }];
  I.br.notes.forEach((n, i) => out.push({ key: 'brn' + i, k: 'brnote', x: n.x, y: n.y, a: i }));
  I.br.lamps.forEach((l, i) => { if (Math.abs(l[0] - P.x) < 700 && Math.abs(l[1] - P.y) < 700) out.push({ key: 'brl' + i, k: 'brlamp', x: l[0], y: l[1], a: 0 }); }); return out; };
BR.save = () => { const S = bst(); return { n: S.n, notes: S.notes, esc: S.esc }; };
BR.load = (d) => { G.br = Object.assign({ n: 0, in: 0, notes: {} }, d && typeof d === 'object' ? d : {}); G.br.in = 0; };
BR.reset = () => { G.br = { n: 0, in: 0, notes: {} }; };

// ---------- Modelle & Icons ----------
QM.brexit = (bx, g) => { bx(34, 62, 6, '#2e7d32', 0, 0); bx(28, 54, 7, '#3a8a3e', 0, 2); bx(3, 3, 8, '#c9c9c9', 9, 28); bx(30, 8, 8, '#76ff03', 0, 66); const l = new THREE.PointLight('#76ff03', 1.2, 260); l.position.set(0, 60, 10); g.add(l); };
QM.brnote = (bx) => { bx(10, 0.6, 14, '#e8e2c8', 0, 0.5); bx(6, 0.7, 1, '#555', 0, 0.6, -3); };
QM.brlamp = (bx) => { bx(30, 2, 10, '#fffbe0', 0, 62); };
ITEMS.mandelwasser = { n: 'Mandelwasser', cat: 'drink', stack: 5, v: 15, water: 25, food: 10, stam: 60 };
ITEMS.tapete = { n: 'Gelber Tapetenfetzen', cat: 'misc', stack: 1, v: 40 };
XICON.mandelwasser = (c) => { c.fillStyle = '#e8e4d8'; c.fillRect(22, 14, 20, 40); c.fillStyle = '#f5efe0'; c.fillRect(25, 22, 14, 30); c.fillStyle = '#8a7a5a'; c.fillRect(26, 8, 12, 7); };
XICON.tapete = (c) => { c.fillStyle = '#c9b458'; c.beginPath(); c.moveTo(12, 14); c.lineTo(50, 10); c.lineTo(54, 48); c.lineTo(30, 54); c.lineTo(10, 44); c.fill(); c.strokeStyle = '#a8963e'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(16 + i * 10, 14); c.lineTo(14 + i * 10, 50); c.stroke(); } };
}
