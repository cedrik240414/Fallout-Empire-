// ===== Etappe 9: Gemeinsame Online-Aktionen =====
// Expeditionen, Krankenhaus-Rettung, Konvois, Fahrzeugrennen, Boss-Jagd, Verteidigungswettbewerbe,
// Siedlungen versorgen, Forschungsmissionen, Fraktionsstädte, Markttag und Fahrzeughandel.
// Online teilen alle Spieler dieselben Aktionen (Server: /api/ops), offline laufen sie als Solo-Variante.
'use strict';
const OPS_SLOT = 40 * 60 * 1000;
const OPS_KINDS = ['expedition', 'klinik', 'konvoi', 'rennen', 'boss', 'verteidigung', 'versorgung', 'forschung'];
const opsHash = (n) => { n = (n ^ 0x9e3779b9) >>> 0; n = Math.imul(n ^ (n >>> 16), 0x85ebca6b) >>> 0; n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35) >>> 0; return (n ^ (n >>> 16)) >>> 0; };
const opsActive = (slot) => { const L = OPS_KINDS.slice(), out = []; let h = opsHash(slot); for (let i = 0; i < 4; i++) { out.push(L.splice(h % L.length, 1)[0]); h = opsHash(h + i + 1); } return out; };
const OPS = SEC.mod({ name: 'ops', off: 0, srv: null, cur: null, pend: {}, walk: [], fT: 0, rT: 0 });
OPS.D = {
  expedition: { n: 'Expedition', i: '⛺', c: '#a5d6a7', solo: 1, step: 1, d: 'Eine weit entfernte Funkbake wurde gefunden. Erreicht sie – jeder Teilnehmer findet dort eine Vorratskiste. Je mehr Spieler ankommen, desto größer die Belohnung.' },
  klinik: { n: 'Krankenhaus-Rettung', i: '✚', c: '#ef9a9a', solo: 3, step: 1, d: 'Im Krankenhaus warten Patienten auf Rettung. Kämpft euch durch und bringt sie zum Krankenwagen.' },
  konvoi: { n: 'Konvoi-Begleitung', i: '🚛', c: '#ffcc80', solo: 15, step: 5, d: 'Ein Versorgungskonvoi fährt durch die Stadt und wird ständig angegriffen. Tötet Zombies in seiner Nähe.' },
  rennen: { n: 'Fahrzeugrennen', i: '🏁', c: '#fff59d', rec: 1, d: 'Fahrt mit einem Fahrzeug zum Start und durch alle Kontrollpunkte. Die schnellste Zeit gewinnt (Belohnung nach Ende der Runde).' },
  boss: { n: 'Boss-Jagd', i: '☠', c: '#ce93d8', solo: 900, step: 900, d: 'Ein riesiger Mutant streift umher. Alle Spieler teilen sich seine Lebenspunkte – jeder Treffer zählt.' },
  verteidigung: { n: 'Verteidigungswettbewerb', i: '🛡', c: '#90caf9', rec: -1, d: 'Haltet 2 Minuten lang die Stellung gegen immer größere Wellen. Die meisten Punkte gewinnen (Belohnung nach Ende der Runde).' },
  versorgung: { n: 'Siedlung versorgen', i: '📦', c: '#bcaaa4', solo: 10, step: 15, d: 'Eine Siedlung braucht Essen, Getränke und Medizin. Bringt Vorräte zur Versorgungskiste.' },
  forschung: { n: 'Forschungsmission', i: '🧪', c: '#80deea', solo: 6, step: 5, d: 'Das Labor braucht Gewebeproben. Getötete Zombies hinterlassen jetzt manchmal Proben – bringt sie ins Labor.' },
};
OPS.GOAL = { expedition: 4, klinik: 12, konvoi: 50, boss: 5000, versorgung: 40, forschung: 25 };
const ost = () => G.ops || (G.ops = OPS.fresh());
OPS.fresh = () => ({ slot: 0, prog: {}, my: {}, rec: {}, prev: null, cl: {}, towns: {}, td: {}, kl: {}, exp: {} });
OPS.on = () => typeof SOC !== 'undefined' && SOC.on();
OPS.now = () => Date.now() + OPS.off;
OPS.slot = () => Math.floor(OPS.now() / OPS_SLOT);
OPS.active = () => (OPS.cur ? OPS.cur.list : []);
OPS.is = (k) => OPS.active().includes(k);
const sop = (k) => OPS.srv && OPS.srv.slot === OPS.slot() ? OPS.srv.ops.find(o => o.k === k) : null;
OPS.goal = (k) => OPS.on() ? OPS.GOAL[k] || 0 : OPS.D[k].solo || 0;
OPS.prog = (k) => { const o = sop(k); if (OPS.on() && o) return o.prog + (OPS.pend[k] || 0); return ost().prog[k] || 0; };
OPS.done = (k) => !OPS.D[k].rec && OPS.prog(k) >= OPS.goal(k);
OPS.mine = (k) => { const o = sop(k); return OPS.on() && o ? o.mine + (OPS.pend[k] || 0) : ost().my[k] || 0; };

// ---------- Orte der Aktionen (für alle Spieler gleich: Zufall aus der Runde) ----------
OPS.land = (rng, pred, tries = 3000) => { for (let k = 0; k < tries; k++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if (!inYellow(x, y) || inWater(x, y) || safeAt(x, y) >= 0) continue;
  if (WORLD.bhash.query(x - 80, y - 80, x + 80, y + 80).some(b => pointInOBB(x, y, b, 60))) continue; if (pred && !pred(x, y)) continue; return { x, y }; } return null; };
