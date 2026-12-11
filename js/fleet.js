// ===== Fuhrpark: Autohändler, mehrere eigene Autos, Stellplätze, automatische Tore, angeheuerte Händler =====
'use strict';
// Fahrzeugmodelle beim Autohändler (Werte relativ zum Kompaktwagen)
const CARSHOP = {
  polo: { n: 'Kleinwagen', d: 'Klein, sparsam und wendig.', p: 600, acc: 1.05, spd: 0.92, arm: 1.15, fuel: 0, grip: 1.12 },
  golf: { n: 'Kompaktwagen', d: 'Der Allrounder – dein erstes Auto.', p: 900, acc: 1, spd: 1, arm: 1, fuel: 0, grip: 1 },
  kombi: { n: 'Kombi', d: 'Großer Tank für weite Fahrten.', p: 1300, acc: 0.95, spd: 0.98, arm: 0.95, fuel: 25, grip: 0.98 },
  mercedes: { n: 'Limousine', d: 'Schnell und komfortabel.', p: 2600, acc: 1.12, spd: 1.14, arm: 0.92, fuel: 10, grip: 1.04 },
  transporter: { n: 'Transporter', d: 'Robust, riesiger Tank, aber träge.', p: 2200, acc: 0.85, spd: 0.88, arm: 0.75, fuel: 40, grip: 0.9 },
  polizei: { n: 'Streifenwagen', d: 'Getunter Motor und verstärkte Karosserie.', p: 4200, acc: 1.18, spd: 1.18, arm: 0.82, fuel: 15, grip: 1.08 },
  motorrad: { n: 'Motorrad', d: 'Superschnell und wendig, aber kaum Schutz und kleiner Tank.', p: 1500, acc: 1.4, spd: 1.28, arm: 1.6, fuel: -25, grip: 1.2 },
  lkw: { n: 'LKW', d: 'Riesig, schwer gepanzert, gewaltiger Tank – Zombies werden einfach plattgemacht.', p: 5500, acc: 0.7, spd: 0.82, arm: 0.42, fuel: 75, grip: 0.85 },
  wohnmobil: { n: 'Wohnmobil', d: 'Deine mobile Basis: riesiger Stauraum (40), Bett an Bord – ab 18 Uhr schlafen, heilt dabei vollständig.', p: 4800, acc: 0.78, spd: 0.86, arm: 0.8, fuel: 50, grip: 0.88 },
  wolf: { n: 'Militär-Geländewagen', d: 'Gepanzert – Zombies prallen ab.', p: 7500, acc: 1.05, spd: 1.02, arm: 0.5, fuel: 45, grip: 1.1 },
};
const CARDIMS = { motorrad: [84, 26], lkw: [300, 78], golf: [130, 56], polo: [120, 54], kombi: [148, 57], mercedes: [152, 58], transporter: [155, 62], polizei: [142, 57], wolf: [140, 60], wohnmobil: [215, 74], boot: [150, 56] };
const CARCOLS = ['#7a2a1a', '#1d3f73', '#2e5a2a', '#d8d8d8', '#1a1a1a', '#e8c21a', '#c25a12', '#5a2a6a'];
const FLEET = { spotCars: [] };

