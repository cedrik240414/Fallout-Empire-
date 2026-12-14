// ===== Etappe 11: Siedlungsleben =====
// Bewohner der Außenposten: Familien mit Kindern, Berufe (Koch, Handwerker, Wache, Bauer, Sanitäter, Lehrer, Händler),
// Tagesabläufe, Freundschaften und Streit, Verletzungen und Versorgung, Erinnerungen an den Spieler, Handelsaufträge,
// Patrouillen, Ausbildung, Moral & Sicherheit, Geburtstage, Auswanderung mit Abschiedsbriefen und Rückkehr.
'use strict';
const LIFE2 = SEC.mod({ name: 'siedl', res: [], posts: [] });
{ // eigener Gültigkeitsbereich für Hilfsnamen
const lst = () => G.siedl || (G.siedl = LIFE2.fresh());
LIFE2.fresh = () => ({ p: {}, r: {}, rel: {}, q: {}, letters: [], day: null, hr: null, orders: {}, pat: null });
const sesc = (s) => mesc(s);
LIFE2.PROF = {
  koch: { n: 'Koch', i: '🍲', w: 'Kocht für alle am Feuer', want: [['kartoffel', 3], ['rohfleisch', 2], ['suppe', 3], ['karotte', 3], ['fisch', 2]] },
  handwerker: { n: 'Handwerker', i: '🔨', w: 'Repariert Zäune und Zelte', want: [['bretter', 4], ['klebeband', 2], ['werkzeug', 1]] },
  wache: { n: 'Wache', i: '🛡', w: 'Hält Wache und patrouilliert', want: [['9mm', 30], ['verband', 2]] },
  bauer: { n: 'Bäuerin', nm: 'Bauer', i: '🌱', w: 'Bestellt das kleine Feld', want: [['saat_kartoffel', 2], ['saat_karotte', 2], ['saat_tomate', 2]] },
  sanitaeter: { n: 'Sanitäter', i: '⚕', w: 'Versorgt Verletzte', want: [['verband', 3], ['medkit', 1]] },
  lehrer: { n: 'Lehrerin', nm: 'Lehrer', i: '📖', w: 'Unterrichtet die Kinder', want: [['schulrucksack', 1], ['batterie', 2]] },
  haendler: { n: 'Händler', i: '⚖', w: 'Tauscht Waren', want: [['zigaretten', 3], ['uhr', 1], ['schmuck', 1]] },
  rentner: { n: 'Rentner', i: '🪑', w: 'Erzählt Geschichten von früher', want: [['zigaretten', 2], ['kofferradio', 1]] },
  kind: { n: 'Kind', i: '🧸', w: 'Spielt und lernt', want: [['schoko', 1], ['apfel', 2]] },
};
const SUR = ['Schmitz', 'Becker', 'Hoffmann', 'Krüger', 'Wagner', 'Schulte', 'Peters', 'Kaiser', 'Lange', 'Brandt', 'Vogel', 'Jansen', 'Kühn', 'Arslan', 'Nowak', 'Weber', 'Heinen', 'Esser', 'Lorenz', 'Yılmaz', 'Kowalski', 'Theisen'];
const FM = ['Jürgen', 'Klaus', 'Dirk', 'Thomas', 'Mehmet', 'Stefan', 'Rainer', 'Frank', 'Uwe', 'Bernd', 'Andreas', 'Piotr', 'Heinz', 'Ralf'];
const FF = ['Petra', 'Sabine', 'Monika', 'Ayşe', 'Claudia', 'Andrea', 'Birgit', 'Karin', 'Silke', 'Anja', 'Elke', 'Gabi', 'Marta', 'Ute'];
const KM = ['Leon', 'Tim', 'Finn', 'Jonas', 'Emre', 'Max', 'Paul', 'Ben'], KF = ['Lena', 'Mia', 'Lea', 'Emma', 'Zeynep', 'Sophie', 'Hanna', 'Lina'];
const TRAITS = ['fröhlich', 'mürrisch', 'ängstlich', 'mutig', 'neugierig', 'ruhig', 'gesprächig', 'stur'];
const DEST = ['zu Verwandten nach Mettmann', 'Richtung Küste', 'in den Süden, wo es wärmer ist', 'nach Düsseldorf ins Lager am Rhein', 'in die Eifel', 'zu einer Gemeinschaft im Sauerland'];
const SPOT = { fire: [70, 30], kitchen: [105, 62], work: [-150, 95], field: [-120, -170], school: [150, 140], med: [-30, 175], trade: [205, -45], play: [30, -70] };
const tentPos = (j) => { const a = -2.4 + j * 1.15; return [Math.cos(a) * 215, Math.sin(a) * 215, a]; };
const SKIN = ['#e8c0a0', '#e0b48c', '#c99a74', '#a8784f', '#8a5a3a', '#f0cfae'], HAIR = ['#3a2a1a', '#1a1a1a', '#6a4a2a', '#b08a4a', '#888888', '#d8c090', '#7a3a1a'];
const SHIRT = ['#5a6a7a', '#7a3a3a', '#3a6a4a', '#8a7a4a', '#4a4a6a', '#6a5a4a', '#a0603a', '#3a5a7a', '#7a6a8a'];

LIFE2.gen = (seed) => { const rng = RNG(((seed || 1) ^ 0x51ed1) >>> 0); LIFE2.res = []; LIFE2.posts = [];
  WORLD.safes.forEach((s, si) => { if (s.bunker) return; const pi = LIFE2.posts.length; const post = { i: pi, si, s, n: s.n, fams: [] }; LIFE2.posts.push(post);
    const nf = rng.int(2, 3), profs = ['wache', 'koch', 'handwerker']; const extra = ['bauer', 'sanitaeter', 'lehrer', 'haendler', 'wache']; for (let k = 0; k < 3; k++) profs.push(extra.splice(rng.int(0, extra.length - 1), 1)[0]);
    let pk = 0, rid = 0; const used = new Set();
    for (let f = 0; f < nf; f++) { let sur; do sur = rng.pick(SUR); while (used.has(sur)); used.add(sur); const fam = { id: `${pi}_${f}`, sur, mem: [] }; post.fams.push(fam);
      const adults = f === 0 || rng() < 0.7 ? 2 : 1; const kids = rng.int(0, 2) + (f === 0 ? 1 : 0); const old = rng() < 0.25;
      const mk = (o) => { const n = Object.assign({ id: `r${pi}_${rid++}`, pi, fam: fam.id, sur, ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0, t: 0, res: 1, a: rng.range(0, TAU), bday: rng.int(1, 30), trait: rng.pick(TRAITS) }, o);
        n.look = LK(rng.pick(SKIN), rng.pick(SHIRT), rng.pick(['#2e2e34', '#3a3a4a', '#4a3a2a', '#2a3a4a']), o.age > 64 ? '#cccccc' : rng.pick(HAIR)); n.x = s.x + rng.range(-100, 100); n.y = s.y + rng.range(-100, 100); LIFE2.res.push(n); return n; };
      for (let a = 0; a < adults; a++) { const fem = a === 1 ? rng() < 0.8 : rng() < 0.5; const prof = profs[pk++ % profs.length]; mk({ fn: rng.pick(fem ? FF : FM), fem, age: rng.int(24, 58), prof, kid: false }); }
      for (let k = 0; k < kids; k++) { const fem = rng() < 0.5; mk({ fn: rng.pick(fem ? KF : KM), fem, age: rng.int(5, 13), prof: 'kind', kid: true, sc: 0.68 }); }
      if (old) { const fem = rng() < 0.5; mk({ fn: rng.pick(fem ? FF : FM), fem, age: rng.int(66, 84), prof: 'rentner', kid: false }); }
    }
    for (const n of LIFE2.res) if (n.pi === pi) { n.name = `${n.fn} ${n.sur}`; const P0 = LIFE2.PROF[n.prof]; n.pn = n.fem && P0.n ? P0.n : (P0.nm || P0.n); if (n.prof === 'wache') n.w = rng() < 0.5 ? 'glock' : 'p99'; }
  });
  // Ausgangsbeziehungen (deterministisch)
  LIFE2.rel0 = {}; for (const p of LIFE2.posts) { const L = LIFE2.res.filter(n => n.pi === p.i && !n.kid); for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const A = L[a], B = L[b]; LIFE2.rel0[rk(A, B)] = A.fam === B.fam ? 70 : Math.round(rng.range(-45, 50)); } } };