OPS.route = (rng, len) => {
  const roads = WORLD.roads.filter(r => r.t !== 3 && r.pts.length > 1); let best = null;
  for (let k = 0; k < 80; k++) { let r = rng.pick(roads); if (!r) break; let j = rng.int(0, r.pts.length - 1); if (!inYellow(r.pts[j][0], r.pts[j][1]) || safeAt(r.pts[j][0], r.pts[j][1]) >= 0) continue;
    let dir = rng() < 0.5 ? 1 : -1; const pts = [], cum = []; let L = 0; const used = new Set([r]);
    for (let g = 0; g < 4000; g++) { const q = r.pts[j]; if (pts.length) L += dist(pts[pts.length - 1][0], pts[pts.length - 1][1], q[0], q[1]); pts.push(q); cum.push(L); if (L > len) break; j += dir; if (j >= 0 && j < r.pts.length) continue;
      const [ex, ey] = pts[pts.length - 1]; let nx = null; for (const s2 of WORLD.shash.query(ex - 40, ey - 40, ex + 40, ey + 40)) { const r2 = s2.road; if (!r2 || used.has(r2) || r2.t === 3) continue; const a = r2.pts[0], b = r2.pts[r2.pts.length - 1];
        if (dist(a[0], a[1], ex, ey) < 40) { nx = [r2, 1, 1]; break; } if (dist(b[0], b[1], ex, ey) < 40) { nx = [r2, r2.pts.length - 2, -1]; break; } }
      if (!nx) break; [r, j, dir] = nx; used.add(r); if (j < 0 || j >= r.pts.length) break; }
    if (L >= len * 0.7) return { pts, cum, L }; if (L > 1500 && (!best || L > best.L)) best = { pts, cum, L }; }
  return best;
};
OPS.gen = (slot) => {
  const list = opsActive(slot), pos = {}; const bk = WORLD.bunker || { x: 0, y: 0 };
  for (const k of list) { const rng = RNG((slot * 7919 + opsHash(OPS_KINDS.indexOf(k) + 11)) >>> 0);
    if (k === 'expedition') pos[k] = OPS.land(rng, (x, y) => dist(x, y, bk.x, bk.y) > 7000 && !WORLD.safes.some(s => dist(x, y, s.x, s.y) < 2500));
    else if (k === 'klinik') { const L = WORLD.buildings.filter(b => b.door && ['hospital'].includes(b.kind)); const L2 = L.length ? L : WORLD.buildings.filter(b => b.door && b.kind === 'pharmacy'); const b = rng.pick(L2); if (b) { const a = Math.atan2(b.door.ny, b.door.nx); pos[k] = { x: b.door.x + b.door.nx * 90, y: b.door.y + b.door.ny * 90, a, b }; } }
    else if (k === 'konvoi') { const rt = OPS.route(rng, 6000); if (rt) pos[k] = { rt, x: rt.pts[0][0], y: rt.pts[0][1] }; }
    else if (k === 'rennen') { const rt = OPS.route(rng, 6500); if (rt) { const cps = []; for (let i = 1; i <= 7; i++) { const [x, y, a] = rpos(rt, rt.L * i / 7); cps.push({ x, y, a }); } const [x, y, a] = rpos(rt, 0); pos[k] = { rt, x, y, a, cps }; } }
    else if (k === 'boss') pos[k] = OPS.land(rng, (x, y) => !WORLD.safes.some(s => dist(x, y, s.x, s.y) < 1800) && dist(x, y, bk.x, bk.y) > 3000);
    else if (k === 'verteidigung') pos[k] = OPS.land(rng, (x, y) => !WORLD.safes.some(s => dist(x, y, s.x, s.y) < 1500) && dist(x, y, bk.x, bk.y) > 2500);
    else if (k === 'versorgung') { const L = WORLD.safes.filter(s => !s.bunker); const s = rng.pick(L); if (s) pos[k] = { x: s.x + 90, y: s.y + 40, s }; }
    else if (k === 'forschung') { const L = (WORLD.labs || []).filter(b => b.door); const b = rng.pick(L.length ? L : WORLD.buildings.filter(b => b.door && b.kind === 'hospital')); if (b) pos[k] = { x: b.door.x + b.door.nx * 70, y: b.door.y + b.door.ny * 70, b }; }
  }
  OPS.cur = { slot, list: list.filter(k => pos[k]), pos };
};
// ---------- Fortschritt melden ----------
OPS.add = (k, amt) => { if (!(amt > 0) || !OPS.is(k)) return; const S = ost(); const was = OPS.done(k);
  S.my[k] = (S.my[k] || 0) + amt; if (OPS.on()) OPS.pend[k] = (OPS.pend[k] || 0) + amt; else S.prog[k] = (S.prog[k] || 0) + amt;
  if (!was && OPS.done(k)) { msg(`✔ ${OPS.D[k].i} ${OPS.D[k].n}: Ziel erreicht! Belohnung im Aktionen-Menü (F8).`, 'good'); SYS.chron && SYS.chron('coop', OPS.D[k].n); } };
OPS.flush = () => {
  if (!OPS.on()) { OPS.pend = {}; return; } const k = Object.keys(OPS.pend).find(k => OPS.pend[k] > 0); if (!k || OPS.busy) return;
  const amt = Math.min(OPS.pend[k], OPS.D[k].step || 1); OPS.busy = true; OPS.pend[k] -= amt;
  SOC.api('ops/add', { k, amt }).then(j => { OPS.busy = false; if (j && j.ok) { const o = sop(k); if (o) { o.prog = j.prog - (OPS.pend[k] || 0); o.mine += amt; o.done = j.done; } } else if (j && j.wait) OPS.pend[k] = (OPS.pend[k] || 0) + amt; });
};
OPS.record = (k, v) => { const S = ost(); const rec = OPS.D[k].rec; const old = S.rec[k]; const better = old === undefined || (rec > 0 ? v < old : v > old); if (better) S.rec[k] = v; S.my[k] = 1;
  if (OPS.on()) SOC.api('ops/rec', { k, val: v }).then(j => { if (j && j.ok) { msg(`${OPS.D[k].i} ${j.better ? 'Neue Bestleistung' : 'Ergebnis'}: ${OPS.fmt(k, v)} – Platz ${j.rank} in dieser Runde.`, 'good'); OPS.refresh(); } });
  else msg(`${OPS.D[k].i} Ergebnis: ${OPS.fmt(k, v)}${better ? ' (Bestleistung!)' : ''}. Belohnung nach Ende der Runde im Aktionen-Menü (F8).`, 'good'); };
