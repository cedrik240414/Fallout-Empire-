'use strict';
// ---------- Nebenmissionen: Jana (Funkerin im Bunker) vergibt Aufträge ----------
const MIS = (() => {
  const M = {};
  const DELIVER = [['verband', 3], ['suppe', 3], ['batterie', 4], ['kanister', 1], ['medkit', 1], ['ravioli', 2], ['werkzeug', 1], ['klebeband', 2], ['jod', 2], ['zigaretten', 5], ['thunfisch', 2]];
  const BONUS = ['verband', 'medkit', '9mm', 'batterie', 'energy', 'eintopf', 'jod', 'kanister', 'schmerz'];
  const SPOTS = ['supermarket', 'pharmacy', 'police', 'hospital', 'gunshop', 'hardware', 'school', 'fire', 'station', 'gas', 'drugstore', 'electronics', 'bank', 'garage', 'museum', 'office', 'military', 'church'];
  const meters = d => Math.round(d * 0.032);
  const list = () => G.missions || (G.missions = []);
  M.gen = () => {
    const r = R(); const reward = { caps: 0, item: null }; let m;
    const used = new Set(list().concat(offers()).map(x => x.type + (x.bid ?? '') + (x.item || '')));
    if (r < 0.22) { const n = 6 + Math.floor(R() * 10); m = { type: 'kill', title: `Säubere die Straßen`, desc: `Erledige ${n} Zombies.`, need: n, base: G.stats.kills }; reward.caps = 30 + n * 6; }
    else if (r < 0.36) { const t = R() < 0.5 ? 'brute' : 'soldier'; m = { type: 'killtype', zt: t, title: t === 'brute' ? 'Jagd auf den Koloss' : 'Gefallene Soldaten', desc: `Erledige ${t === 'brute' ? 'einen Koloss' : '2 Soldaten-Zombies'}.`, need: t === 'brute' ? 1 : 2, have: 0 }; reward.caps = t === 'brute' ? 140 : 120; reward.item = t === 'brute' ? 'medkit' : '556'; }
    else if (r < 0.6) { const [id, n] = DELIVER.filter(d => ITEMS[d[0]] && !used.has('deliver' + d[0]))[Math.floor(R() * DELIVER.length) % DELIVER.length] || DELIVER[0]; m = { type: 'deliver', item: id, need: n, title: 'Lieferung für Jana', desc: `Bring ${n}× ${ITEMS[id].n} zu Jana in den Bunker.` }; reward.caps = Math.round(ITEMS[id].v * n * 1.6 + 25); }
    else if (r < 0.82) { const bs = WORLD.buildings.filter(b => b.poi && SPOTS.includes(b.kind) && !used.has('search' + WORLD.buildings.indexOf(b))); const b = bs[Math.floor(R() * bs.length)]; if (!b) return M.gen(); const bid = WORLD.buildings.indexOf(b);
      m = { type: 'search', bid, title: 'Erkundung: ' + b.name, desc: `Geh in „${b.name}“ und durchsuche dort einen Behälter.`, tx: b.door.x, ty: b.door.y }; reward.caps = 40 + Math.round(dist(b.x, b.y, WORLD.bunker.x, WORLD.bunker.y) * 0.004); reward.item = BONUS[Math.floor(R() * BONUS.length)]; }
    else { const cs = WORLD.corpses.filter(c => c.kind !== 'zombie' && c.rot === undefined && dist(c.x, c.y, WORLD.bunker.x, WORLD.bunker.y) > 2500); const c = cs[Math.floor(R() * cs.length)]; if (!c) return M.gen();
      m = { type: 'cache', title: 'Versorgungsabwurf', desc: 'Ein Hubschrauber hat eine Vorratskiste abgeworfen. Finde sie, bevor es andere tun.', tx: c.x + 40, ty: c.y + 40 }; reward.caps = 25; reward.item = ['medkit', 'kanister', '9mm', 'militaerrucksack', 'bwweste', 'g36'][Math.floor(R() * 6)]; }
    m.reward = reward; m.id = Math.random().toString(36).slice(2, 8); return m;
  };
  const offers = () => G.offers || (G.offers = []);
  M.MAX = 3;
  M.offers = offers;
  M.ensure = () => { const L = list(), O = offers(); while (O.length < 3) { let m = M.gen(), k = 0; while (k++ < 8 && list().concat(O).some(x => x.title === m.title)) m = M.gen(); O.push(m); } if (G.mTrack === undefined || G.mTrack >= L.length) G.mTrack = 0; };
  M.accept = i => { const O = offers(), L = list(); if (L.filter(m => m.type !== 'world').length >= M.MAX || !O[i]) return false; const m = O.splice(i, 1)[0]; if (m.type === 'kill') m.base = G.stats.kills; if (m.type === 'killtype') m.have = 0; L.push(m); G.mTrack = L.length - 1; M.ensure(); msg('Neuer Auftrag: ' + m.title, 'good'); return true; };
  M.canDeliver = () => list().filter(m => m.type === 'deliver' && invCount(m.item) >= m.need);
  M.turnIn = () => { const ds = M.canDeliver(); for (const m of ds) { invTake(m.item, m.need); done(m); } return ds; };
  M.tracked = () => list()[G.mTrack || 0] || null;
  M.target = m => { m = m || M.tracked(); if (!m) return null; if (m.tx !== undefined) return { x: m.tx, y: m.ty }; if (m.type === 'deliver') { const b = WORLD.bunker; return { x: b.door.x, y: b.door.y }; } return null; };
  M.progress = m => { switch (m.type) { case 'kill': return `${Math.min(m.need, G.stats.kills - m.base)}/${m.need}`; case 'killtype': return `${m.have}/${m.need}`; case 'deliver': return `${Math.min(m.need, invCount(m.item))}/${m.need} dabei`; default: return m.type === 'world' ? QST.progress(m) : ''; } };
  M.status = m => { m = m || M.tracked(); if (!m) return ''; const t = M.target(m); const px = G.scene === 'interior' ? G.I.b.door.x : P.x, py = G.scene === 'interior' ? G.I.b.door.y : P.y; const pr = M.progress(m); return m.title + (pr ? ' · ' + pr : '') + (t ? ' · ' + meters(dist(px, py, t.x, t.y)) + ' m' : ''); };
  const done = (m) => { const L = list(); const i = L.indexOf(m); if (i < 0) return; L.splice(i, 1); const fk = FAC.missionK(); P.caps += Math.round(m.reward.caps * fk); FAC.onMission(m.type === 'world'); let extra = fk > 1 ? ` (+${Math.round((fk - 1) * 100)} % Bürgerwehr-Bonus)` : ''; if (m.reward.item && ITEMS[m.reward.item]) { const it = mkItem(m.reward.item, ITEMS[m.reward.item].cat === 'ammo' ? 30 : 1); if (ITEMS[it.id].w && ITEMS[it.id].w.type === 'gun') it.ammo = ITEMS[it.id].w.mag; if (!invAdd(it)) dropItem(it); extra = ' + ' + ITEMS[m.reward.item].n + extra; }
    G.stats.missions = (G.stats.missions || 0) + 1; AUDIO.S.pickup(); msg(`✔ Auftrag erledigt: ${m.title} – ${m.reward.caps} D-Mark${extra}`, 'good'); if (G.mTrack >= L.length) G.mTrack = 0; M.ensure(); if (UI && G.panel === 'missions') UI.renderMissions(); if (UI && G.panel === 'talk') UI.renderTalk(); };
  M.update = () => { if (!G.missions || !G.offers) M.ensure();
    for (const m of [...list()]) {
      if (m.type === 'kill' && G.stats.kills - m.base >= m.need) done(m);
      else if (m.type === 'killtype' && m.have >= m.need) done(m);
      else if (m.type === 'cache' && G.scene === 'world' && dist(P.x, P.y, m.tx, m.ty) < 110) { msg('Du hast die Vorratskiste gefunden!', 'good'); done(m); }
    } };
  M.onKill = z => { for (const m of list()) if (m.type === 'killtype' && z.type === m.zt) m.have++; };
  M.onSearch = () => { for (const m of [...list()]) if (m.type === 'search' && G.scene === 'interior' && WORLD.buildings.indexOf(G.I.b) === m.bid) done(m); };
  M.complete = m => done(m);
  M.drop = i => { const L = list(); const m = L.splice(i, 1)[0]; if (m && m.type !== 'world' && offers().length < 5) offers().push(m); if (G.mTrack >= L.length) G.mTrack = 0; };
  return M;
})();