const rk = (a, b) => a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
LIFE2.rel = (a, b) => { const S = lst(), k = rk(a, b); return S.rel[k] !== undefined ? S.rel[k] : (LIFE2.rel0[k] !== undefined ? LIFE2.rel0[k] : (a.fam === b.fam ? 70 : 10)); };
LIFE2.addRel = (a, b, v) => { lst().rel[rk(a, b)] = clamp(LIFE2.rel(a, b) + v, -100, 100); };
const pst2 = (i) => { const S = lst(); return S.p[i] || (S.p[i] = { mor: 60, sec: 55, low: 0, hist: [], away: [] }); };
const rs = (n) => { const S = lst(); return S.r[n.id] || (S.r[n.id] = { lvl: 1, inj: 0, mem: [], gift: -1, chat: -1, play: -1 }); };
LIFE2.here = (n) => !pst2(n.pi).away.includes(n.fam);
LIFE2.of = (pi) => LIFE2.res.filter(n => n.pi === pi && LIFE2.here(n));
LIFE2.byId = (id) => LIFE2.res.find(n => n.id === id);
const hist = (pi, t) => { const h = pst2(pi).hist; h.unshift({ d: G.day, t }); if (h.length > 12) h.length = 12; };
LIFE2.mem = (n, t) => { const m = rs(n).mem; m.unshift({ d: G.day, t }); if (m.length > 5) m.length = 5; };
const adj = (pi, k, v) => { const p = pst2(pi); p[k] = clamp(p[k] + v, 0, 100); };
const near = (pi, r = 1800) => { const p = LIFE2.posts[pi]; return G.scene === 'world' && dist2(p.s.x, p.s.y, P.x, P.y) < r * r; };
const bdayToday = (n) => ((G.day - 1) % 30) + 1 === n.bday;
LIFE2.postAt = (x, y) => LIFE2.posts.findIndex(p => dist2(p.s.x, p.s.y, x, y) < p.s.r * p.s.r);
LIFE2.cur = () => { let b = 0, bd = 1e18; LIFE2.posts.forEach((p, i) => { const d = dist2(p.s.x, p.s.y, P.x, P.y); if (d < bd) { bd = d; b = i; } }); return b; };

// ---------- Tagesablauf ----------
LIFE2.threat = (p) => { for (const z of G.zombies) if (z.alive && !(z.T && z.T.animal) && dist2(z.x, z.y, p.s.x, p.s.y) < (p.s.r + 160) ** 2) return z; return null; };
LIFE2.target = (n, h, p, thr) => { const s = p.s, st = rs(n), j = +n.fam.split('_')[1]; const [tx, ty] = tentPos(j); const home = [s.x + tx * 0.8, s.y + ty * 0.8];
  const id = +n.id.split('_')[1]; const ring = (k, r) => { const a = k + (G.time / 60) * 0.18 * (id % 2 ? 1 : -1) + id; return [s.x + Math.cos(a) * r, s.y + Math.sin(a) * r]; };
  const spot = (k, sp = 26) => [s.x + SPOT[k][0] + Math.cos(id * 2.4) * sp, s.y + SPOT[k][1] + Math.sin(id * 2.4) * sp];
  if (st.inj) return { at: home, lie: 1 };
  if (thr) { if (n.prof === 'wache') return { at: [thr.x, thr.y], fight: 1 }; return { at: home, flee: 1 }; }
  const pat = lst().pat; if (pat && pat.g === n.id) return { at: [P.x - 40, P.y + 30], run: 1 };
  const night = h < 6 || h >= 22; const party = LIFE2.of(p.i).some(o => bdayToday(o)) && h >= 18 && h < 22;
  const Q = lst().q[p.i]; if (Q && Q.d === G.day && (Q.a === n.id || Q.b === n.id) && h >= 9 && h < 20 && !night) { const o = LIFE2.byId(Q.a === n.id ? Q.b : Q.a); return { at: [s.x - 90 + (Q.a === n.id ? -18 : 18), s.y - 40], ge: Q.a === n.id ? 'zeigen' : 'stopp', face: o }; }
  if (n.prof === 'wache' && (night ? id % 2 === 0 : id % 2 === 1 || (h >= 7.5 && h < 12))) return { at: ring(0, 290), patrol: 1 };
  if (night) return { at: home, sleep: 1 };
  if (h < 7.5 || (h >= 12 && h < 13) || h >= 18) return { at: spot('fire', 48 + (id % 3) * 10), ge: party ? (n.kid ? 'jubeln' : 'klatschen') : null, eat: 1 };
  if (n.kid) { if (h < 12 && LIFE2.of(p.i).some(o => o.prof === 'lehrer' && !rs(o).inj)) return { at: spot('school', 30), school: 1 }; return { at: ring(0, 90 + (id % 3) * 25), run: 1, play: 1 }; }
  const W = { koch: 'kitchen', handwerker: 'work', bauer: 'field', sanitaeter: 'med', lehrer: 'school', haendler: 'trade', rentner: 'fire', wache: 'fire' }[n.prof];
  return { at: spot(W, n.prof === 'lehrer' ? 0 : 18), work: 1 }; };
LIFE2.step = (n, dt, p, h, thr) => { const T = LIFE2.target(n, h, p, thr); n.T = T; n.sleep = !!T.lie; n.hide = !!T.sleep; n.ge = T.ge || (T.play && Math.sin(G.time * 0.3 + n.age) > 0.8 ? 'winken' : null);
  const [tx, ty] = T.at; const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy); const fast = T.flee || T.run || T.fight;
  if (T.sleep && d > 260) { n.x = tx; n.y = ty; }
  if (d > (T.fight ? 160 : 10) && !T.lie) { const v = Math.min(d, (fast ? 95 : 40) * dt * (n.kid ? 1.1 : 1)); n.x += dx / d * v; n.y += dy / d * v; n.a = Math.atan2(dy, dx); n.mv = true; n.sp = !!fast; n.ph += dt * (fast ? 14 : 8); }
  else { n.mv = false; n.sp = false; if (T.face) n.a = Math.atan2(T.face.y - n.y, T.face.x - n.x); else if (T.eat) n.a = Math.atan2(p.s.y + SPOT.fire[1] - n.y, p.s.x + SPOT.fire[0] - n.x); }
  if (T.lie) { n.x += (tx - n.x) * Math.min(1, dt * 3); n.y += (ty - n.y) * Math.min(1, dt * 3); }
  n.kick = Math.max(0, n.kick - dt * 6); n.fireT -= dt;
  // Wachen verteidigen
  if (n.prof === 'wache' && thr && n.fireT <= 0) { let best = null, bd = (300 + rs(n).lvl * 40) ** 2; for (const z of G.zombies) { if (!z.alive || (z.T && z.T.animal)) continue; const dd = dist2(z.x, z.y, n.x, n.y); if (dd < bd) { bd = dd; best = z; } }
    if (best) { n.a = Math.atan2(best.y - n.y, best.x - n.x); n.fireT = 1.1 - rs(n).lvl * 0.15; n.kick = 1; if (R() < 0.55 + rs(n).lvl * 0.12) { const st0 = best.state; LIFE2.gHit = 1; hitZombie(best, 22 + rs(n).lvl * 10, Math.cos(n.a), Math.sin(n.a), 20); LIFE2.gHit = 0; best.state = st0; } if (dist2(n.x, n.y, P.x, P.y) < 1400 * 1400) AUDIO.S.shot(n.w); } }
  // Zombies verletzen Bewohner
  if (thr && !rs(n).inj) for (const z of G.zombies) if (z.alive && !(z.T && z.T.animal) && dist2(z.x, z.y, n.x, n.y) < 34 * 34 && R() < dt * (n.kid ? 0.9 : 0.6)) { LIFE2.hurt(n, 'von einem Zombie gebissen'); break; } };