OPS.fmt = (k, v) => k === 'rennen' ? `${(v / 60 | 0)}:${(v % 60).toFixed(1).padStart(4, '0')} min` : `${v | 0} Punkte`;
OPS.refresh = () => { if (!OPS.on()) return; SOC.api('ops').then(j => { if (j && j.ok) { OPS.off = j.now - Date.now(); OPS.srv = j; for (const k in j.towns) ost().towns[k] = j.towns[k]; if (G.panel === 'info' && OPS.open) OPS.panel(); } }); };
OPS.onMsg = (m) => { const o = sop(m.k);
  if (m.t === 'ops') { if (o) { o.prog = m.prog - (OPS.pend[m.k] || 0); o.done = m.done; } if (m.fresh) { msg(`✔ ${OPS.D[m.k] ? OPS.D[m.k].i + ' ' + OPS.D[m.k].n : m.k}: gemeinsames Ziel erreicht (zuletzt ${m.by})! Belohnung: F8.`, 'good'); if (m.k === 'boss' && OPS.boss && OPS.boss.alive) { hitZombie(OPS.boss, OPS.boss.hp + 1, 0, 0, 0); } } }
  if (m.t === 'opsrec' && o) { OPS.refresh(); if (m.name !== NET.name) msg(`${OPS.D[m.k].i} ${m.name}: ${OPS.fmt(m.k, m.v)}`); }
  if (m.t === 'town') { ost().towns[m.fid] = m.pts; } if (G.panel === 'info' && OPS.open) OPS.panel(); };
// ---------- Belohnungen ----------
OPS.bonus = (k) => { if (k === 'klinik') FAC.add('buerger', 3, 'Patienten gerettet'); if (k === 'versorgung') FAC.add('buerger', 5, 'Siedlung versorgt'); if (k === 'forschung') giveOps(mkItem('antibio', 2));
  if (k === 'konvoi') rollLoot('military', R, 2).forEach(giveOps); if (k === 'boss') rollLoot('stash', R, 3).forEach(giveOps); if (k === 'expedition') giveOps(mkItem('nanomed')); };
const giveOps = (it) => { if (!it) return; if (!invAdd(it)) { const g = { x: P.x, y: P.y, a: 0, item: it }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); } };
OPS.claim = (k, prev) => { const S = ost(); const slot = prev ? OPS.slot() - 1 : OPS.slot(); const key = slot + ':' + k; if (S.cl[key]) return;
  const fin = (caps, rank) => { S.cl[key] = 1; P.caps += caps; OPS.bonus(k); AUDIO.S.buy(); msg(`🎁 ${OPS.D[k].n}: +${caps} D-Mark${rank ? ` (Platz ${rank})` : ''}`, 'good'); save(true); OPS.panel(); };
  if (OPS.on()) { SOC.api('ops/claim', { k, slot }).then(j => { if (j && j.ok) { fin(j.caps, j.rank); OPS.refresh(); } else msg((j && j.error) || 'Fehler', 'warn'); }); return; }
  const P0 = prev ? S.prev : S; if (!P0 || !(P0.my[k] > 0)) return; if (OPS.D[k].rec) { if (!prev) return; fin(250, 1); return; } if (!((P0.prog[k] || 0) >= OPS.D[k].solo)) return; fin(Math.round(200 + 600 * Math.min(1, P0.my[k] / OPS.D[k].solo * 0.5)), 0); };

// ---------- Rundenwechsel ----------
OPS.tick = () => { const sl = OPS.slot(), S = ost(); if (!OPS.cur || OPS.cur.slot !== sl) { OPS.gen(sl); if (OPS.boss) { OPS.boss.alive = false; OPS.boss.gone = true; OPS.boss = null; } OPS.walk = []; OPS.def = null; OPS.race = null; OPS.refresh(); }
  if (S.slot !== sl) { S.prev = S.slot === sl - 1 ? { slot: S.slot, prog: S.prog, my: S.my, rec: S.rec } : null; S.slot = sl; S.prog = {}; S.my = {}; S.rec = {}; S.kl = {}; S.exp = {}; OPS.pend = {};
    for (const key in S.cl) if (+key.split(':')[0] < sl - 2) delete S.cl[key]; if (G.mode === 'play' && OPS.cur.list.length) hintOnce('ops' + sl, `🌐 Neue Aktionen: ${OPS.cur.list.map(k => OPS.D[k].i + ' ' + OPS.D[k].n).join(' · ')} – F8`); } };