// ---------- Daten ----------
function fleet() {
  if (!G.fleet || !G.fleet.length) { const c = WORLD.ownCar; G.fleet = [{ m: c ? c.model : 'golf', col: (G.tune && G.tune.color) || (c && c.color) || '#7a2a1a', fuel: c ? c.fuel : 12, hp: c ? c.hp : 100 }]; G.mainCar = 0; }
  if (!(G.mainCar >= 0 && G.mainCar < G.fleet.length)) G.mainCar = 0; G.spots = G.spots || {}; return G.fleet;
}
FLEET.reset = () => { G.fleet = null; G.mainCar = 0; G.spots = {}; G.garCar = null; FLEET.clearSpots(true); const c = WORLD.ownCar; if (c && c.model !== 'golf') { c.model = 'golf'; c.w = CARDIMS.golf[0]; c.h = CARDIMS.golf[1]; c.meshDirty = true; } if (c) { c.color = '#7a2a1a'; c.meshDirty = true; } };
// Werte eines eigenen Autos: Modell × Tuning
FLEET.apply = (c, rec) => {
  const t = tune(), M = CARSHOP[c.model] || CARSHOP.golf;
  c.tAcc = (1 + 0.28 * t.motor) * M.acc; c.tSpd = (1 + 0.16 * t.motor) * M.spd; c.maxFuel = 45 + M.fuel + 20 * t.tank; c.tArm = (1 - 0.22 * t.armor) * M.arm; c.tGrip = (1 + 0.18 * t.tires) * M.grip; c.tLvl = t.motor + t.tank + t.armor + t.tires;
  const col = rec ? rec.col : t.color; if (col && c.color !== col) { c.color = col; c.meshDirty = true; } c.fuel = Math.min(c.fuel, c.maxFuel);
};
FLEET.recOf = c => c === WORLD.ownCar ? fleet()[G.mainCar] : c && c.spotCar ? fleet()[c.fleetI] : null;
FLEET.ownCars = () => [WORLD.ownCar].concat(FLEET.spotCars).filter(Boolean);
FLEET.store = () => { for (const c of FLEET.ownCars()) { const r = FLEET.recOf(c); if (r) { r.fuel = +c.fuel.toFixed(2); r.hp = c.hp | 0; r.col = c.color; VEH.store(c); } } };
function setModel(c, rec) { const m = CARDIMS[rec.m] ? rec.m : 'golf'; c.model = m; c.w = CARDIMS[m][0]; c.h = CARDIMS[m][1]; c.color = rec.col; c.fuel = rec.fuel ?? 20; c.hp = rec.hp ?? 100; c.wreck = false; c.meshDirty = true; VEH.fromRec(c, rec); FLEET.apply(c, rec); }

// Auto, das vor dem Bunker steht, wechseln
FLEET.setMain = (i) => {
  const F = fleet(); if (!F[i] || i === G.mainCar) return; const c = WORLD.ownCar; if (!c || P.car === c) { msg('Steig erst aus.', 'warn'); return; }
  FLEET.store(); for (const k in G.spots) if (G.spots[k] === i) delete G.spots[k];
  G.mainCar = i; setModel(c, F[i]); parkOwnCar(true); FLEET.syncSpots(); AUDIO.S.reload(); msg(`${CARSHOP[F[i].m].n} steht jetzt vor dem Bunker.`, 'good'); save(true);
};
FLEET.buy = (m) => {
  const M = CARSHOP[m]; if (!M) return; if (P.caps < M.p) { msg('Nicht genug D-Mark.', 'warn'); return; } if (fleet().length >= 12) { msg('Du hast schon 12 Autos.', 'warn'); return; }
  P.caps -= M.p; G.fleet.push({ m, col: CARCOLS[(G.fleet.length * 3) % CARCOLS.length], fuel: 45 + M.fuel, hp: 100 }); AUDIO.S.buy();
  msg(`★ ${M.n} gekauft! Wähle ihn in der Werkstatt am Bunker oder an einem Auto-Stellplatz in deiner Basis.`, 'good'); save(true);
};

// ---------- Stellplätze ----------
const spotKey = q => q.x + ',' + q.y;
FLEET.mySpots = () => { const pl = myPlot(); const st = pl && BUILD.plots[pl.id]; if (!st) return []; return st.pieces.filter(q => PIECES[q.t] && PIECES[q.t].k === 'carspot' && !q.lv).map(q => { const w = pieceWorld(pl, q); return { key: spotKey(q), x: w.x, y: w.y, a: w.a, q }; }); };
FLEET.clearSpots = (all) => { for (const c of FLEET.spotCars.slice()) { if (!all && P.car === c) continue; const i = WORLD.cars.indexOf(c); if (i >= 0) WORLD.cars.splice(i, 1); FLEET.spotCars.splice(FLEET.spotCars.indexOf(c), 1); if (P.car === c) P.car = null; } };
// Autos an die Stellplätze setzen (nach Laden, Bauen, Abreißen, Auswahl)
FLEET.syncSpots = () => {
  if (!WORLD.ownCar) return; const F = fleet(); const spots = FLEET.mySpots(), keys = new Set(spots.map(s => s.key));
  for (const k in G.spots) if (!keys.has(k) || !F[G.spots[k]] || G.spots[k] === G.mainCar) delete G.spots[k];
  FLEET.store();
  for (const c of FLEET.spotCars.slice()) { const k = Object.keys(G.spots).find(k => G.spots[k] === c.fleetI); if (k) { c.spotKey = k; continue; } if (P.car === c) { c.spotKey = null; continue; } const i = WORLD.cars.indexOf(c); if (i >= 0) WORLD.cars.splice(i, 1); FLEET.spotCars.splice(FLEET.spotCars.indexOf(c), 1); }
  for (const s of spots) { const fi = G.spots[s.key]; if (fi === undefined || FLEET.spotCars.some(c => c.fleetI === fi)) continue;
    const c = mkCar(s.x, s.y, s.a, F[fi].m, R, { color: F[fi].col, fuel: F[fi].fuel }); Object.assign(c, { own: true, spotCar: true, fleetI: fi, spotKey: s.key, rust: 0, glass: false, doorsOpen: false, loot: [], searched: true, wreck: false });
    setModel(c, F[fi]); FLEET.spotCars.push(c); WORLD.cars.push(c); }
  FLEET.parkSpots(true);
};
FLEET.parkSpots = (force) => { const S = new Map(FLEET.mySpots().map(s => [s.key, s])); let n = 0;
  for (const c of FLEET.spotCars) { const s = S.get(c.spotKey); if (!s || P.car === c) continue; if (!force && dist(c.x, c.y, s.x, s.y) < 500) continue; c.x = s.x; c.y = s.y; c.a = s.a; c.vx = c.vy = c.av = c.spd = 0; c.remote = null; if (c.hp < 30) c.hp = 30; n++; } return n; };
