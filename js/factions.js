'use strict';
// ===== Etappe 3: Fraktionen mit Ruf + der Kult „Kinder der Glut“ =====
const FAC = { camps: [] };
FAC.D = {
  buerger: { n: 'Bürgerwehr Ratingen', d: 'Die Leute in den sicheren Siedlungen und im Bunker. Ruf durch Aufträge, Missionen und Kämpfe gegen den Kult.', col: '#4fc3f7', start: 10,
    perk: ['Kalle verlangt 10 % mehr', 'Kalle verlangt 5 % mehr', '–', 'Bunkerhandel −5 % · Kultlager auf der Karte', 'Bunkerhandel −10 % · +10 % Auftragslohn', 'Bunkerhandel −15 % · +20 % Auftragslohn'] },
  haendler: { n: 'Händlergilde', d: 'Kalle, die Karawanen und alle angeheuerten Händler. Ruf durch Kaufen und Verkaufen.', col: '#ffd54f', start: 0,
    perk: ['Alles 10 % teurer', 'Alles 5 % teurer', '–', 'Alles −5 % · Verkauf +5 %', 'Alles −10 % · Verkauf +10 %', 'Alles −15 % · Verkauf +15 %'] },
  jaeger: { n: 'Waldläufer', d: 'Jäger und Förster in den Wäldern. Ruf durch Jagen (Tiere erlegen).', col: '#81c784', start: 0,
    perk: ['–', '–', '–', 'Jagdhütten auf der Karte', '+1 Fleisch pro erlegtem Tier', '+1 Fleisch und +1 Fell pro Tier'] },
  kult: { n: 'Kinder der Glut', d: 'Ein Kult, der die Strahlung als Erlösung anbetet. Sie leben in Lagern im Wald, schießen auf Fremde und halten nachts Rituale ab.', col: '#e53935', start: -60, hostile: true, perk: ['Feindlich', 'Feindlich', 'Feindlich', 'Feindlich', 'Feindlich', 'Feindlich'] },
  militaer: { n: 'Kommando West', d: 'Die Reste der Armee. Sie halten die Militärbasis und Bunker und schießen auf alles.', col: '#a1887f', start: -50, hostile: true, perk: ['Feindlich', 'Feindlich', 'Feindlich', 'Feindlich', 'Feindlich', 'Feindlich'] },
};
FAC.LV = [[-50, 'Verfeindet', '#e53935'], [-10, 'Misstrauisch', '#ff8a65'], [25, 'Neutral', '#b0bec5'], [60, 'Freundlich', '#aed581'], [90, 'Verbündet', '#66bb6a'], [1e9, 'Held', '#ffd54f']];
FAC.st = () => { if (!G.fac) { G.fac = { rep: {}, cl: {}, seen: {}, cs: {} }; for (const k in FAC.D) G.fac.rep[k] = FAC.D[k].start; } return G.fac; };
FAC.rep = (k) => FAC.st().rep[k] ?? FAC.D[k].start;
FAC.lvl = (k) => { const r = FAC.rep(k); let i = 0; while (r >= FAC.LV[i][0]) i++; return i; };
FAC.lname = (k) => FAC.LV[FAC.lvl(k)][1];
FAC.add = (k, n, why) => { const S = FAC.st(); const before = FAC.lvl(k); S.rep[k] = clamp(FAC.rep(k) + n, -100, 100); const after = FAC.lvl(k);
  if (after !== before && !FAC.D[k].hostile) msg(`${after > before ? '⬆' : '⬇'} ${FAC.D[k].n}: jetzt „${FAC.LV[after][1]}“${after > before && FAC.D[k].perk[after] !== '–' ? ' – ' + FAC.D[k].perk[after] : ''}`, after > before ? 'good' : 'warn'); };
const DISC = [-0.1, -0.05, 0, 0.05, 0.1, 0.15];
FAC.buyK = (SK) => { let k = 1 - DISC[FAC.lvl('haendler')]; if (!SK || SK.bunker) k -= DISC[FAC.lvl('buerger')]; return Math.max(0.6, k); };
FAC.sellK = () => 1 + Math.max(0, DISC[FAC.lvl('haendler')]);
FAC.trade = (caps) => { const S = FAC.st(); S.tc = (S.tc || 0) + caps; while (S.tc >= 120) { S.tc -= 120; FAC.add('haendler', 1); } };
FAC.missionK = () => [1, 1, 1, 1, 1.1, 1.2][FAC.lvl('buerger')];
FAC.onMission = (world) => FAC.add('buerger', world ? 6 : 4);