OPS.update = (dt) => {
  if (G.mode !== 'play') return; OPS.tick(); OPS.fT -= dt; if (OPS.fT <= 0) { OPS.fT = 1.1; OPS.flush(); } OPS.rT -= dt; if (OPS.rT <= 0) { OPS.rT = 25; OPS.refresh(); }
  // Kills (Konvoi/Verteidigung) und Gewebeproben
  const kills = G.stats.kills || 0; const dk = OPS.k0 === undefined ? 0 : kills - OPS.k0; OPS.k0 = kills;
  if (dk > 0 && G.scene === 'world') { const c = OPS.convoy(); if (c && OPS.is('konvoi') && dist(c[0].x, c[0].y, P.x, P.y) < 1000) OPS.add('konvoi', dk); if (OPS.def) OPS.def.k += dk; }
  OPS.sT = (OPS.sT || 0) - dt; if (OPS.sT <= 0) { OPS.sT = 0.4; for (const z of G.zombies) { if (z.alive || z.opsSeen) continue; z.opsSeen = 1; if (!OPS.scan) continue; if (OPS.is('forschung') && !z.T.animal && !z.T.human && dist2(z.x, z.y, P.x, P.y) < 1500 * 1500 && R() < 0.3) { const g = { x: z.x, y: z.y, a: 0, item: mkItem('probe') }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); } } OPS.scan = 1; }
  if (G.scene !== 'world' || !OPS.cur) return; const pos = OPS.cur.pos, S = ost();
  // Expedition
  if (OPS.is('expedition') && !S.exp.got && dist2(pos.expedition.x, pos.expedition.y, P.x, P.y) < 170 * 170) { S.exp.got = 1; OPS.add('expedition', 1); UI.openLoot(rollLoot('stash', R, 4).concat(rollLoot('military', R, 1)), 'Vorratskiste der Expedition'); msg('⛺ Funkbake erreicht! Die Expedition zählt dich.', 'good'); }
  // Krankenhaus
  if (OPS.is('klinik')) { const p = pos.klinik; const near = dist2(p.x, p.y, P.x, P.y) < 1300 * 1300; S.kl.n = S.kl.n || 0;
    if (near && !OPS.walk.length && S.kl.n < 3 && !S.kl.sp) { S.kl.sp = 1; for (let i = S.kl.n; i < 3; i++) OPS.walk.push(Object.assign(OPS.walker('Patient ' + (i + 1), { skin: R.pick(['#e0b896', '#c99a74', '#f1cfb0']), shirt: '#b3e5fc', pants: '#b3e5fc', hair: R.pick(['#2a1a0a', '#7a7a7a', '#a08050']) }), { x: p.x + Math.cos(p.a + Math.PI / 2) * (i - 1) * 50 - Math.cos(p.a) * 30, y: p.y + Math.sin(p.a + Math.PI / 2) * (i - 1) * 50 - Math.sin(p.a) * 30, a: p.a + Math.PI, pat: 1 })); addZ(p.x, p.y, ['walker', 'walker', 'runner', 'walker'], 9, 380); attract(p.x, p.y, 900); }
    if (!near && S.kl.sp) { S.kl.sp = 0; OPS.walk = OPS.walk.filter(w => !w.pat); }
    for (const w of OPS.walk) if (w.run) { const amb = OPS.ambPos(); const dx = amb.x - w.x, dy = amb.y - w.y, l = Math.hypot(dx, dy); if (l < 20) { w.gone = 1; S.kl.n++; OPS.add('klinik', 1); msg(`✚ ${w.name} ist im Krankenwagen in Sicherheit. (${S.kl.n}/3)`, 'good'); } else { w.x += dx / l * 110 * dt; w.y += dy / l * 110 * dt; w.a = Math.atan2(dy, dx); w.mv = true; w.ph += dt * 14; } }
    OPS.walk = OPS.walk.filter(w => !w.gone); }
  // Konvoi: Angriffe
  if (OPS.is('konvoi')) { const c = OPS.convoy(); if (c && dist2(c[0].x, c[0].y, P.x, P.y) < 1000 * 1000) { OPS.cvT = (OPS.cvT || 6) - dt; if (OPS.cvT <= 0) { OPS.cvT = 14; const a = R.range(0, TAU); addZ(c[0].x + Math.cos(a) * 420, c[0].y + Math.sin(a) * 420, ['walker', 'runner', 'walker'], 4, 120); attract(c[0].x, c[0].y, 700); hintOnce('cvatk' + OPS.cur.slot, '🚛 Zombies greifen den Konvoi an – verteidige ihn!'); } } }
  // Boss
  if (OPS.is('boss')) { const b = pos.boss; const left = OPS.goal('boss') - OPS.prog('boss'); const z = OPS.boss;
    if (z) { if (z.alive) { const d = z.lastHp - z.hp; if (d > 0) { OPS.add('boss', d); z.lastHp = z.hp; } if (dist2(z.x, z.y, P.x, P.y) > 3500 * 3500) { z.alive = false; z.gone = true; OPS.boss = null; } }
      else { if (z.lastHp > 0) { OPS.add('boss', z.lastHp); z.lastHp = 0; } OPS.bossT = 25; OPS.boss = null; if (!OPS.done('boss')) msg('☠ Der Koloss geht zu Boden … aber er rappelt sich irgendwo wieder auf. Weiter!', 'warn'); else MYS && hintOnce('bossk' + OPS.cur.slot, '☠ Der Koloss ist besiegt!'); } }
    else { OPS.bossT = (OPS.bossT || 0) - dt; if (left > 0 && OPS.bossT <= 0 && dist2(b.x, b.y, P.x, P.y) < 1800 * 1800) { const n = mkZombie(b.x, b.y, 'mutant'); n.hp = n.maxhp = Math.round(clamp(left, 150, 2500)); n.lastHp = n.hp; n.opsBoss = 1; n.state = 'wander'; G.zombies.push(n); OPS.boss = n; msg('☠ Der Koloss! Alle Treffer zählen für alle Spieler.', 'warn'); } } }
  // Verteidigung
  if (OPS.def) { const D = OPS.def; D.t += dt; D.w -= dt; if (D.w <= 0 && D.t < 120) { D.w = 12; D.wave++; const n = 2 + D.wave * 2; for (let i = 0; i < n; i++) { const a = R.range(0, TAU); const z = mkZombie(D.x + Math.cos(a) * R.range(450, 600), D.y + Math.sin(a) * R.range(450, 600), R.pick(D.wave > 4 ? ['runner', 'walker', 'brute'] : ['walker', 'walker', 'runner'])); z.state = 'chase'; G.zombies.push(z); } msg(`🛡 Welle ${D.wave}!`, 'warn'); }
    const out = dist2(P.x, P.y, D.x, D.y) > 750 * 750 || P.hp <= 0; if (D.t >= 120 || out) { const sc = D.k * 10 + D.wave * 20 + (out ? 0 : 300); OPS.def = null; msg(out ? '🛡 Stellung verlassen – Verteidigung beendet.' : '🛡 Geschafft! Du hast die Stellung gehalten.', out ? 'warn' : 'good'); OPS.record('verteidigung', sc); } }
  // Rennen
  OPS.raceTick(dt);
};
OPS.walker = (name, look) => ({ name, role: 'ev', x: 0, y: 0, a: 0, w: null, ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0, look });
OPS.walkers = () => G.scene === 'world' ? OPS.walk : [];
OPS.ambPos = () => { const p = OPS.cur.pos.klinik; return { x: p.x + Math.cos(p.a) * 160, y: p.y + Math.sin(p.a) * 160, a: p.a + Math.PI / 2 }; };
OPS.convoy = () => { const p = OPS.cur && OPS.cur.pos.konvoi; if (!p) return null; const rt = p.rt; const s0 = ((OPS.now() - OPS.cur.slot * OPS_SLOT) / 1000 * 65) % (2 * rt.L); const out = [];
  for (let i = 0; i < 3; i++) { let s = s0 - i * 190; s = ((s % (2 * rt.L)) + 2 * rt.L) % (2 * rt.L); const back = s > rt.L; const [x, y, a] = rpos(rt, back ? 2 * rt.L - s : s); out.push({ x, y, a: back ? a + Math.PI : a }); } return out; };