FLEET.assign = (key, fi) => {
  const F = fleet(); if (fi !== null && (!F[fi] || fi === G.mainCar)) return;
  if (FLEET.spotCars.some(c => c === P.car)) { msg('Steig erst aus.', 'warn'); return; }
  for (const k in G.spots) if (G.spots[k] === fi) delete G.spots[k]; if (fi === null) delete G.spots[key]; else G.spots[key] = fi;
  FLEET.syncSpots(); AUDIO.S.reload(); msg(fi === null ? 'Stellplatz ist jetzt leer.' : `${CARSHOP[F[fi].m].n} steht jetzt auf deinem Stellplatz.`, 'good'); save(true);
};
// nach dem Laden der Grundstücke: Heli und Autos zurück an ihre Plätze (sie stehen dort für immer)
FLEET.afterPlots = () => {
  FLEET.syncSpots();
  const h = WORLD.heli; if (h && G.heliOwned && P.car !== h && typeof heliHomePad === 'function' && G.heliHome === 'base') parkHeli(true);
};

// ---------- Automatische Tore ----------
let gateT = 0;
FLEET.update = (dt) => {
  gateT -= dt; if (gateT > 0 || G.scene !== 'world') return; gateT = 0.15;
  const pl = myPlot(); if (!pl) return; const st = BUILD.plots[pl.id]; if (!st || dist2(P.x, P.y, pl.x, pl.y) > (pl.r + 400) ** 2) return;
  let ch = false; const pw = SURV.plotPowered(pl.id);
  for (const q of st.pieces) { if (PIECES[q.t].k !== 'autogate') continue; if (!pw) { if (P.car && !q.o && dist2(P.car.x, P.car.y, pl.x, pl.y) < pl.r * pl.r) hintOnce('gatep', 'Dein automatisches Tor hat keinen Strom – bau einen Generator (Baumenü: Strom & Köder) und tank ihn auf.'); continue; } const w = pieceWorld(pl, q);
    const c = P.car && !P.car.heli ? P.car : null; const d = c ? dist(c.x, c.y, w.x, w.y) : dist(P.x, P.y, w.x, w.y);
    const want = c ? (d < 300 ? 1 : 0) : (d < 85 && (P.bz || 0) < 40 ? 1 : 0);
    if (want !== (q.o ? 1 : 0)) { if (!want && c && pointInOBB(c.x, c.y, { x: w.x, y: w.y, w: PIECES[q.t].w, h: 120, a: w.a }, c.w / 2)) continue; q.o = want; ch = true; AUDIO.S.empty(); } }
  if (ch) { BUILD.reindex(); BUILD.dirtyMesh(pl.id); }
};

