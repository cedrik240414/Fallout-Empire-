// ===== Benutzeroberfläche, Karte, Touch, Start =====
'use strict';
const $ = id => document.getElementById(id);
let MAPC = null; const MS = 36; // Kartenmaßstab
function buildMap() {
  MAPC = makeCanvas(Math.ceil(GEO.W / MS), Math.ceil(GEO.H / MS)); const g = MAPC.getContext('2d'); g.scale(1 / MS, 1 / MS);
  g.fillStyle = '#4a5434'; g.fillRect(0, 0, GEO.W, GEO.H);
  for (const z of GEO.zones) { polyPath(g, sm('z' + z.n, z.p)); g.fillStyle = z.k === 'ind' ? '#6a6a60' : '#5e6648'; g.fill(); }
  GEO.fields.forEach((f, i) => { polyPath(g, sm('f' + i, f)); g.fillStyle = '#8a7a4a'; g.fill(); });
  GEO.parks.forEach((p, i) => { polyPath(g, sm('p' + i, p.p)); g.fillStyle = '#4f6a34'; g.fill(); });
  GEO.forest.forEach((f, i) => { polyPath(g, sm('w' + i, f)); g.fillStyle = '#2f3d1f'; g.fill(); });
  for (const c of GEO.creeks) { linePath(g, sm('c' + c.n, c.p)); g.strokeStyle = '#3d6a7a'; g.lineWidth = 32; g.stroke(); }
  GEO.water.forEach((w, i) => { polyPath(g, sm('h' + i, w.p)); g.fillStyle = '#2f5a6a'; g.fill(); });
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of WORLD.roads) { if (r.t === 3) { linePath(g, r.pts); g.strokeStyle = '#2a2a2a'; g.lineWidth = 36; g.setLineDash([100, 80]); g.stroke(); g.setLineDash([]); continue; } linePath(g, r.pts); g.strokeStyle = r.t === 0 ? '#d9a441' : r.t === 1 ? '#d8d2bc' : '#a8a493'; g.lineWidth = r.t === 0 ? 190 : r.t === 1 ? 125 : 85; g.stroke(); }
  for (const b of WORLD.buildings) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.poi ? (b.color || '#aaa') : b.kind === 'industrial' || b.kind === 'garage' ? '#8a8a84' : '#a0806a'; g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); g.restore(); }
  g.save(); polyPath(g, GEO.yellow); g.rect(GEO.W, 0, -GEO.W, GEO.H); g.clip('evenodd'); g.fillStyle = 'rgba(120,160,20,0.35)'; g.fillRect(0, 0, GEO.W, GEO.H); g.strokeStyle = 'rgba(160,200,30,0.25)'; g.lineWidth = 80; for (let i = -GEO.H; i < GEO.W; i += 590) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + GEO.H, GEO.H); g.stroke(); } g.restore();
  g.save(); polyPath(g, GEO.red); g.rect(GEO.W, 0, -GEO.W, GEO.H); g.clip('evenodd'); g.fillStyle = 'rgba(10,10,8,0.75)'; g.fillRect(0, 0, GEO.W, GEO.H); g.restore();
  polyPath(g, GEO.yellow); g.strokeStyle = '#e8c21a'; g.lineWidth = 100; g.stroke(); polyPath(g, GEO.red); g.strokeStyle = '#c0392b'; g.lineWidth = 100; g.stroke();
}
function drawMapTo(g, W, H, cx, cy, scale, labels) {
  g.save(); g.fillStyle = '#0d0e0a'; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2); g.scale(scale, scale); g.translate(-cx / MS, -cy / MS);
  g.imageSmoothingEnabled = true; g.drawImage(MAPC, 0, 0);
  const k = 1 / scale;
  if (labels) {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const l of GEO.labels) { g.font = `700 ${l.s * k * 1.1}px Oswald, sans-serif`; g.lineWidth = 3 * k; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(l.t, l.x / MS, l.y / MS); g.fillStyle = '#f0ead0'; g.fillText(l.t, l.x / MS, l.y / MS); }
    for (const b of WORLD.buildings) if (b.poi) { const x = b.x / MS, y = b.y / MS; g.fillStyle = b.kind === 'bunker' ? '#e8c21a' : b.color || '#ccc'; g.beginPath(); g.arc(x, y, 4 * k, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.2 * k; g.stroke(); if (scale > 0.9 || ['bunker', 'supermarket', 'hospital', 'police', 'gas', 'hardware', 'military', 'gunshop'].includes(b.kind)) { g.font = `600 ${10 * k}px "Roboto Condensed", sans-serif`; g.lineWidth = 2.5 * k; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(b.name, x, y - 9 * k); g.fillStyle = b.kind === 'bunker' ? '#e8c21a' : '#fff'; g.fillText(b.name, x, y - 9 * k); } }
    g.font = `600 ${11 * k}px Oswald`; g.fillStyle = '#c9e870'; g.fillText('☢ SPERRZONE ☢', 1000 * GEO.S / MS, 160 * GEO.S / MS); g.fillText('☢ SPERRZONE ☢', 1000 * GEO.S / MS, 1260 * GEO.S / MS);
  }
  // Sichere Basen & Feindbasis
  for (const s of WORLD.safes) { const x = s.x / MS, y = s.y / MS; g.fillStyle = 'rgba(80,200,90,0.18)'; g.strokeStyle = '#5fd06a'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(x, y, Math.max(s.r / MS, 6 * k), 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#5fd06a'; g.font = `700 ${11 * k}px Oswald`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⛨', x, y); if (labels) { g.font = `600 ${10 * k}px "Roboto Condensed"`; g.lineWidth = 2.5 * k; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s.n, x, y + 12 * k); g.fillText(s.n, x, y + 12 * k); } }
  for (const e of WORLD.ebunkers || []) { const x = e.x / MS, y = e.y / MS; g.fillStyle = 'rgba(220,40,30,0.18)'; g.strokeStyle = '#e04030'; g.lineWidth = 1.2 * k; g.beginPath(); g.arc(x, y, e.r / MS, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ff5a40'; g.font = `700 ${10 * k}px Oswald`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('☠', x, y); if (labels) { g.font = `600 ${9 * k}px "Roboto Condensed"`; g.lineWidth = 2.5 * k; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(e.n, x, y + 12 * k); g.fillText(e.n, x, y + 12 * k); } }
  { const e = WORLD.ebase; if (e) { const x = e.x / MS, y = e.y / MS; g.fillStyle = 'rgba(220,40,30,0.22)'; g.strokeStyle = '#e04030'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(x, y, e.r / MS, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ff5a40'; g.font = `700 ${11 * k}px Oswald`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('☠', x, y); if (labels) { g.font = `600 ${10 * k}px "Roboto Condensed"`; g.lineWidth = 2.5 * k; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText('Feindliche Militärbasis', x, y + 13 * k); g.fillText('Feindliche Militärbasis', x, y + 13 * k); } } }
  for (const m of WILD.mapMarks()) { if (m.r) { g.beginPath(); g.arc(m.x / MS, m.y / MS, m.r / MS, 0, TAU); g.fillStyle = 'rgba(255,112,67,0.18)'; g.fill(); g.lineWidth = 1.5 * k; g.strokeStyle = 'rgba(255,112,67,0.8)'; g.stroke(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2.5 * k; g.strokeStyle = '#000'; g.font = `700 ${13 * k}px Oswald`; g.fillStyle = m.c; g.strokeText(m.t, m.x / MS, m.y / MS); g.fillText(m.t, m.x / MS, m.y / MS); g.font = `600 ${9 * k}px Oswald`; g.strokeText(m.l, m.x / MS, m.y / MS + 12 * k); g.fillText(m.l, m.x / MS, m.y / MS + 12 * k); }
  for (const m of SURV.migr) { g.fillStyle = '#ff3a2a'; g.font = `700 ${14 * k}px Oswald`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2.5 * k; g.strokeStyle = '#000'; g.strokeText('⚠', m.x / MS, m.y / MS); g.fillText('⚠', m.x / MS, m.y / MS); g.font = `600 ${9 * k}px Oswald`; g.strokeText('Horde ' + m.n, m.x / MS, m.y / MS + 12 * k); g.fillText('Horde ' + m.n, m.x / MS, m.y / MS + 12 * k); }
  { const h = WORLD.heli; if (h && !h.dead && h !== P.car) { g.fillStyle = G.heliOwned ? '#7ec8e3' : '#ff8a3a'; g.font = `700 ${13 * k}px Oswald`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2.5 * k; g.strokeStyle = '#000'; g.strokeText('🚁', h.x / MS, h.y / MS); g.fillText('🚁', h.x / MS, h.y / MS); } }
  for (const p of WORLD.plots || []) { const st = BUILD.plots[p.id]; const mine = st && isMine(p.id); const col = !st ? '#3fbf60' : mine ? '#3f8fff' : '#d84030'; const x = p.x / MS, y = p.y / MS; g.fillStyle = col + '33'; g.strokeStyle = col; g.lineWidth = 1.2 * k; g.beginPath(); g.arc(x, y, Math.max(p.r / MS, 3 * k), 0, TAU); g.fill(); g.stroke(); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${12 * k}px Oswald`; g.fillText('⌂', x, y); if (labels) { g.font = `600 ${10 * k}px Oswald`; g.fillText(mine ? 'Deine Basis' : st ? 'Basis ' + st.owner : 'Grundstück frei', x, y + 12 * k); } }
  for (const n of WORLD.npcs || []) { if (n.mode === 'follow') continue; const x = n.x / MS, y = n.y / MS; g.beginPath(); g.arc(x, y, 4.5 * k, 0, TAU); g.fillStyle = n.mode === 'free' ? '#e8c21a' : '#7cd67c'; g.fill(); g.lineWidth = 1.5 * k; g.strokeStyle = '#000'; g.stroke(); if (labels) { g.font = `600 ${9 * k}px Oswald`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 2.5 * k; g.strokeText(n.name, x, y - 6 * k); g.fillText(n.name, x, y - 6 * k); } }
  for (const c of [WORLD.ownCar].concat(FLEET.spotCars)) { if (c && c !== P.car) { g.fillStyle = '#e8c21a'; g.strokeStyle = '#000'; g.lineWidth = 1.2 * k; g.beginPath(); g.arc(c.x / MS, c.y / MS, 3.5 * k, 0, TAU); g.fill(); g.stroke(); } }
  // Autos (nur nahe) & Spieler
  for (const c of WORLD.cars) if (!c.wreck && dist2(c.x, c.y, cx, cy) < 3000 * 3000) { g.fillStyle = c.fuel > 0 ? '#7ec8e3' : '#557'; g.fillRect(c.x / MS - 1.5 * k, c.y / MS - 1.5 * k, 3 * k, 3 * k); }
  const px = (G.scene === 'interior' ? (G.I.b.door.x) : P.x) / MS, py = (G.scene === 'interior' ? G.I.b.door.y : P.y) / MS;
  g.save(); g.translate(px, py); g.rotate(G.scene === 'interior' ? 0 : P.car ? P.car.a : P.a); g.fillStyle = '#ff4a2a'; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(8 * k, 0); g.lineTo(-5 * k, -5 * k); g.lineTo(-2 * k, 0); g.lineTo(-5 * k, 5 * k); g.closePath(); g.fill(); g.stroke(); g.restore();
  { const tg = typeof MIS !== 'undefined' && G.mode === 'play' ? MIS.target() : null; if (tg) { const x = tg.x / MS, y = tg.y / MS; g.fillStyle = '#e8c21a'; g.strokeStyle = '#000'; g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(x, y - 7 * k); g.lineTo(x + 6 * k, y); g.lineTo(x, y + 7 * k); g.lineTo(x - 6 * k, y); g.closePath(); g.fill(); g.stroke(); } }
  g.restore();
}

const UI = {
  sel: null, lootList: null, lootDeposit: false, mapZoom: 1, mapC: null,
  open(p) { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); if (G.panel === p) { UI.close(); return; } UI.close(); G.panel = p; UI.openT = performance.now(); $('panel-' + p).classList.remove('hidden'); MOUSE.down = false; if (p === 'inv') UI.renderInv(); if (p === 'shop') UI.renderShop(); if (p === 'map') { UI.mapC = null; UI.renderMap(); } if (p === 'rank') UI.renderRank(); if (p === 'missions') UI.renderMissions(); if (p === 'terminal') UI.renderTerminal(); if (p === 'talk') UI.renderTalk(); if (p === 'garage') UI.renderGarage(); if (p === 'cars') FLEET.renderCars(); if (p === 'carspot') FLEET.renderSpot(); if (p === 'perks') UI.renderPerks(); if (p === 'crew') UI.renderCrew(); if (p === 'build') UI.renderBuild(); if (p === 'admin') UI.renderAdmin(); },
  info(t, html) { $('infot').textContent = t; $('infob').innerHTML = html; if (G.panel !== 'info') UI.open('info'); },
  renderTerminal() {
    $('termuser').textContent = NET.user ? 'Angemeldet: ' + NET.user : 'Offline'; MIS.ensure(); $('termmis').textContent = G.missions.length + ' aktiv · ' + (G.stats.missions || 0) + ' erledigt';
    $('termme').textContent = 'Dein Lauf: ' + NET.score() + ' P.'; const tb = $('termrank');
    if (!NET.ok) { tb.innerHTML = '<tr><td>Rangliste nur auf der Website (online).</td></tr>'; return; }
    tb.innerHTML = '<tr><td>Lade …</td></tr>'; NET.submit(false);
    NET.board().then(j => { tb.innerHTML = '<tr><th>#</th><th>Name</th><th>Punkte</th><th>Tage</th><th>Zombies</th></tr>' + (j.rows.length ? j.rows.slice(0, 10).map((r, i) => `<tr class="${r.name === NET.user ? 'me' : ''}"><td>${i + 1}</td><td>${escH(r.name)}</td><td>${r.score}</td><td>${r.days}</td><td>${r.kills}</td></tr>`).join('') : '<tr><td colspan="5">Noch keine Einträge.</td></tr>'); }).catch(() => { tb.innerHTML = '<tr><td>Keine Verbindung.</td></tr>'; });
  },
  renderCrew() {
    const hired = (WORLD.npcs || []).filter(n => n.mode !== 'free'); const fol = npcFollowers().length; const box = $('crewlist'); box.innerHTML = '';
    $('crewinfo').textContent = `${hired.length} angeheuert · ${fol}/${NPC_MAX_FOLLOW} dabei`;
    if (!hired.length) box.innerHTML = '<div class="mis"><div><b>Noch niemand angeheuert</b><p>Suche auf der Karte nach Überlebenden (👤) und sprich sie mit E an.</p></div></div>';
    for (const n of hired) { const el = document.createElement('div'); el.className = 'mis'; el.innerHTML = `<div><b></b><p></p><small></small></div><div class="mbtn"></div>`;
      el.querySelector('b').textContent = n.name + (n.rescued ? ' (gerettet)' : '') + (n.mode === 'follow' ? '  · kommt mit' : n.mode === 'base' ? '  · bewacht deine Basis' : '  · wartet im Bunker'); el.querySelector('p').textContent = 'Waffe: ' + ITEMS[n.w].n + ' (unendlich Munition) · Gesundheit ' + Math.round(n.hp) + '%'; el.querySelector('small').textContent = n.mode === 'follow' ? 'Folgt dir überall hin und schießt auf Zombies und Feinde.' : n.mode === 'base' ? 'Steht Wache auf deinem Grundstück, schießt auf Zombies und erholt sich dort.' : 'Bleibt am sicheren Bunker, verteidigt ihn und erholt sich dort.';
      { const lf = document.createElement('div'); lf.className = 'life'; lf.innerHTML = LIFE.html(n); el.firstChild.appendChild(lf); }
      const bt = (t, f, dis) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.disabled = !!dis; b.onclick = () => { f(); UI.renderCrew(); }; el.querySelector('.mbtn').appendChild(b); };
      bt(UI.crewPick === n.id ? 'Abbrechen' : 'Waffe geben', () => { UI.crewPick = UI.crewPick === n.id ? null : n.id; });
      if (n.mode !== 'follow') bt('Mitkommen', () => setNpcMode(n, 'follow'), fol >= NPC_MAX_FOLLOW); if (n.mode !== 'bunker') bt('Im Bunker warten', () => setNpcMode(n, 'bunker')); if (n.mode !== 'base') bt('Basis bewachen', () => setNpcMode(n, 'base'), !myPlot());
      box.appendChild(el);
      if (UI.crewPick === n.id) { const pk = document.createElement('div'); pk.className = 'crewpick'; const guns = P.inv.filter(i => i && ITEMS[i.id].w && ITEMS[i.id].w.type === 'gun' && !i.horde);
        if (!guns.length) pk.innerHTML = '<span class="muted">Du hast keine Schusswaffe im Inventar, die du abgeben kannst.</span>';
        for (const g of guns) { const b = document.createElement('button'); b.className = 'btn small'; const im = new Image(); im.src = ICON.url(g.id); b.appendChild(im); b.appendChild(document.createTextNode(ITEMS[g.id].n)); b.onclick = () => { giveNpcWeapon(n, g); UI.crewPick = null; UI.renderCrew(); }; pk.appendChild(b); }
        box.appendChild(pk); } }
  },
  btab: 'wand',
  renderBuild() {
    const pl = myPlot(); const st = pl && BUILD.plots[pl.id]; $('bhead').textContent = pl ? `${pl.n} · ${P.caps} D-Mark · ${st.pieces.length}/${PIECE_MAX} Bauteile` : '';
    const tabs = $('btabs'); tabs.innerHTML = ''; for (const [k, n] of BCATS) { const b = document.createElement('button'); b.className = 'btn' + (UI.btab === k ? ' on' : ''); b.textContent = n; b.onclick = () => { UI.btab = k; UI.renderBuild(); }; tabs.appendChild(b); }
    const box = $('blist'); box.innerHTML = ''; const M = mats();
    for (const t in PIECES) { const D = PIECES[t]; if (D.c !== UI.btab) continue; const el = document.createElement('div'); el.className = 'brow';
      el.innerHTML = `<div class="sw"></div><div class="bn"><b></b><small></small></div>`; el.querySelector('.sw').style.background = `linear-gradient(135deg, ${D.col}, ${shade(D.col, -40)})`; el.querySelector('b').textContent = D.n; el.querySelector('small').textContent = `${D.p} D-Mark · Vorrat: ${M[t] || 0}`; const lock = D.bp && !XTR.hasBp(D.bp); if (lock) { el.querySelector('small').textContent = `🔒 Bauplan nötig (${XTR.BP[D.bp]}) – findest du in Militärkisten, Gefängnis, Flughafen`; el.style.opacity = 0.6; }
      const mk = (txt, fn, dis) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = txt; b.disabled = !!dis; b.onclick = () => { fn(); UI.renderBuild(); }; el.appendChild(b); };
      mk('Kaufen', () => BUILD.buy(t, 1), lock || P.caps < D.p); mk('5×', () => BUILD.buy(t, 5), lock || P.caps < D.p * 5); mk('Bauen ▸', () => BUILD.start(t), !(M[t] > 0)); box.appendChild(el); }
  },
  // Bestätigen: „Ja“ ist kurz gesperrt, damit derselbe Fingertipp (iPad) nicht sofort bestätigt
  confirm(text, yes, label = 'Ja') { const y = $('cyes'); $('ctext').textContent = text; y.textContent = label; y.disabled = true; $('confirm').classList.remove('hidden'); clearTimeout(UI.cT); UI.cT = setTimeout(() => { y.disabled = false; }, 1000); y.onclick = (e) => { e.stopPropagation(); if (y.disabled) return; $('confirm').classList.add('hidden'); yes(); }; $('cno').onclick = (e) => { e.stopPropagation(); $('confirm').classList.add('hidden'); }; },
  renderPerks() {
    $('perkcaps').textContent = P.caps + ' D-Mark'; const box = $('perklist'); box.innerHTML = '';
    for (const k in PERKS) { const D = PERKS[k], lv = perk(k); const el = document.createElement('div'); el.className = 'mis';
      el.innerHTML = `<div><b></b><p></p><small></small></div><div class="mbtn"></div>`; el.querySelector('b').textContent = D.i + ' ' + D.n + '  ' + '★'.repeat(lv) + '☆'.repeat(PERK_MAX - lv); el.querySelector('p').textContent = D.d; el.querySelector('small').textContent = D.per + ' · ' + (lv >= PERK_MAX ? 'Maximal ausgebaut' : 'Nächste Stufe: ' + PERK_COST[lv] + ' D-Mark');
      if (lv < PERK_MAX) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Upgraden'; b.disabled = P.caps < PERK_COST[lv]; b.onclick = () => { buyPerk(k); UI.renderPerks(); }; el.querySelector('.mbtn').appendChild(b); } box.appendChild(el); }
  },
  renderAdmin() {
    if (!NET.admin) { UI.close(); return; } $('admcaps').textContent = 'Angemeldet als ' + NET.user + ' · ' + P.caps + ' D-Mark';
    const f = $('admfly'); f.textContent = P.fly ? '✔ Fliegen (an) – ausschalten' : 'Fliegen (Taste N)'; f.classList.toggle('on', !!P.fly);
    { const box = $('admplots'); box.innerHTML = ''; for (const pl of WORLD.plots || []) { const st = BUILD.plots[pl.id]; const el = document.createElement('div'); el.className = 'admp'; el.innerHTML = '<b></b><i></i>'; el.querySelector('b').textContent = pl.n;
        el.querySelector('i').textContent = (st ? 'Basis von ' + st.owner + ' · ' + st.pieces.length + ' Teile' : 'frei') + ' · Radius ' + pl.r + ' · ' + Math.round(dist(P.x, P.y, pl.x, pl.y) / 31) + ' m';
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Hinfliegen'; b.onclick = () => { if (G.scene !== 'world') exitBuilding(); if (P.car) exitCar(); if (P.car) return; adminFly(true); P.x = pl.x; P.y = pl.y + pl.r * 0.3; P.bz = 260; UI.close(); msg('Du schwebst über ' + pl.n + '. Mit C runter.', 'good'); }; el.appendChild(b); box.appendChild(el); } }
    const g = $('admgod'); g.textContent = G.god ? '✔ Unsterblich (an) – ausschalten' : 'Unsterblich machen'; g.classList.toggle('on', !!G.god);
    const res = (j, ok) => { if (j && j.ok) { msg(ok, 'good'); } else msg((j && j.error) || 'Fehler', 'warn'); UI.renderAdmin(); };
    NET.adminApi('list').then(j => { if (G.panel !== 'admin') return; const on = $('admonline'), bn = $('admbanned');
      if (!j || !j.ok) { on.textContent = (j && j.error) || 'Keine Verbindung'; return; }
      on.innerHTML = ''; const others = j.online.filter(n => n.toLowerCase() !== NET.user.toLowerCase()); if (!others.length) on.textContent = 'Gerade ist niemand anderes online.';
      const fl = {}; for (const x of j.flag || []) fl[x.name] = x;
      for (const n of others) { const F = fl[n] || {}; const el = document.createElement('div'); el.className = 'admp'; el.innerHTML = '<b></b>'; el.querySelector('b').textContent = n + (F.owner ? ' 🛡 Haupt-Admin' : F.admin ? ' 🛡 Admin' : '');
        const b1 = document.createElement('button'); b1.className = 'btn'; b1.textContent = 'Geld geben'; b1.onclick = () => { const c = Math.floor(+$('admgift').value || 0); if (c < 1) return; NET.adminApi('gift', { name: n, caps: c }).then(r => res(r, `${c} D-Mark an ${n} geschickt.`)); };
        const b2 = document.createElement('button'); b2.className = 'btn danger'; b2.textContent = 'Bannen'; b2.onclick = () => UI.confirm(`${n} wirklich bannen? Er wird sofort rausgeworfen und kann sich nicht mehr anmelden.`, () => NET.adminApi('ban', { name: n, on: 1 }).then(r => res(r, n + ' wurde gebannt.')), 'Ja, bannen');
        const b3 = document.createElement('button'); b3.className = 'btn'; b3.textContent = F.admin ? 'Admin entziehen' : 'Admin geben';
        b3.onclick = () => UI.confirm(F.admin ? `${n} die Admin-Rechte entziehen?` : `${n} zum Admin machen? Admins können Geld geben, fliegen, unsterblich werden und andere Spieler bannen.`, () => NET.adminApi('grant', { name: n, on: F.admin ? 0 : 1 }).then(r => res(r, F.admin ? n + ' ist kein Admin mehr.' : n + ' ist jetzt Admin.')), F.admin ? 'Entziehen' : 'Admin geben');
        el.append(b1); if (j.owner && !F.owner) el.append(b3); if (!F.admin) el.append(b2); on.appendChild(el); }
      { const ad = $('admadmins'); if (ad) { ad.innerHTML = ''; const L = j.admins || []; if (!L.length) ad.textContent = 'Außer den Haupt-Admins (crim, Entity_2806) gibt es keine Admins.';
        for (const n of L) { const el = document.createElement('div'); el.className = 'admp'; el.innerHTML = '<b></b>'; el.querySelector('b').textContent = '🛡 ' + n; if (j.owner) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Admin entziehen'; b.onclick = () => UI.confirm(`${n} die Admin-Rechte entziehen?`, () => NET.adminApi('grant', { name: n, on: 0 }).then(r => res(r, n + ' ist kein Admin mehr.')), 'Entziehen'); el.appendChild(b); } ad.appendChild(el); }
        $('admgrantrow').classList.toggle('hidden', !j.owner); } }
      bn.innerHTML = ''; if (!j.banned.length) bn.textContent = 'Niemand gesperrt.';
      for (const n of j.banned) { const el = document.createElement('div'); el.className = 'admp'; el.innerHTML = '<b></b>'; el.querySelector('b').textContent = n; const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Entsperren'; b.onclick = () => NET.adminApi('ban', { name: n, on: 0 }).then(r => res(r, n + ' ist wieder freigeschaltet.')); el.appendChild(b); bn.appendChild(el); } });
  },
  renderGarage() {
    $('gadmin').classList.toggle('hidden', !NET.admin);
    const c = garCar(), t = tune(); if (!c) return; FLEET.renderGarageCars(); $('garcaps').textContent = P.caps + ' D-Mark';
    const bar = (l, v, m) => `<div class="gbar"><span>${l}</span><i><b style="width:${Math.round(clamp(v / m, 0, 1) * 100)}%"></b></i><em>${Math.round(v)}${m === 100 ? '%' : ' / ' + m + ' L'}</em></div>`;
    $('garstat').innerHTML = bar('Zustand', c.hp, 100) + bar('Benzin', c.fuel, c.maxFuel) + bar('Reifen' + (c.flat ? ' (platt!)' : ''), c.flat ? 0 : c.tire ?? 100, 100) + bar('Motor', c.eng ?? 100, 100);
    const box = $('gartune'); box.innerHTML = '';
    for (const k in TUNE) { const T0 = TUNE[k], lv = t[k]; const el = document.createElement('div'); el.className = 'mis';
      el.innerHTML = `<div><b></b><p></p><small></small></div><div class="mbtn"></div>`; el.querySelector('b').textContent = T0.n + ' ' + '★'.repeat(lv) + '☆'.repeat(3 - lv); el.querySelector('p').textContent = T0.d; el.querySelector('small').textContent = lv >= 3 ? 'Maximal ausgebaut' : 'Nächste Stufe: ' + T0.cost[lv] + ' D-Mark';
      if (lv < 3) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Kaufen'; b.disabled = P.caps < T0.cost[lv]; b.onclick = () => { buyTune(k); UI.renderGarage(); }; el.querySelector('.mbtn').appendChild(b); } box.appendChild(el); }
    const sv = $('garserv'); sv.innerHTML = ''; const fNeed = c.maxFuel - c.fuel, rNeed = 100 - c.hp;
    for (const [k, l, cost, need] of [['fuel', 'Volltanken', Math.ceil(fNeed * 2), fNeed > 0.5], ['repair', 'Reparieren', Math.ceil(rNeed * 1.5), rNeed >= 1], ['tires', 'Reifen wechseln', 90, c.flat || (c.tire ?? 100) < 99], ['engine', 'Motor warten', 140, (c.eng ?? 100) < 99]]) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = need ? `${l} (${cost} D-Mark)` : l + ' – nicht nötig'; b.disabled = !need; b.onclick = () => { garageService(k); UI.renderGarage(); }; sv.appendChild(b); }
    const pt = $('garpaint'); pt.innerHTML = ''; for (const col of ['#7a2a1a', '#1d3f73', '#2e5a2a', '#d8d8d8', '#1a1a1a', '#e8c21a', '#c25a12', '#5a2a6a']) { const b = document.createElement('button'); b.className = 'swatch' + (c.color === col ? ' on' : ''); b.style.background = col; b.onclick = () => { paintCar(col); UI.renderGarage(); }; pt.appendChild(b); }
  },
  renderTalk() {
    MIS.ensure(); const got = MIS.turnIn(); const L = G.missions, O = MIS.offers(), full = L.length >= MIS.MAX;
    $('talkinfo').textContent = L.length + '/' + MIS.MAX + ' aktiv · ' + (G.stats.missions || 0) + ' erledigt';
    $('talktext').textContent = got.length ? `„Danke für die Lieferung! Hier ist deine Bezahlung. Ich hab noch mehr Arbeit, wenn du willst.“` : !G.talkedJana ? `„Hey, du bist neu hier, oder? Ich bin Jana. Ich höre den Funk ab und weiß, wo draußen Arbeit wartet. Erledige Aufträge für mich und ich bezahle dich gut.“` : full ? `„Du hast schon genug zu tun. Komm wieder, wenn du einen Auftrag erledigt hast.“` : `„Schön, dich zu sehen. Was darf’s sein?“`;
    G.talkedJana = true; const box = $('talklist'); box.innerHTML = '';
    const head = t => { const h = document.createElement('div'); h.className = 'talkh'; h.textContent = t; box.appendChild(h); };
    const card = (m, btn) => { const el = document.createElement('div'); el.className = 'mis'; const rw = m.reward.caps + ' D-Mark' + (m.reward.item && ITEMS[m.reward.item] ? ' + ' + ITEMS[m.reward.item].n : '');
      el.innerHTML = '<div><b></b><p></p><small></small></div><div class="mbtn"></div>'; el.querySelector('b').textContent = m.title; el.querySelector('p').textContent = m.desc; el.querySelector('small').textContent = 'Belohnung: ' + rw; if (btn) el.querySelector('.mbtn').appendChild(btn); box.appendChild(el); };
    if (L.length) { head('Deine Aufträge'); L.forEach(m => card(m, null)); }
    head('Angebote'); O.forEach((m, i) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = full ? 'Voll (max. ' + MIS.MAX + ')' : 'Annehmen'; b.disabled = full; b.onclick = () => { MIS.accept(i); UI.renderTalk(); }; card(m, b); });
  },
  renderMissions() {
    MIS.ensure(); const box = $('mislist'); box.innerHTML = ''; $('misdone').textContent = (G.stats.missions || 0) + ' erledigt';
    if (!G.missions.length) box.innerHTML = '<div class="mis"><div><b>Keine aktiven Aufträge</b><p>Sprich mit Jana am Funkgerät im Bunker, um Aufträge anzunehmen.</p></div></div>';
    G.missions.forEach((m, i) => { const el = document.createElement('div'); el.className = 'mis' + (i === G.mTrack ? ' tr' : ''); const rw = m.reward.caps + ' D-Mark' + (m.reward.item && ITEMS[m.reward.item] ? ' + ' + ITEMS[m.reward.item].n : '');
      el.innerHTML = `<div><b></b><p></p><small></small></div><div class="mbtn"></div>`; el.querySelector('b').textContent = m.title; el.querySelector('p').textContent = m.desc; el.querySelector('small').textContent = 'Belohnung: ' + rw + ' · ' + MIS.status(m).split(' · ').slice(1).join(' · ');
      const bt = (t, f) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = f; el.querySelector('.mbtn').appendChild(b); };
      if (i !== G.mTrack) bt('Verfolgen', () => { G.mTrack = i; UI.renderMissions(); }); else { const s = document.createElement('span'); s.className = 'muted'; s.textContent = '◆ wird verfolgt'; el.querySelector('.mbtn').appendChild(s); }
      bt('Abbrechen', () => { MIS.drop(i); UI.renderMissions(); }); box.appendChild(el); });
  },
  rankCat: 'score',
  RCATS: [['score', '★ Punkte', 'Punkte'], ['kills', '☣ Zombies', 'Zombies'], ['enemies', '☠ Soldaten', 'Feindsoldaten'], ['days', '☀ Tage', 'Tage'], ['missions', '◆ Aufträge', 'Aufträge'], ['bases', '⚑ Basen', 'Basen'], ['looted', '⌕ Geplündert', 'Behälter']],
  rankBadge(score) { const r = NET.rankOf(score || 0); return `<span class="rbadge" style="--rc:${r.col}">${'▮'.repeat(Math.min(r.i, 8)) || '·'} ${escH(r.n)}</span>`; },
  renderRank() {
    const tb = $('ranktable'), cats = $('rankcats'), me = $('rankme');
    cats.innerHTML = ''; for (const [k, l] of UI.RCATS) { const b = document.createElement('button'); b.className = 'rcat' + (UI.rankCat === k ? ' on' : ''); b.textContent = l; b.onclick = () => { UI.rankCat = k; UI.renderRank(); }; cats.appendChild(b); }
    const playing = G.mode === 'play' || G.mode === 'dead'; const myScore = playing ? NET.score() : (NET.best || 0); const rk = NET.rankOf(myScore);
    me.innerHTML = `<div class="rmrow"><div><small>Dein Rang</small><b style="color:${rk.col}">${escH(rk.n)}</b></div><div><small>${playing ? 'Aktuelle Punkte' : 'Bester Stand'}</small><b>${myScore}</b></div><div><small>Platz</small><b id="rkplace">–</b></div></div>` + (rk.next ? `<div class="rmbar"><i style="width:${Math.round((myScore - rk.from) / (rk.nextAt - rk.from) * 100)}%"></i></div><small class="muted">Nächster Rang: <b>${escH(rk.next)}</b> ab ${rk.nextAt} Punkten (noch ${rk.nextAt - myScore})</small>` : '<small class="muted">Höchster Rang erreicht!</small>');
    if (!NET.ok) { tb.innerHTML = '<tr><td>Die Rangliste gibt es nur auf der Website (Online-Modus).</td></tr>'; $('rankinfo').textContent = ''; return; }
    tb.innerHTML = '<tr><td class="muted">Lade …</td></tr>'; const cat = UI.rankCat; const lbl = UI.RCATS.find(c => c[0] === cat)[2];
    (NET.user && playing ? Promise.resolve(NET.submit(false)).catch(() => { }) : Promise.resolve()).then(() => NET.board(cat)).then(j => {
      if (UI.rankCat !== cat) return;
      tb.innerHTML = `<tr><th>#</th><th>Name</th><th>Rang</th><th>${lbl}</th>${cat !== 'score' ? '<th>Punkte</th>' : '<th>Tage</th>'}</tr>` + (j.rows.length ? j.rows.map((r, i) => `<tr class="${r.name === NET.user ? 'me' : ''}${i < 3 ? ' top' + (i + 1) : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${escH(r.name)}</td><td>${UI.rankBadge(r.score)}</td><td><b>${r[cat] || 0}</b></td><td>${cat !== 'score' ? r.score : r.days}</td></tr>`).join('') : '<tr><td colspan="5" class="muted">Noch keine Einträge – sei der Erste!</td></tr>');
      if (j.me) { const pl = $('rkplace'); if (pl) pl.textContent = j.me.place + ' / ' + j.total; if (!playing) NET.best = j.me.score; }
      $('rankinfo').textContent = `${j.total || j.rows.length} Spieler · ${j.online} online`;
    }).catch(() => { if (UI.rankCat !== cat || G.panel !== 'rank') return; tb.innerHTML = '<tr><td>Keine Verbindung zum Server – neuer Versuch in 5 Sekunden …</td></tr>'; clearTimeout(UI.rankRetry); UI.rankRetry = setTimeout(() => { if (G.panel === 'rank' && UI.rankCat === cat) UI.renderRank(); }, 5000); });
  },
  close() { if (!G.panel) return; $('panel-' + G.panel).classList.add('hidden'); G.panel = null; },
  slotEl(it, extra = '') { const d = it ? ITEMS[it.id] : null; const el = document.createElement('div'); el.className = 'slot ' + extra + ' ' + XTR.cls(it); if (it) { const im = new Image(); im.src = ICON.url(it.id); im.alt = d.n; el.appendChild(im); if (it.q > 1) { const q = document.createElement('span'); q.className = 'q'; q.textContent = '×' + it.q; el.appendChild(q); } else if (d.w && d.w.type === 'gun') { const q = document.createElement('span'); q.className = 'q'; q.textContent = it.ammo + '/' + XTR.w(it).mag; el.appendChild(q); } el.title = XTR.name(it); } return el; },
  renderInv() {
    const grid = $('invgrid'); grid.innerHTML = ''; $('invcap').textContent = `${P.inv.filter(Boolean).length} / ${cap()} Plätze`;
    P.inv.forEach((it, i) => { const el = UI.slotEl(it, (UI.sel === it && it ? 'sel ' : '') + (it && it === P.weapon ? 'eqd' : '')); if (i < 10) { const k = document.createElement('span'); k.className = 'k'; k.textContent = (i + 1) % 10; el.appendChild(k); } el.onclick = () => { UI.sel = it; UI.renderInv(); }; el.ondblclick = () => { if (it) { useItem(it); UI.renderInv(); } }; grid.appendChild(el); });
    for (const [sl] of CHR.SLOTS) { const el = $('eq-' + sl); el.querySelectorAll('img').forEach(i => i.remove()); const it = CHR.cl()[sl]; if (it) { const im = new Image(); im.src = ICON.url(it.id); el.appendChild(im); } el.classList.toggle('sel', !!(UI.sel && UI.sel.cloth === sl)); el.onclick = () => { UI.sel = it ? { equip: 'cloth', cloth: sl, it } : null; UI.renderInv(); }; }
    for (const [slot, key] of [['eq-backpack', 'backpack'], ['eq-armor', 'armor']]) { const el = $(slot); el.querySelectorAll('img').forEach(i => i.remove()); const it = P[key]; if (it) { const im = new Image(); im.src = ICON.url(it.id); el.appendChild(im); } el.onclick = () => { UI.sel = it ? { equip: key, it } : null; UI.renderInv(); }; }
    const det = $('details'); const s = UI.sel; det.innerHTML = '';
    if (!s) { det.innerHTML = '<p class="muted">Wähle einen Gegenstand. Doppelklick = benutzen/ausrüsten.</p><p class="muted">Basis: 10 Plätze. Rucksäcke gibt es bei Kalle im Bunker oder in Schulen, Schränken und bei toten Soldaten.</p>'; return; }
    const it = s.equip ? s.it : s; const d = ITEMS[it.id];
    const h = document.createElement('h4'); h.textContent = XTR.name(it); h.className = XTR.cls(it); det.appendChild(h);
    const big = document.createElement('img'); big.className = 'big'; big.src = ICON.url(it.id); det.appendChild(big);
    const p = document.createElement('p'); p.className = 'muted'; p.textContent = UI.desc(it); det.appendChild(p);
    const row = document.createElement('div'); row.className = 'row'; det.appendChild(row);
    const btn = (t, fn, acc) => { const b = document.createElement('button'); b.className = 'btn' + (acc ? ' acc' : ''); b.textContent = t; b.onclick = fn; row.appendChild(b); };
    if (s.equip === 'cloth') { btn('Ausziehen', () => { CHR.unequip(s.cloth); UI.sel = null; UI.renderInv(); }); return; }
    if (s.equip) { btn('Ablegen', () => { if (P.inv.filter(Boolean).length >= cap() - (s.equip === 'backpack' ? ITEMS[it.id].slots : 0)) { msg('Kein Platz zum Ablegen.', 'warn'); return; } P[s.equip] = null; if (s.equip === 'backpack') { P.look.backpack = null; fitInventory(); } else P.look.vest = null; invAdd(it); UI.sel = null; UI.renderInv(); }); return; }
    const use = { weapon: P.weapon === it ? 'Wegstecken' : 'Ausrüsten', food: 'Essen', drink: 'Trinken', med: 'Benutzen', backpack: 'Anlegen', armor: 'Anlegen', fuel: 'Auto betanken', cloth: 'Anziehen' }[d.cat] || (d.sack ? 'Schlafsack ausrollen & schlafen' : d.repair ? 'Auto reparieren' : d.battery ? 'Lampe laden' : d.radio ? 'Einschalten' : d.clean ? 'Waffe reinigen' : d.plan ? 'Plan studieren' : d.nv ? (P.nv ? 'Nachtsicht aus' : 'Nachtsicht an') : null);
    if (use) btn(use, () => { useItem(it); if (!P.inv.includes(it)) UI.sel = null; UI.renderInv(); }, true);
    if (d.w && d.w.type === 'gun' && it.ammo > 0) btn('Entladen', () => { const a = it.ammo; it.ammo = 0; if (!invAdd(mkItem(d.w.ammo, a))) { it.ammo = a; msg('Kein Platz', 'warn'); } UI.renderInv(); });
    if (it.q > 1) btn('Hälfte teilen', () => { const n = Math.floor(it.q / 2); if (P.inv.filter(Boolean).length >= cap()) { msg('Kein Platz', 'warn'); return; } it.q -= n; const ni = P.inv.findIndex(x => !x); P.inv[ni] = { id: it.id, q: n }; UI.renderInv(); });
    if (d.w && d.w.type === 'gun' && (it.dr > 0.05 || it.jam) && invCount('putzzeug')) btn('Reinigen', () => { DET.clean(P.inv.find(i => i && i.id === 'putzzeug')); UI.renderInv(); });
    btn('Werfen', () => { UI.close(); DET.throw(it); UI.sel = null; });
    btn(DET.surface() ? 'Auf Tisch legen' : 'Fallen lassen', () => { dropItem(it); UI.sel = null; UI.renderInv(); });
  },
  desc(it) {
    const d = ITEMS[it.id]; const parts = [];
    if (d.w) { const w = XTR.w(it); if (it.tr || it.lg) parts.push(XTR.desc(it)); if (w.type === 'gun') parts.push(`Schusswaffe · ${ITEMS[w.ammo].n} · Magazin ${it.ammo}/${w.mag} · Schaden ${Math.round(w.dmg)}${w.pellets ? '×' + w.pellets : ''} · ${w.auto ? 'Vollautomatisch' : 'Halbautomatisch'} · Lautstärke ${w.noise} m`); else parts.push(`Nahkampf · Schaden ${Math.round(w.dmg)} · leise`); }
    { const f = Math.round((d.food || 0) + Math.max(0, d.water || 0) * 0.7); if (f) parts.push(`Hunger +${f}`); } if (d.hp) parts.push(`Gesundheit +${d.hp}`); if (d.rad) parts.push(`Strahlung ${d.rad > 0 ? '+' : ''}${d.rad}`); if (d.allw) parts.push('versorgt alle Wunden + Brüche'); else if (d.bleed) parts.push('verbindet eine Wunde'); if (d.splint) parts.push('schient einen Knochenbruch'); if (d.cure) parts.push('heilt Infektionen'); if (d.stam) parts.push('füllt Ausdauer');
    if (d.slots && d.cat !== 'cloth') parts.push(`+${d.slots} Inventarplätze`); if (d.armor) parts.push(`−${d.armor * 100}% Schaden`); if (d.fuel) parts.push('10 Liter Benzin für ein Auto in der Nähe'); if (d.repair) parts.push(`repariert Autos um ${d.repair}%`); if (d.battery) parts.push('lädt die Taschenlampe'); if (d.bp) parts.push(XTR.hasBp(d.bp) ? 'Bauplan schon bekannt – verkaufen' : 'Doppelklick: Bauplan lernen (schaltet ein neues Bauteil frei)');
    if (d.cat === 'cloth') { const sl = CHR.SLOTS.find(x => x[0] === d.slot); parts.push(`Kleidung (${sl ? sl[1] : ''})` + (CHR.clDesc(d) ? ': ' + CHR.clDesc(d) : '')); } if (d.sack) parts.push('nachts überall schlafen – draußen gefährlich, in verriegelten Räumen sicherer'); if (d.rod) parts.push('am Ufer [E] halten zum Angeln – nachts und bei Regen beißen sie besser'); if (d.raw) parts.push('roh – am Feuer braten (sonst wird dir übel)'); if (d.radio) parts.push('Doppelklick: Radio einschalten – 5 Frequenzen'); if (d.clean) parts.push('reinigt deine schmutzigste Schusswaffe (keine Ladehemmungen)'); if (d.w) { const t = DET.dirtTxt(it); if (t) parts.push(t); }
    if (d.card) parts.push(`öffnet Geheimbunker bis Sicherheitsstufe ${d.card} und schaltet dort das Sicherheitssystem ab`); if (d.plan) parts.push('Doppelklick: zeigt die Lage eines Geheimbunkers auf der Karte'); if (d.nv) parts.push('Doppelklick: Nachtsicht an/aus – braucht Batterien (eine hält ca. 5 Minuten)'); if (d.rare) parts.push('Prototyp aus einem Geheimbunker – nirgends zu kaufen'); if (it.id === 'flugschreiber') parts.push('Händler zahlen viel dafür');
    parts.push(`Wert: ${Math.max(1, Math.round(d.v))} D-Mark`); return parts.join(' · ');
  },
  openLoot(list, title, deposit, max) {
    UI.lootList = list; UI.lootDeposit = !!deposit; UI.lootMax = max || STORE_MAX; $('loottitle').textContent = title; $('lootsub').textContent = list.length ? 'Inhalt' : 'Leer'; $('loothelp').textContent = deposit ? `Links nehmen, rechts einlagern. ${max ? 'Der Kofferraum' : 'Das Lager'} bleibt für immer gespeichert – auch wenn du stirbst. (${list.length}/${UI.lootMax} Plätze)` : 'Klicke auf einen Gegenstand, um ihn zu nehmen. Rechts: Klick = fallen lassen.';
    if (G.panel !== 'loot') { UI.close(); G.panel = 'loot'; $('panel-loot').classList.remove('hidden'); MOUSE.down = false; }
    UI.renderLoot();
  },
  renderLoot() {
    const list = UI.lootList; const lg = $('lootgrid'); lg.innerHTML = '';
    list.forEach((it, i) => { const el = UI.slotEl(it); el.onclick = () => { list.splice(i, 1); if (takeItem(it, list)) { AUDIO.S.pickup(); } else { list.splice(i, 0, it); if (it.id !== 'caps') msg('Inventar voll!', 'warn'); } UI.renderLoot(); }; lg.appendChild(el); });
    if (!list.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Nichts mehr zu holen.'; lg.appendChild(p); }
    const ig = $('lootinv'); ig.innerHTML = ''; $('lootcap').textContent = `(${P.inv.filter(Boolean).length}/${cap()})`;
    P.inv.forEach(it => { const el = UI.slotEl(it, it && it === P.weapon ? 'eqd' : ''); el.onclick = () => { if (!it) return; if (UI.lootDeposit) { if (it.horde) { msg('Die Leih-Minigun kannst du nicht einlagern.', 'warn'); return; } if (list.length >= UI.lootMax && !list.some(o => o.id === it.id && ITEMS[it.id].stack > 1)) { msg('Kein Platz mehr (' + UI.lootMax + ' Plätze).', 'warn'); return; } invRemove(it); const st = ITEMS[it.id].stack > 1 && list.find(o => o.id === it.id && o.q + it.q <= (ITEMS[it.id].stack || 1)); if (st) st.q += it.q; else list.push(it); } else { list.push(it); invRemove(it); } UI.renderLoot(); }; ig.appendChild(el); });
  },
  takeAll() { const list = UI.lootList; if (!list) return; for (let i = 0; i < list.length;) { const it = list[i]; if (ITEMS[it.id].cat === 'weapon' && P.weapon) { i++; continue; } if (invAdd(it)) { if (ITEMS[it.id].cat === 'weapon' && !P.weapon) P.weapon = it; list.splice(i, 1); } else i++; } if (list.length) msg('Inventar voll – nicht alles passt rein.', 'warn'); AUDIO.S.pickup(); UI.renderLoot(); },
  SHOP_SUP: [['reifen', 45], ['motoroel', 25], ['bretter', 6], ['saat_kartoffel', 5], ['saat_karotte', 4], ['saat_kohl', 6], ['saat_tomate', 4], ['wasser', 6], ['suppe', 7], ['ravioli', 8], ['eintopf', 10], ['schoko', 4], ['cola', 5], ['verband', 8], ['schiene', 20], ['antibio', 35], ['medkit', 30], ['jod', 12], ['radaway', 40]],
  SHOP_GEAR: [['boeller', 15], ['batterie', 3], ['kanister', 25], ['klebeband', 6], ['werkzeug', 22], ['turnbeutel', 15], ['schulrucksack', 45], ['wanderrucksack', 110], ['militaerrucksack', 220]],
  SHOP_ARMOR: [['lederjacke', 45], ['motorrad', 85], ['feuerwehr', 110], ['weste', 135], ['abc', 210], ['bwweste', 260], ['sek', 420], ['exo', 1800]],
  SHOP_AMMO: [['9mm', 1, 30], ['45acp', 2, 25], ['57', 2, 50], ['357', 2, 12], ['50ae', 4, 14], ['12g', 2, 16], ['556', 2, 30], ['762', 2, 30], ['762n', 3, 100], ['8mm', 3, 10], ['338', 8, 10], ['50bmg', 12, 10], ['rakete', 90, 1], ['rakete', 90, 3]],
  shopTab: 'waffen',
  shopList() {
    if (G.shopKind && G.shopKind.list && UI.shopTab === 'ausruestung') return G.shopKind.list;
    if (UI.shopTab === 'waffen') return Object.keys(ITEMS).filter(k => ITEMS[k].cat === 'weapon' && !ITEMS[k].rare).sort((a, b) => ITEMS[a].v - ITEMS[b].v).map(k => [k, Math.max(10, Math.round(ITEMS[k].v * 1.5 / 5) * 5)]);
    return UI.shopTab === 'munition' ? UI.SHOP_AMMO : UI.shopTab === 'versorgung' ? UI.SHOP_SUP : UI.shopTab === 'ruestung' ? UI.SHOP_ARMOR : UI.SHOP_GEAR;
  },

  // Munition passend zu den Waffen, die man schon hat (Inventar + Lager)
  ownAmmo(box) {
    const ap = {}; for (const [id, pr] of UI.SHOP_AMMO) ap[id] = pr; const seen = new Set(), guns = [];
    for (const it of P.inv.concat(G.storage || [])) { const W0 = it && ITEMS[it.id] && ITEMS[it.id].w; if (!W0 || W0.type !== 'gun' || !ap[W0.ammo] || seen.has(it.id)) continue; seen.add(it.id); guns.push(it.id); }
    if (!guns.length) return; const h = document.createElement('div'); h.className = 'talkh'; h.textContent = 'Munition für deine Waffen'; box.appendChild(h);
    for (const g of guns) { const W0 = ITEMS[g].w, am = W0.ammo, have = P.inv.reduce((a, i) => a + (i && i.id === am ? i.q : 0), 0); const el = document.createElement('div'); el.className = 'li ammoown'; const im = new Image(); im.src = ICON.url(g); el.appendChild(im);
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = ITEMS[g].n; const sm = document.createElement('small'); sm.className = 'wst'; sm.textContent = ` ${ITEMS[am].n} · du hast ${have}`; nm.appendChild(document.createElement('br')); nm.appendChild(sm); el.appendChild(nm);
      const bx = document.createElement('div'); bx.className = 'ambtns';
      for (const k of [1, 3]) { const n = W0.mag * k, cost = ap[am] * n; const b = document.createElement('button'); b.className = 'btn small'; b.textContent = (k === 1 ? '1 Magazin' : k + ' Magazine') + ` (${n}) · ${cost} DM`; b.disabled = P.caps < cost;
        b.onclick = (e) => { e.stopPropagation(); if (P.caps < cost) { msg('Nicht genug D-Mark.', 'warn'); return; } const st = ITEMS[am].stack || 1; let space = 0; for (let i = 0; i < cap(); i++) { const x = P.inv[i]; space += !x ? st : x.id === am ? Math.max(0, st - x.q) : 0; } if (space < n) { msg('Kein Platz im Inventar für so viel Munition!', 'warn'); return; } for (let left = n; left > 0; left -= st) invAdd(mkItem(am, Math.min(st, left))); P.caps -= cost; AUDIO.S.buy(); msg(`Gekauft: ${n}× ${ITEMS[am].n} für ${ITEMS[g].n}`, 'good'); UI.renderShop(); }; bx.appendChild(b); }
      el.appendChild(bx); box.appendChild(el); }
    const h2 = document.createElement('div'); h2.className = 'talkh'; h2.textContent = UI.shopTab === 'waffen' ? 'Alle Waffen' : 'Alle Munition'; box.appendChild(h2);
  },
  renderShop() {
    $('shopcaps').innerHTML = `<b style="color:var(--acc);font:700 18px Oswald">${P.caps}</b> D-Mark`;
    const buy = $('shopbuy'); buy.innerHTML = '';
    const tabs = document.createElement('div'); tabs.className = 'shoptabs'; buy.appendChild(tabs);
    const SK = G.shopKind; $('shoptitle').textContent = SK ? SK.n : 'Kalles Bunkerhandel'; if (SK && !SK.tabs.includes(UI.shopTab)) UI.shopTab = SK.tabs[0];
    for (const [k, l] of [['waffen', 'Waffen'], ['munition', 'Munition'], ['ruestung', 'Rüstung'], ['versorgung', 'Versorgung'], ['ausruestung', 'Ausrüstung']].filter(e => !SK || SK.tabs.includes(e[0]))) { const t = document.createElement('button'); t.className = 'btn small' + (UI.shopTab === k ? ' on' : ''); t.textContent = l; t.onclick = () => { UI.shopTab = k; UI.renderShop(); }; tabs.appendChild(t); }
    if (UI.shopTab === 'waffen' || UI.shopTab === 'munition') UI.ownAmmo(buy);
    for (const [id, price, n] of UI.shopList()) { const cost = Math.max(1, Math.round((n ? price * n : price) * ((SK && SK.disc) || 1) * FAC.buyK(SK))); const el = document.createElement('div'); el.className = 'li' + (P.caps < cost ? ' no' : ''); const im = new Image(); im.src = ICON.url(id); el.appendChild(im); const nm = document.createElement('div'); nm.className = 'nm'; const W0 = ITEMS[id].w; nm.innerHTML = ''; nm.textContent = ITEMS[id].n + (n ? ' ×' + n : ''); if (W0 && W0.type === 'gun') { const sm = document.createElement('small'); sm.className = 'wst'; sm.textContent = ` ${W0.rocket ? 'Explosiv' : 'Schaden ' + Math.round(W0.dmg * (W0.pellets || 1))} · ${W0.auto ? 'Auto' : 'Einzel'} · ${ITEMS[W0.ammo].n}`; nm.appendChild(document.createElement('br')); nm.appendChild(sm); } else if (ITEMS[id].cat === 'armor') { const A = ITEMS[id]; const sm = document.createElement('small'); sm.className = 'wst'; sm.textContent = ` Schutz ${Math.round(A.armor * 100)} %` + (A.rad ? ` · Strahlenschutz ${Math.round(A.rad * 100)} %` : '') + (A.slow ? ' · schwer (langsamer)' : ''); nm.appendChild(document.createElement('br')); nm.appendChild(sm); } else if (W0) { const sm = document.createElement('small'); sm.className = 'wst'; sm.textContent = ' Nahkampf · Schaden ' + W0.dmg; nm.appendChild(document.createElement('br')); nm.appendChild(sm); } el.appendChild(nm); const pr = document.createElement('div'); pr.className = 'pr'; pr.textContent = cost + ' DM'; el.appendChild(pr);
      el.onclick = () => { if (P.caps < cost) { msg('Nicht genug D-Mark.', 'warn'); return; } const it = mkItem(id, n || 1); if (ITEMS[id].w && ITEMS[id].w.type === 'gun') it.ammo = ITEMS[id].w.mag; if (!invAdd(it)) { msg('Kein Platz im Inventar!', 'warn'); return; } P.caps -= cost; FAC.trade(cost); AUDIO.S.buy(); msg('Gekauft: ' + ITEMS[id].n, 'good'); UI.renderShop(); }; buy.appendChild(el); }
    const sell = $('shopsell'); sell.innerHTML = '';
    const items = P.inv.filter(i => i && !i.horde); if (!items.length) sell.innerHTML = '<p class="muted">Nichts zu verkaufen.</p>';
    for (const it of items) { const d = ITEMS[it.id]; const per = Math.max(d.v < 1 ? 0.5 : 1, Math.floor(d.v / 2)); const total = Math.max(1, Math.floor(per * it.q * ((G.shopKind && G.shopKind.sell) || 1) * FAC.sellK())); const el = document.createElement('div'); el.className = 'li'; const im = new Image(); im.src = ICON.url(it.id); el.appendChild(im); const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = d.n + (it.q > 1 ? ' ×' + it.q : '') + (it === P.weapon ? ' (ausgerüstet)' : ''); el.appendChild(nm); const pr = document.createElement('div'); pr.className = 'pr'; pr.textContent = '+' + total + ' DM'; el.appendChild(pr);
      el.onclick = () => { invRemove(it); P.caps += total; FAC.trade(total * 0.6); AUDIO.S.buy(); UI.renderShop(); }; sell.appendChild(el); }
  },
  renderMap() {
    const c = $('bigmap'); const r = c.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); c.width = r.width * dpr; c.height = r.height * dpr;
    if (!UI.mapC) { const fit = Math.min(c.width / MAPC.width, c.height / MAPC.height); UI.mapC = { x: GEO.W / 2, y: GEO.H / 2, s: fit, fit }; }
    drawMapTo(c.getContext('2d'), c.width, c.height, UI.mapC.x, UI.mapC.y, UI.mapC.s, true);
  },
  hudT: 0,
  hud() {
    UI.hudT -= 1; const setBar = (id, v, low) => { const el = $(id); el.querySelector('i').style.width = clamp(v, 0, 100) + '%'; el.classList.toggle('low', !!low); };
    setBar('st-hp', P.hp, P.hp < 25); setBar('st-food', P.food, P.food < 15); setBar('st-water', P.water, P.water < 15); setBar('st-stam', P.stam); setBar('st-rad', P.rad, P.rad > 60);
    const fx = []; for (const w of P.wounds || []) fx.push(WOUNDS[w.k].n + (w.b ? ' (verbunden)' : WOUNDS[w.k].bl ? ' – blutet!' : '')); if (P.infect > 1) fx.push('Infektion ' + (P.infect | 0) + '%'); { const aw = awakeDays(); if (aw >= 6) fx.push('Halluzinationen – schlafen!'); else if (aw >= 4) fx.push('Übermüdet (' + aw + ' Tage wach)'); } if (P.food <= 0) fx.push('Verhungern'); if (P.rad > 40) fx.push('Strahlenkrank'); if (P.lamp) fx.push('Lampe ' + (P.battery | 0) + '%'); DET.fx(fx); { const w = P.weapon; if (w && w.jam) fx.push('⚠ Ladehemmung (R)'); } $('status-fx').textContent = fx.join(' · ');
    if (UI.hudT > 0) return; UI.hudT = 6; document.body.classList.toggle('admin', !!NET.admin);
    $('clock').textContent = timeStr() + (EV.name() ? ' · ⚡ ' + EV.name() : '') + (SURV.weatherName() ? ' · ' + SURV.weatherName() : '') + (G.scene === 'world' && isNight() ? ' · 🌙' : ''); $('caps').querySelector('b').textContent = P.caps;
    // Minimap
    const mm = $('minimap'); const g = mm.getContext('2d'); g.save(); g.beginPath(); g.arc(100, 100, 100, 0, TAU); g.clip(); const wx = G.scene === 'interior' ? G.I.b.door.x : P.x, wy = G.scene === 'interior' ? G.I.b.door.y : P.y; drawMapTo(g, 200, 200, wx, wy, 1.15, false);
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = 'bold 13px Oswald'; g.textAlign = 'center'; g.fillText('N', 100, 16); g.restore();
    // Gebiet
    let area = 'Ratingen'; if (G.scene === 'interior') area = G.I.b.name || (G.I.b.zone ? G.I.b.zone : 'Gebäude'); else { const z = inZone(P.x, P.y); if (z) area = z.n; else if (inForest(P.x, P.y)) area = 'Wald'; else if (GEO.parks.some(p => pointInPoly(P.x, P.y, p.p))) area = GEO.parks.find(p => pointInPoly(P.x, P.y, p.p)).n; if (G.radNear < 220) area += ' · ☢ Grenze'; { const si = safeAt(P.x, P.y); if (si === 0) area = 'Sicherheitszone Bunker'; else if (si > 0) area = '⛨ ' + WORLD.safes[si].n + ' (sicher)'; } if (WORLD.ebase && dist(P.x, P.y, WORLD.ebase.x, WORLD.ebase.y) < WORLD.ebase.r + 300) area = '⚠ Feindliche Militärbasis'; for (const e of WORLD.ebunkers || []) if (dist(P.x, P.y, e.x, e.y) < e.r + 200) area = '⚠ ' + e.n; }
    if (G.scene === 'world' && safeAt(P.x, P.y) < 0) { const bi = SURV.biome(P.x, P.y); if (!area.includes(bi.n) && bi.k !== 'land' && bi.k !== 'town') area += ' · ' + bi.n; }
    if (G.horde) area = `⚠ HORDE · ${G.horde.left + G.zombies.filter(z => z.alive && z.horde).length} Zombies · bis 06:00`;
    $('area').textContent = area; $('area').classList.toggle('horde', !!G.horde);
    // Waffe
    const w = P.weapon; const wc = $('wicon').getContext('2d'); wc.clearRect(0, 0, 120, 60);
    if (w) { wc.save(); ICON.draw(wc, w.id, 110); wc.restore(); $('wname').textContent = XTR.name(w); const d = ITEMS[w.id].w; $('wammo').textContent = d.type === 'gun' ? (P.reloadT > 0 ? 'Lädt …' : `${w.ammo} / ${w.horde ? '∞' : invCount(d.ammo)}`) : ''; }
    else { $('wname').textContent = 'Fäuste'; $('wammo').textContent = ''; }
    { const mt = $('mtrack'); const tx = MIS.tracked() ? '◆ ' + MIS.status() : ''; if (mt.textContent !== tx) mt.textContent = tx; mt.classList.toggle('hidden', !tx); }
    if (NET.ok) { const ni = $('netinfo'); const tx = NET.ws && NET.ws.readyState === 1 ? `● ${NET.count} online` : '○ verbinde …'; if (ni.textContent !== tx) ni.textContent = tx; ni.classList.remove('hidden'); }
    if (TOUCH.on) { const fa = $('fireAmmo'), tx = $('wammo').textContent; if (fa.textContent !== tx) fa.textContent = tx; }
    // Auto
    $('carhud').classList.toggle('hidden', !P.car); if (P.car) { $('speed').textContent = Math.round(Math.abs(P.car.spd) * 0.116) + ' km/h' + (P.car.heli ? ` · ${Math.round(P.car.alt * 0.032)} m · 🚀 ${P.car.rockets}` : ''); $('carhud').querySelector('.gauge .bar i').style.width = (P.car.fuel / P.car.maxFuel * 100) + '%'; $('fuelnum').textContent = P.car.fuel.toFixed(1) + ' L'; $('carhud').querySelector('.bar.dmg i').style.width = P.car.hp + '%'; const wr = $('carwear'); if (wr) { wr.classList.toggle('hidden', !!(P.car.heli || P.car.boat)); wr.querySelector('.bt i').style.width = (P.car.flat ? 0 : P.car.tire ?? 100) + '%'; wr.querySelector('.be i').style.width = (P.car.eng ?? 100) + '%'; } }
    // Hotbar
    const hb = $('hotbar'); const HB = Array.from({ length: cap() }, (_, i) => P.inv[i] || null); const sig = HB.map(i => i ? i.id + i.q + (i.ammo || '') + (i === P.weapon) : '-').join(); if (hb.dataset.sig !== sig) { hb.dataset.sig = sig; hb.innerHTML = ''; HB.forEach((it, i) => { const el = UI.slotEl(it, it && it === P.weapon ? 'eqd' : ''); const k = document.createElement('span'); k.className = 'k'; k.textContent = i < 9 ? i + 1 : i === 9 ? 0 : ''; el.appendChild(k); el.onclick = () => { if (it) useItem(it); }; hb.appendChild(el); }); }
    // Interaktionshinweis
    const it = G.panel ? null : findInteract(); const pr = $('prompt'); if (it && !G.search) { pr.textContent = TOUCH.on ? it.label.replace('[E halten]', '[E gedrückt halten]') : it.label; pr.classList.remove('hidden'); } else pr.classList.add('hidden');
    const pg = $('progress'); if (G.search) { pg.classList.remove('hidden'); pg.querySelector('.lbl').textContent = (G.search.verb || 'Durchsuche') + ' ' + G.search.title + ' …'; pg.querySelector('i').style.width = (G.search.t / G.search.dur * 100) + '%'; } else pg.classList.add('hidden');
  },
};
// Panels schließen
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => UI.close());
// Touch: der Klick des Fingertipps, der ein Menü öffnet, darf nicht gleich einen Knopf darin auslösen
document.addEventListener('click', e => { if (performance.now() - (UI.openT || 0) < 450 && e.target.closest && e.target.closest('.panel')) { e.stopPropagation(); e.preventDefault(); } }, true);
$('bdel').onclick = () => BUILD.startDel();
$('gadmin').onclick = () => UI.open('admin');
$('gtrunk').onclick = () => { G.menuCar = garCar(); WILD.openTrunk(); };
$('admfly').onclick = () => { adminFly(); UI.renderAdmin(); };
$('admgod').onclick = () => { if (!NET.admin) return; G.god = !G.god; msg(G.god ? 'Unsterblich: Du kannst nicht mehr sterben.' : 'Unsterblichkeit aus.', G.god ? 'good' : ''); UI.renderAdmin(); };
const admMe = c => { if (!NET.admin || !(c > 0)) return; c = Math.min(1e6, Math.floor(c)); P.caps += c; msg(`+${c} D-Mark (Admin)`, 'good'); UI.renderAdmin(); };
document.querySelectorAll('[data-me]').forEach(b => b.onclick = () => admMe(+b.dataset.me)); $('admme').onclick = () => admMe(+$('admmeamt').value);
$('admgrant').onclick = () => { const n = $('admgname').value.trim(); if (!n) return; UI.confirm(`${n} zum Admin machen?`, () => NET.adminApi('grant', { name: n, on: 1 }).then(r => { if (r && r.ok) { msg(n + ' ist jetzt Admin.', 'good'); $('admgname').value = ''; } else msg((r && r.error) || 'Fehler', 'warn'); UI.renderAdmin(); }), 'Admin geben'); };
$('admban').onclick = () => { const n = $('admname').value.trim(); if (!n) return; UI.confirm(`${n} wirklich bannen?`, () => NET.adminApi('ban', { name: n, on: 1 }).then(r => { if (r && r.ok) { msg(n + ' wurde gebannt.', 'good'); $('admname').value = ''; } else msg((r && r.error) || 'Fehler', 'warn'); UI.renderAdmin(); }), 'Ja, bannen'); };
for (const id of ['admmeamt', 'admgift', 'admname', 'admgname']) $(id).addEventListener('keydown', e => e.stopPropagation());
$('brestore').onclick = () => { if (myPlot()) UI.confirm('Den größten gesicherten Stand deiner Basis wiederherstellen? (Nur nötig, falls Bauteile verschwunden sind.)', () => BUILD.restore(), 'Wiederherstellen'); };
$('babandon').onclick = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } const pl = myPlot(); if (pl) UI.confirm(`Bist du sicher, dass du deine Basis „${pl.n}“ aufgeben willst? Sie gehört dann nicht mehr dir. (Deine Bauteile werden gesichert – wenn du dieses Grundstück später wieder nimmst, ist alles zurück.)`, () => BUILD.abandon(), 'Ja, aufgeben'); };
document.querySelectorAll('#buildbar [data-b]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AUDIO.init(); const k = b.dataset.b;
  if (k === 'place') BUILD.click(); else if (k === 'rot') BUILD.rotate(); else if (k === 'lv') BUILD.level(); else if (k === 'menu') UI.open('build'); else if (k === 'exit') BUILD.exit(); else if (k === 'del') { G.build.del = !G.build.del; if (!G.build.del && !G.build.t) BUILD.exit(); BUILD.bar(); } }));
document.querySelectorAll('#panel-terminal .ttile').forEach(b => b.onclick = () => { const t = b.dataset.t; if (t === 'rank' || t === 'missions' || t === 'perks' || t === 'crew') UI.open(t); else if (t === 'save') save(); else if (t === 'home') BUILD.teleportHome(); else if (t === 'menu') toMenu(); });
$('tphome').onclick = () => BUILD.teleportHome();
$('takeall').onclick = () => UI.takeAll();
// Karte: Ziehen & Zoomen
{ const c = $('bigmap'); let drag = null; const pts = new Map();
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY }; });
  c.addEventListener('pointermove', e => { if (!pts.has(e.pointerId) || !UI.mapC) return; const dpr = Math.min(2, devicePixelRatio || 1); if (pts.size === 2) { const [a, b] = [...pts.values()]; const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); pts.set(e.pointerId, [e.clientX, e.clientY]); const [a2, b2] = [...pts.values()]; const d1 = Math.hypot(a2[0] - b2[0], a2[1] - b2[1]); UI.mapC.s = clamp(UI.mapC.s * d1 / d0, UI.mapC.fit, 4); UI.renderMap(); return; } pts.set(e.pointerId, [e.clientX, e.clientY]); UI.mapC.x -= (e.clientX - drag.x) * dpr / UI.mapC.s * MS; UI.mapC.y -= (e.clientY - drag.y) * dpr / UI.mapC.s * MS; drag = { x: e.clientX, y: e.clientY }; UI.renderMap(); });
  c.addEventListener('pointerup', e => { pts.delete(e.pointerId); });
  c.addEventListener('wheel', e => { e.preventDefault(); if (!UI.mapC) return; UI.mapC.s = clamp(UI.mapC.s * (e.deltaY > 0 ? 0.85 : 1.18), UI.mapC.fit, 4); UI.renderMap(); }, { passive: false });
  c.addEventListener('dblclick', () => { UI.mapC.x = P.car ? P.car.x : G.scene === 'interior' ? G.I.b.door.x : P.x; UI.mapC.y = P.car ? P.car.y : G.scene === 'interior' ? G.I.b.door.y : P.y; UI.mapC.s = 2; UI.renderMap(); });
}