// ---------- Rennen ----------
OPS.raceTick = (dt) => { if (!OPS.is('rennen')) { OPS.race = null; return; } const p = OPS.cur.pos.rennen; const r = OPS.race;
  if (!r) { if (P.car && !P.car.heli && dist2(p.x, p.y, P.car.x, P.car.y) < 160 * 160) { OPS.race = { t: -3.5, i: 0, off: 0, said: 4 }; msg('🏁 Rennen! Gleich geht es los …', 'good'); } return; }
  r.t += dt; if (r.t < 0) { const s = Math.ceil(-r.t); if (s < r.said) { r.said = s; msg(`🏁 ${s} …`); AUDIO.S.empty(); } return; } if (r.said > 0) { r.said = 0; msg('🏁 LOS!', 'good'); AUDIO.S.horn && AUDIO.S.horn(); }
  if (!P.car) { r.off += dt; if (r.off > 6) { OPS.race = null; msg('🏁 Rennen abgebrochen (ausgestiegen).', 'warn'); } return; } r.off = 0; if (r.t > 900) { OPS.race = null; msg('🏁 Zu langsam – Rennen abgebrochen.', 'warn'); return; }
  const cp = p.cps[r.i]; if (dist2(cp.x, cp.y, P.car.x, P.car.y) < 170 * 170) { r.i++; AUDIO.S.pickup(); if (r.i >= p.cps.length) { OPS.race = null; OPS.record('rennen', +r.t.toFixed(1)); } else msg(`🏁 Kontrollpunkt ${r.i}/${p.cps.length} · ${r.t.toFixed(1)} s`); } };
// ---------- Interaktion ----------
OPS.interact = () => { if (!OPS.cur || G.scene !== 'world') return null; const pos = OPS.cur.pos, S = ost(); const nr = (o, r) => o && dist2(o.x, o.y, P.x, P.y) < r * r;
  for (const w of OPS.walk) if (w.pat && !w.run && nr(w, 55)) return { t: 'det', label: `[E halten] ${w.name} zum Krankenwagen bringen`, dur: 2.5, verb: 'Hilf', title: 'dem Patienten', tap: () => { }, fin: () => { w.run = 1; msg(`✚ ${w.name} läuft zum Krankenwagen – gib ihm Deckung!`); } };
  if (OPS.is('verteidigung') && nr(pos.verteidigung, 70)) return OPS.def ? { t: 'locked', label: `🛡 Welle ${OPS.def.wave} · ${Math.max(0, 120 - OPS.def.t) | 0} s · ${OPS.def.k} Kills` } : { t: 'det', label: '[E] 🛡 Verteidigung starten (2 Minuten, Wellen werden stärker)', tap: () => { OPS.def = { x: pos.verteidigung.x, y: pos.verteidigung.y, t: 0, w: 3, wave: 0, k: 0 }; msg('🛡 Mach dich bereit – die erste Welle kommt!', 'warn'); } };
  if (OPS.is('versorgung') && nr(pos.versorgung, 70)) { const n = P.inv.filter(i => i && ['food', 'drink', 'med'].includes(ITEMS[i.id].cat)).reduce((a, i) => a + i.q, 0);
    return { t: 'det', label: n ? `[E] 📦 Vorräte abgeben (${Math.min(n, 15)} Stück) – ${OPS.prog('versorgung') | 0}/${OPS.goal('versorgung')}` : `📦 Versorgungskiste ${OPS.prog('versorgung') | 0}/${OPS.goal('versorgung')} – bring Essen, Getränke oder Medizin`, tap: () => { let left = 15, got = 0; for (const it of P.inv.slice()) { if (!it || left <= 0 || !['food', 'drink', 'med'].includes(ITEMS[it.id].cat)) continue; const q = Math.min(it.q, left); invTake(it.id, q); left -= q; got += q; } if (got) { OPS.add('versorgung', got); AUDIO.S.pickup(); msg(`📦 ${got} Vorräte abgegeben. Danke!`, 'good'); } } }; }
  if (OPS.is('forschung') && nr(pos.forschung, 70)) { const n = invCount('probe'); return { t: 'det', label: n ? `[E] 🧪 ${n} Gewebeproben abgeben – ${OPS.prog('forschung') | 0}/${OPS.goal('forschung')}` : `🧪 Labor: ${OPS.prog('forschung') | 0}/${OPS.goal('forschung')} Proben – Zombies hinterlassen manchmal Gewebeproben`, tap: () => { const n = invCount('probe'); if (!n) return; invTake('probe', n); OPS.add('forschung', n); AUDIO.S.pickup(); msg(`🧪 ${n} Proben abgegeben.`, 'good'); } }; }
  for (const t of OPS.towns()) if (nr(t.b, 60)) return { t: 'det', label: `[E] 🏘 ${t.n} – Stadtausbau (Stufe ${t.lv})`, tap: () => OPS.townUI(t.fid) };
  return null; };
