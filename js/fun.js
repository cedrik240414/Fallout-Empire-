// ===== Etappe 10: Freizeit & Minispiele =====
// Kneipe (Billard, Darts, Karten, Armdrücken, Bühne), Bowlingcenter, Schießstand, Wettbewerbe in den Siedlungen
// (Schachturnier, Angeln, Kochen, Fotos, Armdrücken, Orientierungslauf), eigene Parcours- und Motorradstrecken,
// Musikinstrumente, Fotoalbum, Rezeptbuch und Bestenlisten (online: /api/fun).
'use strict';
const FUN = SEC.mod({ name: 'fun', run: null, boards: [], spots: [] });
const fst = () => G.fun || (G.fun = FUN.fresh());
FUN.fresh = () => ({ rec: {}, aim: 0, arm: 0, armW: 0, bj: 0, chessW: 0, tracks: [], album: [], recipes: [], fish: {}, fday: null, won: {}, songs: {}, tip: -1, cheer: -1 });
const fesc = (s) => mesc(s);
FUN.REC = {
  schiessen: { n: 'Schießstand', i: '🎯', o: -1, f: (v) => `${v | 0} Punkte` },
  bowling: { n: 'Bowling (5 Frames)', i: '🎳', o: -1, f: (v) => `${v | 0} Punkte` },
  billard: { n: 'Billard (Stöße bis alle versenkt)', i: '🎱', o: 1, f: (v) => `${v | 0} Stöße` },
  dart: { n: 'Darts 301 (Würfe bis zum Finish)', i: '🎯', o: 1, f: (v) => `${v | 0} Pfeile` },
  armdruecken: { n: 'Armdrücken (Siege)', i: '💪', o: -1, f: (v) => `${v | 0} Siege` },
  orient: { n: 'Orientierungslauf', i: '🧭', o: 1, f: (v) => FUN.tfmt(v) },
  foto: { n: 'Bestes Foto', i: '📷', o: -1, f: (v) => `${v | 0} Punkte` },
  angeln: { n: 'Schwerster Fisch', i: '🎣', o: -1, f: (v) => `${(+v).toFixed(2).replace('.', ',')} kg` },
  kochen: { n: 'Bestes eigenes Rezept', i: '🍲', o: -1, f: (v) => `${v | 0} Punkte` },
  blackjack: { n: 'Blackjack (Gesamtgewinn)', i: '🃏', o: -1, f: (v) => `${v | 0} DM` },
  schach: { n: 'Gewonnene Schachturniere', i: '♞', o: -1, f: (v) => `${v | 0}` },
};
FUN.tfmt = (s) => `${(s / 60) | 0}:${(s % 60).toFixed(1).padStart(4, '0')}`;
FUN.rec = (k, v, quiet) => { const S = fst(), D = FUN.REC[k]; const old = S.rec[k]; const better = old === undefined || (D.o > 0 ? v < old : v > old); if (better) S.rec[k] = v;
  if (!quiet) msg(`${D.i} ${D.n}: ${D.f(v)}${better ? ' – neuer persönlicher Rekord!' : ` (Rekord: ${D.f(old)})`}`, better ? 'good' : undefined);
  if (typeof SOC !== 'undefined' && SOC.on()) SOC.api('fun/rec', { k, val: v }).then(j => { if (j && j.ok && j.better && !quiet) msg(`🌐 Online-Bestenliste ${D.n}: Platz ${j.rank}`, 'good'); });
  return better; };
FUN.aim = () => Math.min(1, fst().aim || 0) * 0.12;
FUN.onMsg = (m) => { if (m.t === 'funrec' && FUN.REC[m.k] && (typeof NET === 'undefined' || m.name !== NET.name)) msg(`🏆 ${m.name}: neuer Rekord – ${FUN.REC[m.k].n}: ${FUN.REC[m.k].f(m.v)} (Platz ${m.rank})`); };
FUN.pay = (n) => { if (P.caps < n) { msg(`Du brauchst ${n} D-Mark.`, 'warn'); return false; } P.caps -= n; return true; };

// ---------- Orte: Kneipe, Bowlingcenter, Schießstand (als besondere Gebäude) ----------
PLC.DEF.push(
  { id: 'f_bar', fun: '🍺', n: 'Kneipe „Zum letzten Tropfen“', ent: 'funsign:bar', at: (r) => MYS.nearB(r, ['apartment', 'shop', 'kiosk', 'bakery'], 2500, 50), isz: [16, 12],
    build(I) { I.floor = 'wood'; },
    objs(I, st) { return [o_('billiard', 4, 3, { l: '[E] 🎱 Billard spielen (5 DM)', tap: () => FUN.billard(), r: 70 }), o_('dartboard', 14.6, 2, { a: Math.PI, l: '[E] 🎯 Darts: 301 gegen Uwe (20 DM)', tap: () => FUN.dart() }),
      o_('cardtable', 4, 8, { l: '[E] 🃏 Kartentisch: Blackjack · Poker · Glutleiter', tap: () => FUN.cards() }), o_('armtable', 8.5, 8, { l: '[E] 💪 Armdrücken', tap: () => FUN.armMenu('bar') }),
      o_('barcounter', 10.5, 3, { l: '[E] 🍺 Wirtin Gerda: Instrumente & Getränke', tap: () => FUN.barShop(), r: 70 }), o_('stage', 13, 9, { l: '[E] 🎸 Auf der Bühne spielen', tap: () => FUN.stage(), r: 60 }), o_('jukebox', 1.4, 10.2, { l: '[E] Jukebox', tap: () => FUN.jukebox() })]; } },
  { id: 'f_bowl', fun: '🎳', n: 'Bowlingcenter „Strike“', ent: 'funsign:bowl', at: (r) => MYS.nearB(r, ['industrial', 'supermarket', 'mall', 'garage'], 2500, 70), isz: [22, 14],
    build(I) { I.floor = 'laminate'; },
    objs(I, st) { const L = []; for (let i = 0; i < 3; i++) { const ok = st['l' + i]; L.push(o_('lane', 4 + i * 4, 5.5, { key: ok ? 'ok' : 'x', r: 60, l: ok ? '[E] 🎳 Bowlen (5 Frames)' : (invCount('werkzeug') || invCount('klebeband') >= 2 ? '[E halten] Verlassene Bahn reparieren (Werkzeug oder 2× Panzertape)' : 'Die Bahn ist kaputt – mit Werkzeug oder 2× Panzertape reparieren'), dur: ok ? undefined : 4, tap: () => { if (ok) FUN.bowling(); }, fin: () => { if (invCount('werkzeug')) { } else if (invCount('klebeband') >= 2) invTake('klebeband', 2); else return; st['l' + i] = 1; AUDIO.S.reload(); msg('🎳 Die Bahn läuft wieder! Die Pins stehen.', 'good'); } })); }
      L.push(o_('counter2', 17, 10, { l: '[E] Schuhverleih (verlassen)', tap: () => msg('Ein Zettel: „Bahnen 1–3 defekt. Techniker kommt Montag.“ – Montag kam nie.') })); return L; } },
  { id: 'f_range', fun: '🎯', n: 'Schützenverein Ratingen 1897', ent: 'funsign:range', at: (r) => MYS.nearB(r, ['house', 'police', 'gunshop', 'garage'], 2500, 60), isz: [20, 12],
    build(I) { I.floor = 'concrete'; },
    objs(I, st) { const L = []; for (let i = 0; i < 4; i++) { L.push(o_('rangetarget', 3 + i * 4, 1.4)); L.push(o_('rangebooth', 3 + i * 4, 8, { l: `[E] 🎯 Schießstand Bahn ${i + 1} (10 DM · Training: ${Math.round(Math.min(1, fst().aim) * 100)} %)`, tap: () => FUN.range() })); }
      L.push(o_('trophycase', 17.5, 9.5, { l: '[E] Vereinsvitrine', tap: () => FUN.panel('rec') })); return L; } },
);
FUN.venues = () => PLC.list.filter(p => p.d.fun);
FUN.gen = (seed) => { const rng = RNG(((seed || 1) ^ 0x7f0a1) >>> 0); FUN.boards = WORLD.safes.filter(s => !s.bunker).map((s, i) => ({ i, s, x: s.x + 20, y: s.y - 130, n: s.n }));
  const sp = []; const add = (n, x, y, v) => { if (x !== undefined) sp.push({ n, x, y, v }); };
  for (const b of WORLD.buildings) { const N = { church: 'Kirche', museum: 'Museum', zoo: 'Zoo', airport: 'Flughafen', power: 'Kraftwerk', mall: 'Einkaufszentrum', arena: 'Stadion', prison: 'Gefängnis', pool: 'Freibad', farm: 'Bauernhof' }[b.kind]; if (N) add(N, b.x, b.y, 25 + rng.int(0, 15)); }
  for (let i = 0; i < 6; i++) { const w = MYS.water ? null : null; const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (inYellow(x, y) && nearWater(x, y, 200) && !inWater(x, y)) add('Am Wasser', x, y, 30); }
  for (const p of PLC.list) if (!p.d.fun && !p.d.hidden && !p.d.inGB) add(p.n, p.x, p.y, 35); FUN.spots = sp; };

// ---------- Hilfen für Canvas-Minispiele ----------
FUN.game = (title, w, h, info) => { UI.info(title, `<canvas id="fcv" width="${w}" height="${h}" style="width:100%;max-width:${w}px;display:block;margin:0 auto;touch-action:none;border-radius:6px;background:#111"></canvas><div id="finfo" style="text-align:center;margin-top:6px">${info || ''}</div>`);
  const c = document.getElementById('fcv'); const g = c.getContext('2d'); const ptr = { x: w / 2, y: h / 2, down: false };
  const pos = (e) => { const r = c.getBoundingClientRect(); ptr.x = (e.clientX - r.left) * w / r.width; ptr.y = (e.clientY - r.top) * h / r.height; };
  c.addEventListener('pointermove', pos); c.addEventListener('pointerdown', (e) => { pos(e); ptr.down = true; if (ptr.onDown) ptr.onDown(); e.preventDefault(); }); c.addEventListener('pointerup', (e) => { pos(e); ptr.down = false; if (ptr.onUp) ptr.onUp(); });
  return { c, g, ptr, w, h }; };