LIFE2.hurt = (n, why) => { const st = rs(n); if (st.inj) return; st.inj = 1; st.injD = G.day; st.why = why; adj(n.pi, 'mor', n.kid ? -12 : -6); hist(n.pi, `${n.name} wurde ${why}.`);
  if (near(n.pi, 2200)) { msg(`🤕 ${n.kid ? 'Das Kind ' : ''}${n.name} wurde ${why}! Mit Verband oder Erste-Hilfe-Kasten versorgen.`, 'warn'); AUDIO.S.hurt(); } };
LIFE2.heal = (n, by) => { const st = rs(n); st.inj = 0; delete st.why; if (by) { LIFE2.mem(n, 'hat mich verarztet, als ich verletzt war'); adj(n.pi, 'mor', 5); FAC.add('buerger', 1, 'Verletzte versorgt'); } };

// ---------- Ereignisse ----------
LIFE2.daily = () => { const S = lst(); for (const p of LIFE2.posts) { const P2 = pst2(p.i), L = LIFE2.of(p.i), r = RNG((G.day * 7349 + p.i * 131) >>> 0);
    const guards = L.filter(n => n.prof === 'wache' && !rs(n).inj); const gpow = guards.reduce((a, n) => a + rs(n).lvl, 0);
    const secT = Math.min(88, 34 + gpow * 10 + (L.some(n => n.prof === 'handwerker' && !rs(n).inj) ? 6 : 0) - Math.min(10, G.day / 6)); adj(p.i, 'sec', (secT - P2.sec) * 0.15);
    if (P2.sec < 45 && r() < (45 - P2.sec) / 70 && L.length) { const v = r.pick(L.filter(n => n.prof !== 'wache').concat(L)); hist(p.i, 'Nächtlicher Zombieangriff auf das Lager.'); LIFE2.hurt(v, 'beim nächtlichen Angriff verletzt'); adj(p.i, 'sec', -4); }
    for (const n of L) { const st = rs(n); if (st.inj && G.day - st.injD >= (L.some(o => o.prof === 'sanitaeter' && !rs(o).inj && o !== n) ? 1 : 3)) { LIFE2.heal(n); hist(p.i, `${n.name} ist wieder auf den Beinen.`); } }
    const koch = L.find(n => n.prof === 'koch' && !rs(n).inj); const morT = 48 + (koch ? rs(koch).lvl * 5 : -10) + (P2.sec - 50) * 0.3 + (L.some(n => n.prof === 'lehrer') ? 3 : 0); adj(p.i, 'mor', (morT - P2.mor) * 0.15);
    // Streit vom Vortag
    const Q = S.q[p.i]; if (Q && Q.d < G.day) { const a = LIFE2.byId(Q.a), b = LIFE2.byId(Q.b); if (a && b) { if (r() < 0.3) { LIFE2.addRel(a, b, 15); hist(p.i, `${a.name} und ${b.name} haben sich von selbst wieder vertragen.`); } else { LIFE2.addRel(a, b, -10); adj(p.i, 'mor', -4); hist(p.i, `Der Streit zwischen ${a.name} und ${b.name} schwelt weiter.`); } } delete S.q[p.i]; }
    // Neuer Streit / neue Freundschaft
    const ad = L.filter(n => !n.kid); if (ad.length >= 2) { let lo = null, lv = 1e9; for (let a = 0; a < ad.length; a++) for (let b = a + 1; b < ad.length; b++) if (ad[a].fam !== ad[b].fam) { const v = LIFE2.rel(ad[a], ad[b]) + r() * 30; if (v < lv) { lv = v; lo = [ad[a], ad[b]]; } }
      if (lo && r() < (P2.mor < 45 ? 0.6 : 0.33)) { const why = r.pick(['die Essensrationen', 'die Nachtwache', 'einen verschwundenen Werkzeugkasten', 'laute Musik nach Mitternacht', 'die Erziehung der Kinder', 'wer das Wasser holen muss', 'einen alten Kredit von vor dem Ausbruch']); S.q[p.i] = { a: lo[0].id, b: lo[1].id, why, d: G.day }; hist(p.i, `Streit zwischen ${lo[0].name} und ${lo[1].name} über ${why}.`); }
      const f = [r.pick(ad), r.pick(ad)]; if (f[0] !== f[1]) { LIFE2.addRel(f[0], f[1], 6); if (LIFE2.rel(f[0], f[1]) >= 60 && f[0].fam !== f[1].fam && !(S.fr || (S.fr = {}))[rk(f[0], f[1])]) { S.fr[rk(f[0], f[1])] = 1; hist(p.i, `${f[0].name} und ${f[1].name} sind gute Freunde geworden.`); } } }
    // Geburtstage
    for (const n of L) if (bdayToday(n)) hist(p.i, `🎂 ${n.name} hat heute Geburtstag${n.kid ? ` und wird ${n.age + 1}` : ''}.`);
    // Handelsaufträge
    const pool = L.filter(n => !rs(n).inj); S.orders[p.i] = []; for (let k = 0; k < 2 && pool.length; k++) { const n = pool.splice(r.int(0, pool.length - 1), 1)[0]; const [id, q] = r.pick(LIFE2.PROF[n.prof].want); if (!ITEMS[id]) continue; S.orders[p.i].push({ n: n.id, id, q, pay: Math.round(25 + (ITEMS[id].v || 2) * q * 1.6), done: 0 }); }
    // Auswandern / Rückkehr
    if (P2.sec < 25 || P2.mor < 25) P2.low++; else P2.low = 0;
    const famsHere = p.fams.filter(f => !P2.away.includes(f.id));
    if (P2.low >= 2 && famsHere.length > 1) { const f = famsHere.slice().sort((a, b) => LIFE2.famBond(a) - LIFE2.famBond(b))[0]; LIFE2.leave(p, f, P2.sec < 25 ? 'sec' : 'mor', r); P2.low = 0; }
    else if (P2.away.length && P2.mor > 70 && P2.sec > 60 && r() < 0.4) { const fid = P2.away.shift(); const f = p.fams.find(x => x.id === fid); const n = LIFE2.res.find(x => x.fam === fid && !x.kid); hist(p.i, `Familie ${f.sur} ist zurückgekehrt.`); adj(p.i, 'mor', 6);
      S.letters.unshift({ d: G.day, from: n.name, post: p.n, t: `Wir haben gehört, dass es in ${p.n} wieder sicher ist. Also sind wir zurück – danke, dass du durchgehalten hast. Die Kinder wollten sofort zum Feuer.` }); msg(`🏕 Familie ${f.sur} ist nach ${p.n} zurückgekehrt.`, 'good'); }
  } };