// ---------- Fraktionsstädte ----------
OPS.TLV = [0, 600, 2000, 5000, 11000, 24000];
OPS.towns = () => { if (!OPS._towns) { const F = ['buerger', 'haendler', 'jaeger']; OPS._towns = WORLD.safes.filter(s => !s.bunker).map((s, i) => ({ fid: 't' + i, s, f: F[i % 3], n: s.n, b: { x: s.x - 90, y: s.y + 60 } })); }
  for (const t of OPS._towns) { t.pts = ost().towns[t.fid] || 0; let lv = 0; while (lv < 5 && t.pts >= OPS.TLV[lv + 1]) lv++; t.lv = lv; } return OPS._towns; };
OPS.townUI = (fid) => { const t = OPS.towns().find(t => t.fid === fid); if (!t) return; OPS.open = false; const F = FAC.D[t.f]; const nx = OPS.TLV[t.lv + 1]; const S = ost();
  const gift = t.lv >= 1 && S.td[fid] !== G.day;
  UI.info(`🏘 ${t.n}`, `<p>Diese Siedlung gehört zur Fraktion <b style="color:${F.col}">${F.n}</b>. ${OPS.on() ? 'Alle Spieler bauen sie gemeinsam aus.' : 'Offline baust du sie allein aus – online helfen alle Spieler mit.'}</p>
    <div class="opbar"><i style="width:${nx ? Math.min(100, t.pts / nx * 100) : 100}%"></i><span>Stufe ${t.lv}/5 · ${t.pts}${nx ? ' / ' + nx : ''} Punkte</span></div>
    <p class="muted">Stufe 1: tägliche Vorratskiste · Stufe 2: Palisade · Stufe 3: Wachturm & Licht · Jede Spende: Ruf bei ${F.n}. Größere Stufe = größere Kiste.</p>
    <p>${[100, 500, 2000].map(v => `<button class="btn" style="margin:2px" ${P.caps < v ? 'disabled' : ''} onclick="OPS.donate('${fid}',${v})">${v} D-Mark spenden</button>`).join('')}${invCount('bretter') ? `<button class="btn" style="margin:2px" onclick="OPS.donate('${fid}',0)">Alle Bretter spenden (${invCount('bretter')}× = ${invCount('bretter') * 25} P.)</button>` : ''}</p>
    ${gift ? `<p><button class="btn acc" onclick="OPS.townGift('${fid}')">Tägliche Vorratskiste abholen</button></p>` : t.lv >= 1 ? '<p class="muted">Die heutige Vorratskiste hast du schon abgeholt.</p>' : ''}`); };
OPS.donate = (fid, v) => { const t = OPS.towns().find(t => t.fid === fid); if (!t) return; let pts; if (v === 0) { const n = invCount('bretter'); if (!n) return; invTake('bretter', n); pts = n * 25; } else { if (P.caps < v) return; P.caps -= v; pts = v; }
  const S = ost(); S.towns[fid] = (S.towns[fid] || 0) + pts; FAC.add(t.f, Math.max(1, Math.round(pts / 150)), 'Stadtausbau'); AUDIO.S.buy(); msg(`🏘 Danke für deine Spende an ${t.n}!`, 'good');
  if (OPS.on()) SOC.api('ops/town', { fid, amt: pts }).then(j => { if (j && j.ok) { S.towns[fid] = j.pts; OPS.townUI(fid); } }); save(true); OPS.townUI(fid); };
OPS.townGift = (fid) => { const t = OPS.towns().find(t => t.fid === fid); const S = ost(); if (!t || t.lv < 1 || S.td[fid] === G.day) return; S.td[fid] = G.day; UI.openLoot(rollLoot('stash', R, 1 + t.lv), 'Vorratskiste – ' + t.n); save(true); };
// ---------- Menü (F8) ----------
OPS.panel = () => { OPS.open = true; const on = OPS.on(), sl = OPS.slot(); const left = Math.max(0, (sl + 1) * OPS_SLOT - OPS.now()); const S = ost();
  let h = `<p class="muted">${on ? 'Online: Alle Spieler arbeiten gemeinsam an diesen Aktionen.' : 'Offline-Modus: Solo-Varianten (online mit allen Spielern zusammen).'} Neue Aktionen in <b>${(left / 60000) | 0}:${String(((left / 1000) | 0) % 60).padStart(2, '0')}</b> min.${on && OPS.srv && OPS.srv.markt ? ' <b style="color:#ffd54f">🛒 Heute ist Markttag: keine Marktgebühr!</b>' : ''}</p>`;
  for (const k of OPS.active()) { const D = OPS.D[k], o = sop(k); const key = sl + ':' + k;
    h += `<div class="opcard" style="border-left-color:${D.c}"><b>${D.i} ${D.n}</b><p>${D.d}</p>`;
    if (D.rec) { const top = on && o ? o.top : (S.rec[k] !== undefined ? [{ name: 'Du', v: S.rec[k] }] : []); h += `<p>Deine Bestleistung: <b>${S.rec[k] !== undefined ? OPS.fmt(k, S.rec[k]) : '–'}</b></p>${top.length ? '<ol class="optop">' + top.map(t => `<li>${mesc(t.name)} – ${OPS.fmt(k, t.v)}</li>`).join('') + '</ol>' : ''}`; }
    else { const pr = OPS.prog(k), g = OPS.goal(k); h += `<div class="opbar"><i style="width:${Math.min(100, pr / g * 100)}%"></i><span>${pr | 0} / ${g}${on && o ? ` · ${o.n} Spieler` : ''} · dein Anteil ${OPS.mine(k) | 0}</span></div>`;
      if (OPS.done(k) && OPS.mine(k) > 0) h += S.cl[key] || (o && o.claimed) ? '<p class="muted">✔ Belohnung abgeholt.</p>' : `<button class="btn acc" onclick="OPS.claim('${k}')">Belohnung abholen</button>`; }
    h += `<button class="btn small" style="margin-left:6px" onclick="OPS.mark('${k}')">Auf der Karte zeigen</button></div>`; }
  const prev = on ? (OPS.srv && OPS.srv.slot === sl ? OPS.srv.prev : []) : (S.prev ? opsActive(S.prev.slot).map(k => ({ k, mine: S.prev.my[k] || 0, done: OPS.D[k].rec ? true : (S.prev.prog[k] || 0) >= OPS.D[k].solo, claimed: !!S.cl[S.prev.slot + ':' + k] })) : []);
  const pc = (prev || []).filter(o => o.mine > 0 && (o.done || OPS.D[o.k].rec) && !o.claimed && !S.cl[(sl - 1) + ':' + o.k]);
  if (pc.length) h += '<div class="talkh">Letzte Runde – Belohnungen abholen</div>' + pc.map(o => `<button class="btn acc" style="margin:2px" onclick="OPS.claim('${o.k}',1)">${OPS.D[o.k].i} ${OPS.D[o.k].n}</button>`).join('');
  h += '<div class="talkh">Fraktionsstädte</div>' + OPS.towns().map(t => `<div class="li"><b>🏘 ${mesc(t.n)}</b> <span class="muted">· ${FAC.D[t.f].n} · Stufe ${t.lv}/5 (${t.pts} P.)</span></div>`).join('');
  h += `<p class="muted">🚗 Fahrzeughandel: Eigene Autos kannst du im Marktplatz (P → Markt) an andere Spieler verkaufen.</p>`;
  UI.info('🌐 Online-Aktionen', h); };