FUN.loop = (cv, step) => { let last = performance.now(); const f = (t) => { if (!document.body.contains(cv.c)) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; if (step(dt) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); };
FUN.inf = (h) => { const e = document.getElementById('finfo'); if (e) e.innerHTML = h; };
const fbtn = (on, t, cls) => `<button class="btn${cls ? ' ' + cls : ''}" style="margin:3px" onclick="${on}">${t}</button>`;

// ---------- 🎯 Schießstand ----------
FUN.range = () => { if (!FUN.pay(10)) return; const cv = FUN.game('🎯 Schießstand – 30 Sekunden', 520, 320, 'Ziele antippen/anklicken. Je näher an der Mitte, desto mehr Punkte.');
  const S = { t: 30, sc: 0, sh: 0, hit: 0, tg: [], sp: 0.4, ph: 0, end: false }; const sway = 16 * (1 - Math.min(1, fst().aim) * 0.6);
  const aim = () => ({ x: cv.ptr.x + Math.sin(S.ph * 2.1) * sway, y: cv.ptr.y + Math.cos(S.ph * 1.6) * sway * 0.8 });
  cv.ptr.onDown = () => { if (S.end) return; const a = aim(); S.sh++; AUDIO.S.shot('p99'); let best = -1, bd = 1e9; S.tg.forEach((q, i) => { const d = Math.hypot(q.x - a.x, q.y - a.y); if (d < q.r && d < bd) { bd = d; best = i; } });
    if (best >= 0) { const q = S.tg[best]; const p = Math.max(1, 10 - Math.floor(bd / q.r * 10)); S.sc += p; S.hit++; S.tg.splice(best, 1); S.pop = { x: a.x, y: a.y, p, t: 0.6 }; } };
  FUN.loop(cv, (dt) => { const g = cv.g; S.ph += dt;
    if (!S.end) { S.t -= dt; S.sp -= dt; if (S.sp <= 0 && S.tg.length < 3) { S.sp = R.range(0.35, 0.9); S.tg.push({ x: R.range(40, 480), y: R.range(40, 240), r: R.range(18, 30), life: R.range(1.3, 2.2) }); }
      for (const q of S.tg) q.life -= dt; S.tg = S.tg.filter(q => q.life > 0);
      if (S.t <= 0) { S.end = true; const acc = S.sh ? S.hit / S.sh : 0; const fin = Math.round(S.sc + acc * 50); const S0 = fst(); S0.aim = Math.min(1, (S0.aim || 0) + fin / 2500); FUN.rec('schiessen', fin);
        FUN.inf(`<b>${fin} Punkte</b> (${S.hit}/${S.sh} Treffer, Genauigkeit ${Math.round(acc * 100)} %) · Training ${Math.round(Math.min(1, S0.aim) * 100)} % (= ${Math.round(FUN.aim() * 100)} % weniger Streuung im Kampf)<br>${fbtn('FUN.range()', 'Nochmal (10 DM)')}`); } }
    g.fillStyle = '#2b2b26'; g.fillRect(0, 0, 520, 320); g.fillStyle = '#3a3a33'; for (let i = 0; i < 4; i++) g.fillRect(i * 130 + 4, 0, 122, 320); g.fillStyle = '#1e1e1a'; g.fillRect(0, 280, 520, 40);
    for (const q of S.tg) { const k = Math.min(1, q.life * 3); for (let i = 5; i > 0; i--) { g.fillStyle = i % 2 ? '#f5f5f5' : '#c62828'; g.beginPath(); g.arc(q.x, q.y, q.r * i / 5 * k, 0, 7); g.fill(); } }
    if (S.pop) { S.pop.t -= dt; g.fillStyle = '#ffeb3b'; g.font = 'bold 18px sans-serif'; g.fillText('+' + S.pop.p, S.pop.x + 8, S.pop.y - 8); if (S.pop.t <= 0) S.pop = null; }
    const a = aim(); g.strokeStyle = '#76ff03'; g.lineWidth = 2; g.beginPath(); g.arc(a.x, a.y, 10, 0, 7); g.moveTo(a.x - 16, a.y); g.lineTo(a.x + 16, a.y); g.moveTo(a.x, a.y - 16); g.lineTo(a.x, a.y + 16); g.stroke();
    g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(`Zeit ${Math.max(0, S.t).toFixed(1)} s   Punkte ${S.sc}   Treffer ${S.hit}/${S.sh}`, 12, 304); }); };

// ---------- 🎳 Bowling ----------
FUN.bowling = () => { const cv = FUN.game('🎳 Bowling – 5 Frames', 300, 520, 'Tippen: Position festlegen · Tippen: Kraft festlegen');
  const pins0 = () => { const L = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) L.push({ x: 150 + (i - r / 2) * 26, y: 150 - r * 24, up: true, vx: 0, vy: 0 }); return L; };
  const S = { f: 0, roll: 0, ph: 'aim', ax: 150, pw: 0, t: 0, pins: pins0(), ball: null, frames: [], tot: 0, down0: 0 };
  cv.ptr.onDown = () => { if (S.ph === 'aim') S.ph = 'pow'; else if (S.ph === 'pow') { S.ph = 'roll'; const p = 0.35 + 0.65 * S.pw; S.ball = { x: S.ax, y: 480, vx: R.range(-12, 12) + (S.ax - 150) * -0.05, vy: -(320 + 420 * p), p }; S.tw = 0; AUDIO.S.swing(); } else if (S.ph === 'done') FUN.bowling(); };
  const settle = () => { const down = S.pins.filter(q => !q.up).length; const got = down - S.down0; const F = S.frames[S.f] || (S.frames[S.f] = []); F.push(got);
    if (S.roll === 0 && got === 10) { S.tot += 20; msg('🎳 STRIKE!', 'good'); next(); } else if (S.roll === 1) { S.tot += down === 10 ? 15 : down; if (down === 10) msg('🎳 Spare!', 'good'); next(); } else { S.roll = 1; S.down0 = down; S.ph = 'aim'; } };
  const next = () => { S.f++; S.roll = 0; S.down0 = 0; S.pins = pins0(); S.ph = S.f >= 5 ? 'done' : 'aim'; if (S.ph === 'done') { FUN.rec('bowling', S.tot); FUN.inf(`<b>${S.tot} Punkte</b> · Tippen für ein neues Spiel`); } };
  FUN.loop(cv, (dt) => { const g = cv.g; S.t += dt;
    if (S.ph === 'aim') S.ax = 150 + Math.sin(S.t * 2.2) * 95; if (S.ph === 'pow') S.pw = (Math.sin(S.t * 3.4) + 1) / 2;
    if (S.ph === 'roll') { const b = S.ball; for (let k = 0; k < 4; k++) { const d = dt / 4; b.x += b.vx * d; b.y += b.vy * d; if (b.x < 56 || b.x > 244) { b.vx = 0; b.x = clamp(b.x, 56, 244); b.gutter = 1; }
        for (const q of S.pins) { if (q.up && !b.gutter && Math.hypot(q.x - b.x, q.y - b.y) < 20) { q.up = false; q.vx = (q.x - b.x) * 9 + R.range(-40, 40); q.vy = b.vy * 0.55 * b.p; AUDIO.S.hit(); } }
        for (const q of S.pins) if (!q.up && Math.hypot(q.vx, q.vy) > 60) for (const o of S.pins) if (o.up && Math.hypot(o.x - q.x, o.y - q.y) < 17) { o.up = false; o.vx = (o.x - q.x) * 6 + q.vx * 0.5; o.vy = q.vy * 0.6; }
        for (const q of S.pins) if (!q.up) { q.x += q.vx * d; q.y += q.vy * d; q.vx *= 1 - 3 * d; q.vy *= 1 - 3 * d; } }
      if (b.y < 30) S.tw += dt; if (S.tw > 1.1) { S.ph = 'wait'; settle(); } }
    g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, 300, 520); g.fillStyle = '#c8a070'; g.fillRect(50, 0, 200, 520); g.fillStyle = '#333'; g.fillRect(40, 0, 10, 520); g.fillRect(250, 0, 10, 520); g.strokeStyle = '#8d6e4a'; for (let x = 60; x < 250; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 520); g.stroke(); }
    g.fillStyle = '#c62828'; g.fillRect(50, 470, 200, 3); for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(80 + i * 24, 400); g.lineTo(74 + i * 24, 412); g.lineTo(86 + i * 24, 412); g.fill(); }
    for (const q of S.pins) { g.fillStyle = q.up ? '#fafafa' : 'rgba(250,250,250,0.35)'; g.beginPath(); if (q.up) g.arc(q.x, q.y, 7, 0, 7); else g.ellipse(q.x, q.y, 9, 4, Math.atan2(q.vy, q.vx), 0, 7); g.fill(); if (q.up) { g.fillStyle = '#c62828'; g.fillRect(q.x - 5, q.y - 1, 10, 2); } }
    if (S.ph === 'aim' || S.ph === 'pow') { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(S.ax, 480); g.lineTo(S.ax, 140); g.stroke(); g.setLineDash([]); g.fillStyle = '#1565c0'; g.beginPath(); g.arc(S.ax, 490, 12, 0, 7); g.fill(); }
    if (S.ph === 'pow') { g.fillStyle = '#333'; g.fillRect(264, 300, 24, 200); g.fillStyle = S.pw > 0.75 ? '#e53935' : '#7cb342'; g.fillRect(264, 500 - S.pw * 200, 24, S.pw * 200); }
    if (S.ball && S.ph === 'roll') { g.fillStyle = '#1565c0'; g.beginPath(); g.arc(S.ball.x, S.ball.y, 12, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(`Frame ${Math.min(5, S.f + 1)}/5 · Wurf ${S.roll + 1} · ${S.tot} Punkte`, 8, 514); }); };

// ---------- 🎱 Billard ----------
FUN.billard = () => { if (!FUN.pay(5)) return; const cv = FUN.game('🎱 Billard – versenke alle 7 Kugeln', 540, 300, 'Vom weißen Ball wegziehen und loslassen: Richtung und Kraft.');
  const X0 = 30, Y0 = 30, X1 = 510, Y1 = 270, BR = 9; const pockets = [[X0, Y0], [270, Y0 - 4], [X1, Y0], [X0, Y1], [270, Y1 + 4], [X1, Y1]];
  const cols = ['#fdd835', '#1e88e5', '#e53935', '#8e24aa', '#fb8c00', '#43a047', '#111'];
  const balls = [{ x: 150, y: 150, vx: 0, vy: 0, c: '#fafafa', cue: 1 }]; let n = 0; for (let r = 0; r < 4 && n < 7; r++) for (let i = 0; i <= r && n < 7; i++) { if (r === 3 && i !== 0 && i !== 3) continue; balls.push({ x: 380 + r * 17, y: 150 + (i - r / 2) * 19.5, vx: 0, vy: 0, c: cols[n++] }); }
  const S = { shots: 0, aim: false, done: false };
  const still = () => balls.every(b => Math.hypot(b.vx, b.vy) < 2);
  cv.ptr.onDown = () => { if (S.done) { FUN.billard(); return; } if (still()) S.aim = true; };
  cv.ptr.onUp = () => { if (!S.aim) return; S.aim = false; const q = balls[0]; const dx = q.x - cv.ptr.x, dy = q.y - cv.ptr.y, l = Math.hypot(dx, dy); if (l < 8) return; const p = Math.min(1, l / 160); q.vx = dx / l * p * 950; q.vy = dy / l * p * 950; S.shots++; AUDIO.S.hit(); };
  FUN.loop(cv, (dt) => { const g = cv.g;
    for (let k = 0; k < 6; k++) { const d = dt / 6; for (const b of balls) { if (b.gone) continue; b.x += b.vx * d; b.y += b.vy * d; const sp = Math.hypot(b.vx, b.vy); if (sp > 0) { const ns = Math.max(0, sp - 140 * d); b.vx *= ns / sp; b.vy *= ns / sp; }
        if (b.x < X0 + BR) { b.x = X0 + BR; b.vx = Math.abs(b.vx) * 0.8; } if (b.x > X1 - BR) { b.x = X1 - BR; b.vx = -Math.abs(b.vx) * 0.8; } if (b.y < Y0 + BR) { b.y = Y0 + BR; b.vy = Math.abs(b.vy) * 0.8; } if (b.y > Y1 - BR) { b.y = Y1 - BR; b.vy = -Math.abs(b.vy) * 0.8; }
        for (const [px, py] of pockets) if (Math.hypot(b.x - px, b.y - py) < 17) { if (b.cue) { b.x = 150; b.y = 150; b.vx = b.vy = 0; S.shots++; msg('🎱 Weiße versenkt – ein Strafstoß.', 'warn'); } else { b.gone = 1; AUDIO.S.pickup(); } } }
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { const a = balls[i], b = balls[j]; if (a.gone || b.gone) continue; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (l >= 2 * BR || l === 0) continue;
        const nx = dx / l, ny = dy / l, ov = 2 * BR - l; a.x -= nx * ov / 2; a.y -= ny * ov / 2; b.x += nx * ov / 2; b.y += ny * ov / 2; const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv > 0) { a.vx -= rv * nx; a.vy -= rv * ny; b.vx += rv * nx; b.vy += rv * ny; } } }
    if (!S.done && balls.slice(1).every(b => b.gone)) { S.done = true; FUN.rec('billard', S.shots); FUN.inf(`<b>Alle versenkt mit ${S.shots} Stößen!</b> Tippen für ein neues Spiel (5 DM).`); }
    g.fillStyle = '#5d4037'; g.fillRect(0, 0, 540, 300); g.fillStyle = '#2e7d32'; g.fillRect(X0 - 8, Y0 - 8, X1 - X0 + 16, Y1 - Y0 + 16); g.fillStyle = '#111'; for (const [px, py] of pockets) { g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill(); }
    for (const b of balls) if (!b.gone) { g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, BR, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(b.x - 3, b.y - 3, 2.5, 0, 7); g.fill(); }
    if (S.aim) { const q = balls[0]; const dx = q.x - cv.ptr.x, dy = q.y - cv.ptr.y, l = Math.hypot(dx, dy) || 1; const p = Math.min(1, l / 160); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + dx / l * 260, q.y + dy / l * 260); g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#d7b98e'; g.lineWidth = 5; g.beginPath(); g.moveTo(q.x - dx / l * (14 + p * 40), q.y - dy / l * (14 + p * 40)); g.lineTo(q.x - dx / l * (190 + p * 40), q.y - dy / l * (190 + p * 40)); g.stroke(); g.lineWidth = 1; }
    g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(`Stöße: ${S.shots} · Übrig: ${balls.slice(1).filter(b => !b.gone).length}`, 10, 18); }); };