LIFE2.famBond = (f) => LIFE2.res.filter(n => n.fam === f.id).reduce((a, n) => a + rs(n).mem.length * 10, 0) + (f.sur.length % 3);
LIFE2.leave = (p, f, why, r) => { const S = lst(), P2 = pst2(p.i); P2.away.push(f.id); const mem = LIFE2.res.filter(n => n.fam === f.id); const ad = mem.find(n => !n.kid) || mem[0]; const kids = mem.filter(n => n.kid);
  const m = mem.map(n => rs(n).mem[0]).find(Boolean); const dest = (r || R).pick ? (r || R).pick(DEST) : DEST[0];
  const t = `${why === 'sec' ? `Es ist nicht mehr sicher in ${p.n}. Letzte Nacht waren die Toten wieder am Zaun, und ${kids.length ? `${kids[0].fn} hat bis zum Morgen geweint` : 'keiner von uns hat geschlafen'}.` : `Die Stimmung in ${p.n} ist am Boden. Jeden Tag Streit, jeden Tag weniger Hoffnung.`} Wir gehen ${dest}.`
    + (m ? ` Ich werde nie vergessen: Du ${m.t.replace(/^hat /, 'hast ').replace(/^ist /, 'bist ')}.` : ' Wir haben uns nicht oft gesehen, aber du warst immer da draußen und hast gekämpft. Das hat uns Mut gemacht.') + ` Pass auf dich auf. Vielleicht sehen wir uns wieder, wenn es hier besser wird.`;
  S.letters.unshift({ d: G.day, from: ad.name, post: p.n, t }); if (S.letters.length > 15) S.letters.length = 15; hist(p.i, `Familie ${f.sur} ist ausgewandert.`); adj(p.i, 'mor', -6);
  for (const n of mem) { const st = rs(n); st.inj = 0; } msg(`✉ Familie ${f.sur} hat ${p.n} verlassen und dir einen Abschiedsbrief hinterlassen (Siedlung – F10).`, 'warn'); };
// Zombie-Vorstöße, solange der Spieler in der Nähe ist
LIFE2.raid = (p, n) => { const pts = []; const a0 = R.range(0, TAU); for (let k = 0; k < n; k++) { const a = a0 + R.range(-0.5, 0.5); const z = mkZombie(p.s.x + Math.cos(a) * 560, p.s.y + Math.sin(a) * 560, 'walker'); z.set = p.i; z.raid = 1; G.zombies.push(z); pts.push(z); }
  noise(p.s.x, p.s.y, 700); LIFE2.rd = { i: p.i, zs: pts, k0: G.stats.kills, hurt: 0 }; hintOnce('raid', 'Zombies greifen Außenposten an: Die Kinder laufen in die Zelte, die Wachen schießen – hilf ihnen!');
  msg(`⚠ Zombies nähern sich ${p.n}! Schütze die Kinder!`, 'warn'); };
LIFE2.music = () => { const i = LIFE2.postAt(P.x, P.y); if (i < 0) return; adj(i, 'mor', 4); hist(i, 'Abends wurde am Feuer Musik gespielt.'); for (const n of LIFE2.of(i)) if (n.kid && dist2(n.x, n.y, P.x, P.y) < 300 * 300) n.ge = 'jubeln'; };

// ---------- Update ----------
LIFE2.update = (dt) => { if (G.mode !== 'play' || !LIFE2.posts.length) return; const S = lst();
  if (S.day === null) S.day = G.day; if (G.day !== S.day) { const k = Math.min(3, Math.max(1, G.day - S.day)); for (let i = 0; i < k; i++) LIFE2.daily(); S.day = G.day; }
  const h = hourNow(), hr = Math.floor(G.time / 60);
  if (S.hr !== hr) { S.hr = hr; if (G.scene === 'world' && !LIFE2.rd) { const i = LIFE2.cur(); const p = LIFE2.posts[i]; if (p && near(i, 1500) && R() < (1 - pst2(i).sec / 100) * (isNight() ? 0.35 : 0.15)) LIFE2.raid(p, R.int(2, 3 + Math.floor((100 - pst2(i).sec) / 25))); } }
  if (LIFE2.rd && G.scene === 'world') { const L = LIFE2.of(LIFE2.rd.i); for (const z of LIFE2.rd.zs) { if (!z.alive || dist2(z.x, z.y, P.x, P.y) < 220 * 220) continue; let b = null, bd = 1e12; for (const n of L) { if (n.hide) continue; const d = dist2(n.x, n.y, z.x, z.y) * (n.kid ? 0.6 : 1); if (d < bd) { bd = d; b = n; } } if (!b) continue; const dx = b.x - z.x, dy = b.y - z.y, d = Math.hypot(dx, dy) || 1; if (d > 25) { z.x += dx / d * 55 * dt; z.y += dy / d * 55 * dt; z.a = Math.atan2(dy, dx); } } }
  if (LIFE2.rd) { const rd = LIFE2.rd; if (rd.zs.every(z => !z.alive) || !near(rd.i, 3000)) { const p = LIFE2.posts[rd.i]; if (near(rd.i, 3000)) { const helped = rd.zs.filter(z => z.pHit && !z.alive).length; const hurt = LIFE2.of(rd.i).some(n => rs(n).inj && rs(n).injD === G.day);
        if (helped > 0) { adj(rd.i, 'sec', 6); adj(rd.i, 'mor', hurt ? 2 : 6); for (const n of LIFE2.of(rd.i)) if (n.kid) LIFE2.mem(n, 'hat uns vor den Zombies beschützt'); const par = LIFE2.of(rd.i).find(n => !n.kid && LIFE2.of(rd.i).some(k => k.kid && k.fam === n.fam)); if (par) LIFE2.mem(par, 'hat unsere Kinder vor den Zombies beschützt'); msg(`🛡 Angriff auf ${p.n} abgewehrt${hurt ? '' : ' – alle Kinder sind unverletzt'}. Die Bewohner danken dir.`, 'good'); hist(rd.i, 'Ein Zombieangriff wurde mit deiner Hilfe abgewehrt.'); FAC.add('buerger', 2, 'Siedlung verteidigt'); }
        else hist(rd.i, 'Die Wachen haben einen Zombieangriff abgewehrt.'); } LIFE2.rd = null; } }
  // Patrouille
  const pat = S.pat; if (pat) { const q = pat.pts[pat.n]; const g = LIFE2.byId(pat.g); if (!near(pat.i, 1400) || G.time - pat.t0 > 240 || P.car) { S.pat = null; LIFE2.hud(null); msg('Patrouille abgebrochen.', 'warn'); }
    else { if (dist2(q[0], q[1], P.x, P.y) < 70 * 70) { pat.n++; AUDIO.S.pickup(); if (pat.n === 2 && R() < 0.7) { const p = LIFE2.posts[pat.i]; for (let k = 0; k < 2; k++) G.zombies.push(mkZombie(q[0] + R.range(-300, 300), q[1] + R.range(250, 400), 'walker')); msg(`${g.fn}: „Da hinten! Zwei von denen!“`, 'warn'); }
        if (pat.n >= pat.pts.length) { S.pat = null; LIFE2.hud(null); adj(pat.i, 'sec', 10); P.caps += 40; LIFE2.mem(g, 'ist mit mir auf Patrouille gegangen'); msg(`🛡 Patrouille beendet – Sicherheit in ${LIFE2.posts[pat.i].n} steigt. ${g.fn} gibt dir 40 DM aus der Gemeinschaftskasse.`, 'good'); hist(pat.i, `Du warst mit ${g.name} auf Patrouille.`); return; } }
      LIFE2.hud(`🛡 Patrouille mit ${sesc(g.fn)} · Kontrollpunkt ${pat.n + 1}/${pat.pts.length} · ${Math.round(dist(q[0], q[1], P.x, P.y) / 10)} m (Richtung ${dirName(q[0], q[1])})`); } }
  if (G.scene !== 'world') return;
  for (const p of LIFE2.posts) { if (dist2(p.s.x, p.s.y, P.x, P.y) > 2800 * 2800) continue; const thr = LIFE2.threat(p); for (const n of LIFE2.of(p.i)) LIFE2.step(n, dt, p, h, thr); }
  // Ambient: Handwerker hämmern, Koch rührt
  LIFE2.amb = (LIFE2.amb || 0) - dt; if (LIFE2.amb <= 0) { LIFE2.amb = R.range(2, 5); const i = LIFE2.postAt(P.x, P.y); if (i >= 0) { const w = LIFE2.of(i).find(n => n.prof === 'handwerker' && n.T && n.T.work && dist2(n.x, n.y, P.x, P.y) < 350 * 350); if (w) { for (let k = 0; k < 3; k++) setTimeout(() => tone(900, 600, 0.05, 0.05, 'square'), k * 260); w.ge = 'zeigen'; } } } };
