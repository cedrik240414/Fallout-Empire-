'use strict';
// ===== Landwirtschaft (Beete, Regentonne, Hühnerstall, Vorratskeller) und NPC-Leben (Berufe, Bedürfnisse, Moral) =====
const FARM = {};
const CROPS = { kartoffel: { n: 'Kartoffeln', g: 1800, y: [3, 5], col: '#6a8a3a' }, karotte: { n: 'Karotten', g: 1500, y: [3, 6], col: '#5a9a3a' }, kohl: { n: 'Kohl', g: 2200, y: [2, 3], col: '#7aa860' }, tomate: { n: 'Tomaten', g: 1300, y: [3, 6], col: '#4a7a2a' } };
const PERISH = ['fleisch', 'ei', 'kartoffel', 'karotte', 'kohl', 'tomate', 'apfel', 'brot'];
FARM.st = () => G.farm || (G.farm = { beds: {}, tonne: {}, coop: {}, pantry: [], last: 0, day: G.day || 1 });
const nowMin = () => (G.day || 1) * 1440 + (G.time || 0);
const keyOf = s => s.pid + ':' + s.q.x + ',' + s.q.y;
FARM.bed = (k) => FARM.st().beds[k] || (FARM.st().beds[k] = { c: null, g: 0, w: 0, ra: 0 });
FARM.cellar = () => FARM.st().pantry;
FARM.pieces = (k) => { const out = []; for (const pid in BUILD.plots) { if (!isMine(+pid)) continue; const pl = WORLD.plots[pid]; for (const q of BUILD.plots[pid].pieces) if (PIECES[q.t] && PIECES[q.t].k === k) out.push({ pid: +pid, q, pl, key: pid + ':' + q.x + ',' + q.y }); } return out; };
FARM.hasPantry = () => FARM.pieces('pantry').length > 0;
// Zeit vergeht: Pflanzen wachsen (nur mit Wasser), Wasser verdunstet, Regen gießt, Hühner legen Eier
FARM.tick = () => {
  const S = FARM.st(); const now = nowMin(); if (!S.last) S.last = now; const dm = Math.max(0, Math.min(4 * 1440, now - S.last)); S.last = now;
  const rain = G.weather && G.weather.rain > 0.3; const fast = LIFE.best('farmer') >= 3 ? 1.25 : 1;
  for (const b of FARM.pieces('beet')) { const B = FARM.bed(b.key); if (rain) B.w = 100; if (!B.c || B.rot) continue; const C = CROPS[B.c];
    const wet = Math.min(dm, B.w / 100 * 1440); B.w = Math.max(0, B.w - dm * 100 / 1440); if (B.g < C.g) { B.g += wet * fast; if (B.g >= C.g) B.ra = now; } else if (now - B.ra > 1440) B.rot = true; }
  for (const t of FARM.pieces('tonne')) { const k = t.key; S.tonne[k] = Math.min(100, (S.tonne[k] || 0) + (rain ? dm * 0.6 : 0)); }
  for (const c of FARM.pieces('coop')) { const C = S.coop[c.key] || (S.coop[c.key] = { eggs: 0, fed: 60, t: 0 }); if (C.fed > 0) { C.t += dm; while (C.t >= 720) { C.t -= 720; C.eggs = Math.min(8, C.eggs + 2); } } C.fed = Math.max(0, C.fed - dm * 100 / 1440); }
  if (G.day !== S.day) { const days = G.day - S.day; S.day = G.day; if (days > 0) { FARM.spoil(); LIFE.daily(days); } }
};
// Frische Lebensmittel verderben über Nacht – außer im Vorratskeller
FARM.spoil = () => { let n = 0; const lists = [P.inv, G.storage || []]; for (const k in G.trunks || {}) lists.push(G.trunks[k]);
  for (const L of lists) for (let i = 0; i < L.length; i++) { const it = L[i]; if (!it || !PERISH.includes(it.id) || R() > 0.35) continue; const q = Math.max(1, Math.ceil(it.q / 2)); it.q -= q; n += q; if (it.q <= 0) { if (L === P.inv) { L[i] = null; if (P.weapon === it) P.weapon = null; } else L.splice(i--, 1); } }
  if (G.storage) G.storage = G.storage.filter(Boolean); if (n) { const v = mkItem('verdorben', Math.min(5, n)); if (!invAdd(v)) { } msg(`🤢 Über Nacht ist Essen verdorben (${n}×). Frische Lebensmittel halten nur im Vorratskeller deiner Basis.`, 'warn'); } };