// ---------- 🎯 Darts (301 gegen Uwe) ----------
const DNUM = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
FUN.dscore = (dx, dy, R0) => { const r = Math.hypot(dx, dy) / R0; if (r > 1) return [0, 'daneben']; if (r < 0.045) return [50, 'Bull!']; if (r < 0.1) return [25, '25'];
  const deg = ((Math.atan2(dx, -dy) * 180 / Math.PI) + 369) % 360; const n = DNUM[Math.floor(deg / 18) % 20]; if (r > 0.94) return [n * 2, 'D' + n]; if (r > 0.56 && r < 0.62) return [n * 3, 'T' + n]; return [n, '' + n]; };
FUN.dart = () => { if (!FUN.pay(20)) return; const cv = FUN.game('🎯 Darts – 301 gegen Uwe', 340, 380, 'Antippen zum Werfen. Genau auf 0 kommen – überworfen zählt die Aufnahme nicht.');
  const C = 170, R0 = 150; const S = { me: 301, npc: 301, darts: 0, turn: [], ph: 0, hits: [], start: 301, over: false };
  const aim = () => { const sw = 20 * (1 - Math.min(1, fst().aim) * 0.5); return { x: cv.ptr.x + Math.sin(S.ph * 2.3) * sw, y: cv.ptr.y + Math.cos(S.ph * 1.7) * sw }; };
  const npcTurn = () => { let rem = S.npc; const log = []; for (let i = 0; i < 3; i++) { let s; if (rem <= 60 && R() < 0.33) s = rem; else s = R() < 0.12 ? R.pick([57, 60, 54, 51]) : R.int(1, 20) * (R() < 0.2 ? 2 : 1); if (rem - s < 0) { log.push('überworfen'); rem = S.npc; break; } rem -= s; log.push(s); if (rem === 0) break; } S.npc = rem; return log.join(', '); };
  cv.ptr.onDown = () => { if (S.over) { FUN.dart(); return; } const a = aim(); const x = a.x + R.range(-4, 4), y = a.y + R.range(-4, 4); const [v, t] = FUN.dscore(x - C, y - C, R0); S.darts++; S.hits.push({ x, y }); S.turn.push(v); AUDIO.S.hit();
    let note = `${t}`; if (S.me - S.turn.reduce((a, b) => a + b, 0) < 0) { note += ' – überworfen!'; S.turn = [0, 0, 0]; }
    const sum = S.turn.reduce((a, b) => a + b, 0); if (S.me - sum === 0) { S.me = 0; S.over = true; const S0 = fst(); P.caps += 45; FUN.rec('dart', S.darts); FUN.inf(`<b>Gewonnen!</b> Finish nach ${S.darts} Pfeilen. +45 DM · Tippen für neues Spiel`); return; }
    if (S.turn.length >= 3) { S.me -= sum; S.turn = []; const nt = npcTurn(); S.hits = []; if (S.npc === 0) { S.over = true; FUN.inf(`Uwe wirft ${nt} – <b>Uwe gewinnt.</b> „Nochmal?“ · Tippen für neues Spiel`); return; } FUN.inf(`${note} · Uwe wirft ${nt} → Uwe hat noch ${S.npc}`); } else FUN.inf(note); };
  FUN.loop(cv, (dt) => { const g = cv.g; S.ph += dt; g.fillStyle = '#263238'; g.fillRect(0, 0, 340, 380); g.fillStyle = '#111'; g.beginPath(); g.arc(C, C, R0 + 14, 0, 7); g.fill();
    for (let i = 0; i < 20; i++) { const a0 = (i * 18 - 99) * Math.PI / 180, a1 = a0 + Math.PI / 10; for (const [r0, r1, c] of [[0.1, 0.56, i % 2 ? '#f3e5ab' : '#111'], [0.56, 0.62, i % 2 ? '#2e7d32' : '#c62828'], [0.62, 0.94, i % 2 ? '#f3e5ab' : '#111'], [0.94, 1, i % 2 ? '#2e7d32' : '#c62828']]) { g.fillStyle = c; g.beginPath(); g.arc(C, C, R0 * r1, a0, a1); g.arc(C, C, R0 * r0, a1, a0, true); g.fill(); }
      g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.textAlign = 'center'; const am = a0 + Math.PI / 20; g.fillText(DNUM[i], C + Math.cos(am) * (R0 + 8), C + Math.sin(am) * (R0 + 8) + 4); }
    g.textAlign = 'left'; g.fillStyle = '#2e7d32'; g.beginPath(); g.arc(C, C, R0 * 0.1, 0, 7); g.fill(); g.fillStyle = '#c62828'; g.beginPath(); g.arc(C, C, R0 * 0.045, 0, 7); g.fill();
    for (const h of S.hits) { g.fillStyle = '#ffeb3b'; g.beginPath(); g.arc(h.x, h.y, 3, 0, 7); g.fill(); }
    if (!S.over) { const a = aim(); g.strokeStyle = '#76ff03'; g.lineWidth = 2; g.beginPath(); g.arc(a.x, a.y, 7, 0, 7); g.stroke(); g.lineWidth = 1; }
    g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.fillText(`Du: ${S.me - S.turn.reduce((a, b) => a + b, 0)}   ·   Uwe: ${S.npc}   ·   Pfeile: ${S.darts}`, 10, 368); }); };

// ---------- 🃏 Karten: Blackjack, Poker, Glutleiter ----------
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K', 'A'];
const deck = () => { const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = R.int(0, i); [d[i], d[j]] = [d[j], d[i]]; } return d; };
const crd = (c, hid, sel) => hid ? '<span class="pcard back">?</span>' : `<span class="pcard${c >= 13 && c < 39 ? ' red' : ''}${sel ? ' sel' : ''}">${RANKS[c % 13]}${SUITS[(c / 13) | 0]}</span>`;
FUN.cards = () => UI.info('🃏 Kartentisch', `<p>Am Tisch sitzen Fritz und Hanne und mischen ein abgegriffenes Kartenspiel. Du hast <b>${P.caps}</b> D-Mark.</p>
  <p><b>Blackjack</b> gegen die Bank: ${[10, 50, 100].map(b => fbtn(`FUN.bj(${b})`, b + ' DM setzen')).join('')}</p>
  <p><b>Poker</b> (Five Card Draw gegen Fritz, Einsatz 20 DM): ${fbtn('FUN.poker()', 'Austeilen')}</p>
  <p><b>Glutleiter</b> (Hannes Spiel): Höher oder tiefer? Jede richtige Stufe vervielfacht den Einsatz – aber gleicher Wert verbrennt alles. ${fbtn('FUN.ladder()', '20 DM setzen')}</p>
  <p class="muted">Blackjack-Gesamtgewinn: ${fst().bj | 0} DM</p>`);
const bjv = (h) => { let v = 0, a = 0; for (const c of h) { const r = c % 13; if (r === 12) { a++; v += 11; } else v += r >= 9 ? 10 : r + 2; } while (v > 21 && a) { v -= 10; a--; } return v; };
FUN.bj = (bet) => { if (!FUN.pay(bet)) return; const d = deck(); FUN.B = { d, bet, me: [d.pop(), d.pop()], dl: [d.pop(), d.pop()], over: false }; if (bjv(FUN.B.me) === 21) return FUN.bjEnd(); FUN.bjDraw(); };
FUN.bjDraw = (txt) => { const B = FUN.B; UI.info('🃏 Blackjack', `<p>Bank: ${B.dl.map((c, i) => crd(c, i === 1 && !B.over)).join('')} ${B.over ? `(${bjv(B.dl)})` : ''}</p><p>Du: ${B.me.map(c => crd(c)).join('')} (${bjv(B.me)})</p><p>Einsatz ${B.bet} DM</p>${txt ? `<p><b>${txt}</b></p>` : ''}
  ${B.over ? fbtn('FUN.cards()', 'Zurück zum Tisch') + fbtn(`FUN.bj(${B.bet})`, 'Nochmal') : fbtn('FUN.bjHit()', 'Karte') + fbtn('FUN.bjStand()', 'Bleiben') + (B.me.length === 2 && P.caps >= B.bet ? fbtn('FUN.bjDouble()', 'Verdoppeln') : '')}`); };
FUN.bjHit = () => { const B = FUN.B; if (!B || B.over) return; B.me.push(B.d.pop()); AUDIO.S.search(); if (bjv(B.me) > 21) { B.over = true; FUN.bjRes(-B.bet, 'Überkauft – verloren.'); } else FUN.bjDraw(); };
FUN.bjDouble = () => { const B = FUN.B; if (!B || B.over || !FUN.pay(B.bet)) return; B.bet *= 2; B.me.push(B.d.pop()); if (bjv(B.me) > 21) { B.over = true; FUN.bjRes(-B.bet, 'Überkauft – verloren.'); } else FUN.bjStand(); };
FUN.bjStand = () => { const B = FUN.B; if (!B || B.over) return; while (bjv(B.dl) < 17) B.dl.push(B.d.pop()); FUN.bjEnd(); };
FUN.bjEnd = () => { const B = FUN.B; B.over = true; const m = bjv(B.me), d = bjv(B.dl); const bj = m === 21 && B.me.length === 2;
  if (bj && !(d === 21 && B.dl.length === 2)) { P.caps += Math.round(B.bet * 2.5); return FUN.bjRes(Math.round(B.bet * 1.5), 'BLACKJACK! 3:2 ausgezahlt.'); }
  if (d > 21 || m > d) { P.caps += B.bet * 2; return FUN.bjRes(B.bet, 'Gewonnen!'); } if (m === d) { P.caps += B.bet; return FUN.bjRes(0, 'Unentschieden – Einsatz zurück.'); } FUN.bjRes(-B.bet, 'Die Bank gewinnt.'); };