LIFE2.hud = (t) => { let e = document.getElementById('sethud'); if (!t) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'sethud'; document.body.appendChild(e); } e.innerHTML = t; };

// ---------- Gespräche ----------
LIFE2.walkers = () => { if (G.scene !== 'world') return []; const out = []; for (const n of LIFE2.res) { if (n.hide || Math.abs(n.x - P.x) > 2800 || Math.abs(n.y - P.y) > 2800 || !LIFE2.here(n)) continue; const st = rs(n);
    n.qlbl = `${st.inj ? '🤕 ' : bdayToday(n) ? '🎂 ' : ''}${n.fn} · ${LIFE2.PROF[n.prof].i} ${n.kid ? n.age + ' J.' : n.pn}`; out.push(n); } return out; };
LIFE2.interact = () => { if (G.scene !== 'world' || P.car) return null; let best = null, bd = 60 * 60; for (const n of LIFE2.walkers()) { const d = dist2(n.x, n.y, P.x, P.y); if (d < bd) { bd = d; best = n; } }
  if (!best) return null; const n = best; return { t: 'det', label: rs(n).inj ? `[E] ${n.name} ist verletzt – versorgen` : `[E] Mit ${n.name} sprechen (${n.kid ? 'Kind' : n.pn})`, tap: () => LIFE2.talk(n.id) }; };
const LINES = {
  koch: ['Heute gibt es Eintopf. Wie gestern. Und vorgestern.', 'Wenn du Kartoffeln findest – bring sie mir, dann wird das Essen besser.', 'Ein volles Lager ist ein ruhiges Lager.'],
  handwerker: ['Der Zaun auf der Westseite hält nicht mehr lange.', 'Gib mir Bretter und Tape, und ich baue dir eine Festung.', 'Früher hab ich Küchen eingebaut. Jetzt Barrikaden.'],
  wache: ['Ruhig heute. Zu ruhig.', 'Nachts hört man sie am Waldrand.', 'Wenn du Zeit hast: Geh mal mit mir die Runde.'],
  bauer: ['Die Kartoffeln kommen gut. Wenn nur der Regen nicht wäre.', 'Erde ist ehrlich. Die gibt dir, was du reinsteckst.'],
  sanitaeter: ['Wenn jemand verletzt ist, bring ihn zu mir – oder versorge ihn selbst, wenn ich nicht da bin.', 'Verbände sind knapp. Immer.'],
  lehrer: ['Die Kinder sollen lesen lernen. Auch jetzt. Gerade jetzt.', 'Heute haben wir Erdkunde gemacht – mit deiner Karte von Ratingen.'],
  haendler: ['Alles hat seinen Preis. Auch Hoffnung.', 'Zigaretten sind die neue Währung, sag ich dir.'],
  rentner: ['Als ich jung war, war Ratingen noch eine Kleinstadt mit Kino.', 'Ich hab den Krieg nicht erlebt, aber das hier … das ist schlimmer.', 'Setz dich. Ich erzähl dir von der Blauen See.'],
  kind: ['Bist du ein Held?', 'Mama sagt, ich darf nicht über den Zaun.', 'Spielst du mit mir Fangen?', 'Ich hab heute einen Käfer gefunden!'],
};
const TL = { 'fröhlich': 'lacht', 'mürrisch': 'brummt', 'ängstlich': 'schaut sich nervös um', 'mutig': 'nickt dir zu', 'neugierig': 'mustert dich neugierig', 'ruhig': 'sagt ruhig', 'gesprächig': 'redet sofort los', 'stur': 'verschränkt die Arme' };
LIFE2.talk = (id, txt) => { const n = LIFE2.byId(id); if (!n) return; const st = rs(n), p = LIFE2.posts[n.pi], P2 = pst2(n.pi), S = lst(); n.a = Math.atan2(P.y - n.y, P.x - n.x);
  const rr = RNG((G.day * 31 + (+n.id.split('_')[1]) * 7) >>> 0); const L = LINES[n.prof] || LINES.kind; let say = rr.pick(L);
  if (st.inj) say = n.kid ? 'Es tut so weh …' : 'Mich hat es erwischt. Hast du einen Verband?'; else if (bdayToday(n)) say = n.kid ? `Ich hab heute Geburtstag! Ich werde ${n.age + 1}!` : 'Heute ist mein Geburtstag. Nicht, dass hier jemand daran denkt …';
  const Q = S.q[n.pi]; const inQ = Q && Q.d === G.day && (Q.a === n.id || Q.b === n.id); const qo = inQ ? LIFE2.byId(Q.a === n.id ? Q.b : Q.a) : null; if (inQ) say = `${qo.fn} ist einfach unmöglich! Es geht um ${Q.why}.`;
  const mem = st.mem[0]; const memL = mem ? `<p class="muted">Erinnert sich: Du ${mem.t.replace(/^hat /, 'hast ').replace(/^ist /, 'bist ')} (Tag ${mem.d}).</p>` : '';
  const others = LIFE2.of(n.pi).filter(o => o !== n && !o.kid && !n.kid); let gossip = ''; if (others.length) { const best = others.slice().sort((a, b) => LIFE2.rel(n, b) - LIFE2.rel(n, a)); const fr = best[0], en = best[best.length - 1]; if (fr.fam !== n.fam && LIFE2.rel(n, fr) >= 50) gossip = `„${fr.fn} ist eine gute Seele. Ohne ${fr.fem ? 'sie' : 'ihn'} hätte ich längst aufgegeben.“`; if (LIFE2.rel(n, en) <= -30) gossip += ` „Und ${en.fn}? Halt dich von ${en.fem ? 'der' : 'dem'} fern.“`; }
  const fam = LIFE2.res.filter(o => o.fam === n.fam && o !== n && LIFE2.here(o)); const famL = fam.length ? `Familie ${n.sur}: ${fam.map(o => `${o.fn}${o.kid ? ` (${o.age})` : ''}`).join(', ')}` : 'lebt allein hier';
  const T = n.T || {}; const doing = T.sleep ? 'schläft' : T.lie ? 'liegt verletzt im Zelt' : T.patrol ? 'ist auf Wache' : T.eat ? 'sitzt am Feuer' : T.school ? 'ist im Unterricht' : T.play ? 'spielt' : T.work ? LIFE2.PROF[n.prof].w.toLowerCase() : 'ist unterwegs';
  const ord = (S.orders[n.pi] || []).find(o => o.n === n.id && !o.done);
  const B = [];
  if (st.inj) B.push(fbtn2(`LIFE2.act('${id}','heal')`, `🩹 Versorgen (${invCount('verband') ? 'Verband' : invCount('medkit') ? 'Erste-Hilfe-Kasten' : 'nichts dabei'})`));
  if (ord) B.push(fbtn2(`LIFE2.act('${id}','order')`, `📦 Auftrag: ${ord.q}× ${ITEMS[ord.id].n} → ${ord.pay} DM (du hast ${invCount(ord.id)})`));
  if (inQ) B.push(fbtn2(`LIFE2.act('${id}','mediate')`, `🤝 Streit mit ${qo.fn} schlichten`));
  if (st.gift !== G.day) B.push(fbtn2(`LIFE2.act('${id}','giftm')`, bdayToday(n) ? '🎁 Geburtstagsgeschenk geben' : '🎁 Etwas schenken'));
  if (n.kid && st.play !== G.day && !st.inj) B.push(fbtn2(`LIFE2.act('${id}','play')`, '🤸 Mit dem Kind spielen'));
  if (!n.kid && n.prof !== 'rentner' && !st.inj && st.lvl < 3) B.push(fbtn2(`LIFE2.act('${id}','train')`, `🎓 Ausbilden zu Stufe ${st.lvl + 1} (${st.lvl * 40} DM, 1 Stunde)`));
  if (n.prof === 'wache' && !st.inj && !S.pat) B.push(fbtn2(`LIFE2.act('${id}','patrol')`, '🛡 Mit auf Patrouille gehen'));
  if (n.prof === 'haendler' && !st.inj) B.push(fbtn2(`LIFE2.act('${id}','shop')`, '⚖ Handeln'));
  if (n.prof === 'rentner' && st.chat !== G.day) B.push(fbtn2(`LIFE2.act('${id}','story')`, '📜 Geschichte von früher anhören'));
  UI.info(`${LIFE2.PROF[n.prof].i} ${sesc(n.name)}`, `<p class="muted">${n.kid ? `Kind, ${n.age} Jahre` : `${n.pn}, ${n.age} Jahre`} · ${n.trait} · ${famL} · ${doing}${st.lvl > 1 ? ` · Ausbildung Stufe ${st.lvl}` : ''}</p>
    ${txt ? `<p><b>${txt}</b></p>` : ''}<p>${sesc(n.fn)} ${TL[n.trait]}: „${say}“</p>${gossip ? `<p>${gossip}</p>` : ''}${memL}
    <p class="muted">${sesc(p.n)}: Moral ${Math.round(P2.mor)} % · Sicherheit ${Math.round(P2.sec)} %</p><div>${B.join('')}</div>`); };