FARM.label = (s) => { const D = PIECES[s.q.t]; const k = keyOf(s); const S = FARM.st();
  if (D.k === 'beet') { const B = FARM.bed(k); if (!B.c) return `[E] Beet bepflanzen (${FARM.seeds().length ? ITEMS[FARM.seeds()[0].id].n : 'Saatgut nötig'})`; const C = CROPS[B.c];
    if (B.rot) return `[E] Verfaulte ${C.n} entfernen (zu spät geerntet)`; if (B.g >= C.g) return `[E] ${C.n} ernten! (verderben nach 1 Tag)`;
    return `${C.n} wachsen ${Math.floor(B.g / C.g * 100)} % · Wasser ${Math.round(B.w)} %` + (B.w < 70 ? ' · [E] gießen' : ''); }
  if (D.k === 'tonne') return `Regentonne: ${Math.round(S.tonne[k] || 0)} % Wasser (füllt sich bei Regen) · [E] Wasserflasche füllen`;
  if (D.k === 'coop') { const C = S.coop[k] || { eggs: 0, fed: 60 }; return `Hühnerstall · ${C.eggs} Eier · Futter ${Math.round(C.fed)} % · [E] ${C.eggs ? 'Eier einsammeln' : 'füttern (Gemüse, Brot, Apfel)'}`; }
  if (D.k === 'pantry') return `[E] Vorratskeller öffnen (${FARM.cellar().length}/40 · hier verdirbt nichts)`;
  return ''; };