FUN.bjRes = (net, t) => { const S = fst(); S.bj = (S.bj || 0) + net; if (S.bj > 0) FUN.rec('blackjack', S.bj, true); if (net > 0) AUDIO.S.buy(); FUN.bjDraw(`${t} ${net > 0 ? '+' + net : net < 0 ? net : '±0'} DM`); };
// Poker
const pkEval = (h) => { const r = h.map(c => c % 13).sort((a, b) => b - a), s = h.map(c => (c / 13) | 0); const cnt = {}; r.forEach(x => cnt[x] = (cnt[x] || 0) + 1); const grp = Object.entries(cnt).map(([k, v]) => [v, +k]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const fl = s.every(x => x === s[0]); let st = grp.length === 5 && r[0] - r[4] === 4; if (grp.length === 5 && r[0] === 12 && r[1] === 3) st = true; const tb = grp.map(g => g[1]);
  const cat = st && fl ? 8 : grp[0][0] === 4 ? 7 : grp[0][0] === 3 && grp[1][0] === 2 ? 6 : fl ? 5 : st ? 4 : grp[0][0] === 3 ? 3 : grp[0][0] === 2 && grp[1][0] === 2 ? 2 : grp[0][0] === 2 ? 1 : 0; return [cat, ...tb]; };
const PKN = ['Höchste Karte', 'Ein Paar', 'Zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush'];
const pkCmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
FUN.poker = () => { if (!FUN.pay(20)) return; const d = deck(); FUN.PK = { d, me: d.splice(0, 5), np: d.splice(0, 5), sel: [], done: false }; FUN.pkDraw(); };
FUN.pkSel = (i) => { const K = FUN.PK; if (K.done) return; const j = K.sel.indexOf(i); if (j >= 0) K.sel.splice(j, 1); else if (K.sel.length < 3) K.sel.push(i); FUN.pkDraw(); };
FUN.pkDraw = (txt) => { const K = FUN.PK; UI.info('🃏 Poker gegen Fritz', `<p>Fritz: ${K.np.map(c => crd(c, !K.done)).join('')} ${K.done ? '– ' + PKN[pkEval(K.np)[0]] : ''}</p>
  <p>Du: ${K.me.map((c, i) => `<span onclick="FUN.pkSel(${i})" style="cursor:pointer">${crd(c, false, K.sel.includes(i))}</span>`).join('')} – ${PKN[pkEval(K.me)[0]]}</p>
  ${K.done ? `<p><b>${txt}</b></p>${fbtn('FUN.poker()', 'Neue Runde (20 DM)')}${fbtn('FUN.cards()', 'Zurück')}` : `<p class="muted">Bis zu 3 Karten antippen, die du tauschen willst.</p>${fbtn('FUN.pkSwap()', K.sel.length ? `${K.sel.length} Karte(n) tauschen` : 'Behalten & aufdecken')}`}`); };
FUN.pkSwap = () => { const K = FUN.PK; if (K.done) return; for (const i of K.sel) K.me[i] = K.d.pop(); const ev = pkEval(K.np); if (ev[0] < 4) { const cnt = {}; K.np.forEach(c => cnt[c % 13] = (cnt[c % 13] || 0) + 1); const keep = K.np.filter(c => cnt[c % 13] > 1); const ks = keep.length ? keep : K.np.slice().sort((a, b) => b % 13 - a % 13).slice(0, 2); K.np = ks.concat(K.d.splice(0, 5 - ks.length)); }
  K.done = true; const c = pkCmp(pkEval(K.me), pkEval(K.np)); if (c > 0) { P.caps += 40; AUDIO.S.buy(); FUN.pkDraw(`Du gewinnst mit ${PKN[pkEval(K.me)[0]]}! +40 DM`); } else if (c === 0) { P.caps += 20; FUN.pkDraw('Unentschieden – Pot geteilt.'); } else FUN.pkDraw(`Fritz gewinnt mit ${PKN[pkEval(K.np)[0]]}. „Pech gehabt, Junge.“`); };
// Glutleiter (eigenes Kartenspiel)
const LADM = [1, 1.5, 2, 3, 5, 8, 13];
FUN.ladder = () => { if (!FUN.pay(20)) return; const d = deck(); FUN.L = { d, cur: d.pop(), st: 0, over: false }; FUN.ladDraw(); };
FUN.ladDraw = (t) => { const L = FUN.L; const win = Math.round(20 * LADM[L.st]); UI.info('🔥 Glutleiter', `<p>Aktuelle Karte: ${crd(L.cur)}</p><p>Stufe ${L.st}/6 · Gewinn jetzt: <b>${win} DM</b></p>${t ? `<p><b>${t}</b></p>` : ''}
  ${L.over ? fbtn('FUN.ladder()', 'Neues Spiel (20 DM)') + fbtn('FUN.cards()', 'Zurück') : (L.st < 6 ? fbtn("FUN.ladGo(1)", '⬆ Höher') + fbtn("FUN.ladGo(-1)", '⬇ Tiefer') : '') + (L.st > 0 ? fbtn('FUN.ladCash()', `${win} DM nehmen`, 'acc') : '')}`); };
FUN.ladGo = (dir) => { const L = FUN.L; if (L.over) return; const n = L.d.pop(); const a = L.cur % 13, b = n % 13; L.cur = n; AUDIO.S.search(); if (a === b || (dir > 0) !== (b > a)) { L.over = true; FUN.ladDraw(a === b ? 'Gleicher Wert – die Glut verbrennt alles!' : 'Falsch geraten – alles weg.'); return; } L.st++; if (L.st >= 6) return FUN.ladCash(); FUN.ladDraw('Richtig!'); };
FUN.ladCash = () => { const L = FUN.L; if (L.over || !L.st) return; L.over = true; const w = Math.round(20 * LADM[L.st]); P.caps += w; AUDIO.S.buy(); FUN.ladDraw(`Du nimmst ${w} DM mit.`); };

// ---------- 💪 Armdrücken ----------
FUN.ARM = { bar: [['Heinz', 1.0, 20], ['Bärbel', 1.3, 40], ['„Der Schrank“', 1.75, 80]] };
FUN.armMenu = (where, bi) => { const L = where === 'bar' ? FUN.ARM.bar : [[`${['Kalle', 'Jupp', 'Marta', 'Ömer', 'Gitte'][((G.day + bi) % 5)]} (Siedlungsmeister)`, 1.2 + ((G.day * 7 + bi * 3) % 6) / 10, 50]];
  UI.info('💪 Armdrücken', `<p>Tippe so schnell du kannst auf „Drücken!“, sobald es losgeht. Training: ${Math.round(Math.min(1, fst().arm) * 100)} % · Siege: ${fst().armW | 0}</p>${L.map((o, i) => fbtn(`FUN.arm(${o[1]},${o[2]},'${fesc(o[0]).replace(/'/g, '')}',${where === 'bar' ? -1 : bi})`, `${fesc(o[0])} (Einsatz ${o[2]} DM)`)).join('<br>')}`); };
FUN.arm = (str, bet, name, bi) => { if (!FUN.pay(bet)) return; const key = bi >= 0 ? 'arm' + bi : null; if (key && fst().won[key] === G.day) { P.caps += bet; msg('Den Siedlungsmeister hast du heute schon besiegt.'); return; }
  const cv = FUN.game(`💪 Armdrücken gegen ${name}`, 420, 200, `<button class="btn big" id="armb" style="width:220px">Drücken!</button>`); const S = { p: 0, t: -2.5, over: false };
  const me = 0.06 * (1 + Math.min(1, fst().arm) * 0.35) * (0.8 + 0.2 * (P.stam || 0) / 100);
  document.getElementById('armb').onpointerdown = (e) => { e.preventDefault(); if (S.t > 0 && !S.over) { S.p += me; AUDIO.S.step(); } };
  FUN.loop(cv, (dt) => { const g = cv.g; S.t += dt; if (S.t > 0 && !S.over) { S.p -= (0.16 + 0.12 * Math.sin(S.t * 1.7) ** 2) * str * dt * (1 + S.t / 25); if (Math.abs(S.p) >= 1) { S.over = true; const win = S.p > 0; const S0 = fst(); S0.arm = Math.min(1, (S0.arm || 0) + 0.06);
        if (win) { P.caps += bet * 2; S0.armW = (S0.armW || 0) + 1; FUN.rec('armdruecken', S0.armW, true); if (key) { S0.won[key] = G.day; P.caps += 60; } msg(`💪 Gewonnen gegen ${name}! +${bet * 2 + (key ? 60 : 0)} DM`, 'good'); } else msg(`💪 ${name} gewinnt.`, 'warn');
        FUN.inf(`<b>${win ? 'Gewonnen!' : 'Verloren.'}</b> ${fbtn("FUN.armMenu('" + (key ? 'set' : 'bar') + "'," + (bi >= 0 ? bi : 0) + ")", 'Nochmal')}`); } }
    g.fillStyle = '#4e342e'; g.fillRect(0, 0, 420, 200); g.fillStyle = '#6d4c2f'; g.fillRect(20, 120, 380, 60); const a = -S.p * 1.2; const cx = 210, cy = 130;
    g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = '#e0b48c'; g.fillRect(-10, -90, 20, 90); g.fillStyle = '#c99a74'; g.beginPath(); g.arc(0, -92, 16, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#333'; g.fillRect(60, 20, 300, 14); g.fillStyle = S.p > 0 ? '#7cb342' : '#e53935'; g.fillRect(210, 20, S.p * 150, 14); g.fillStyle = '#fff'; g.fillRect(209, 16, 2, 22);
    g.font = '15px sans-serif'; g.fillText(S.t < 0 ? `Bereit … ${Math.ceil(-S.t)}` : S.over ? '' : 'DRÜCKEN!', 12, 60); g.fillText('Du', 368, 50); g.fillText(name.slice(0, 14), 12, 190); }); };

// ---------- 🍺 Kneipe: Wirtin, Bühne, Jukebox ----------
FUN.barShop = () => { G.shopKind = { n: 'Wirtin Gerda', tabs: ['ausruestung'], disc: 1, sell: 0.6, list: [['bier', 6], ['wasser', 6], ['gitarre', 140], ['mundharmonika', 45], ['trommel', 110], ['kamera', 150], ['angel', 40]] }; UI.shopTab = 'ausruestung'; UI.open('shop'); };
FUN.stage = () => { const inst = ['gitarre', 'mundharmonika', 'trommel'].find(i => invCount(i)); if (!inst) { msg('Du brauchst ein Instrument (Gitarre, Mundharmonika oder Trommel – Gerda verkauft welche).', 'warn'); return; } FUN.instr(inst, 'stage'); };
FUN.jukebox = () => { const m = [[523, 659, 784, 1047], [392, 494, 587, 784], [440, 554, 659, 880]][G.day % 3]; for (let i = 0; i < 12; i++) setTimeout(() => tone(m[i % 4], m[i % 4], 0.22, 0.04, 'square'), i * 240); msg('🎵 Die Jukebox spielt einen alten Schlager. Für einen Moment ist alles wie früher.'); P.stam = 100; };

// ---------- 🎸 Musikinstrumente ----------
const NOTES = [262, 294, 330, 349, 392, 440, 494, 523], NN = ['C', 'D', 'E', 'F', 'G', 'A', 'H', "C'"];
FUN.SONGS = { 'Alle meine Entchen': [0, 1, 2, 3, 4, 4, 5, 5, 5, 5, 4], 'Hänschen klein': [4, 2, 2, 3, 1, 1, 0, 1, 2, 3, 4, 4, 4], 'Bruder Jakob': [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4], 'Kuckuck, Kuckuck': [4, 2, 4, 2, 3, 2, 1, 0, 1, 2] };
FUN.DRUM = ['Bass', 'Snare', 'Hi-Hat', 'Tom hoch', 'Tom tief', 'Becken', 'Rimshot', 'Cowbell'];
FUN.instr = (id, where) => { FUN.I = { id, where: where || '', seq: [], hits: 0 }; const drum = id === 'trommel';
  UI.info(`🎵 ${ITEMS[id].n}`, `<p>${drum ? 'Spiel einen Rhythmus (mindestens 16 Schläge).' : 'Spiel ein Lied aus deinem Liederbuch – Ton für Ton.'} ${where === 'stage' ? 'Das Publikum in der Kneipe hört zu.' : ''}</p>
    <div class="instr">${(drum ? FUN.DRUM : NN).map((n, i) => `<button class="btn" onpointerdown="FUN.note(${i});event.preventDefault()">${n}</button>`).join('')}</div>
    ${drum ? '' : `<div class="muted" style="font-size:12px;margin-top:8px">📖 Liederbuch: ${Object.entries(FUN.SONGS).map(([n, s]) => `<b>${n}</b>: ${s.map(i => NN[i]).join(' ')}`).join(' · ')}</div>`}<p id="iinfo"></p>`); };
FUN.note = (i) => { const I = FUN.I; if (!I) return; const id = I.id; I.hits++;
  if (id === 'trommel') { if (i === 0) tone(110, 40, 0.25, 0.5, 'sine'); else if (i === 1 || i === 6) AUDIO.ok && AUDIO.noise(0.15, 1800, 1, 0.35); else if (i === 2) AUDIO.ok && AUDIO.noise(0.05, 7000, 1, 0.15, 'highpass'); else if (i === 5) AUDIO.ok && AUDIO.noise(0.6, 5000, 0.7, 0.2, 'highpass'); else tone([0, 0, 0, 220, 150, 0, 0, 800][i], [0, 0, 0, 160, 90, 0, 0, 780][i], 0.2, 0.3, i === 7 ? 'square' : 'sine');
    if (G.scene === 'world') noise(P.x, P.y, 320); if (I.hits === 16) FUN.perform('einen wilden Trommelrhythmus'); return; }
  tone(NOTES[i], NOTES[i] * (id === 'gitarre' ? 0.998 : 1), id === 'gitarre' ? 0.6 : 0.4, id === 'gitarre' ? 0.09 : 0.05, id === 'gitarre' ? 'triangle' : 'square'); if (G.scene === 'world') noise(P.x, P.y, 120);
  I.seq.push(i); if (I.seq.length > 20) I.seq.shift();
  for (const [n, s] of Object.entries(FUN.SONGS)) { const t = I.seq.slice(-s.length); if (t.length === s.length && t.every((v, k) => v === s[k])) { I.seq = []; fst().songs[n] = 1; FUN.perform(`„${n}“`); } } };
FUN.perform = (what) => { const S = fst(); const e = document.getElementById('iinfo'); let t = `🎶 Du spielst ${what}!`; P.stam = 100;
  if (FUN.I.where === 'stage' && S.tip !== G.day) { S.tip = G.day; const tip = R.int(15, 45); P.caps += tip; t += ` Die Gäste klatschen und werfen ${tip} DM in den Hut.`; }
  else if (G.scene === 'world' && safeAt(P.x, P.y) >= 0 && S.cheer !== G.day) { S.cheer = G.day; FAC.add('buerger', 2, 'Musik in der Siedlung'); t += ' Die Bewohner der Siedlung applaudieren.'; if (typeof LIFE2 !== 'undefined' && LIFE2.music) LIFE2.music(); }
  msg(t, 'good'); if (e) e.textContent = t; };

// ---------- 🎣 Anglerwettbewerb (Fischarten & Gewichte) ----------
FUN.FISH = [['Rotauge', 0.15, 0.9, 30], ['Barsch', 0.2, 1.6, 25], ['Brasse', 0.5, 4, 15], ['Karpfen', 1.5, 14, 12], ['Hecht', 1, 11, 9, 'regen'], ['Zander', 1, 8, 7, 'nacht'], ['Aal', 0.4, 3, 6, 'nacht'], ['Wels', 4, 38, 1.5, 'beides'], ['Goldene Forelle', 1, 3.5, 0.4]];
FUN.fishCaught = () => { const night = isNight(), rain = G.weather.rain > 0.3; const W = FUN.FISH.map(f => f[3] * ((f[4] === 'nacht' && night) || (f[4] === 'regen' && rain) ? 3 : 1) * (f[4] === 'beides' ? (night && rain ? 4 : night || rain ? 1.5 : 0.5) : 1));
  let r = R() * W.reduce((a, b) => a + b, 0), i = 0; while (r > W[i]) r -= W[i++]; const f = FUN.FISH[Math.min(i, FUN.FISH.length - 1)]; const kg = +(f[1] + (f[2] - f[1]) * Math.pow(R(), 2.2)).toFixed(2);
  const S = fst(); const old = S.fish[f[0]] || 0; if (kg > old) S.fish[f[0]] = kg; if (!S.fday || S.fday.d !== G.day || kg > S.fday.kg) S.fday = { d: G.day, kg, sp: f[0] };
  msg(`🎣 ${f[0]}, ${kg.toFixed(2).replace('.', ',')} kg${kg > old ? ' – Rekord für diese Art!' : ''}${f[0] === 'Goldene Forelle' ? ' ✨ Ein legendärer Fang!' : ''}`, 'good'); if ((S.rec.angeln || 0) < kg) FUN.rec('angeln', kg, true); };

// ---------- 🍲 Eigene Rezepte ----------
FUN.COMBO = [[['fisch', 'kartoffel'], 'Fisch mit Kartoffeln', 14], [['rohfleisch', 'kartoffel'], 'Braten mit Kartoffeln', 14], [['ei', 'kartoffel'], 'Bauernfrühstück', 12], [['apfel', 'ei'], 'Apfelpfannkuchen', 12], [['mondblume'], 'Mondblumen-Note', 25], [['thunfisch', 'ei'], 'Thunfischomelett', 10], [['karotte', 'kartoffel'], 'Gemüseeintopf', 10]];
FUN.kitchen = () => { const near = DET.fireNear && DET.fireNear() || (G.scene === 'interior') || (G.scene === 'world' && safeAt(P.x, P.y) >= 0); if (!near) { msg('Zum Kochen brauchst du ein Feuer, eine Küche (in Gebäuden) oder eine Siedlung.', 'warn'); return; }
  const foods = [...new Set(P.inv.filter(i => i && ITEMS[i.id].cat === 'food' && i.id !== 'gericht').map(i => i.id))]; FUN.ksel = [];
  UI.info('🍲 Eigenes Rezept kochen', `<p>Wähle 2–3 verschiedene Zutaten und gib deinem Gericht einen Namen. Gute Kombinationen bringen viele Punkte bei Kochwettbewerben.</p>
    <div>${foods.map(id => `<label style="display:inline-block;margin:3px 8px"><input type="checkbox" onchange="FUN.kpick('${id}',this)"> ${ITEMS[id].n}</label>`).join('') || '<p class="muted">Du hast keine Lebensmittel dabei.</p>'}</div>
    <p><input id="kname" maxlength="28" placeholder="Name des Gerichts" style="width:220px"> ${fbtn('FUN.cook()', 'Kochen', 'acc')}</p>`); };
FUN.kpick = (id, el) => { const i = FUN.ksel.indexOf(id); if (el.checked) { if (FUN.ksel.length >= 3) { el.checked = false; return; } FUN.ksel.push(id); } else if (i >= 0) FUN.ksel.splice(i, 1); };
FUN.score = (ing) => { let sc = 0; for (const id of ing) { const d = ITEMS[id]; sc += (d.food || 5) * 0.5 + (d.v || 1) * 0.8; } sc += ing.length === 3 ? 15 : ing.length === 2 ? 6 : 0; const combos = [];
  for (const [need, n, b] of FUN.COMBO) if (need.every(x => ing.includes(x))) { sc += b; combos.push(n); } return [Math.round(Math.min(100, sc)), combos]; };
FUN.cook = () => { const ing = FUN.ksel.slice(); if (ing.length < 2) { msg('Wähle mindestens 2 Zutaten.', 'warn'); return; } if (!ing.every(i => invCount(i))) return; const n = (document.getElementById('kname').value || '').replace(/[<>]/g, '').trim().slice(0, 28) || 'Eintopf à la ' + (CHR.name ? CHR.name() : 'Überlebender');
  for (const i of ing) invTake(i, 1); const [sc, combos] = FUN.score(ing); const it = mkItem('gericht'); if (!invAdd(it)) { const g = { x: P.x, y: P.y, a: 0, item: it }; if (G.scene === 'world') { WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); } else G.I.items.push(g); }
  const S = fst(); const key = ing.slice().sort().join('+'); const old = S.recipes.find(r => r.key === key); if (old) { old.n = n; old.sc = sc; } else { S.recipes.push({ key, n, ing, sc }); if (S.recipes.length > 20) S.recipes.sort((a, b) => b.sc - a.sc).pop(); }
  FUN.rec('kochen', sc, true); AUDIO.S.eat(); UI.info('🍲 ' + fesc(n), `<p>Zutaten: ${ing.map(i => ITEMS[i].n).join(', ')}</p><p>Bewertung: <b>${sc} Punkte</b>${combos.length ? ' · Kombination: ' + combos.join(', ') : ''}</p><p class="muted">Das Gericht liegt in deinem Inventar. Mit einem Gericht im Gepäck kannst du am Wettbewerbsbrett einer Siedlung am Kochwettbewerb teilnehmen.</p>`); };

// ---------- 📷 Fotografie ----------
FUN.photo = () => { if (G.scene !== 'world') { msg('📷 Für den Fotowettbewerb zählen nur Fotos unter freiem Himmel.'); return; } if (FUN.camT > performance.now()) return; FUN.camT = performance.now() + 3000;
  let sc = 10, name = 'Ratingen'; let best = null, bd = 700; for (const s of FUN.spots) { const d = dist(s.x, s.y, P.x, P.y); if (d < bd) { bd = d; best = s; } } if (best) { sc += best.v * (1 - bd / 900); name = best.n; }
  const h = hourNow(); const gold = (h >= 6 && h < 8) || (h >= 18 && h < 20.5); if (gold) sc += 25; else if (isNight()) sc += 6; const w = G.weather; if (w.fog > 0.3) sc += 15; if (w.snow > 0.3) sc += 20; else if (w.rain > 0.3) sc += 8;
  let zc = 0; for (const z of G.zombies) if (z.alive && dist2(z.x, z.y, P.x, P.y) < 500 * 500 && Math.abs(angDiff(P.a, Math.atan2(z.y - P.y, z.x - P.x))) < 0.6) zc++; sc += Math.min(20, zc * 4); sc = Math.round(Math.min(100, sc + R.range(0, 6)));
  let img = null; try { R3.render(); const src = R3.renderer.domElement; const c = document.createElement('canvas'); c.width = 192; c.height = 120; const g = c.getContext('2d'); g.drawImage(src, 0, 0, 192, 120); g.fillStyle = 'rgba(255,240,200,0.12)'; g.fillRect(0, 0, 192, 120); img = c.toDataURL('image/jpeg', 0.6); if (img.length < 1500) img = null; } catch (e) { img = null; }
  const S = fst(); const ph = { n: name + (gold ? ' im goldenen Licht' : w.fog > 0.3 ? ' im Nebel' : w.snow > 0.3 ? ' im Schnee' : isNight() ? ' bei Nacht' : ''), s: sc, d: G.day, img };
  S.album.push(ph); if (S.album.length > 8) { S.album.sort((a, b) => b.s - a.s); S.album.length = 8; } AUDIO.S.reload(); G.cam.flash = 1;
  msg(`📷 Foto „${ph.n}“ – Bewertung ${sc}/100${zc ? ` (${zc} Zombies im Bild!)` : ''}. Album: Freizeit (F9).`, 'good'); FUN.rec('foto', sc, true); };

// ---------- 🏆 Wettbewerbe in den Siedlungen ----------
FUN.CHESS = [['Weiß: König g1, Turm a1 · Schwarz: König g8, Bauern f7, g7, h7', ['Ta8#', 'Ta7', 'Kf2'], 0], ['Weiß: König g6, Dame d1 · Schwarz: König h8', ['Dh5+', 'Dd8#', 'Dg4'], 1], ['Weiß: König g6, Turm b1 · Schwarz: König h8', ['Tb7', 'Kf7', 'Tb8#'], 2],
  ['Weiß: König b6, Dame c1 · Schwarz: König a8', ['Dc8#', 'Dc7', 'Da3+'], 0], ['Weiß: Turm b7, Turm a1, König c1 · Schwarz: König h8', ['Tb8+', 'Ta8#', 'Th1+'], 1], ['Weiß: König g1, Springer g5 · Schwarz: König h8, Turm g8, Bauern g7, h7', ['Sh7', 'Se6', 'Sf7#'], 2]];
FUN.board = (i) => { const b = FUN.boards[i]; if (!b) return; const S = fst(); const w = (k) => S.won[k + i] === G.day ? ' ✔ heute gewonnen' : '';
  UI.info(`🏆 Wettbewerbe – ${fesc(b.n)}`, `<p class="muted">Jeder Wettbewerb kann pro Siedlung einmal am Tag gewonnen werden.</p>
    <div class="opcard"><b>♞ Schachturnier</b> (20 DM Startgeld · 3 Runden Matt in eins)${w('chess')}<br>${fbtn(`FUN.chess(${i})`, 'Antreten')}</div>
    <div class="opcard"><b>🎣 Anglerwettbewerb</b> – dein schwerster Fisch heute: ${S.fday && S.fday.d === G.day ? `${S.fday.sp}, ${S.fday.kg.toFixed(2).replace('.', ',')} kg` : '–'}${w('fish')}<br>${fbtn(`FUN.fishComp(${i})`, 'Fang vorzeigen')}</div>
    <div class="opcard"><b>🍲 Kochwettbewerb</b> – reiche eines deiner Rezepte ein (ein Gericht im Inventar nötig)${w('cook')}<br>${S.recipes.slice().sort((a, b) => b.sc - a.sc).slice(0, 5).map(r => fbtn(`FUN.cookComp(${i},'${r.key}')`, fesc(r.n))).join('') || '<span class="muted">Noch keine eigenen Rezepte (Freizeit F9 → Kochen).</span>'}</div>
    <div class="opcard"><b>📷 Fotowettbewerb</b> – reiche dein bestes Foto ein${w('foto')}<br>${S.album.map((p, j) => fbtn(`FUN.fotoComp(${i},${j})`, `${fesc(p.n)} (${p.s})`)).join('') || '<span class="muted">Noch keine Fotos (Sofortbildkamera benutzen).</span>'}</div>
    <div class="opcard"><b>💪 Armdrücken</b> gegen den Siedlungsmeister${w('arm')}<br>${fbtn(`FUN.armMenu('set',${i})`, 'Herausfordern')}</div>
    <div class="opcard"><b>🧭 Orientierungslauf</b> – 5 Posten nur mit Kompass und Peilung${w('orient')}<br>${fbtn(`FUN.orient(${i})`, 'Start')}</div>`); };
FUN.chess = (i) => { if (fst().won['chess' + i] === G.day) { msg('Das heutige Turnier hast du schon gewonnen.'); return; } if (!FUN.pay(20)) return; const r = RNG((G.day * 131 + i * 17) >>> 0); const L = FUN.CHESS.slice(); const pick = [0, 1, 2].map(() => L.splice(r.int(0, L.length - 1), 1)[0]); FUN.CT = { i, pick, r: 0 }; FUN.chessDraw(); };
FUN.chessDraw = (t) => { const C = FUN.CT; const q = C.pick[C.r]; const opp = ['Herr Lindqvist', 'Die alte Frau Kowalski', 'Großmeister „Turm“ Tobias'][C.r];
  UI.info(`♞ Schachturnier – Runde ${C.r + 1}/3`, `${t ? `<p><b>${t}</b></p>` : ''}<p>Gegner: ${opp}. Weiß am Zug – finde das Matt in einem Zug:</p><div class="paper">${q[0]}</div><p>${q[1].map((m, k) => fbtn(`FUN.chessMove(${k})`, m)).join('')}</p>`); };
FUN.chessMove = (k) => { const C = FUN.CT; if (!C) return; const q = C.pick[C.r]; if (k !== q[2]) { FUN.CT = null; UI.info('♞ Ausgeschieden', `<p>Das war kein Matt (richtig wäre <b>${q[1][q[2]]}</b>). Du scheidest in Runde ${C.r + 1} aus.</p>`); return; }
  C.r++; if (C.r >= 3) { FUN.CT = null; const S = fst(); S.won['chess' + C.i] = G.day; S.chessW = (S.chessW || 0) + 1; P.caps += 200; giveF('pokal'); FUN.rec('schach', S.chessW, true); AUDIO.S.buy(); UI.info('♞ Turniersieg!', `<p>Du gewinnst das Schachturnier von ${fesc(FUN.boards[C.i].n)}! +200 DM und ein Pokal.</p>`); return; } FUN.chessDraw('Matt! Nächste Runde.'); };
const giveF = (id, q) => { const it = mkItem(id, q || 1); if (!invAdd(it)) { const g = { x: P.x, y: P.y, a: 0, item: it }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); } };
const npcBest = (i, k, lo, hi) => { const r = RNG((G.day * 7919 + i * 31 + k) >>> 0); return lo + r() * (hi - lo); };
FUN.fishComp = (i) => { const S = fst(); if (S.won['fish' + i] === G.day) return msg('Heute schon gewonnen.'); if (!S.fday || S.fday.d !== G.day) return msg('Du hast heute noch keinen Fisch gefangen.', 'warn'); const nb = +npcBest(i, 1, 1.2, 8).toFixed(2);
  if (S.fday.kg > nb) { S.won['fish' + i] = G.day; P.caps += 120; AUDIO.S.buy(); UI.info('🎣 Anglerwettbewerb', `<p>Dein ${S.fday.sp} (${S.fday.kg.toFixed(2)} kg) schlägt den besten Fang der Siedlung (${nb.toFixed(2)} kg)! +120 DM</p>`); } else UI.info('🎣 Anglerwettbewerb', `<p>Der beste Fang heute wiegt ${nb.toFixed(2)} kg – deiner nur ${S.fday.kg.toFixed(2)} kg.</p>`); };
FUN.cookComp = (i, key) => { const S = fst(); if (S.won['cook' + i] === G.day) return msg('Heute schon gewonnen.'); const r = S.recipes.find(x => x.key === key); if (!r) return; if (!invCount('gericht')) return msg('Du brauchst ein gekochtes Gericht im Inventar.', 'warn'); invTake('gericht', 1);
  const my = Math.round(r.sc + R.range(-6, 6)), nb = Math.round(npcBest(i, 2, 35, 72)); if (my > nb) { S.won['cook' + i] = G.day; P.caps += 120; AUDIO.S.buy(); } UI.info('🍲 Kochwettbewerb', `<p>Die Jury probiert „${fesc(r.n)}“: <b>${my} Punkte</b>. Bestes Gericht der Siedlung: ${nb} Punkte.</p><p>${my > nb ? 'Du gewinnst! +120 DM' : '„Nicht schlecht – aber da geht noch was.“'}</p>`); };
FUN.fotoComp = (i, j) => { const S = fst(); if (S.won['foto' + i] === G.day) return msg('Heute schon gewonnen.'); const p = S.album[j]; if (!p) return; const nb = Math.round(npcBest(i, 3, 40, 80));
  if (p.s > nb) { S.won['foto' + i] = G.day; P.caps += 100; AUDIO.S.buy(); } UI.info('📷 Fotowettbewerb', `${p.img ? `<img src="${p.img}" style="width:192px;border:6px solid #eee;border-bottom-width:22px">` : ''}<p>„${fesc(p.n)}“: ${p.s} Punkte. Bestes Foto der Siedlung: ${nb} Punkte.</p><p>${p.s > nb ? 'Dein Foto gewinnt! +100 DM' : 'Knapp daneben.'}</p>`); };

// ---------- 🧭 Orientierungslauf ----------
FUN.orient = (i) => { if (FUN.run) return msg('Du bist schon unterwegs.', 'warn'); const b = FUN.boards[i]; const r = RNG((G.day * 977 + i * 131) >>> 0); const posts = []; let px = b.x, py = b.y, tot = 0;
  for (let k = 0; k < 5; k++) { let q = null; for (let t = 0; t < 200 && !q; t++) { const a = r.range(0, TAU), d = r.range(1500, 3200); const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d; if (!inYellow(x, y) || inWater(x, y) || WORLD.bhash.query(x - 60, y - 60, x + 60, y + 60).some(o => pointInOBB(x, y, o, 40))) continue; q = { x, y, d, brg: Math.round((Math.atan2(x - px, -(y - py)) * 180 / Math.PI + 360) % 360) }; }
    if (!q) break; posts.push(q); tot += q.d; px = q.x; py = q.y; }
  if (posts.length < 3) return msg('Heute ist kein Lauf möglich.', 'warn'); UI.close(); FUN.run = { k: 'orient', i, posts, n: 0, t: 0, par: tot / 170 + 30, off: 0 }; msg(`🧭 Orientierungslauf gestartet! Posten 1: ${Math.round(posts[0].d / 10)} m, Peilung ${posts[0].brg}° (0° = Norden). Kompass oben.`, 'good'); };
// ---------- 🏃 / 🏍 Eigene Strecken ----------
FUN.newTrack = (t) => { const S = fst(); if (S.tracks.length >= 8) return msg('Höchstens 8 Strecken – lösche erst eine.', 'warn'); const tr = { id: Date.now() % 1e9, n: (t === 'moto' ? 'Motorradstrecke ' : 'Parcours ') + (S.tracks.length + 1), t, pts: [], best: null, edit: 1 }; S.tracks.push(tr); FUN.edit = tr.id; FUN.panel('tr'); msg('Strecke angelegt. Geh zu den Stellen und setze Punkte (Freizeit F9). Der erste Punkt ist der Start.', 'good'); };
FUN.addPt = (o) => { const tr = fst().tracks.find(t => t.id === FUN.edit); if (!tr || G.scene !== 'world') return; if (tr.pts.length >= 14) return msg('Höchstens 14 Punkte.', 'warn'); const l = tr.pts[tr.pts.length - 1]; if (l && dist(l.x, l.y, P.x, P.y) < 120) return msg('Zu nah am letzten Punkt.', 'warn'); tr.pts.push({ x: Math.round(P.x), y: Math.round(P.y), o }); AUDIO.S.reload(); FUN.panel('tr'); };
FUN.finTrack = () => { const tr = fst().tracks.find(t => t.id === FUN.edit); if (!tr) return; if (tr.pts.length < 3) return msg('Mindestens 3 Punkte nötig.', 'warn'); tr.edit = 0; FUN.edit = null; const nm = document.getElementById('trname'); if (nm && nm.value.trim()) tr.n = nm.value.replace(/[<>]/g, '').trim().slice(0, 30); FUN.panel('tr'); msg(`🚩 Strecke „${tr.n}“ fertig! Geh ${tr.t === 'moto' ? 'mit dem Motorrad' : 'zu Fuß'} zum Start.`, 'good'); };
FUN.delTrack = (id) => { const S = fst(); S.tracks = S.tracks.filter(t => t.id !== id); if (FUN.edit === id) FUN.edit = null; FUN.panel('tr'); };
FUN.startTrack = (tr) => { FUN.run = { k: 'track', tr, i: 1, t: -3.5, pen: 0, off: 0, said: 4, jz: 0 }; msg(`🚩 ${tr.n}: Gleich geht's los …`, 'good'); };

// ---------- Laufende Aktivität (HUD) ----------
FUN.hud = (t) => { let e = document.getElementById('funhud'); if (!t) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'funhud'; document.body.appendChild(e); } e.innerHTML = t; };
FUN.update = (dt) => { if (G.mode !== 'play') return; const r = FUN.run; if (!r) { if (FUN.hudOn) { FUN.hudOn = false; FUN.hud(null); }
    if (G.scene === 'world' && P.car && P.car.model === 'motorrad') for (const tr of fst().tracks) if (tr.t === 'moto' && !tr.edit && dist2(tr.pts[0].x, tr.pts[0].y, P.car.x, P.car.y) < 120 * 120 && Math.hypot(P.car.vx || 0, P.car.vy || 0) < 80) { FUN.startTrack(tr); break; } return; }
  FUN.hudOn = true; const heading = Math.round((Math.atan2(Math.cos(P.a), -Math.sin(P.a)) * 180 / Math.PI + 360) % 360);
  if (r.k === 'orient') { r.t += dt; const q = r.posts[r.n]; const d = dist(q.x, q.y, P.x, P.y); if (d < 80) { r.n++; AUDIO.S.pickup(); if (r.n >= r.posts.length) { FUN.run = null; const tt = +r.t.toFixed(1); FUN.rec('orient', tt); if (tt < r.par && fst().won['orient' + r.i] !== G.day) { fst().won['orient' + r.i] = G.day; P.caps += 120; msg(`🧭 Unter der Bestzeit der Siedlung (${FUN.tfmt(r.par)})! +120 DM`, 'good'); } FUN.hud(null); return; } const nq = r.posts[r.n]; msg(`🧭 Posten ${r.n} gefunden! Posten ${r.n + 1}: ${Math.round(nq.d / 10)} m, Peilung ${nq.brg}°`, 'good'); }
    if (r.t > 1800) { FUN.run = null; msg('🧭 Zeit abgelaufen.', 'warn'); return; }
    FUN.hud(`🧭 Kompass <b>${heading}°</b> ${['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.round(heading / 45) % 8]} · Posten ${r.n + 1}/${r.posts.length}: ${Math.round(q.d / 10)} m auf ${q.brg}° vom ${r.n ? 'letzten Posten' : 'Start'} · ${FUN.tfmt(r.t)}`); return; }
  if (r.k === 'track') { const tr = r.tr, moto = tr.t === 'moto'; r.t += dt; if (r.t < 0) { const s = Math.ceil(-r.t); if (s < r.said) { r.said = s; msg(`🚩 ${s} …`); AUDIO.S.empty(); } FUN.hud(`🚩 ${fesc(tr.n)} · Start in ${s}`); return; } if (r.said > 0) { r.said = 0; msg('🚩 LOS!', 'good'); }
    const okV = moto ? (P.car && P.car.model === 'motorrad') : !P.car; if (!okV) { r.off += dt; if (r.off > 5) { FUN.run = null; msg('🚩 Abgebrochen.', 'warn'); return; } } else r.off = 0; if (r.t > 900) { FUN.run = null; msg('🚩 Zeit abgelaufen.', 'warn'); return; }
    const p = tr.pts[r.i]; const px = moto && P.car ? P.car.x : P.x, py = moto && P.car ? P.car.y : P.y; const d = dist(p.x, p.y, px, py); if ((P.jz || 0) > 8) r.jz = 0.3; r.jz = Math.max(0, (r.jz || 0) - dt);
    if (d < (moto ? 130 : 60)) { if (p.o === 'huerde' && !(r.jz > 0)) { r.pen += 3; msg('Hürde gerissen! +3 s (springen!)', 'warn'); } if (p.o === 'kriech' && !P.sneak) { r.pen += 3; msg('Unter dem Balken musst du durchkriechen! +3 s', 'warn'); } r.i++; AUDIO.S.pickup();
      if (r.i >= tr.pts.length) { FUN.run = null; const tt = +(r.t + r.pen).toFixed(1); const better = tr.best === null || tt < tr.best; if (better) tr.best = tt; msg(`🚩 Ziel! ${fesc(tr.n)}: ${FUN.tfmt(tt)}${r.pen ? ` (inkl. ${r.pen} s Strafe)` : ''}${better ? ' – neue Bestzeit!' : ` (Bestzeit ${FUN.tfmt(tr.best)})`}`, 'good'); if (!moto) P.stam = 100; FUN.hud(null); return; } }
    FUN.hud(`🚩 ${fesc(tr.n)} · Punkt ${r.i}/${tr.pts.length - 1} · ${Math.round(d / 10)} m · ${FUN.tfmt(r.t + r.pen)}${tr.best !== null ? ` · Bestzeit ${FUN.tfmt(tr.best)}` : ''}`); } };