// ---------- Touch-Steuerung ----------
function setupTouch() {
  TOUCH.on = true; document.body.classList.add('touch'); $('touch').classList.remove('hidden');
  // linke Spalte: Statusleisten + Minikarte
  { const col = document.createElement('div'); col.id = 'leftcol'; $('hud').appendChild(col); col.append($('stats'), $('minimap'), $('area')); }
  // Bewegungs-Stick erscheint dort, wo man links hintippt; überall sonst wischen = umsehen
  const pad = $('tpad'), sL = $('stickL'), knob = sL.querySelector('.knob'), R0 = 60; let mId = null, cx = 0, cy = 0, lId = null, lx = 0, ly = 0, sx = 0, sy = 0;
  const homeL = () => { TOUCH.stickSprint = false; sL.classList.remove('sprint'); sL.style.left = ''; sL.style.top = ''; sL.style.bottom = ''; sL.classList.remove('act'); knob.style.transform = ''; };
  pad.addEventListener('pointerdown', e => { AUDIO.init(); e.preventDefault();
    if (e.clientX < innerWidth * 0.42 && mId === null) { mId = e.pointerId; cx = e.clientX; cy = e.clientY; sL.style.left = (cx - 75) + 'px'; sL.style.top = (cy - 75) + 'px'; sL.style.bottom = 'auto'; sL.classList.add('act'); TOUCH.lx = TOUCH.ly = 0; }
    else if (lId === null) { lId = e.pointerId; lx = sx = e.clientX; ly = sy = e.clientY; if (!G.fp) { TOUCH.rx = TOUCH.ry = 0; TOUCH.rActive = true; } }
  });
  pad.addEventListener('pointermove', e => {
    if (e.pointerId === mId) { let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy); TOUCH.stickSprint = l > R0 * 1.15; sL.classList.toggle('sprint', TOUCH.stickSprint); if (l > R0) { dx = dx / l * R0; dy = dy / l * R0; } knob.style.transform = `translate(${dx}px,${dy}px)`; TOUCH.lx = dx / R0; TOUCH.ly = dy / R0; }
    else if (e.pointerId === lId) { const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      if (G.fp) { if (G.mode === 'play' && !G.panel) { const k = 0.0062; if (P.car) P.carLook = clamp(P.carLook + dx * k, -1.7, 1.7); else P.a += dx * k; P.pitch = clamp(P.pitch - dy * k * 0.8, -1.25, 1.25); } }
      else { let ax = e.clientX - sx, ay = e.clientY - sy; const l = Math.hypot(ax, ay); if (l > R0) { ax = ax / l * R0; ay = ay / l * R0; } TOUCH.rx = ax / R0; TOUCH.ry = ay / R0; TOUCH.rActive = true; } }
  });
  const pup = e => { if (e.pointerId === mId) { mId = null; TOUCH.lx = TOUCH.ly = 0; homeL(); } else if (e.pointerId === lId) { lId = null; TOUCH.rx = TOUCH.ry = 0; TOUCH.rActive = false; TOUCH.looking = false; } };
  pad.addEventListener('pointerup', pup); pad.addEventListener('pointercancel', pup);
  TOUCH.isLooking = () => lId !== null;
  { const f = $('btnFire'); const dn = e => { e.preventDefault(); AUDIO.init(); f.setPointerCapture(e.pointerId); TOUCH.fire = true; TOUCH.fireTap = true; f.classList.add('on'); }; const up = () => { TOUCH.fire = false; f.classList.remove('on'); }; f.addEventListener('pointerdown', dn); f.addEventListener('pointerup', up); f.addEventListener('pointercancel', up); }
  document.querySelectorAll('#tbtns button, #tbtns2 button, .rbtn').forEach(b => { const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); AUDIO.init(); if (k === 'shift') { TOUCH.sprint = !TOUCH.sprint; b.classList.toggle('on', TOUCH.sprint); return; } if (k === 'aim') { TOUCH.aim = !TOUCH.aim; b.classList.toggle('on', TOUCH.aim); return; } KEY[k] = true; keyAction(k, true); b.classList.add('on'); });
    const up = e => { if (k === 'shift' || k === 'aim') return; KEY[k] = false; keyAction(k, false); b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); });
}
addEventListener('touchstart', function once() { if (!TOUCH.on) setupTouch(); removeEventListener('touchstart', once); }, { passive: true });
if (matchMedia('(pointer: coarse)').matches) setupTouch();