OPS.mark = (k) => { const p = OPS.cur.pos[k]; if (!p) return; const c = k === 'konvoi' ? OPS.convoy()[0] : p; UI.close(); OPS.focus = { x: c.x, y: c.y }; UI.open('map'); msg(`${OPS.D[k].i} ${OPS.D[k].n}: ${Math.round(dist(P.x, P.y, c.x, c.y) / 100) * 10} m Richtung ${dirName(c.x, c.y)} (Karte: ${OPS.D[k].i}).`); };
// ---------- Karte & Welt ----------
OPS.mapMarks = () => { if (!OPS.cur) return []; const out = []; const pos = OPS.cur.pos;
  for (const k of OPS.active()) { const D = OPS.D[k]; let p = pos[k]; if (k === 'konvoi') p = OPS.convoy()[0]; if (OPS.done(k) && k !== 'versorgung' && k !== 'forschung') continue; out.push({ x: p.x, y: p.y, t: D.i, l: D.n, c: D.c }); }
  if (OPS.race) { const cp = pos.rennen.cps[OPS.race.i]; if (cp) out.push({ x: cp.x, y: cp.y, t: '◎', l: 'Nächster Kontrollpunkt', c: '#fff59d' }); }
  for (const t of OPS.towns()) if (t.lv > 0) out.push({ x: t.s.x, y: t.s.y + 140, t: '🏘', l: `${t.n} (Stufe ${t.lv})`, c: FAC.D[t.f].col }); return out; };
OPS.objs = () => { if (!OPS.cur || G.scene !== 'world') return []; const out = [], pos = OPS.cur.pos; const near = (p) => Math.abs(p.x - P.x) < 2700 && Math.abs(p.y - P.y) < 2700;
  if (OPS.is('expedition') && near(pos.expedition)) out.push({ key: 'opx' + OPS.cur.slot, k: 'opsflag', x: pos.expedition.x, y: pos.expedition.y, a: 0 });
  if (OPS.is('klinik')) { const a = OPS.ambPos(); if (near(a)) out.push({ key: 'opamb', k: 'opsamb', x: a.x, y: a.y, a: a.a }); }
  if (OPS.is('konvoi')) OPS.convoy().forEach((c, i) => { if (near(c)) out.push({ key: 'opcv' + i, k: 'opstruck', x: c.x, y: c.y, a: c.a }); });
  if (OPS.is('rennen')) { const p = pos.rennen; if (near(p)) out.push({ key: 'oprs', k: 'opsgate:s', x: p.x, y: p.y, a: p.a }); p.cps.forEach((c, i) => { if (near(c) && (!OPS.race || i >= OPS.race.i)) out.push({ key: 'oprc' + i + (OPS.race && i === OPS.race.i ? 'n' : ''), k: OPS.race && i === OPS.race.i ? 'opsgate:n' : 'opsgate:c', x: c.x, y: c.y, a: c.a }); }); }
  if (OPS.is('verteidigung') && near(pos.verteidigung)) out.push({ key: 'opdef', k: 'opsarena', x: pos.verteidigung.x, y: pos.verteidigung.y, a: 0 });
  if (OPS.is('versorgung') && near(pos.versorgung)) out.push({ key: 'opsup', k: 'opscrate', x: pos.versorgung.x, y: pos.versorgung.y, a: 0 });
  if (OPS.is('forschung') && near(pos.forschung)) out.push({ key: 'oplab', k: 'opslab', x: pos.forschung.x, y: pos.forschung.y, a: 0 });
  for (const t of OPS.towns()) { if (!near(t.s)) continue; out.push({ key: 'tb' + t.fid, k: 'opsboard', x: t.b.x, y: t.b.y, a: 0 });
    if (t.lv >= 2) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3; out.push({ key: 'tp' + t.fid + i, k: 'tpal', x: t.s.x + Math.cos(a) * (t.s.r - 40), y: t.s.y + Math.sin(a) * (t.s.r - 40), a: a + Math.PI / 2 }); }
    if (t.lv >= 3) { out.push({ key: 'tt' + t.fid, k: 'ttower', x: t.s.x + t.s.r * 0.55, y: t.s.y - t.s.r * 0.55, a: 0 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; out.push({ key: 'tl' + t.fid + i, k: 'tlamp', x: t.s.x + Math.cos(a) * 200, y: t.s.y + Math.sin(a) * 200, a: 0 }); } } }
  return out; };