FUN.interact = () => { if (G.scene !== 'world' || P.car) return null; const nr = (o, r) => dist2(o.x, o.y, P.x, P.y) < r * r;
  for (const b of FUN.boards) if (nr(b, 60)) return { t: 'det', label: `[E] 🏆 Wettbewerbe – ${b.n}`, tap: () => FUN.board(b.i) };
  if (!FUN.run) for (const tr of fst().tracks) if (tr.t === 'lauf' && !tr.edit && tr.pts.length && nr(tr.pts[0], 60)) return { t: 'det', label: `[E] 🏃 Parcours „${tr.n}“ starten${tr.best !== null ? ` (Bestzeit ${FUN.tfmt(tr.best)})` : ''}`, tap: () => FUN.startTrack(tr) };
  return null; };
FUN.use = (it) => { if (['gitarre', 'mundharmonika', 'trommel'].includes(it.id)) { FUN.instr(it.id, G.scene === 'interior' && PLC.cur() && PLC.cur().id === 'f_bar' ? 'stage' : ''); return true; }
  if (it.id === 'pokal') { msg(`🏆 Ein Schachpokal. Turniersiege: ${fst().chessW | 0}`); return true; } return false; };
// ---------- Karte & Welt ----------
FUN.mapMarks = () => { const out = []; for (const p of FUN.venues()) out.push({ x: p.x, y: p.y, t: p.d.fun, l: p.n, c: '#ffcc80' }); for (const b of FUN.boards) out.push({ x: b.x, y: b.y, t: '🏆', l: 'Wettbewerbe ' + b.n, c: '#ffd54f' });
  for (const tr of fst().tracks) if (tr.pts.length) out.push({ x: tr.pts[0].x, y: tr.pts[0].y, t: tr.t === 'moto' ? '🏍' : '🚩', l: tr.n, c: '#80cbc4' });
  if (FUN.run && FUN.run.k === 'orient') out.push({ x: FUN.boards[FUN.run.i].x, y: FUN.boards[FUN.run.i].y, t: '🧭', l: 'Start Orientierungslauf', c: '#ff7043' }); return out; };
