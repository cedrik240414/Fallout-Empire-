'use strict';
// ---------- Nebenmissionen (Aufträge von Kalle) ----------
const MIS = (() => {
  const M = {};
  const DELIVER = [['verband', 3], ['suppe', 3], ['batterie', 4], ['kanister', 1], ['medkit', 1], ['ravioli', 2], ['werkzeug', 1], ['klebeband', 2], ['jod', 2], ['zigaretten', 5], ['thunfisch', 2]];
  const BONUS = ['verband', 'medkit', '9mm', 'batterie', 'energy', 'eintopf', 'jod', 'kanister', 'schmerz'];
  const SPOTS = ['supermarket', 'pharmacy', 'police', 'hospital', 'gunshop', 'hardware', 'school', 'fire', 'station', 'gas', 'drugstore', 'electronics', 'bank', 'garage', 'museum', 'office', 'military', 'church'];
  const meters = d => Math.round(d * 0.032);
  const list = () => G.missions || (G.missions = []);
  M.gen = () => {
    const r = R(); const reward = { caps: 0, item: null }; let m;
    const used = new Set(list().map(x => x.type + (x.bid ?? '') + (x.item || '')));
    if (r < 0.22) { const n = 6 + Math.floor(R() * 10); m = { type: 'kill', title: `Säubere die Straßen`, desc: `Erledige ${n} Zombies.`, need: n, base: G.stats.kills }; reward.caps = 30 + n * 6; }
    else if (r < 0.36) { const t = R() < 0.5 ? 'brute' : 'soldier'; m = { type: 'killtype', zt: t, title: t === 'brute' ? 'Jagd auf den Koloss' : 'Gefallene Soldaten', desc: `Erledige ${t === 'brute' ? 'einen Koloss' : '2 Soldaten-Zombies'}.`, need: t === 'brute' ? 1 : 2, have: 0 }; reward.caps = t === 'brute' ? 140 : 120; reward.item = t === 'brute' ? 'medkit' : '556'; }
    else if (r < 0.6) { const [id, n] = DELIVER.filter(d => ITEMS[d[0]] && !used.has('deliver' + d[0]))[Math.floor(R() * DELIVER.length) % DELIVER.length] || DELIVER[0]; m = { type: 'deliver', item: id, need: n, title: 'Lieferung für Kalle', desc: `Bring ${n}× ${ITEMS[id].n} in den Bunker zu Kalle.` }; reward.caps = Math.round(ITEMS[id].v * n * 1.6 + 25); }
    else if (r < 0.82) { const bs = WORLD.buildings.filter(b => b.poi && SPOTS.includes(b.kind) && !used.has('search' + WORLD.buildings.indexOf(b))); const b = bs[Math.floor(R() * bs.length)]; if (!b) return M.gen(); const bid = WORLD.buildings.indexOf(b);
      m = { type: 'search', bid, title: 'Erkundung: ' + b.name, desc: `Geh in „${b.name}“ und durchsuche dort einen Behälter.`, tx: b.door.x, ty: b.door.y }; reward.caps = 40 + Math.round(dist(b.x, b.y, WORLD.bunker.x, WORLD.bunker.y) * 0.004); reward.item = BONUS[Math.floor(R() * BONUS.length)]; }
    else { const cs = WORLD.corpses.filter(c => c.kind !== 'zombie' && dist(c.x, c.y, WORLD.bunker.x, WORLD.bunker.y) > 2500); const c = cs[Math.floor(R() * cs.length)]; if (!c) return M.gen();
      m = { type: 'cache', title: 'Versorgungsabwurf', desc: 'Ein Hubschrauber hat eine Vorratskiste abgeworfen. Finde sie, bevor es andere tun.', tx: c.x + 40, ty: c.y + 40 }; reward.caps = 25; reward.item = ['medkit', 'kanister', '9mm', 'militaerrucksack', 'bwweste', 'g36'][Math.floor(R() * 6)]; }
    m.reward = reward; m.id = Math.random().toString(36).slice(2, 8); return m;
  };
  M.ensure = () => { const L = list(); while (L.length < 3) L.push(M.gen()); if (G.mTrack === undefined || G.mTrack >= L.length) G.mTrack = 0; };
  M.tracked = () => list()[G.mTrack || 0] || null;
  M.target = m => { m = m || M.tracked(); if (!m) return null; if (m.tx !== undefined) return { x: m.tx, y: m.ty }; if (m.type === 'deliver') { const b = WORLD.bunker; return { x: b.door.x, y: b.door.y }; } return null; };
  M.progress = m => { switch (m.type) { case 'kill': return `${Math.min(m.need, G.stats.kills - m.base)}/${m.need}`; case 'killtype': return `${m.have}/${m.need}`; case 'deliver': return `${Math.min(m.need, invCount(m.item))}/${m.need} dabei`; default: return ''; } };
  M.status = m => { m = m || M.tracked(); if (!m) return ''; const t = M.target(m); const px = G.scene === 'interior' ? G.I.b.door.x : P.x, py = G.scene === 'interior' ? G.I.b.door.y : P.y; const pr = M.progress(m); return m.title + (pr ? ' · ' + pr : '') + (t ? ' · ' + meters(dist(px, py, t.x, t.y)) + ' m' : ''); };
  const done = (m) => { const L = list(); const i = L.indexOf(m); if (i < 0) return; L.splice(i, 1); P.caps += m.reward.caps; let extra = ''; if (m.reward.item && ITEMS[m.reward.item]) { const it = mkItem(m.reward.item, ITEMS[m.reward.item].cat === 'ammo' ? 30 : 1); if (ITEMS[it.id].w && ITEMS[it.id].w.type === 'gun') it.ammo = ITEMS[it.id].w.mag; if (!invAdd(it)) dropItem(it); extra = ' + ' + ITEMS[m.reward.item].n; }
    G.stats.missions = (G.stats.missions || 0) + 1; AUDIO.S.pickup(); msg(`✔ Auftrag erledigt: ${m.title} – ${m.reward.caps} D-Mark${extra}`, 'good'); if (G.mTrack >= L.length) G.mTrack = 0; M.ensure(); if (UI && G.panel === 'missions') UI.renderMissions(); };
  M.update = () => { if (!G.missions) M.ensure();
    for (const m of [...list()]) {
      if (m.type === 'kill' && G.stats.kills - m.base >= m.need) done(m);
      else if (m.type === 'killtype' && m.have >= m.need) done(m);
      else if (m.type === 'deliver' && G.scene === 'interior' && G.I.safe && invCount(m.item) >= m.need) { invTake(m.item, m.need); msg(`Kalle: „Danke für ${ITEMS[m.item].n}!“`); done(m); }
      else if (m.type === 'cache' && G.scene === 'world' && dist(P.x, P.y, m.tx, m.ty) < 110) { msg('Du hast die Vorratskiste gefunden!', 'good'); done(m); }
    } };
  M.onKill = z => { for (const m of list()) if (m.type === 'killtype' && z.type === m.zt) m.have++; };
  M.onSearch = () => { for (const m of [...list()]) if (m.type === 'search' && G.scene === 'interior' && WORLD.buildings.indexOf(G.I.b) === m.bid) done(m); };
  M.drop = i => { const L = list(); L.splice(i, 1); M.ensure(); };
  return M;
})();