// ---------- Kultlager ----------
FAC.gen = (seed) => {
  const rng = RNG(seed ^ 0xc17c17); FAC.camps = [];
  const ok = (x, y) => inYellow(x, y) && polyEdgeDist(x, y, GEO.yellow) > 900 && !inWater(x, y) && !nearWater(x, y, 300) && roadDist(x, y, 400)[0] > 260
    && !WORLD.bhash.query(x - 600, y - 600, x + 600, y + 600).length && !WORLD.safes.some(s => dist(x, y, s.x, s.y) < s.r + 2500) && !WORLD.plots.some(o => dist(x, y, o.x, o.y) < o.r + 1500)
    && !WORLD.ebunkers.some(o => dist(x, y, o.x, o.y) < 2000) && !(WORLD.ebase && dist(x, y, WORLD.ebase.x, WORLD.ebase.y) < 3500) && !(WORLD.bunker && dist(x, y, WORLD.bunker.x, WORLD.bunker.y) < 5000) && !FAC.camps.some(c => dist(x, y, c.x, c.y) < 7000);
  const NAMES = ['Lager der Glut', 'Aschekreis', 'Der Brennende Hain'];
  for (let n = 0; n < 3; n++) { let p = null; for (let t = 0; t < 6000 && !p; t++) { const x = rng.range(0, GEO.W), y = rng.range(0, GEO.H); if ((t < 3000 ? inForest(x, y) : true) && ok(x, y)) p = [x, y]; } if (!p) continue;
    const [x, y] = p; const c = { i: n, x, y, r: 520, n: NAMES[n], a: rng.range(0, TAU) }; FAC.camps.push(c);
    for (const t of WORLD.thash.query(x - 560, y - 560, x + 560, y + 560)) if (dist(t.x, t.y, x, y) < 520) { WORLD.thash.remove(t, t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r); t.gone = true; }
    const prop = (t, px, py, a, cr) => WORLD.props.push({ t, x: px, y: py, a: a || 0, cr });
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; prop('stone', x + Math.cos(a) * 150, y + Math.sin(a) * 150, a, 16); }
    prop('fire', x, y + 0, 0, 0); c.altar = [x + Math.cos(c.a) * 60, y + Math.sin(c.a) * 60];
    for (let k = 0; k < 6; k++) { const a = c.a + 0.5 + k / 6 * TAU, d = rng.range(280, 420); prop(k % 3 === 0 ? 'totem' : 'ctent', x + Math.cos(a) * d, y + Math.sin(a) * d, a + Math.PI / 2, k % 3 === 0 ? 14 : 30); if (k % 3 !== 0) WORLD.props[WORLD.props.length - 1].c = rng.pick(['#4a0e0e', '#3a2a2a', '#5a1a1a']); }
    for (let k = 0; k < 3; k++) { const a = rng.range(0, TAU); prop('fire', x + Math.cos(a) * 240, y + Math.sin(a) * 240, 0, 0); }
  }
};
FAC.cs = (i) => { const S = FAC.st(); const s = S.cs[i] || (S.cs[i] = { day: G.day, killed: 0, boss: false }); if (s.day !== G.day) { s.day = G.day; s.killed = 0; s.boss = false; } return s; };
FAC.cleared = (i) => { const d = FAC.st().cl[i]; return d !== undefined && G.day - d < 2; };
FAC.update = (dt) => {
  if (G.scene !== 'world') return; FAC.t = (FAC.t || 0) - dt; if (FAC.t > 0) return; FAC.t = 1; const S = FAC.st();
  for (const c of FAC.camps) { const d = dist(P.x, P.y, c.x, c.y); const s = FAC.cs(c.i);
    if (d < 2600 && !S.seen[c.i]) { S.seen[c.i] = 1; msg(`⚠ ${c.n}: ein Lager der „Kinder der Glut“! Kultisten schießen auf Fremde.`, 'warn'); }
    if (d < 2800 && !c.up && !FAC.cleared(c.i) && !G.zombies.some(z => z.cult === c.i && z.alive)) { c.up = true; const n = Math.max(0, 8 - s.killed);
      const spawn = (type, x, y) => { const z = mkZombie(x, y, type); z.cult = c.i; z.state = 'idle'; z.hx = c.x; z.hy = c.y; G.zombies.push(z); return z; };
      if (!s.boss) spawn('kultfuehrer', c.altar[0] + 30, c.altar[1]);
      for (let j = 0; j < n; j++) { const a = R.range(0, TAU), r = R.range(120, 440); spawn('kultist', c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); } }
    if (d > 3300) c.up = false; }
};
FAC.onKill = (z) => {
  if (z.T.animal) { FAC.add('jaeger', 0.6); const L = FAC.lvl('jaeger'); const drop = (id) => { const g = { x: z.x + R.range(-12, 12), y: z.y + R.range(-12, 12), a: R.range(0, TAU), item: mkItem(id) }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); };
    if (L >= 4 && z.T.meat) drop('fleisch'); if (L >= 5 && z.T.fur) drop('fell'); return; }
  if (z.type === 'enemy') { FAC.add('militaer', -1); FAC.add('buerger', 0.5); return; }
  if (z.cult === undefined && z.type !== 'kultist' && z.type !== 'kultfuehrer') return;
  FAC.add('kult', -2); FAC.add('buerger', z.type === 'kultfuehrer' ? 5 : 1);
  if (z.type === 'kultfuehrer' && EV.is('ritual') && !EV.cur.paid) { EV.cur.paid = true; EV.cur.t = 0; P.caps += 400; FAC.add('buerger', 15); msg('★ Ritual gestoppt! Der Hohepriester ist tot. +400 D-Mark, die Bürgerwehr ist dir dankbar.', 'good'); }
  if (z.cult === undefined) return; const c = FAC.camps[z.cult]; const s = FAC.cs(z.cult); if (z.type === 'kultfuehrer') s.boss = true; else s.killed++;
  if (!G.zombies.some(o => o.cult === z.cult && o.alive && o !== z)) { FAC.st().cl[z.cult] = G.day; P.caps += 300; FAC.add('buerger', 15); G.stats.bases = (G.stats.bases || 0) + 1; msg(`★ ${c.n} ausgeräuchert! +300 D-Mark. Am Altar liegt die Opfergabe des Kults.`, 'good'); }
};
FAC.objs = () => FAC.camps.map(c => ({ key: c, x: c.altar[0], y: c.altar[1], k: 'altar', a: c.a }));
FAC.interact = () => { if (G.scene !== 'world' || P.car) return null; for (const c of FAC.camps) { if (dist(P.x, P.y, c.altar[0], c.altar[1]) > 55) continue; const S = FAC.st(); const done = S.al && S.al[c.i] !== undefined && G.day - S.al[c.i] < 2;
  return { t: 'fac', c, label: done ? 'Opferaltar (leer – der Kult füllt ihn alle zwei Tage)' : G.zombies.some(z => z.cult === c.i && z.alive && dist2(z.x, z.y, c.x, c.y) < 700 * 700) ? 'Opferaltar – erst das Lager ausräuchern!' : '[E] Opferaltar plündern' }; } return null; };