FUN.objs = () => { if (G.scene !== 'world') return []; const out = []; const near = (o, r = 2600) => Math.abs(o.x - P.x) < r && Math.abs(o.y - P.y) < r;
  for (const b of FUN.boards) if (near(b)) out.push({ key: 'fb' + b.i, k: 'funboard', x: b.x, y: b.y, a: 0 });
  for (const tr of fst().tracks) tr.pts.forEach((p, j) => { if (near(p)) out.push({ key: 'ft' + tr.id + ':' + j + ':' + (FUN.run && FUN.run.tr === tr && FUN.run.i === j ? 'n' : ''), k: j === 0 ? 'trackstart' : p.o === 'huerde' ? 'hurdle' : p.o === 'kriech' ? 'crawlbar' : FUN.run && FUN.run.tr === tr && FUN.run.i === j ? 'trackflag:n' : 'trackflag', x: p.x, y: p.y, a: 0 }); });
  if (FUN.run && FUN.run.k === 'orient') FUN.run.posts.forEach((q, j) => { if (j >= FUN.run.n && dist2(q.x, q.y, P.x, P.y) < 260 * 260) out.push({ key: 'fo' + j, k: 'opost', x: q.x, y: q.y, a: 0 }); }); return out; };
FUN.save = () => { const S = fst(); return S; }; FUN.load = (d) => { G.fun = Object.assign(FUN.fresh(), d && typeof d === 'object' ? d : {}); FUN.run = null; FUN.edit = null; FUN.hud(null); }; FUN.reset = () => { G.fun = FUN.fresh(); FUN.run = null; FUN.edit = null; FUN.hud(null); };