OPS.save = () => ost(); OPS.load = (d) => { G.ops = Object.assign(OPS.fresh(), d && typeof d === 'object' ? d : {}); OPS.reset0(); }; OPS.reset = () => { G.ops = OPS.fresh(); OPS.reset0(); };
OPS.reset0 = () => { OPS.walk = []; OPS.def = null; OPS.race = null; OPS.boss = null; OPS.pend = {}; OPS.k0 = undefined; OPS.scan = 0; OPS._towns = null; OPS.cur = null; };
// ---------- Fahrzeughandel (Marktplatz) ----------
FLEET.remove = (i) => { const F = fleet(); if (!F[i] || i === G.mainCar) return false; if (FLEET.spotCars.some(c => c === P.car)) { msg('Steig erst aus.', 'warn'); return false; }
  FLEET.store(); F.splice(i, 1); for (const k in G.spots) { if (G.spots[k] === i) delete G.spots[k]; else if (G.spots[k] > i) G.spots[k]--; } if (G.mainCar > i) G.mainCar--; FLEET.clearSpots(true); FLEET.syncSpots(); return true; };
OPS.carName = (c) => `${(CARSHOP[c.m] || { n: c.m }).n} (${c.hp | 0} % Zustand)`;
// ---------- Modelle & Icons ----------
QM.opsflag = (bx, g) => { bx(3, 120, 3, '#9e9e9e', 0, 0); bx(40, 24, 1, '#e53935', 20, 96); bx(60, 40, 50, '#4e6a3a', -50, 0, 30); bx(36, 26, 26, '#6d4c2f', 40, 0, -30); bx(36, 3, 26, '#c9a227', 40, 26, -30); const l = new THREE.PointLight('#ff5252', 0.8, 200); l.position.y = 110; g.add(l); };
QM.opsamb = (bx, g) => { bx(170, 70, 70, '#eceff1'); bx(40, 50, 72, '#cfd8dc', 70, 20); bx(30, 8, 30, '#e53935', -20, 70); bx(8, 30, 30, '#e53935', -20, 70); bx(14, 6, 74, '#ff7043', -60, 50); bx(14, 6, 74, '#42a5f5', 60, 70); };
QM.opstruck = (bx, g) => { bx(220, 90, 80, '#6d6a4f', -20, 14); bx(60, 70, 78, '#4b5320', 105, 14); bx(50, 30, 79, '#9ad0e8', 112, 50); for (const x of [-90, -30, 90]) for (const z of [-40, 40]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 10, 12), lam2('#1a1a1a')); w.rotation.x = Math.PI / 2; w.position.set(x, 16, z); g.add(w); } };
QM.opsgate = (bx, g, lam, n, u, arg) => { const c = arg === 's' ? '#fff59d' : arg === 'n' ? '#76ff03' : '#ffb74d'; bx(8, 140, 8, '#333', 0, 0, -120); bx(8, 140, 8, '#333', 0, 0, 120); const b = new THREE.Mesh(BOXG, basic(c, arg === 'c' ? 0.5 : 0.85)); b.scale.set(10, 24, 248); b.position.y = 140; g.add(b); if (arg === 's') for (let i = 0; i < 8; i++) bx(12, 2, 12, i % 2 ? '#111' : '#fff', 0, 0.3, -48 + i * 12); };
QM.opsarena = (bx, g) => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; bx(46, 22, 20, '#8d7a55', Math.cos(a) * 110, 0, Math.sin(a) * 110, -a); } bx(3, 90, 3, '#888', 0, 0); bx(30, 20, 1, '#1e88e5', 15, 70); };
QM.opscrate = (bx, g) => { bx(60, 40, 40, '#6d4c2f'); bx(62, 4, 42, '#c9a227', 0, 40); bx(40, 30, 30, '#5a3c22', 50, 0, 20); bx(2, 50, 2, '#888', -30, 0); bx(28, 16, 1, '#4caf50', -16, 40); };
QM.opslab = (bx, g) => { bx(50, 34, 30, '#eceff1'); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 14, 8), basic(['#80deea', '#a5d6a7', '#ef9a9a', '#fff59d'][i], 0.8)); t.position.set(-15 + i * 10, 41, 0); g.add(t); } bx(2, 60, 2, '#888', 30, 0); bx(30, 16, 1, '#00acc1', 44, 50); };
QM.opsboard = (bx, g) => { bx(4, 70, 4, '#5a4026', -24, 0); bx(4, 70, 4, '#5a4026', 24, 0); bx(60, 40, 4, '#8d6e4a', 0, 40); bx(50, 30, 4.5, '#efe6c8', 0, 45); };
QM.tpal = (bx, g) => { for (let i = 0; i < 7; i++) bx(10, 80 + (i % 2) * 10, 10, '#6d4c2f', -30 + i * 10, 0); bx(74, 6, 4, '#4e342e', 0, 40, 6); };
QM.ttower = (bx, g) => { for (const [x, z] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) bx(6, 200, 6, '#5a4026', x, 0, z); bx(76, 6, 76, '#6d4c2f', 0, 200); bx(76, 30, 3, '#6d4c2f', 0, 206, 37); bx(76, 30, 3, '#6d4c2f', 0, 206, -37); const l = new THREE.PointLight('#ffe082', 1, 600); l.position.y = 240; g.add(l); };
QM.tlamp = (bx, g) => { bx(4, 110, 4, '#424242'); const b = new THREE.Mesh(new THREE.SphereGeometry(7, 8, 6), basic('#ffe082')); b.position.y = 112; g.add(b); const l = new THREE.PointLight('#ffe082', 0.7, 300); l.position.y = 110; g.add(l); };
XICON.probe = (c) => { c.fillStyle = '#cfd8dc'; c.fillRect(26, 10, 12, 40); c.fillStyle = '#7cb342'; c.fillRect(27, 30, 10, 19); c.fillStyle = '#455a64'; c.fillRect(24, 8, 16, 6); c.fillStyle = '#c62828'; c.beginPath(); c.arc(32, 40, 3, 0, 7); c.fill(); };
XICON.fahrzeug = (c) => { c.fillStyle = '#7a2a1a'; c.fillRect(8, 28, 48, 16); c.fillRect(18, 18, 26, 12); c.fillStyle = '#9ad0e8'; c.fillRect(21, 20, 9, 8); c.fillRect(33, 20, 9, 8); c.fillStyle = '#111'; c.beginPath(); c.arc(18, 46, 6, 0, 7); c.arc(46, 46, 6, 0, 7); c.fill(); };