// ---------- Autohändler am Bunker ----------
FLEET.dealer = null;
FLEET.initDealer = () => {
  const bk = WORLD.bunker; if (!bk || FLEET.dealer) return; const nx = bk.door.nx, ny = bk.door.ny, a = Math.atan2(ny, nx);
  for (const [out, side] of [[360, -260], [420, -320], [300, -380], [480, -200]]) { const x = bk.door.x + nx * out - ny * side, y = bk.door.y + ny * out + nx * side;
    if (!WORLD.bhash.query(x - 90, y - 90, x + 90, y + 90).some(b => pointInOBB(x, y, b, 90)) && !WORLD.cars.some(c => dist(c.x, c.y, x, y) < 150)) { FLEET.dealer = { x, y, a: a + Math.PI }; break; } }
  if (!FLEET.dealer) FLEET.dealer = { x: bk.door.x + nx * 360 - ny * -260, y: bk.door.y + ny * 360 + nx * -260, a: a + Math.PI };
  WORLD.props = WORLD.props.filter(p => dist2(p.x, p.y, FLEET.dealer.x, FLEET.dealer.y) > 70 * 70); WORLD.trees = WORLD.trees.filter(t => dist2(t.x, t.y, FLEET.dealer.x, FLEET.dealer.y) > 90 * 90);
};
FLEET.interact = () => {
  if (G.scene !== 'world' || P.car) return null;
  const d = FLEET.dealer; if (d && dist(P.x, P.y, d.x, d.y) < 85) return { t: 'cars', label: '[E] Autohändler Rudi: Autos kaufen' };
  // Auto-Stellplätze in der eigenen Basis
  for (const s of FLEET.mySpots()) if (pointInOBB(P.x, P.y, { x: s.x, y: s.y, w: 170, h: 110, a: s.a }, 10)) { const c = FLEET.spotCars.find(c => c.spotKey === s.key); if (c && dist(P.x, P.y, c.x, c.y) < 70) return null; return { t: 'carspot', key: s.key, label: '[E] Auto-Stellplatz: Auto auswählen' }; }
  return null;
};
// angeheuerte Händler (Bauteile) – mit jedem Händler kann jeder handeln, der vorbeikommt
const HIRE = { h_waffen: { n: 'Waffenhändler', tabs: ['waffen', 'munition'] }, h_versorgung: { n: 'Versorgungshändlerin', tabs: ['versorgung', 'ausruestung'] }, h_ruestung: { n: 'Rüstungshändler', tabs: ['ruestung', 'munition'] }, h_auto: { n: 'Autohändler', cars: true } };
FLEET.openTrader = (t) => { const H = HIRE[t]; if (!H) return; if (H.cars) { UI.open('cars'); return; } G.shopKind = H; UI.shopTab = H.tabs[0]; UI.open('shop'); };