// ---------- Freizeit-Menü (F9) ----------
FUN.panel = (tab) => { FUN.tab = tab || FUN.tab || 'rec'; const S = fst(); const T = { rec: '🏆 Rekorde', tr: '🚩 Strecken', alb: '📷 Album', rez: '🍲 Rezepte', mus: '🎵 Lieder' };
  let h = `<div class="tabs">${Object.entries(T).map(([k, n]) => `<button class="btn${FUN.tab === k ? ' acc' : ''}" style="margin:2px" onclick="FUN.panel('${k}')">${n}</button>`).join('')}</div>`;
  if (FUN.tab === 'rec') { h += `<p class="muted">Persönliche Rekorde${typeof SOC !== 'undefined' && SOC.on() ? ' · Online-Bestenliste pro Disziplin antippen' : ' (online gibt es Bestenlisten gegen andere Spieler)'}.</p>`;
    h += Object.entries(FUN.REC).map(([k, D]) => `<div class="li"><b>${D.i} ${D.n}</b> <span>${S.rec[k] !== undefined ? D.f(S.rec[k]) : '–'}</span> ${typeof SOC !== 'undefined' && SOC.on() ? fbtn(`FUN.top('${k}')`, 'Bestenliste', 'small') : ''}</div>`).join('');
    h += `<p class="muted">Schießtraining: ${Math.round(Math.min(1, S.aim) * 100)} % (bis zu 12 % weniger Streuung) · Armtraining: ${Math.round(Math.min(1, S.arm) * 100)} %</p><div id="ftop"></div>`; }
  if (FUN.tab === 'tr') { const ed = S.tracks.find(t => t.id === FUN.edit);
    if (ed) h += `<div class="opcard"><b>✏ ${fesc(ed.n)}</b> (${ed.t === 'moto' ? 'Motorrad' : 'Parcours'}) · ${ed.pts.length} Punkte<br>Name: <input id="trname" value="${fesc(ed.n)}" maxlength="30"><br>${fbtn("FUN.addPt('fahne')", '🚩 Fahne hier')}${ed.t === 'lauf' ? fbtn("FUN.addPt('huerde')", '🚧 Hürde hier (springen)') + fbtn("FUN.addPt('kriech')", '⎯ Kriechbalken hier (schleichen)') : ''}${fbtn('FUN.finTrack()', '✔ Fertig', 'acc')}</div>`;
    else h += `<p>${fbtn("FUN.newTrack('lauf')", '🏃 Neuer Parcours (zu Fuß)')}${fbtn("FUN.newTrack('moto')", '🏍 Neue Motorradstrecke')}</p>`;
    h += S.tracks.map(t => `<div class="li"><b>${t.t === 'moto' ? '🏍' : '🏃'} ${fesc(t.n)}</b> <span class="muted">${t.pts.length} Punkte · Bestzeit ${t.best !== null ? FUN.tfmt(t.best) : '–'}${t.edit ? ' · in Bearbeitung' : ''}</span> ${t.edit && FUN.edit !== t.id ? fbtn(`FUN.edit=${t.id};FUN.panel('tr')`, 'Bearbeiten', 'small') : ''}${fbtn(`FUN.delTrack(${t.id})`, 'Löschen', 'small')}</div>`).join('') || '<p class="muted">Noch keine eigenen Strecken. Parcours startest du am ersten Punkt mit [E], Motorradstrecken, indem du mit dem Motorrad langsam auf den Start fährst.</p>'; }
  if (FUN.tab === 'alb') h += S.album.length ? `<div class="falb">${S.album.map(p => `<figure>${p.img ? `<img src="${p.img}">` : '<div class="noimg">📷</div>'}<figcaption>${fesc(p.n)}<br><b>${p.s}</b> Punkte · Tag ${p.d}</figcaption></figure>`).join('')}</div>` : '<p class="muted">Noch keine Fotos. Mit der Sofortbildkamera (Gerda verkauft eine) an schönen Orten fotografieren – goldenes Licht, Nebel, Schnee und Zombies im Bild bringen Punkte.</p>';
  if (FUN.tab === 'rez') h += `<p>${fbtn('FUN.kitchen()', '🍲 Eigenes Rezept kochen')}</p>` + (S.recipes.slice().sort((a, b) => b.sc - a.sc).map(r => `<div class="li"><b>${fesc(r.n)}</b> <span class="muted">${r.ing.map(i => ITEMS[i] ? ITEMS[i].n : i).join(' + ')} · ${r.sc} Punkte</span></div>`).join('') || '<p class="muted">Noch keine Rezepte.</p>');
  if (FUN.tab === 'mus') h += `<p class="muted">Gitarre, Mundharmonika oder Trommel aus dem Inventar benutzen. Gespielte Lieder heben die Stimmung – in der Kneipe gibt es Trinkgeld, in Siedlungen Applaus.</p>` + Object.keys(FUN.SONGS).map(n => `<div class="li">${S.songs[n] ? '✔' : '☐'} ${n}</div>`).join('');
  UI.info('🎳 Freizeit', h); };