FAC.act = (it) => { const c = it.c, S = FAC.st(); S.al = S.al || {}; if (S.al[c.i] !== undefined && G.day - S.al[c.i] < 2) return; if (G.zombies.some(z => z.cult === c.i && z.alive && dist2(z.x, z.y, c.x, c.y) < 700 * 700)) { msg('Die Kultisten bewachen den Altar noch.', 'warn'); return; }
  S.al[c.i] = G.day; UI.openLoot(rollLoot('cultboss', R, R.int(3, 5)), 'Opferaltar'); };
FAC.mapMarks = () => { const S = FAC.st(); const out = FAC.camps.filter(c => S.seen[c.i] || FAC.lvl('buerger') >= 3).map(c => ({ x: c.x, y: c.y, t: '⛧', l: c.n + (FAC.cleared(c.i) ? ' (ausgeräuchert)' : ''), c: FAC.cleared(c.i) ? '#9e9e9e' : '#e53935' }));
  if (FAC.lvl('jaeger') >= 3) for (const h of WORLD.huts || []) out.push({ x: h.x, y: h.y, t: '⌂', l: 'Jagdhütte', c: '#81c784' }); return out; };
FAC.ritualSpot = () => { const c = FAC.camps.filter(c => !FAC.cleared(c.i)).sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; return c && dist(c.x, c.y, P.x, P.y) < 9000 ? c : null; };

FAC.html = () => { let h = '<p class="muted">Dein Ruf bei den Gruppen in Ratingen. Höherer Ruf bringt Rabatte und Vorteile.</p>';
  for (const k in FAC.D) { const D = FAC.D[k], r = FAC.rep(k), L = FAC.lvl(k); const pct = (r + 100) / 2;
    h += `<div class="fac"><div class="fh"><b style="color:${D.col}">${D.n}</b><span style="color:${FAC.LV[L][2]}">${FAC.LV[L][1]} (${Math.round(r)})</span></div><div class="fbar"><i style="width:${pct}%;background:${FAC.LV[L][2]}"></i></div><small class="muted">${D.d}</small>${D.hostile ? '' : `<br><small>Vorteil jetzt: <b>${D.perk[L]}</b>${L < 5 ? ` · nächste Stufe: ${D.perk[L + 1]}` : ''}</small>`}</div>`; }
  const S = FAC.st(); h += '<div class="talkh">⛧ Kultlager</div>' + (FAC.camps.map(c => `<p>${S.seen[c.i] || FAC.lvl('buerger') >= 3 ? c.n : '???'} – ${FAC.cleared(c.i) ? 'ausgeräuchert' : S.seen[c.i] ? 'aktiv' : 'unbekannt'}</p>`).join('')); return h; };
FAC.save = () => { const S = FAC.st(); return { rep: S.rep, cl: S.cl, seen: S.seen, al: S.al || {}, tc: S.tc || 0 }; };
FAC.load = (d) => { G.fac = null; const S = FAC.st(); if (!d) return; for (const k in FAC.D) if (typeof (d.rep || {})[k] === 'number') S.rep[k] = d.rep[k]; S.cl = d.cl || {}; S.seen = d.seen || {}; S.al = d.al || {}; S.tc = d.tc || 0; for (const c of FAC.camps) c.up = false; };
FAC.reset = () => { G.fac = null; for (const c of FAC.camps) c.up = false; };