const fbtn2 = (on, t) => `<button class="btn" style="margin:3px;display:block" onclick="${on}">${t}</button>`;
LIFE2.act = (id, a, arg) => { const n = LIFE2.byId(id); if (!n) return; const st = rs(n), S = lst(), pi = n.pi;
  if (a === 'heal') { const it = invCount('verband') ? 'verband' : invCount('medkit') ? 'medkit' : null; if (!it) return msg('Du brauchst einen Verband oder einen Erste-Hilfe-Kasten.', 'warn'); invTake(it, 1); LIFE2.heal(n, 1); AUDIO.S.search(); hist(pi, `Du hast ${n.name} verarztet.`); return LIFE2.talk(id, `Du versorgst die Wunde. ${n.fn} ${n.kid ? 'lächelt tapfer' : 'atmet auf'}. „Danke. Das vergesse ich dir nicht.“`); }
  if (a === 'order') { const o = (S.orders[pi] || []).find(o => o.n === id && !o.done); if (!o) return; if (invCount(o.id) < o.q) return msg(`Du brauchst ${o.q}× ${ITEMS[o.id].n}.`, 'warn'); invTake(o.id, o.q); o.done = 1; P.caps += o.pay; AUDIO.S.buy(); adj(pi, 'mor', 4); if (['wache', 'handwerker'].includes(n.prof)) adj(pi, 'sec', 4);
    LIFE2.mem(n, `hat mir ${ITEMS[o.id].n} gebracht, als wir sie dringend brauchten`); FAC.add('buerger', 1, 'Handelsauftrag'); hist(pi, `Du hast ${n.name} ${o.q}× ${ITEMS[o.id].n} geliefert.`); return LIFE2.talk(id, `Auftrag erfüllt: +${o.pay} DM.`); }
  if (a === 'mediate') { const Q = S.q[pi]; if (!Q) return; const o = LIFE2.byId(Q.a === id ? Q.b : Q.a); const ok = R() < 0.55 + Math.min(0.35, Math.max(0, FAC.rep('buerger') / 200)) || n.trait === 'ruhig'; delete S.q[pi];
    if (ok) { LIFE2.addRel(n, o, 30); adj(pi, 'mor', 6); LIFE2.mem(n, `hat den Streit mit ${o.fn} geschlichtet`); LIFE2.mem(o, `hat den Streit mit ${n.fn} geschlichtet`); hist(pi, `Du hast den Streit zwischen ${n.name} und ${o.name} geschlichtet.`); return LIFE2.talk(id, `Du hörst beiden zu und findest einen Kompromiss. ${n.fn} und ${o.fn} geben sich die Hand.`); }
    LIFE2.addRel(n, o, -5); adj(pi, 'mor', -2); return LIFE2.talk(id, `${o.fn} stapft wütend davon. „Halt dich da raus!“ – Vielleicht beruhigen sie sich bis morgen.`); }
  if (a === 'giftm') { const L = [...new Set(P.inv.filter(i => i && ITEMS[i.id] && ITEMS[i.id].cat !== 'weapon').map(i => i.id))].slice(0, 10);
    return UI.info(`🎁 Geschenk für ${sesc(n.fn)}`, L.length ? `<p>Was möchtest du ${sesc(n.fn)} schenken?</p>${L.map(i => fbtn2(`LIFE2.act('${id}','gift','${i}')`, ITEMS[i].n)).join('')}` : '<p class="muted">Du hast nichts zum Verschenken dabei.</p>'); }
  if (a === 'gift') { if (!invCount(arg) || st.gift === G.day) return; invTake(arg, 1); st.gift = G.day; const d = ITEMS[arg]; const want = LIFE2.PROF[n.prof].want.some(w => w[0] === arg) || (n.kid && ['schoko', 'apfel', 'goldzwerg', 'spieluhr'].includes(arg)); const bd = bdayToday(n);
    const v = (d.v || 1) + (want ? 15 : 0) + (bd ? 20 : 0); adj(pi, 'mor', bd ? 5 : v > 15 ? 2 : 1); if (v >= 12 || bd) LIFE2.mem(n, bd ? `hat mir zum Geburtstag ${d.n} geschenkt` : `hat mir ${d.n} geschenkt`); if (bd) hist(pi, `Du hast ${n.name} zum Geburtstag beschenkt.`);
    AUDIO.S.pickup(); return LIFE2.talk(id, bd ? `${n.fn} strahlt: „Du hast an meinen Geburtstag gedacht?!“` : want ? `„Genau so etwas habe ich gebraucht!“` : v >= 10 ? '„Oh, danke! Das ist wirklich nett.“' : '„Äh … danke?“'); }
  if (a === 'play') { st.play = G.day; G.time += 20; adj(pi, 'mor', 2); n.ge = 'jubeln'; if (!st.mem.some(m => /gespielt/.test(m.t))) LIFE2.mem(n, 'hat mit mir gespielt'); AUDIO.S.step(); return LIFE2.talk(id, R.pick(['Ihr spielt Fangen um die Zelte. Du lässt dich natürlich erwischen.', 'Ihr baut aus Kisten eine Burg. Die anderen Kinder kommen dazu.', 'Du zeigst einen Kartentrick. Großes Staunen.', 'Ihr spielt Verstecken. Das Kind findet dich in zehn Sekunden.'])); }
  if (a === 'train') { const c = st.lvl * 40; if (!FUN2pay(c)) return; st.lvl++; G.time += 60; LIFE2.mem(n, 'hat mich ausgebildet'); if (n.prof === 'wache' || n.prof === 'handwerker') adj(pi, 'sec', 5); else adj(pi, 'mor', 4); AUDIO.S.reload(); hist(pi, `Du hast ${n.name} ausgebildet (Stufe ${st.lvl}).`);
    return LIFE2.talk(id, { wache: 'Ihr übt Zielen, Nachladen und Deckung. Die Wache trifft jetzt besser.', koch: 'Du zeigst, wie man aus wenig viel macht. Das Essen wird besser – die Moral steigt.', handwerker: 'Gemeinsam verstärkt ihr die Barrikaden. Das Lager ist sicherer.', sanitaeter: 'Ihr übt Druckverbände und Schienen. Verletzte heilen jetzt schneller.', bauer: 'Ihr legt Fruchtfolgen fest. Die Ernte wird besser.', lehrer: 'Du hilfst beim Unterrichtsplan. Die Kinder lernen mit Begeisterung.', haendler: 'Du bringst Marktpreise und Tricks bei.' }[n.prof] || 'Ihr übt eine Stunde zusammen.'); }
  if (a === 'patrol') { const p = LIFE2.posts[pi]; const a0 = Math.atan2(P.y - p.s.y, P.x - p.s.x); S.pat = { i: pi, g: id, n: 0, t0: G.time, pts: [0, 1, 2, 3].map(k => [Math.round(p.s.x + Math.cos(a0 + k * TAU / 4 + 0.6) * 380), Math.round(p.s.y + Math.sin(a0 + k * TAU / 4 + 0.6) * 380)]) }; UI.close(); msg(`🛡 ${n.fn}: „Gut, gehen wir die Runde. Vier Kontrollpunkte am Zaun.“`, 'good'); return; }
  if (a === 'shop') { G.shopKind = { n: n.name, tabs: ['ausruestung'], disc: 1, sell: 0.55, list: [['verband', 9], ['suppe', 6], ['wasser', 4], ['9mm', 1], ['klebeband', 8], ['bretter', 6], ['saat_kartoffel', 6], ['zigaretten', 4]] }; UI.shopTab = 'ausruestung'; UI.open('shop'); return; }
  if (a === 'story') { st.chat = G.day; G.time += 30; P.stam = 100; adj(pi, 'mor', 1); LIFE2.mem(n, 'hat sich meine alten Geschichten angehört'); return LIFE2.talk(id, R.pick(['„Damals, 1978, ist die Anger über die Ufer getreten. Wir sind mit dem Ruderboot zur Schule gefahren.“', '„Im Blauen See gab es mal ein Freibad. Sonntags war da halb Ratingen.“', '„Mein Vater hat bei der Textilfabrik Cromford gearbeitet. Die älteste Fabrik des Kontinents, hat er immer gesagt.“', '„Der Marktplatz war früher voller Leben. Kirmes, Schützenfest, Weihnachtsmarkt …“'])); } };