FARM.seeds = () => P.inv.filter(i => i && i.id.startsWith('saat_'));
FARM.use = (s) => {
  const D = PIECES[s.q.t]; const k = keyOf(s); const S = FARM.st(); FARM.tick();
  if (D.k === 'beet') { const B = FARM.bed(k);
    if (!B.c) { const sd = FARM.seeds()[0]; if (!sd) { msg('Du brauchst Saatgut – beim Händler (Versorgung) oder auf Bauernhöfen.', 'warn'); return; } sd.q--; if (sd.q <= 0) invRemove(sd); Object.assign(B, { c: sd.id.slice(5), g: 0, w: Math.max(B.w, 30), rot: false, ra: 0 }); AUDIO.S.pickup(); msg(`${CROPS[B.c].n} gepflanzt. Gießen nicht vergessen – ohne Wasser wächst nichts.`, 'good'); return; }
    const C = CROPS[B.c];
    if (B.rot) { Object.assign(B, { c: null, g: 0, rot: false }); msg('Die verfaulte Ernte ist weg – das Beet ist wieder frei.'); return; }
    if (B.g >= C.g) { const n = R.int(C.y[0], C.y[1]); const it = mkItem(B.c, n); if (!invAdd(it)) { FARM.cellar().push(it); msg(`Inventar voll – ${n}× ${ITEMS[B.c].n} liegen im Vorratskeller.`); } else msg(`Geerntet: ${n}× ${ITEMS[B.c].n}`, 'good'); Object.assign(B, { c: null, g: 0, rot: false }); G.stats.harvest = (G.stats.harvest || 0) + n; AUDIO.S.pickup(); return; }
    FARM.water(B, s.pid, true); return; }
  if (D.k === 'tonne') { const w = S.tonne[k] || 0; const e = P.inv.find(i => i && i.id === 'dreckwasser') ; if (w < 20) { msg('Die Regentonne ist fast leer – warte auf Regen.', 'warn'); return; } const it = mkItem('wasser', 1); if (!invAdd(it)) { msg('Inventar voll.', 'warn'); return; } S.tonne[k] = w - 20; void e; AUDIO.S.drink(); msg('Wasserflasche aus der Regentonne gefüllt.', 'good'); return; }
  if (D.k === 'coop') { const C = S.coop[k] || (S.coop[k] = { eggs: 0, fed: 60, t: 0 });
    if (C.eggs) { const it = mkItem('ei', C.eggs); if (!invAdd(it)) FARM.cellar().push(it); msg(`${C.eggs} Eier eingesammelt.`, 'good'); C.eggs = 0; AUDIO.S.pickup(); return; }
    const f = P.inv.find(i => i && ['kartoffel', 'karotte', 'kohl', 'tomate', 'brot', 'apfel', 'knaecke'].includes(i.id)); if (!f) { msg('Hühnerfutter: Gemüse, Brot, Äpfel oder Knäckebrot.', 'warn'); return; }
    f.q--; if (f.q <= 0) invRemove(f); C.fed = Math.min(100, C.fed + 50); msg('Hühner gefüttert. Gefütterte Hühner legen alle 12 Stunden Eier.', 'good'); return; }
  if (D.k === 'pantry') { UI.openLoot(FARM.cellar(), 'Vorratskeller (Essen verdirbt hier nicht)', true, 40); }
};
// Gießen: aus der Regentonne der Basis oder mit einer Wasserflasche
FARM.water = (B, pid, loud) => { const S = FARM.st(); const t = FARM.pieces('tonne').find(o => o.pid === pid && (S.tonne[o.key] || 0) >= 15);
  if (t) { S.tonne[t.key] -= 15; B.w = 100; if (loud) { AUDIO.S.drink(); msg('Beet aus der Regentonne gegossen.', 'good'); } return true; }
  if (!loud) return false; const w = P.inv.find(i => i && (i.id === 'wasser' || i.id === 'dreckwasser')); if (!w) { msg('Kein Wasser: Bau eine Regentonne oder nimm eine Wasserflasche mit.', 'warn'); return false; }
  w.q--; if (w.q <= 0) invRemove(w); B.w = 100; AUDIO.S.drink(); msg('Beet gegossen.', 'good'); return true; };
// Für die Darstellung: Pflanzen auf Beeten und Hühner
FARM.visuals = () => { const out = []; for (const b of FARM.pieces('beet')) { const B = FARM.bed(b.key); if (!B.c) continue; const w = pieceWorld(b.pl, b.q); const C = CROPS[B.c]; out.push({ key: b.key, x: w.x, y: w.y, a: w.a, k: Math.min(1, B.g / C.g), rot: !!B.rot, col: C.col, crop: B.c, lv: b.q.lv || 0 }); } return out; };
FARM.chickens = () => FARM.pieces('coop').map(c => { const w = pieceWorld(c.pl, c.q); return { key: c.key, x: w.x, y: w.y, a: w.a }; });
FARM.save = () => { const S = FARM.st(); const ser = it => it ? { id: it.id, q: it.q } : null; return { beds: S.beds, tonne: S.tonne, coop: S.coop, pantry: S.pantry.map(ser).filter(Boolean), last: S.last, day: S.day }; };
FARM.load = (d) => { G.farm = null; const S = FARM.st(); if (!d) return; Object.assign(S, { beds: d.beds || {}, tonne: d.tonne || {}, coop: d.coop || {}, last: d.last || 0, day: d.day || G.day }); S.pantry = (d.pantry || []).filter(o => o && ITEMS[o.id]).map(o => mkItem(o.id, o.q || 1)); };
FARM.reset = () => { G.farm = null; };