// ---------- Fenster ----------
FLEET.renderCars = () => {
  const F = fleet(); $('carscaps').textContent = P.caps + ' D-Mark'; const box = $('carlist'); box.innerHTML = '';
  for (const m in CARSHOP) { const M = CARSHOP[m]; const n = F.filter(r => r.m === m).length; const el = document.createElement('div'); el.className = 'mis';
    el.innerHTML = '<div><b></b><p></p><small></small></div><div class="mbtn"></div>'; el.querySelector('b').textContent = M.n + (n ? `  ·  ${n}× in deinem Besitz` : '');
    el.querySelector('p').textContent = M.d; el.querySelector('small').textContent = `Tempo ${Math.round(M.spd * 100)} % · Beschleunigung ${Math.round(M.acc * 100)} % · Panzerung ${Math.round((2 - M.arm) * 100 - 100)} % · Tank ${45 + M.fuel} L · ${M.p} D-Mark`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Kaufen (' + M.p + ')'; b.disabled = P.caps < M.p; b.onclick = () => { FLEET.buy(m); FLEET.renderCars(); }; el.querySelector('.mbtn').appendChild(b); box.appendChild(el); }
  { const el = document.createElement('div'); el.className = 'mis'; const has = !!VEH.tr(); el.innerHTML = `<div><b>Anhänger${has ? '  ·  in deinem Besitz' : ''}</b><p>Zusätzlicher Stauraum (30 Plätze) – an jedes eigene Auto ankoppeln (nicht Motorrad). Etwas langsamer mit Anhänger.</p><small>${TRAILER_P} D-Mark</small></div><div class="mbtn"></div>`; const b = document.createElement('button'); b.className = 'btn'; b.textContent = has ? 'Gekauft' : 'Kaufen (' + TRAILER_P + ')'; b.disabled = has || P.caps < TRAILER_P; b.onclick = () => { VEH.buyTrailer(); FLEET.renderCars(); }; el.querySelector('.mbtn').appendChild(b); box.appendChild(el); }
};
function fleetWhere(i) { if (i === G.mainCar) return 'steht am Bunker'; const k = Object.keys(G.spots || {}).find(k => G.spots[k] === i); return k ? 'steht auf einem Stellplatz' : 'in der Garage'; }
FLEET.renderSpot = () => {
  const F = fleet(), key = G.spotSel; const box = $('spotlist'); box.innerHTML = ''; const cur = G.spots[key];
  F.forEach((r, i) => { const el = document.createElement('div'); el.className = 'mis'; el.innerHTML = '<div><b></b><small></small></div><div class="mbtn"></div>';
    el.querySelector('b').textContent = CARSHOP[r.m].n; el.querySelector('b').style.borderLeft = `14px solid ${r.col}`; el.querySelector('b').style.paddingLeft = '6px';
    el.querySelector('small').textContent = ' ' + (cur === i ? 'steht hier' : fleetWhere(i)) + ` · ${Math.round(r.hp)} % · ${Math.round(r.fuel)} L`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = cur === i ? 'Steht hier' : i === G.mainCar ? 'Am Bunker' : 'Hier abstellen'; b.disabled = cur === i || i === G.mainCar; b.onclick = () => { FLEET.assign(key, i); FLEET.renderSpot(); }; el.querySelector('.mbtn').appendChild(b); box.appendChild(el); });
  if (cur !== undefined) { const b = document.createElement('button'); b.className = 'btn danger'; b.textContent = 'Stellplatz leeren'; b.onclick = () => { FLEET.assign(key, null); FLEET.renderSpot(); }; box.appendChild(b); }
  if (F.length < 2) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Dein einziges Auto steht am Bunker. Kauf beim Autohändler (am Bunker oder angeheuert in deiner Basis) weitere Autos – dann kannst du sie hier abstellen.'; box.appendChild(p); }
};
// Garage: welches Auto steht am Bunker
FLEET.renderGarageCars = () => {
  const F = fleet(), box = $('garcars'); if (!box) return; box.innerHTML = ''; const here = G.garCar || WORLD.ownCar;
  if (here !== WORLD.ownCar) { box.innerHTML = '<p class="muted">Dieses Auto gehört zu einem Stellplatz in deiner Basis. Ein anderes Auto wählst du direkt am Stellplatz.</p>'; return; }
  F.forEach((r, i) => { const el = document.createElement('div'); el.className = 'mis'; el.innerHTML = '<div><b></b><small></small></div><div class="mbtn"></div>';
    el.querySelector('b').textContent = CARSHOP[r.m].n; el.querySelector('b').style.borderLeft = `14px solid ${r.col}`; el.querySelector('b').style.paddingLeft = '6px'; el.querySelector('small').textContent = ' ' + fleetWhere(i);
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = i === G.mainCar ? 'Steht hier' : 'Hier abstellen'; b.disabled = i === G.mainCar; b.onclick = () => { FLEET.setMain(i); UI.renderGarage(); }; el.querySelector('.mbtn').appendChild(b); box.appendChild(el); });
};

// ---------- 3D: Autohändler-Stand am Bunker ----------
let dealerMesh = null;
FLEET.frame = () => {
  if (!R3.scene) return; if (!FLEET.dealer) FLEET.initDealer(); const d = FLEET.dealer; if (!d) return;
  if (!dealerMesh) { dealerMesh = new THREE.Group(); const L = [[], [], [], []]; for (const b of pieceBoxes({ t: 'h_auto', x: 0, y: 0, r: 0, lv: 0, o: 0 })) L[b[7]].push([0, 0, 0, 0, b]); [BMAT.solid, BMAT.glass, BMAT.chain, BMAT.glow].forEach((m, i) => { if (L[i].length) { const me = new THREE.Mesh(mergeBoxes(L[i]), m); me.castShadow = i === 0; dealerMesh.add(me); } }); R3.scene.add(dealerMesh); }
  dealerMesh.position.set(d.x, 0, d.y); dealerMesh.rotation.y = -d.a; dealerMesh.visible = G.scene === 'world' && Math.abs(d.x - G.cam.x) < 3000 && Math.abs(d.y - G.cam.y) < 3000;
};
FLEET.collide = (o, r, px, py) => { const d = FLEET.dealer; if (!d || Math.abs(o.x - d.x) > 150 || Math.abs(o.y - d.y) > 150) return [px, py]; const p = circleOBB(o.x + px, o.y + py, r, { x: d.x, y: d.y, w: 120, h: 50, a: d.a }); return p ? [px + p[0], py + p[1]] : [px, py]; };