const FUN2pay = (n) => { if (P.caps < n) { msg(`Du brauchst ${n} D-Mark.`, 'warn'); return false; } P.caps -= n; return true; };

// ---------- Übersicht (F10) ----------
const bar = (v, c) => `<span style="display:inline-block;width:120px;height:9px;background:#333;border-radius:4px;vertical-align:middle"><span style="display:block;width:${Math.round(v)}%;height:100%;background:${c};border-radius:4px"></span></span> ${Math.round(v)} %`;
LIFE2.panel = (i, tab) => { if (!LIFE2.posts.length) return; if (i === undefined) i = LIFE2.sel !== undefined ? LIFE2.sel : LIFE2.cur(); LIFE2.sel = i; LIFE2.tab = tab || LIFE2.tab || 'bew'; const p = LIFE2.posts[i], P2 = pst2(i), S = lst();
  let h = `<div class="tabs">${LIFE2.posts.map((q, j) => `<button class="btn${j === i ? ' acc' : ''}" style="margin:2px" onclick="LIFE2.panel(${j})">${sesc(q.n.replace('Außenposten ', ''))}</button>`).join('')}</div>
    <p>❤ Moral ${bar(P2.mor, P2.mor < 30 ? '#e53935' : '#7cb342')} &nbsp; 🛡 Sicherheit ${bar(P2.sec, P2.sec < 30 ? '#e53935' : '#42a5f5')}</p>${P2.low ? '<p style="color:#ff8a65">⚠ Die Bewohner überlegen, ob sie bleiben sollen.</p>' : ''}
    <div class="tabs">${[['bew', '👪 Bewohner'], ['auf', '📦 Aufträge'], ['chr', '📜 Chronik'], ['bri', `✉ Briefe (${S.letters.length})`]].map(([k, t]) => `<button class="btn${LIFE2.tab === k ? ' acc' : ''}" style="margin:2px" onclick="LIFE2.panel(${i},'${k}')">${t}</button>`).join('')}</div>`;
  if (LIFE2.tab === 'bew') h += p.fams.map(f => { const away = P2.away.includes(f.id); const M = LIFE2.res.filter(n => n.fam === f.id); return `<div class="opcard"${away ? ' style="opacity:.5"' : ''}><b>Familie ${sesc(f.sur)}</b>${away ? ' – ausgewandert' : ''}<br>${M.map(n => { const st = rs(n); return `${LIFE2.PROF[n.prof].i} ${sesc(n.fn)} (${n.age}${n.kid ? '' : ', ' + n.pn}${st.lvl > 1 ? ', Stufe ' + st.lvl : ''})${st.inj ? ' 🤕' : ''}${bdayToday(n) ? ' 🎂' : ''}${st.mem.length ? ' 💭' : ''}`; }).join(' · ')}</div>`; }).join('') + (S.q[i] && S.q[i].d === G.day ? `<p>💬 Streit: ${sesc(LIFE2.byId(S.q[i].a).name)} gegen ${sesc(LIFE2.byId(S.q[i].b).name)} – es geht um ${S.q[i].why}. (Mit einem der beiden sprechen, um zu schlichten.)</p>` : '');
  if (LIFE2.tab === 'auf') { const O = S.orders[i] || []; h += O.length ? O.map(o => { const n = LIFE2.byId(o.n); return `<div class="opcard">${o.done ? '✔' : '📦'} <b>${sesc(n.name)}</b> (${n.kid ? 'Kind' : n.pn}) braucht ${o.q}× ${ITEMS[o.id].n} – ${o.pay} DM${o.done ? ' · erledigt' : ` · du hast ${invCount(o.id)}`}</div>`; }).join('') + '<p class="muted">Aufträge direkt bei den Bewohnern abgeben. Jeden Tag gibt es neue.</p>' : '<p class="muted">Heute keine Aufträge.</p>'; }
  if (LIFE2.tab === 'chr') h += P2.hist.length ? P2.hist.map(e => `<div class="li">Tag ${e.d}: ${sesc(e.t)}</div>`).join('') : '<p class="muted">Noch nichts passiert.</p>';
  if (LIFE2.tab === 'bri') h += S.letters.length ? S.letters.map(l => `<div class="paper" style="margin:8px 0">${sesc(l.t)}<br><br><i>– ${sesc(l.from)}, ${sesc(l.post)}, Tag ${l.d}</i></div>`).join('') : '<p class="muted">Keine Briefe.</p>';
  UI.info(`🏕 Siedlungsleben – ${sesc(p.n)}`, h); };