FUN.top = (k) => SOC.api('fun/top?k=' + k).then(j => { const e = document.getElementById('ftop'); if (!e || !j || !j.ok) return; const D = FUN.REC[k]; e.innerHTML = `<div class="talkh">${D.i} ${D.n} – Online-Bestenliste</div><ol class="optop">${j.rows.map(r => `<li>${fesc(r.name)} – ${D.f(r.val)}</li>`).join('') || '<li>Noch keine Einträge</li>'}</ol>`; });

// ---------- Modelle & Icons ----------
QM.funsign = (bx, g, lam, n, u, arg) => { QM.facade(bx, g); const c = { bar: '#ffb300', bowl: '#e040fb', range: '#43a047' }[arg] || '#fff'; bx(4, 18, 60, '#222', 9, 76, 0); const s = new THREE.Mesh(BOXG, basic(c)); s.scale.set(1, 12, 54); s.position.set(11.2, 85, 0); g.add(s); const l = new THREE.PointLight(c, 0.8, 220); l.position.set(30, 80, 0); g.add(l);
  if (arg === 'bowl') { bx(3, 22, 10, '#fafafa', 9, 96, 0); bx(3, 5, 10.5, '#c62828', 9.2, 104, 0); } if (arg === 'bar') { bx(3, 14, 10, '#ffcc80', 9, 98, 0); } if (arg === 'range') { bx(3, 16, 16, '#fff', 9, 97, 0); bx(3.2, 8, 8, '#c62828', 9.2, 101, 0); } };
QM.billiard = (bx, g) => { bx(100, 26, 56, '#5d4037'); bx(92, 2, 48, '#2e7d32', 0, 26); for (const [x, z] of [[-44, -22], [44, -22], [-44, 22], [44, 22]]) bx(8, 26, 8, '#3e2723', x, 0, z); bx(4, 4, 4, '#fafafa', -20, 28, 0); bx(4, 4, 4, '#e53935', 24, 28, 3); bx(4, 4, 4, '#fdd835', 28, 28, -4); bx(90, 1.5, 1.5, '#d7b98e', 0, 30, 30); };
QM.dartboard = (bx, g) => { bx(3, 30, 30, '#111', 0, 40); bx(3.2, 22, 22, '#f3e5ab', 0, 44); bx(3.4, 12, 12, '#c62828', 0, 49); bx(3.6, 4, 4, '#2e7d32', 0, 53); };
QM.cardtable = (bx, g) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 3, 16), lam2('#1b5e20')); t.position.y = 26; g.add(t); bx(6, 25, 6, '#3e2723'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; bx(14, 16, 14, '#6d4c2f', Math.cos(a) * 40, 0, Math.sin(a) * 40); } bx(8, 1, 12, '#fafafa', 6, 28, 0); bx(8, 1, 12, '#fafafa', -10, 28, 6); };
QM.armtable = (bx, g) => { bx(30, 34, 24, '#6d4c2f'); bx(4, 6, 4, '#bbb', -10, 34); bx(4, 6, 4, '#bbb', 10, 34); bx(14, 16, 14, '#4e342e', -28, 0); bx(14, 16, 14, '#4e342e', 28, 0); };
QM.barcounter = (bx, g) => { bx(30, 36, 120, '#5d4037'); bx(34, 3, 124, '#8d6e4a', 0, 36); for (let i = 0; i < 6; i++) bx(4, 12, 4, ['#2e7d32', '#ffb300', '#6d4c41'][i % 3], -6, 39, -50 + i * 20); bx(10, 60, 110, '#3e2723', -30, 0); for (let i = 0; i < 10; i++) bx(4, 10, 4, ['#1565c0', '#2e7d32', '#ffb300', '#c62828'][i % 4], -24, 30 + (i % 2) * 18, -45 + i * 10); };
QM.stage = (bx, g) => { bx(80, 10, 60, '#4e342e'); bx(3, 50, 3, '#333', -20, 10, -20); bx(10, 10, 2, '#222', -20, 60, -20); bx(20, 14, 20, '#c62828', 20, 10, 10); const l = new THREE.PointLight('#ff8a65', 0.6, 200); l.position.set(0, 80, 0); g.add(l); };
QM.jukebox = (bx, g) => { bx(26, 44, 18, '#8d6e4a'); bx(22, 14, 18.5, '#ffb300', 0, 28); bx(18, 8, 18.7, '#e040fb', 0, 10); };
QM.lane = (bx, g, lam, n, u, arg) => { bx(70, 2, 300, '#c8a070', 0, 0); bx(8, 6, 300, '#333', -39, 0); bx(8, 6, 300, '#333', 39, 0); if (arg !== 'x') for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) bx(4, 14, 4, '#fafafa', (i - r / 2) * 10, 2, -110 - r * 9); else { bx(4, 4, 14, '#fafafa', 6, 2, -100); bx(4, 4, 14, '#fafafa', -10, 2, -120); bx(30, 3, 20, '#555', 0, 2, 40); } bx(70, 40, 10, '#222', 0, 0, -150); };
QM.counter2 = (bx, g) => { bx(70, 34, 26, '#455a64'); bx(74, 3, 30, '#90a4ae', 0, 34); for (let i = 0; i < 5; i++) bx(8, 6, 14, ['#c62828', '#1565c0', '#fafafa'][i % 3], -28 + i * 14, 37, 0); };
QM.rangetarget = (bx, g) => { bx(2, 60, 2, '#555', 0, 0); bx(3, 30, 30, '#f5f5f5', 0, 50); bx(3.2, 20, 20, '#c62828', 0, 55); bx(3.4, 10, 10, '#f5f5f5', 0, 60); bx(3.6, 4, 4, '#c62828', 0, 63); };
QM.rangebooth = (bx, g) => { bx(4, 40, 40, '#6d6a5a', -40, 0); bx(4, 40, 40, '#6d6a5a', 40, 0); bx(80, 4, 22, '#8d7a55', 0, 30, -12); bx(12, 6, 6, '#ff7043', 0, 46, -16); };
QM.trophycase = (bx, g) => { bx(40, 70, 20, '#4e342e'); const gl = new THREE.Mesh(BOXG, basic('#b3e5fc', 0.3)); gl.scale.set(36, 50, 1); gl.position.set(0, 45, 10.5); g.add(gl); for (let i = 0; i < 3; i++) bx(6, 12, 6, '#ffd54f', -12 + i * 12, 40, 0); };
QM.funboard = (bx, g) => { bx(4, 90, 4, '#5a4026', -30, 0); bx(4, 90, 4, '#5a4026', 30, 0); bx(70, 50, 4, '#6d4c2f', 0, 44); bx(60, 40, 4.4, '#efe6c8', 0, 49); bx(12, 12, 4.6, '#ffd54f', 0, 76); };
QM.trackstart = (bx, g) => { bx(4, 120, 4, '#333', 0, 0, -60); bx(4, 120, 4, '#333', 0, 0, 60); for (let i = 0; i < 10; i++) bx(4, 10, 12, i % 2 ? '#111' : '#fff', 0, 110, -54 + i * 12); };
QM.trackflag = (bx, g, lam, n, u, arg) => { bx(3, 80, 3, '#ccc', 0, 0); bx(2, 22, 30, arg === 'n' ? '#76ff03' : '#ff7043', 0, 56, 15); };
QM.hurdle = (bx, g) => { bx(4, 36, 4, '#eee', 0, 0, -40); bx(4, 36, 4, '#eee', 0, 0, 40); bx(4, 8, 84, '#e53935', 0, 30, 0); };
QM.crawlbar = (bx, g) => { bx(4, 30, 4, '#5a4026', 0, 0, -50); bx(4, 30, 4, '#5a4026', 0, 0, 50); bx(6, 6, 104, '#8d6e4a', 0, 26, 0); };
QM.opost = (bx, g) => { bx(3, 60, 3, '#999', 0, 0); bx(18, 18, 18, '#ff7043', 0, 50); bx(18.4, 9, 18.4, '#fafafa', 0, 50); };
XICON.gitarre = (c) => { c.fillStyle = '#a0522d'; c.beginPath(); c.ellipse(24, 42, 14, 12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(32, 30, 10, 9, 0, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(27, 37, 4, 0, 7); c.fill(); c.strokeStyle = '#5d4037'; c.lineWidth = 4; c.beginPath(); c.moveTo(34, 26); c.lineTo(54, 8); c.stroke(); };
XICON.mundharmonika = (c) => { c.fillStyle = '#b0bec5'; c.fillRect(8, 24, 48, 16); c.fillStyle = '#455a64'; for (let i = 0; i < 8; i++) c.fillRect(11 + i * 5.6, 30, 3, 5); };
XICON.trommel = (c) => { c.fillStyle = '#c62828'; c.fillRect(12, 24, 40, 26); c.fillStyle = '#eee'; c.beginPath(); c.ellipse(32, 24, 20, 7, 0, 0, 7); c.fill(); c.strokeStyle = '#ffd54f'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(12 + i * 10, 28); c.lineTo(17 + i * 10, 48); c.stroke(); } };
XICON.gericht = (c) => { c.fillStyle = '#eceff1'; c.beginPath(); c.ellipse(32, 40, 26, 10, 0, 0, 7); c.fill(); c.fillStyle = '#a1662f'; c.beginPath(); c.ellipse(32, 36, 16, 7, 0, 0, 7); c.fill(); c.fillStyle = '#7cb342'; c.fillRect(26, 31, 5, 3); c.fillStyle = '#e53935'; c.fillRect(35, 33, 4, 3); };
XICON.pokal = (c) => { c.fillStyle = '#ffd54f'; c.beginPath(); c.moveTo(18, 12); c.lineTo(46, 12); c.lineTo(40, 34); c.lineTo(24, 34); c.fill(); c.fillRect(29, 34, 6, 10); c.fillRect(20, 44, 24, 6); };
XICON.bier = (c) => { c.fillStyle = '#5d4037'; c.fillRect(24, 18, 16, 34); c.fillRect(28, 10, 8, 10); c.fillStyle = '#ffd54f'; c.fillRect(24, 28, 16, 12); };