// ---------- NPC-Leben: Berufe mit Spezialisierungen, Bedürfnisse, Moral ----------
const LIFE = {};
const PROFS = {
  sanitaeter: { n: 'Sanitäter', s: ['Chirurgie', 'Medikamente', 'Notfallversorgung'], d: ['heilt dich, wenn du in der Nähe bist', 'stellt jeden Tag Verbände her', 'stoppt Blutungen sofort'] },
  mechaniker: { n: 'Mechaniker', s: ['Motoren', 'Fahrzeuge', 'Maschinen'], d: ['repariert dein Auto während der Fahrt', 'repariert jeden Tag deine Autos an der Basis', 'füllt täglich 10 L Generator-Benzin nach'] },
  jaeger: { n: 'Jäger', s: ['Spuren', 'Tiere', 'Tarnung'], d: ['jagt Tiere und bringt täglich Fleisch', 'bringt zusätzlich Felle', 'Zombies sehen euch schlechter'] },
  ingenieur: { n: 'Ingenieur', s: ['Strom', 'Konstruktion', 'Fallen'], d: ['Generator verbraucht nur halb so viel Benzin', 'bringt täglich Baumaterial-Geld', 'Fallen verletzen Zombies an der Basis'] },
  scout: { n: 'Scout', s: ['Orientierung', 'Schleichen', 'Beobachtung'], d: ['zeigt unentdeckte Missionen auf der Karte', 'du schleichst leiser', 'warnt vor Zombies in der Nähe'] },
  farmer: { n: 'Farmer', s: ['Pflanzen', 'Viehzucht', 'Lebensmittel'], d: ['gießt und erntet deine Beete', 'füttert Hühner und sammelt Eier', 'Pflanzen wachsen 25 % schneller'] },
};
const PROF_KEYS = Object.keys(PROFS);
LIFE.prof = (n) => n.prof || (n.prof = PROF_KEYS[(n.id * 7 + 3) % PROF_KEYS.length]);
LIFE.st = (n) => { const S = G.life || (G.life = {}); return S[n.id] || (S[n.id] = { xp: 0, mor: 70, hunger: 0 }); };
LIFE.lvl = (n) => Math.min(3, 1 + Math.floor(LIFE.st(n).xp / 3));
LIFE.team = () => (WORLD.npcs || []).filter(n => n.mode && n.mode !== 'free');
LIFE.best = (p, mode) => { let m = 0; for (const n of LIFE.team()) if (LIFE.prof(n) === p && (!mode || n.mode === mode)) m = Math.max(m, LIFE.lvl(n)); return m; };
LIFE.has = (p, lvl, mode) => LIFE.best(p, mode) >= lvl;
// einmal pro Tag: essen, arbeiten, Erfahrung, Moral, Freundschaften, ggf. Siedlung verlassen
LIFE.daily = (days) => {
  const T = LIFE.team(); if (!T.length) return; const base = T.filter(n => n.mode === 'base'); const cel = FARM.cellar(); const out = [];
  for (const n of T) { const S = LIFE.st(n); S.xp += days; const lv = LIFE.lvl(n), p = LIFE.prof(n);
    if (n.mode === 'base') { // essen aus dem Vorratskeller oder Lager
      let food = cel.find(i => i && ITEMS[i.id] && ITEMS[i.id].cat === 'food'); let src = cel; if (!food) { src = G.storage || []; food = src.find(i => i && ITEMS[i.id] && ITEMS[i.id].cat === 'food'); }
      if (food) { food.q--; if (food.q <= 0) src.splice(src.indexOf(food), 1); S.mor = Math.min(100, S.mor + 8); S.hunger = 0; } else { S.hunger++; S.mor -= 25; out.push(`${n.name} hat Hunger – leg Essen in den Vorratskeller oder ins Lager!`); }
      const give = (id, q) => { const it = mkItem(id, q); (FARM.hasPantry() && ITEMS[id].cat === 'food' ? cel : (G.storage = G.storage || [])).push(it); };
      if (p === 'sanitaeter' && lv >= 2) give('verband', 2);
      if (p === 'jaeger') { give('fleisch', 2); if (lv >= 2) give('fell', 1); }
      if (p === 'mechaniker' && lv >= 2) for (const c of FLEET.ownCars()) { c.hp = 100; c.tire = Math.max(c.tire ?? 100, 80); c.eng = 100; c.flat = false; VEH.store(c); } if (p === 'mechaniker' && lv >= 3) { const pw = power(); pw.fuel = Math.min(100, pw.fuel + 10); }
      if (p === 'ingenieur' && lv >= 2) P.caps += 40;
      if (p === 'scout') { for (const it of rollLoot('ground', R, 2)) (G.storage = G.storage || []).push(it); }
    } else if (n.mode === 'follow') S.mor = Math.min(100, S.mor + 3); else S.mor = Math.min(100, S.mor + 1);
    if (S.mor <= 0) { out.push(`😞 ${n.name} hat die Siedlung verlassen (zu wenig Essen, schlechte Moral).`); LIFE.leave(n); }
  }
  if (base.length >= 2 && R() < 0.5) { const a = R.pick(base), b = R.pick(base.filter(x => x !== a)); if (b) { LIFE.st(a).mor = Math.min(100, LIFE.st(a).mor + 10); LIFE.st(b).mor = Math.min(100, LIFE.st(b).mor + 10); out.push(`🤝 ${a.name} und ${b.name} haben sich angefreundet (+Moral).`); } }
  for (const t of out) msg(t, t.startsWith('🤝') ? 'good' : 'warn');
};
LIFE.leave = (n) => { if (n.rescued) { WORLD.npcs = WORLD.npcs.filter(o => o !== n); G.rescued = (G.rescued || []).filter(r => r.name !== n.name); } else { n.mode = 'free'; n.x = n.hx; n.y = n.hy; n.hp = 100; } delete (G.life || {})[n.id]; };
// Tagesablauf an der Basis: tagsüber arbeiten, nachts schlafen (im Bett, wenn vorhanden), bei Gefahr fliehen und um Hilfe rufen
LIFE.spot = (n, dt) => {
  const pl = myPlot(); if (!pl) return npcHomeSpot(n); const h = G.time / 60; n.sleep = false;
  if (h >= 22 || h < 6) { const bs = FARM.pieces('bed').map(b => pieceWorld(b.pl, b.q));
    const b = bs[LIFE.team().filter(o => o.mode === 'base').indexOf(n) % Math.max(1, bs.length)]; if (b) { if (dist2(n.x, n.y, b.x, b.y) < 30 * 30) n.sleep = true; return [b.x, b.y]; } }
  n.workT = (n.workT || 0) - dt; if (n.workT <= 0 || n.wx === undefined) { n.workT = R.range(12, 25); let t = null;
    if (LIFE.prof(n) === 'farmer') { const bs = FARM.pieces('beet').concat(FARM.pieces('coop')); if (bs.length) { const b = R.pick(bs); const w = pieceWorld(b.pl, b.q); t = [w.x + R.range(-30, 30), w.y + R.range(-30, 30)]; LIFE.farmWork(b); } }
    if (!t) { const a = R.range(0, TAU), d = R.range(0.15, 0.6) * pl.r; t = [pl.x + Math.cos(a) * d, pl.y + Math.sin(a) * d]; }
    [n.wx, n.wy] = t; }
  return [n.wx, n.wy];
};
LIFE.farmWork = (b) => { FARM.tick(); const S = FARM.st();
  if (b.q && PIECES[b.q.t].k === 'beet') { const B = FARM.bed(b.key); if (!B.c) return; const C = CROPS[B.c]; if (B.rot) { Object.assign(B, { c: null, g: 0, rot: false }); return; }
    if (B.g >= C.g) { FARM.cellar().push(mkItem(B.c, R.int(C.y[0], C.y[1]))); Object.assign(B, { c: null, g: 0, rot: false }); return; } if (B.w < 50) FARM.water(B, b.pid, false); }
  else if (LIFE.has('farmer', 2, 'base')) { const C = S.coop[b.key] || (S.coop[b.key] = { eggs: 0, fed: 60, t: 0 }); if (C.eggs) { FARM.cellar().push(mkItem('ei', C.eggs)); C.eggs = 0; } if (C.fed < 50) { const f = FARM.cellar().find(i => ['kartoffel', 'karotte', 'kohl', 'tomate'].includes(i.id)); if (f) { f.q--; if (f.q <= 0) FARM.cellar().splice(FARM.cellar().indexOf(f), 1); C.fed = 100; } } }
};
let helpT = 0, lifeT = 0;
LIFE.update = (dt) => {
  helpT -= dt; lifeT -= dt; if (lifeT <= 0) { lifeT = 1; FARM.tick(); }
  const T = LIFE.team(); if (!T.length || G.scene !== 'world') return;
  for (const n of T) {
    const p = LIFE.prof(n), lv = LIFE.lvl(n); const near = dist2(n.x, n.y, P.x, P.y) < 300 * 300;
    if (p === 'sanitaeter' && near && !P.car && P.hp < 70) P.hp = Math.min(100, P.hp + dt * (0.4 + lv * 0.2));
    if (p === 'sanitaeter' && lv >= 3 && near) for (const w of P.wounds || []) if (!w.b && WOUNDS[w.k].bl) { w.b = true; msg(`${n.name} hat deine ${WOUNDS[w.k].n} verbunden.`, 'good'); }
    if (p === 'mechaniker' && n.mode === 'follow' && P.car && !P.car.heli && P.car.hp < 100) P.car.hp = Math.min(100, P.car.hp + dt * 0.5 * lv);
    if (p === 'ingenieur' && lv >= 3 && n.mode === 'base' && R() < dt * 0.2) { const pl = myPlot(); if (pl) for (const z of G.zombies) if (z.alive && !z.T.animal && dist2(z.x, z.y, pl.x, pl.y) < pl.r * pl.r) { hitZombie(z, 25, 0, 1, 0, G.zombies); G.parts.push({ t: 'spark', x: z.x, y: z.y, vx: 0, vy: 0, life: 0.4, r: 8 }); } }
    if (n.mode === 'base' && helpT <= 0 && dist2(n.x, n.y, P.x, P.y) > 1500 * 1500) { const zs = G.zombies.filter(z => z.alive && !z.T.animal && dist2(z.x, z.y, n.x, n.y) < 350 * 350).length; if (zs >= 3) { helpT = 150; msg(`📻 ${n.name}: „Zombies an der Basis! ${zs} Stück! Wir brauchen Hilfe!“`, 'warn'); } }
  }
};
// Angst: Verletzte fliehen vor Zombies statt zu kämpfen
LIFE.flee = (n, dt) => { if (n.hp > 45 || n.inCar) return false; let best = null, bd = 220 * 220; for (const z of G.zombies) { if (!z.alive || z.T.animal) continue; const d = dist2(z.x, z.y, n.x, n.y); if (d < bd) { bd = d; best = z; } } if (!best) return false;
  const a = Math.atan2(n.y - best.y, n.x - best.x); const k = 150 * dt; n.a = a; moveWorld(n, Math.cos(a) * k, Math.sin(a) * k, 9); n.mv = true; n.sp = true; n.ph += dt * 26; n.fear = 1; return true; };
LIFE.sneakK = () => LIFE.has('scout', 2, 'follow') ? 0.8 : 1;
LIFE.sightK = () => LIFE.has('jaeger', 3, 'follow') ? 0.85 : 1;
LIFE.genK = () => LIFE.has('ingenieur', 1, 'base') ? 0.5 : 1;
LIFE.html = (n) => { const p = PROFS[LIFE.prof(n)], lv = LIFE.lvl(n), S = LIFE.st(n); return `<b>${p.n}</b> · Stufe ${lv}/3 · Moral ${Math.round(S.mor)} %${S.hunger ? ' · hungrig' : ''}<br>` + p.s.map((s, i) => `<span class="${i < lv ? 'spk on' : 'spk'}">${i < lv ? '✔' : '🔒'} ${s}: ${p.d[i]}</span>`).join(' '); };
LIFE.save = () => G.life || {};
LIFE.load = (d) => { G.life = d && typeof d === 'object' ? d : {}; };