// ---------- Start ----------
function boot() {
  const t0 = performance.now();
  buildTextures(); genWorld(SEED); buildMap(); R3.init(); BUILD.load();
  $('loading').textContent = `${WORLD.buildings.length} Gebäude, ${WORLD.cars.length} Autos, ${WORLD.trees.length} Bäume geladen (${((performance.now() - t0) / 1000).toFixed(1)} s).`;
  NETREADY.then(() => { showTitle(); let res = false; try { res = sessionStorage.getItem('fe-resume') === '1'; sessionStorage.removeItem('fe-resume'); } catch (e) { }
    if (res && (NET.user || !NET.ok) && load()) { startPlay(); msg('✔ Update installiert – weiter geht’s!', 'good'); return; } if (!NET.user && !document.body.classList.contains('touch')) setTimeout(() => { if (!$('tc-login').classList.contains('hidden')) $('lname').focus(); }, 50); });
  titleBG();
  requestAnimationFrame(loop);
}
const NETREADY = NET.init();
const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function showTitle() {
  const online = NET.ok, logged = !!NET.user, needLogin = online && !logged;
  $('tc-login').classList.toggle('hidden', !needLogin); $('tc-menu').classList.toggle('hidden', needLogin);
  $('btn-cont').classList.toggle('hidden', !hasSave()); $('btn-new').classList.toggle('acc', !hasSave());
  $('btn-rank').classList.toggle('hidden', !online); $('btn-logout').classList.toggle('hidden', !logged);
  $('tuser').innerHTML = logged ? `Angemeldet als <b>${escH(NET.user)}</b> · <span class="on">● online</span>` + (NET.best ? ` · ${UI.rankBadge(NET.best)}` : '') : 'Offline-Modus · Konto, Online-Spiel und Rangliste gibt es auf der Website';
}
function titleBG() { // langsam wandernde Karte von Ratingen im Hintergrund
  const c = $('titlebg'); const g = c.getContext('2d'); let t0 = performance.now();
  const draw = now => { if (G.mode === 'play' || G.mode === 'dead') { t0 = now; requestAnimationFrame(draw); return; }
    const dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth * dpr, H = c.clientHeight * dpr; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const t = (now - t0) / 1000, cx = WORLD.plaza.x + Math.sin(t * 0.03) * 7000, cy = WORLD.plaza.y + Math.cos(t * 0.022) * 4500;
    g.save(); drawMapTo(g, W, H, cx, cy, 2.2 * dpr * Math.min(1, W / 1600 / dpr + 0.4), true); g.restore();
    g.fillStyle = 'rgba(20,24,8,0.35)'; g.fillRect(0, 0, W, H); requestAnimationFrame(draw); };
  requestAnimationFrame(draw);
}
function startPlay() { G.mode = 'play'; $('title').classList.add('hidden'); $('dead').classList.add('hidden'); $('hud').classList.remove('hidden'); AUDIO.init(); G.cam.x = P.x; G.cam.y = P.y; if (NET.ws) setTimeout(NET.hello, 100); }
function toMenu() { save(true); UI.close(); if (document.exitPointerLock) document.exitPointerLock(); G.mode = 'menu'; $('hud').classList.add('hidden'); $('title').classList.remove('hidden'); AUDIO.setEngine && AUDIO.setEngine(false); showTitle(); }
$('btn-new').onclick = () => { if (hasSave() && !confirm('Neues Spiel beginnen? Dein gespeicherter Spielstand wird überschrieben.')) return; newGame(); startPlay(); };
$('btn-cont').onclick = () => { if (load()) { startPlay(); msg('Spielstand geladen.', 'good'); } else { newGame(); startPlay(); } };
$('btn-retry').onclick = () => respawn();
$('btn-rank').onclick = () => UI.open('rank');
$('btn-help').onclick = () => $('thelp').classList.toggle('hidden');
$('btn-logout').onclick = () => { NET.logout(); $('lpw').value = ''; showTitle(); };
{ const go = mode => { const n = $('lname').value.trim(), pw = $('lpw').value; $('lerr').textContent = ''; if (!n || !pw) { $('lerr').textContent = 'Bitte Name und Passwort eingeben.'; return; }
    $('btn-login').disabled = $('btn-reg').disabled = true; NET.auth(mode, n, pw).then(j => { $('btn-login').disabled = $('btn-reg').disabled = false; if (j && j.ok) { $('lpw').value = ''; if (document.activeElement) document.activeElement.blur(); showTitle(); } else $('lerr').textContent = (j && j.error) || 'Fehler'; }); };
  $('btn-login').onclick = () => go('login'); $('btn-reg').onclick = () => go('register');
  for (const id of ['lname', 'lpw']) $(id).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); if (id === 'lname' && !$('lpw').value) $('lpw').focus(); else { e.target.blur(); go('login'); } } }); }
// Tastatur schließen, wenn man außerhalb der Eingabefelder tippt
document.addEventListener('pointerdown', e => { const a = document.activeElement; if (a && a.tagName === 'INPUT' && e.target !== a && e.target.tagName !== 'INPUT') a.blur(); }, true);
// Kein Zoomen durch schnelles Doppeltippen oder Zwei-Finger-Gesten (iPad)
{ let lastT = 0; document.addEventListener('touchend', e => { const t = e.target; const now = Date.now(); if (now - lastT < 350 && t.tagName !== 'INPUT' && !t.closest('.panel, .tcard')) e.preventDefault(); lastT = now; }, { passive: false }); }
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', e => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
addEventListener('beforeunload', () => { if (G.mode === 'play') save(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') save(true); });
setTimeout(boot, 30);