// Treffer des Spielers an Angreifern merken (Wachen-Treffer zählen nicht)
{ const hz0 = hitZombie; hitZombie = function (z, ...a) { if (!LIFE2.gHit && z) z.pHit = 1; return hz0.call(this, z, ...a); }; }
// ---------- Welt-Objekte ----------
LIFE2.objs = () => { if (G.scene !== 'world') return []; const out = []; for (const p of LIFE2.posts) { if (Math.abs(p.s.x - P.x) > 2600 || Math.abs(p.s.y - P.y) > 2600) continue; const s = p.s, P2 = pst2(p.i);
    p.fams.forEach((f, j) => { if (P2.away.includes(f.id)) return; const [x, y, a] = tentPos(j); out.push({ key: 'st' + f.id, k: 'famtent', x: s.x + x, y: s.y + y, a: a + Math.PI / 2 }); });
    const has = (pr) => LIFE2.of(p.i).some(n => n.prof === pr);
    out.push({ key: 'sk' + p.i, k: 'cookpot', x: s.x + SPOT.kitchen[0], y: s.y + SPOT.kitchen[1], a: 0 }); out.push({ key: 'sw' + p.i, k: 'workbench', x: s.x + SPOT.work[0] - 30, y: s.y + SPOT.work[1], a: 0.3 });
    out.push({ key: 'sf' + p.i, k: 'fieldpatch', x: s.x + SPOT.field[0], y: s.y + SPOT.field[1], a: 0.2 }); if (has('lehrer')) out.push({ key: 'ss' + p.i, k: 'schoolboard', x: s.x + SPOT.school[0] + 30, y: s.y + SPOT.school[1], a: -Math.PI / 2 });
    if (has('sanitaeter')) out.push({ key: 'sm' + p.i, k: 'medtent', x: s.x + SPOT.med[0], y: s.y + SPOT.med[1] + 40, a: 0 }); if (has('haendler')) out.push({ key: 'sh' + p.i, k: 'stall', x: s.x + SPOT.trade[0] + 30, y: s.y + SPOT.trade[1], a: Math.PI / 2 });
    if (S0party(p)) out.push({ key: 'sb' + p.i, k: 'garland', x: s.x + SPOT.fire[0], y: s.y + SPOT.fire[1] - 70, a: 0 }); }
  const pat = lst().pat; if (pat) pat.pts.forEach((q, j) => { if (j >= pat.n) out.push({ key: 'sp' + j, k: 'opost', x: q[0], y: q[1], a: 0 }); }); return out; };
const S0party = (p) => LIFE2.of(p.i).some(o => bdayToday(o));
LIFE2.mapMarks = () => { const out = []; for (const p of LIFE2.posts) { const P2 = pst2(p.i); const w = LIFE2.of(p.i).some(n => rs(n).inj) ? '🤕' : P2.low ? '⚠' : null; if (w) out.push({ x: p.s.x - 120, y: p.s.y + 120, t: w, l: p.n + (w === '🤕' ? ': Verletzte' : ': Bewohner wollen gehen'), c: '#ff8a65' }); }
  const pat = lst().pat; if (pat) out.push({ x: pat.pts[pat.n][0], y: pat.pts[pat.n][1], t: '🛡', l: 'Kontrollpunkt', c: '#90caf9' }); return out; };
LIFE2.save = () => lst(); LIFE2.load = (d) => { G.siedl = Object.assign(LIFE2.fresh(), d && typeof d === 'object' ? d : {}); G.siedl.pat = null; LIFE2.rd = null; LIFE2.hud(null); };
LIFE2.reset = () => { G.siedl = LIFE2.fresh(); LIFE2.rd = null; LIFE2.hud(null); };

// ---------- Modelle ----------
QM.famtent = (bx) => { bx(60, 3, 76, '#4a4030', 0, 0); for (const s of [-1, 1]) bx(40, 3, 74, '#7a8a52', s * 14, 14, 0, 0, -s * 0.95); bx(4, 34, 4, '#3a2a1a', 0, 0, -36); bx(4, 34, 4, '#3a2a1a', 0, 0, 36); bx(14, 22, 2, '#2a2a20', 0, 0, 37); };
QM.cookpot = (bx) => { for (const x of [-14, 14]) bx(3, 34, 3, '#3a3a3a', x, 0); bx(32, 3, 3, '#3a3a3a', 0, 33); bx(18, 14, 18, '#2a2a2a', 0, 14); bx(14, 2, 14, '#a07040', 0, 28); bx(26, 4, 20, '#5a4030', 30, 0); };
QM.workbench = (bx) => { bx(70, 4, 30, '#7a5a3a', 0, 30); for (const [x, z] of [[-30, -12], [30, -12], [-30, 12], [30, 12]]) bx(4, 30, 4, '#5a4026', x, 0, z); bx(14, 6, 8, '#9e9e9e', -15, 34, 0); bx(4, 4, 24, '#8a5a2a', 18, 34, 0); bx(40, 8, 6, '#c8a070', 0, 0, -30); };
QM.fieldpatch = (bx) => { bx(140, 2, 90, '#4a3a26', 0, 0); for (let r = -35; r <= 35; r += 14) for (let c = -60; c <= 60; c += 20) bx(8, 10, 8, '#5a8a3a', c, 2, r); };
QM.schoolboard = (bx) => { bx(4, 70, 4, '#5a4026', -32, 0); bx(4, 70, 4, '#5a4026', 32, 0); bx(70, 40, 3, '#2e4a3a', 0, 34); bx(30, 1, 3.4, '#eeeeee', -8, 46); bx(20, 1, 3.4, '#eeeeee', 4, 40); for (let i = 0; i < 4; i++) bx(16, 10, 12, '#6d4c2f', -30 + i * 20, 0, 40); };
QM.medtent = (bx) => { bx(60, 44, 50, '#e8e8e0', 0, 0); bx(30, 8, 51, '#c62828', 0, 26); bx(8, 30, 51, '#c62828', 0, 15); };
QM.stall = (bx) => { bx(60, 26, 26, '#6d4c2f', 0, 0); for (const x of [-28, 28]) bx(3, 56, 3, '#5a4026', x, 0, -12); bx(66, 3, 34, '#c62828', 0, 56, 0); bx(10, 8, 10, '#9e9e9e', -15, 26, 0); bx(10, 10, 8, '#ffb300', 5, 26, 0); bx(8, 6, 8, '#43a047', 20, 26, 0); };
QM.garland = (bx) => { for (const x of [-60, 60]) bx(3, 60, 3, '#5a4026', x, 0); for (let i = 0; i < 11; i++) { const x = -55 + i * 11, sag = Math.sin(i / 10 * Math.PI) * 10; bx(6, 7, 2, ['#e53935', '#fdd835', '#1e88e5', '#43a047'][i % 4], x, 52 - sag); } };
}
