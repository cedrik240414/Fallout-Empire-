// ===== Eigene Basen: Grundstücke nehmen, Bauteile kaufen und bauen (online für alle sichtbar) =====
'use strict';
const BCATS = [['wand', 'Wände'], ['tuer', 'Türen & Tore'], ['boden', 'Böden & Treppen'], ['zaun', 'Zäune & Geländer'], ['licht', 'Licht'], ['moebel', 'Möbel'], ['def', 'Verteidigung'], ['strom', 'Strom & Köder'], ['haendler', 'Händler & Fahrzeuge'], ['farm', 'Landwirtschaft']];
// k = Bauform, w = Länge, d = Tiefe, h = Höhe, p = Preis (D-Mark), solid = blockiert Bewegung
const PIECES = {
  holzwand: { n: 'Holzwand', c: 'wand', k: 'wall', w: 100, d: 12, h: 110, col: '#8d6e4a', p: 15 },
  ziegelwand: { n: 'Ziegelwand', c: 'wand', k: 'brick', w: 100, d: 14, h: 110, col: '#9c4a32', p: 25 },
  steinwand: { n: 'Steinwand', c: 'wand', k: 'wall', w: 100, d: 16, h: 110, col: '#85847a', p: 30 },
  betonwand: { n: 'Betonwand', c: 'wand', k: 'wall', w: 100, d: 18, h: 115, col: '#a19f96', p: 40 },
  metallwand: { n: 'Stahlwand', c: 'wand', k: 'ribbed', w: 100, d: 10, h: 115, col: '#5f6d78', p: 45 },
  wellblech: { n: 'Wellblechwand', c: 'wand', k: 'ribbed', w: 100, d: 8, h: 105, col: '#8a8f86', p: 18 },
  fensterwand: { n: 'Wand mit Fenster', c: 'wand', k: 'window', w: 100, d: 12, h: 110, col: '#8d6e4a', p: 30 },
  glaswand: { n: 'Glaswand', c: 'wand', k: 'glass', w: 100, d: 8, h: 110, col: '#9ad0e8', p: 35 },
  palisade: { n: 'Palisade', c: 'wand', k: 'palisade', w: 100, d: 16, h: 150, col: '#6d4c2f', p: 22 },
  halbwand: { n: 'Halbe Wand', c: 'wand', k: 'wall', w: 100, d: 14, h: 55, col: '#a19f96', p: 10 },
  holztuer: { n: 'Holztür', c: 'tuer', k: 'door', w: 100, d: 12, h: 110, col: '#7a5230', fr: '#8d6e4a', p: 30 },
  metalltuer: { n: 'Stahltür', c: 'tuer', k: 'door', w: 100, d: 14, h: 115, col: '#546e7a', fr: '#a19f96', p: 60 },
  gittertuer: { n: 'Gittertor', c: 'tuer', k: 'door', w: 100, d: 8, h: 100, col: '#37474f', fr: '#37474f', grid: true, p: 45 },
  garagentor: { n: 'Rolltor (breit)', c: 'tuer', k: 'door', w: 200, d: 14, h: 115, col: '#90a4ae', fr: '#a19f96', p: 90 },
  holzboden: { n: 'Holzboden', c: 'boden', k: 'floor', w: 100, d: 100, h: 2, col: '#9c7a50', p: 8 },
  betonboden: { n: 'Betonboden', c: 'boden', k: 'floor', w: 100, d: 100, h: 2, col: '#8e8c86', p: 12 },
  fliesen: { n: 'Fliesenboden', c: 'boden', k: 'tiles', w: 100, d: 100, h: 2, col: '#cfd8dc', p: 14 },
  teppich: { n: 'Teppich', c: 'boden', k: 'floor', w: 100, d: 100, h: 2, col: '#7b1f2a', p: 10 },
  plattform: { n: 'Plattform (Obergeschoss)', c: 'boden', k: 'platform', w: 100, d: 100, h: 80, col: '#7a5c3a', p: 35 },
  treppe: { n: 'Treppe', c: 'boden', k: 'stairs', w: 100, d: 100, h: 80, col: '#7a5c3a', p: 40 },
  landeplatz: { n: 'Heli-Landeplatz (mini)', c: 'boden', k: 'helipad', w: 200, d: 200, h: 3, col: '#5e5e58', p: 400 },
  saeule: { n: 'Säule', c: 'boden', k: 'box', w: 20, d: 20, h: 110, col: '#a19f96', p: 12 },
  holzzaun: { n: 'Holzzaun', c: 'zaun', k: 'fence', w: 100, d: 6, h: 60, col: '#8d6e4a', p: 8 },
  maschendraht: { n: 'Maschendrahtzaun', c: 'zaun', k: 'chain', w: 100, d: 4, h: 100, col: '#9aa5ab', p: 12 },
  gelaender: { n: 'Geländer', c: 'zaun', k: 'rail', w: 100, d: 5, h: 45, col: '#6d6d6d', p: 10 },
  stacheldraht: { n: 'Stacheldraht', c: 'zaun', k: 'wire', w: 100, d: 20, h: 40, col: '#555', p: 15 },
  sandsack: { n: 'Sandsäcke', c: 'zaun', k: 'sand', w: 100, d: 30, h: 45, col: '#a89060', p: 14 },
  stehlampe: { n: 'Stehlampe', c: 'licht', k: 'lamp', w: 18, d: 18, h: 70, col: '#3a3a3a', light: '#ffd9a0', p: 20 },
  laterne: { n: 'Straßenlaterne', c: 'licht', k: 'streetlamp', w: 14, d: 14, h: 160, col: '#4a4f52', light: '#ffe2b0', p: 35 },
  scheinwerfer: { n: 'Scheinwerfer', c: 'licht', k: 'spot', w: 30, d: 30, h: 120, col: '#2e3236', light: '#f4f6ff', p: 45 },
  lichterkette: { n: 'Lichterkette', c: 'licht', k: 'string', w: 100, d: 4, h: 95, col: '#333', light: '#ffcf60', p: 25, nos: true },
  feuerkorb: { n: 'Feuerkorb', c: 'licht', k: 'fire', w: 28, d: 28, h: 40, col: '#3a2a20', light: '#ff8a30', p: 15 },
  menutisch: { n: 'Menü-Tisch (Terminal)', c: 'moebel', k: 'menutable', w: 70, d: 40, h: 40, col: '#5d4037', p: 120 },
  werkbank: { n: 'Werkbank (Baumenü)', c: 'moebel', k: 'bench', w: 80, d: 40, h: 40, col: '#6d5030', p: 60 },
  kiste: { n: 'Lagerkiste (dein Lager)', c: 'moebel', k: 'chest', w: 50, d: 32, h: 30, col: '#556b2f', p: 50 },
  bett: { n: 'Bett (schlafen)', c: 'moebel', k: 'bed', w: 90, d: 46, h: 24, col: '#5a6a8a', p: 40 },
  tisch: { n: 'Tisch', c: 'moebel', k: 'table', w: 60, d: 40, h: 36, col: '#8d6e4a', p: 15 },
  stuhl: { n: 'Stuhl', c: 'moebel', k: 'chair', w: 22, d: 22, h: 40, col: '#7a5c3a', p: 6 },
  sofa: { n: 'Sofa', c: 'moebel', k: 'sofa', w: 80, d: 34, h: 32, col: '#6a3a3a', p: 25 },
  regal: { n: 'Regal', c: 'moebel', k: 'shelf', w: 60, d: 20, h: 80, col: '#7a5c3a', p: 15 },
  kuehlschrank: { n: 'Kühlschrank', c: 'moebel', k: 'box', w: 32, d: 30, h: 78, col: '#e0e0dc', p: 30 },
  fernseher: { n: 'Fernseher', c: 'moebel', k: 'tv', w: 40, d: 14, h: 50, col: '#222', p: 25 },
  pflanze: { n: 'Topfpflanze', c: 'moebel', k: 'plant', w: 20, d: 20, h: 40, col: '#4a7a3a', p: 8, nos: true },
  fass: { n: 'Fass', c: 'moebel', k: 'barrel', w: 24, d: 24, h: 36, col: '#4a6a8a', p: 6 },
  beet: { n: 'Gemüsebeet (Saatgut pflanzen, gießen, ernten)', c: 'farm', k: 'beet', w: 100, d: 60, h: 10, col: '#5a3a22', p: 40, nos: true },
  tonne: { n: 'Regentonne (Wasser zum Gießen)', c: 'farm', k: 'tonne', w: 30, d: 30, h: 44, col: '#2e5a8a', p: 35 },
  huehner: { n: 'Hühnerstall (Eier, braucht Futter)', c: 'farm', k: 'coop', w: 100, d: 70, h: 60, col: '#8d6e4a', p: 160 },
  vorrat: { n: 'Vorratskeller (Essen verdirbt nicht)', c: 'farm', k: 'pantry', w: 70, d: 50, h: 26, col: '#6a5a4a', p: 120 },
  generator: { n: 'Generator (Strom, braucht Benzin, laut)', c: 'strom', k: 'generator', w: 50, d: 30, h: 34, col: '#c0a020', p: 180 },
  akku: { n: 'Batteriebank (+4 h Strom)', c: 'strom', k: 'akku', w: 40, d: 24, h: 50, col: '#37474f', p: 140 },
  sirene: { n: 'Sirenenmast (Köder, lenkt Horden ab)', c: 'strom', k: 'sirene', w: 30, d: 30, h: 170, col: '#6d6d6d', p: 220 },
  flagge: { n: 'Flagge', c: 'moebel', k: 'flag', w: 10, d: 10, h: 150, col: '#555', p: 12, nos: true },
  flagge_rot: { n: 'Flagge Rot-Weiß', c: 'moebel', k: 'flag', w: 10, d: 10, h: 150, col: '#555', p: 15, nos: true, f: ['#c62828', '#f5f5f5', '#c62828'] },
  flagge_blau: { n: 'Flagge Blau-Gelb', c: 'moebel', k: 'flag', w: 10, d: 10, h: 150, col: '#555', p: 15, nos: true, f: ['#1565c0', '#f9d71c'] },
  flagge_gruen: { n: 'Flagge Grün-Weiß', c: 'moebel', k: 'flag', w: 10, d: 10, h: 150, col: '#555', p: 15, nos: true, f: ['#2e7d32', '#f5f5f5', '#2e7d32'] },
  flagge_pirat: { n: 'Piratenflagge', c: 'moebel', k: 'flag', w: 10, d: 10, h: 150, col: '#555', p: 25, nos: true, f: ['#111111'], sym: '#f0f0f0' },
  flagge_weiss: { n: 'Weiße Flagge (friedlich)', c: 'moebel', k: 'flag', w: 10, d: 10, h: 150, col: '#555', p: 10, nos: true, f: ['#f2f2f2'] },
  flagge_bunt: { n: 'Regenbogenflagge', c: 'moebel', k: 'flag', w: 10, d: 10, h: 150, col: '#555', p: 20, nos: true, f: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'] },
  flagge_gross: { n: 'Große Ratinger Fahne', c: 'moebel', k: 'flag', w: 14, d: 14, h: 260, col: '#555', p: 45, nos: true, f: ['#e8c21a', '#222222'], big: 1 },
  alarm: { n: 'Alarmanlage (meldet Eindringlinge per Funk)', c: 'strom', k: 'alarm', w: 20, d: 20, h: 70, col: '#455a64', p: 90 },
  wachposten: { n: 'Wachposten (NPC steht Wache, schießt weiter)', c: 'def', k: 'post', w: 60, d: 60, h: 70, col: '#6d4c2f', p: 120 },
  wachturm: { n: 'Überwachungsturm', c: 'def', k: 'tower', w: 100, d: 100, h: 170, col: '#6d4c2f', p: 250 },
  panzersperre: { n: 'Panzersperre', c: 'def', k: 'hedgehog', w: 44, d: 44, h: 44, col: '#444', p: 20 },
  bunkerwand: { n: 'Bunkerwand (Beton, hoch)', c: 'def', k: 'wall', w: 100, d: 26, h: 150, col: '#7e7d76', p: 70 },
  autotor: { n: 'Automatisches Tor (öffnet für dein Auto)', c: 'tuer', k: 'autogate', w: 200, d: 14, h: 120, col: '#78909c', fr: '#5a5f62', p: 260 },
  stellplatz: { n: 'Auto-Stellplatz', c: 'haendler', k: 'carspot', w: 180, d: 100, h: 2, col: '#4a4a48', p: 150 },
  h_waffen: { n: 'Waffenhändler anheuern', c: 'haendler', k: 'trader', w: 120, d: 50, h: 100, col: '#5a6a2a', shirt: '#4b5320', p: 2500 },
  h_versorgung: { n: 'Versorgungshändlerin anheuern', c: 'haendler', k: 'trader', w: 120, d: 50, h: 100, col: '#2e7d32', shirt: '#c8b48a', p: 1200, fem: true },
  h_ruestung: { n: 'Rüstungshändler anheuern', c: 'haendler', k: 'trader', w: 120, d: 50, h: 100, col: '#37474f', shirt: '#1f3e5a', p: 1800 },
  h_auto: { n: 'Autohändler anheuern', c: 'haendler', k: 'trader', w: 120, d: 50, h: 100, col: '#b71c1c', shirt: '#2a3550', p: 3000, cars: true },
  solarpanel: { n: 'Solarpanel (Strom tagsüber, Bauplan)', c: 'strom', k: 'solar', w: 100, d: 60, h: 40, col: '#1e3a5a', p: 300, bp: 'solar' },
  geschuetz: { n: 'Selbstschussanlage (braucht Strom, Bauplan)', c: 'def', k: 'turret', w: 40, d: 40, h: 70, col: '#4a5240', p: 600, bp: 'turret' },
  elektrozaun: { n: 'Elektrozaun (braucht Strom, Bauplan)', c: 'zaun', k: 'efence', w: 100, d: 6, h: 100, col: '#8a9298', p: 40, bp: 'efence' },
  wachposten: { n: 'Sandsack-Stellung', c: 'def', k: 'sand', w: 100, d: 40, h: 60, col: '#9a8456', p: 26 },
};
const PIECE_MAX = 700, LVH = 80;
const BUILD = { plots: {}, hash: new SpatialHash(256), surf: new SpatialHash(256), lamps: [], loaded: false };

// ---------- Daten ----------
function plotOf(x, y) { for (const p of WORLD.plots || []) if (dist2(x, y, p.x, p.y) < p.r * p.r) return p; return null; }
function plotState(pid) { return BUILD.plots[pid] || null; }
function myName() { return typeof NET !== 'undefined' && NET.user ? NET.user.toLowerCase() : null; }
function isMine(pid) { const s = BUILD.plots[pid]; return !!(s && s.owner && myName() && s.owner.toLowerCase() === myName()); }
function myPlot() { for (const p of WORLD.plots || []) if (isMine(p.id)) return p; return null; }
function pieceWorld(pl, q) { const a = q.r * Math.PI / 2; return { x: pl.x + q.x, y: pl.y + q.y, a, D: PIECES[q.t] }; }
BUILD.setPlot = (pid, owner, pieces) => {
  const pl = WORLD.plots && WORLD.plots[pid]; if (!pl) return;
  if (G.build && G.build.pid === pid && G.build.pending && owner && isMine(pid)) return; // eigene ungespeicherte Änderungen behalten
  const list = []; for (const a of pieces || []) { if (!Array.isArray(a) || !PIECES[a[0]]) continue; list.push({ t: a[0], x: a[1] | 0, y: a[2] | 0, r: a[3] & 3, lv: a[4] ? 1 : 0, o: a[5] ? 1 : 0 }); }
  if (owner) BUILD.plots[pid] = { owner, pieces: list }; else delete BUILD.plots[pid];
  if (!owner && G.build && G.build.pid === pid) BUILD.exit(true);
  BUILD.reindex(); BUILD.dirtyMesh(pid); if (owner && isMine(pid) && typeof FLEET !== 'undefined') FLEET.syncSpots();
};
BUILD.load = async () => { try { const r = await fetch('/api/plots', { cache: 'no-store' }); if (!r.ok) return; const d = await r.json(); const seen = new Set(); for (const p of d.plots || []) { seen.add(p.pid); BUILD.setPlot(p.pid, p.owner, p.pieces); } for (const k of Object.keys(BUILD.plots)) if (!seen.has(+k)) BUILD.setPlot(+k, null); BUILD.loaded = true; FLEET.afterPlots(); BUILD.backup(); BUILD.autoRestore(); } catch (e) { } };
// Lokale Sicherung der eigenen Basis (falls der Server seine Daten verliert)
BUILD.BK = 'fe-base-backup';
BUILD.backup = () => { try { const pl = myPlot(); if (!pl || !NET.user) return; const st = BUILD.plots[pl.id]; if (!st || !st.pieces.length) return; localStorage.setItem(BUILD.BK, JSON.stringify({ user: String(NET.user).toLowerCase(), pid: pl.id, t: Date.now(), pieces: st.pieces.map(q => [q.t, q.x, q.y, q.r, q.lv, q.o]) })); } catch (e) { } };
BUILD.autoRestore = async () => {
  if (BUILD.restoring || typeof NET === 'undefined' || !NET.sid || !NET.user || myPlot()) return; let b; try { b = JSON.parse(localStorage.getItem(BUILD.BK) || 'null'); } catch (e) { } if (!b || b.user !== String(NET.user).toLowerCase() || !b.pieces || !b.pieces.length) return;
  const pl = WORLD.plots[b.pid]; if (!pl || (BUILD.plots[b.pid] && BUILD.plots[b.pid].owner)) return; BUILD.restoring = true;
  try { const c = await plotApi('/api/plot/claim', { pid: pl.id }); if (c.error) return; const r = await plotApi('/api/plot/save', { pid: pl.id, pieces: b.pieces }); if (r.error) { BUILD.setPlot(pl.id, c.owner, c.pieces || []); return; }
    BUILD.setPlot(pl.id, c.owner || NET.user, b.pieces); msg(`♻ Deine Basis ${pl.n} wurde aus der Sicherung auf diesem Gerät wiederhergestellt (${b.pieces.length} Bauteile).`, 'good'); } finally { BUILD.restoring = false; } };
BUILD.reindex = () => {
  BUILD.hash = new SpatialHash(256); BUILD.surf = new SpatialHash(256); BUILD.lamps = [];
  for (const pid in BUILD.plots) { const pl = WORLD.plots[pid]; for (const q of BUILD.plots[pid].pieces) BUILD.indexPiece(pl, q, +pid); }
};
BUILD.indexPiece = (pl, q, pid) => {
  const w = pieceWorld(pl, q), D = w.D, z0 = q.lv * LVH; const R = Math.hypot(D.w, D.d) / 2 + 4;
  const add = (H, o) => H.insert(o, o.x - R, o.y - R, o.x + R, o.y + R);
  if (D.k === 'platform' || D.k === 'stairs') add(BUILD.surf, { x: w.x, y: w.y, w: D.w, h: D.d, a: w.a, z0, top: z0 + LVH, stairs: D.k === 'stairs', q, pid });
  if (D.k === 'tower') add(BUILD.surf, { x: w.x, y: w.y, w: D.w - 10, h: D.d - 10, a: w.a, z0: 0, top: D.h, tower: true, q, pid });
  if (D.light) BUILD.lamps.push({ x: w.x, y: w.y, z: z0 + (D.k === 'string' ? 90 : D.k === 'fire' ? 50 : D.h - 6), col: D.light, q, k: D.k, pid });
  const solid = !D.nos && !['floor', 'tiles', 'helipad', 'carspot', 'platform', 'stairs'].includes(D.k) && !((D.k === 'door' || D.k === 'autogate') && q.o);
  if (solid) add(BUILD.hash, { x: w.x, y: w.y, w: D.w, h: Math.max(D.d, 8), a: w.a, z0, z1: z0 + D.h, q, pid });
};
// Kollision für Spieler/Zombies/Autos: Bauteile wirken wie Wände (nur auf ihrer Höhe)
function collideBuild(o, r, ez, px, py) {
  for (const s of BUILD.hash.query(o.x - 120, o.y - 120, o.x + 120, o.y + 120)) { if (ez >= s.z1 - 4 || ez + 50 <= s.z0) continue; const p = circleOBB(o.x + px, o.y + py, r, s); if (p) { px += p[0]; py += p[1]; } }
  return [px, py];
}
// Höhe des Untergrunds (Plattform, Treppe, Turm) – nur erreichbar, wenn nicht höher als eine Stufe
function surfaceAt(x, y, cz) {
  let best = 0;
  for (const s of BUILD.surf.query(x - 80, y - 80, x + 80, y + 80)) { if (!pointInOBB(x, y, s)) continue; let h = s.top;
    if (s.stairs) { const c = Math.cos(-s.a), sn = Math.sin(-s.a); const lx = (x - s.x) * c - (y - s.y) * sn; h = s.z0 + clamp((lx + s.w / 2) / s.w, 0, 1) * LVH; }
    if (h <= cz + 30 && h > best) best = h; }
  return best;
}
BUILD.updatePlayer = (dt) => {
  if (G.scene !== 'world' || P.car) { P.bz = 0; P.bvz = 0; P.tower = null; return; }
  if (P.fly && NET.admin) { P.bvz = 0; P.bfall = null; return; }
  if (P.tower) { const t = P.tower; const c = Math.cos(-t.a), sn = Math.sin(-t.a); let lx = (P.x - t.x) * c - (P.y - t.y) * sn, ly = (P.x - t.x) * sn + (P.y - t.y) * c; const m = 32; lx = clamp(lx, -m, m); ly = clamp(ly, -m, m); P.x = t.x + lx * Math.cos(t.a) - ly * Math.sin(t.a); P.y = t.y + lx * Math.sin(t.a) + ly * Math.cos(t.a); P.bz = t.top; P.bvz = 0; return; }
  const cz = P.bz || 0; const s = surfaceAt(P.x, P.y, cz);
  if (s >= cz - 1) { P.bz = s; P.bvz = 0; P.bfall = null; }
  else { if (P.bfall === null || P.bfall === undefined) P.bfall = cz; P.bvz = Math.max(P.softLand ? -380 : -1e9, (P.bvz || 0) - 1100 * dt); P.bz = cz + P.bvz * dt;
    if (P.bz <= s) { const drop = P.softLand ? 0 : P.bfall - s; P.softLand = false; P.bz = s; P.bvz = 0; P.bfall = null; AUDIO.S.step(); if (drop > 120) { P.hp -= (drop - 100) / 3; G.hurtT = 0.4; AUDIO.S.hurt(); if (drop > 140 && R() < 0.4) addWound('bruch'); } } }
};
BUILD.towerAt = (x, y) => { for (const s of BUILD.surf.query(x - 90, y - 90, x + 90, y + 90)) if (s.tower && pointInOBB(x, y, s, 26)) return s; return null; };

// ---------- Server ----------
async function plotApi(path, body) {
  if (typeof NET === 'undefined' || !NET.sid) return { error: 'Melde dich an (Online-Modus), um eine Basis zu bauen.' };
  try { const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ sid: NET.sid }, body)) }); return await r.json(); } catch (e) { return { error: 'Keine Verbindung zum Server.' }; }
}
BUILD.claim = async (pl) => {
  if (myPlot()) { msg('Du hast schon eine Basis: ' + myPlot().n + '. Gib sie erst auf, um ein anderes Grundstück zu nehmen.', 'warn'); return; }
  const r = await plotApi('/api/plot/claim', { pid: pl.id });
  if (r.error) { msg(r.error, 'warn'); if (r.owner) BUILD.setPlot(pl.id, r.owner, r.pieces || []); return; }
  BUILD.setPlot(pl.id, r.owner, r.pieces || []); AUDIO.S.pickup(); msg(r.restored ? `★ ${pl.n} gehört wieder dir – deine alte Basis (${r.restored} Bauteile) ist zurück!` : `★ ${pl.n} gehört jetzt dir! Drücke B (oder „Bauen“), um Bauteile zu kaufen und zu bauen.`, 'good');
};
BUILD.abandon = async () => {
  const pl = myPlot(); if (!pl) return; const r = await plotApi('/api/plot/abandon', { pid: pl.id });
  if (r.error) { msg(r.error, 'warn'); return; } BUILD.exit(true); BUILD.setPlot(pl.id, null); UI.close(); msg(`Du hast ${pl.n} aufgegeben. Alles darauf ist verschwunden.`, 'warn');
};
BUILD.restore = async () => { const pl = myPlot(); if (!pl) return; const r = await plotApi('/api/plot/restore', { pid: pl.id }); if (r.error) { msg(r.error, 'warn'); return; } BUILD.setPlot(pl.id, NET.user, r.pieces); AUDIO.S.pickup(); msg(`♻ Basis wiederhergestellt: ${r.n} Bauteile.`, 'good'); UI.renderBuild && UI.renderBuild(); };
BUILD.save = () => { const g = G.build; if (!g) return; g.pending = true; clearTimeout(g.saveT); g.saveT = setTimeout(BUILD.flush, 1200); };
BUILD.flush = async () => {
  const pl = myPlot(); if (!pl) return; const st = BUILD.plots[pl.id]; const g = G.build;
  const r = await plotApi('/api/plot/save', { pid: pl.id, pieces: st.pieces.map(q => [q.t, q.x, q.y, q.r, q.lv, q.o]) });
  if (g) g.pending = false; if (!r.error) BUILD.backup(); if (r.error) { msg('Basis nicht gespeichert: ' + r.error, 'warn'); if (Array.isArray(r.pieces)) BUILD.setPlot(pl.id, NET.user, r.pieces); }
};

// ---------- Zur eigenen Basis teleportieren ----------
BUILD.myPad = () => { const pl = myPlot(); const st = pl && BUILD.plots[pl.id]; if (!st) return null; const q = st.pieces.find(o => PIECES[o.t] && PIECES[o.t].k === 'helipad'); if (!q) return null; const w = pieceWorld(pl, q); return { x: w.x, y: w.y, a: w.a, pl }; };
BUILD.teleportHome = () => {
  const pl = myPlot(); if (!pl) { msg(typeof NET !== 'undefined' && NET.user ? 'Du hast noch keine Basis. Nimm ein freies Grundstück (auf der Karte grün ⌂).' : 'Melde dich an und nimm ein Grundstück, dann kannst du dich zu deiner Basis teleportieren.', 'warn'); return; }
  if (G.horde) { msg('Während die Horde angreift, kannst du nicht teleportieren!', 'warn'); return; }
  if (P.car) { exitCar(); if (P.car) return; }
  UI.close(); if (G.scene !== 'world') exitBuilding(); if (G.build) BUILD.exit(true);
  P.tower = null; P.bvz = 0; P.bfall = null; P.jz = 0; G.search = null; if (G.sleeping) wakeUp(true);
  // freien Platz suchen: erst am Schild, dann im Kreis darum
  let spot = [pl.x, pl.y + 70];
  for (let k = 0; k < 48; k++) { const a = k * 2.4, d = 70 + k * 9; if (d > pl.r - 20) break; const x = pl.x + Math.cos(a) * d, y = pl.y + Math.sin(a) * d; const q = collideBuild({ x, y }, 12, 0, 0, 0); if (!q[0] && !q[1] && !surfaceAt(x, y, 0)) { spot = [x, y]; break; } }
  P.x = spot[0]; P.y = spot[1]; P.bz = 0; G.cam.x = P.x; G.cam.y = P.y; if (typeof npcFollowers === 'function') for (const n of npcFollowers()) { n.x = P.x + R.range(-60, 60); n.y = P.y + R.range(-60, 60); }
  fade(); AUDIO.S.pickup(); msg('Du bist bei deiner Basis: ' + pl.n, 'good');
  if (G.heliHome === 'base' && parkHeli()) msg('Dein Heli steht auf deinem Landeplatz.', 'good');
  FLEET.parkSpots();
};

// ---------- Baumaterial ----------
function mats() { return G.mats || (G.mats = {}); }
BUILD.buy = (t, n) => { const D = PIECES[t]; const c = D.p * n; if (P.caps < c) { msg('Nicht genug D-Mark.', 'warn'); return; } P.caps -= c; mats()[t] = (mats()[t] || 0) + n; AUDIO.S.pickup(); msg(`${n}× ${D.n} gekauft.`, 'good'); };

// ---------- Baumodus ----------
BUILD.open = () => {
  if (G.scene !== 'world' || P.car) { msg('Bauen geht nur draußen auf deinem Grundstück.', 'warn'); return; }
  const pl = plotOf(P.x, P.y);
  if (!pl) { const m = myPlot(); msg(m ? `Geh zu deiner Basis (${m.n}), um zu bauen.` : 'Such dir ein freies Grundstück (auf der Karte grün markiert) und nimm es am Schild in der Mitte.', 'warn'); return; }
  if (!isMine(pl.id)) { msg(BUILD.plots[pl.id] ? `${pl.n} gehört ${BUILD.plots[pl.id].owner}.` : 'Nimm das Grundstück zuerst am Schild in der Mitte.', 'warn'); return; }
  UI.open('build');
};
BUILD.start = (t) => { const pl = myPlot(); if (!pl) return; if ((mats()[t] || 0) <= 0) { msg('Erst kaufen!', 'warn'); return; } UI.close(); G.build = Object.assign(G.build || {}, { pid: pl.id, t, r: (G.build && G.build.r) || 0, lv: 0, del: false }); BUILD.bar(); };
BUILD.startDel = () => { const pl = myPlot(); if (!pl) return; UI.close(); G.build = Object.assign(G.build || {}, { pid: pl.id, t: null, r: 0, lv: 0, del: true }); BUILD.bar(); };
BUILD.exit = (silent) => { if (G.build && G.build.pending) BUILD.flush(); G.build = null; BUILD.bar(); if (!silent) msg('Baumodus beendet.'); };
BUILD.rotate = () => { if (G.build) { G.build.r = (G.build.r + 1) & 3; BUILD.bar(); } };
BUILD.level = () => { if (G.build) { G.build.lv = G.build.lv ? 0 : 1; BUILD.bar(); } };
BUILD.bar = () => {
  const el = document.getElementById('buildbar'); if (!el) return; const g = G.build; el.classList.toggle('hidden', !g || !!g.idle); if (!g || g.idle) return;
  const t = g.t && PIECES[g.t]; document.getElementById('bbinfo').innerHTML = g.del ? '<b>Abreißen</b> – auf ein Bauteil zielen und „Setzen“ drücken (du bekommst es zurück)' : `<b>${t.n}</b> · Vorrat ${mats()[g.t] || 0} · Ebene ${g.lv ? 'Obergeschoss' : 'Boden'}`;
};
// Zielpunkt: vor dem Spieler (Ego-Sicht/Touch) oder Mauszeiger (Draufsicht)
function buildAim() {
  let x = P.x + Math.cos(P.a) * 150, y = P.y + Math.sin(P.a) * 150;
  if (!G.fp && !TOUCH.on && MOUSE.wx !== undefined && dist(MOUSE.wx, MOUSE.wy, P.x, P.y) < 450) { x = MOUSE.wx; y = MOUSE.wy; }
  return [x, y];
}
BUILD.preview = () => {
  const g = G.build; if (!g) return null; const pl = WORLD.plots[g.pid]; const st = BUILD.plots[g.pid]; if (!st) return null; const [ax, ay] = buildAim();
  if (g.del) { let best = null, bd = 70; for (const q of st.pieces) { const w = pieceWorld(pl, q); const d = dist(w.x, w.y, ax, ay) + Math.abs(q.lv * LVH - (P.bz || 0)) * 0.5; if (d < bd) { bd = d; best = q; } } return { del: true, q: best, pl }; }
  const D = PIECES[g.t]; const S = 25; let lx = Math.round((ax - pl.x) / S) * S, ly = Math.round((ay - pl.y) / S) * S;
  // Wände rasten auf Kanten des 100er-Rasters ein
  if (D.d <= 30 && D.w >= 100) { const along = g.r & 1 ? 'y' : 'x'; if (along === 'x') { ly = Math.round((ay - pl.y) / 50) * 50; lx = Math.round((ax - pl.x - D.w / 2) / 50) * 50 + D.w / 2; } else { lx = Math.round((ax - pl.x) / 50) * 50; ly = Math.round((ay - pl.y - D.w / 2) / 50) * 50 + D.w / 2; } }
  if (D.k === 'floor' || D.k === 'tiles' || D.k === 'helipad' || D.k === 'carspot' || D.k === 'platform' || D.k === 'stairs' || D.k === 'tower') { lx = Math.round((ax - pl.x - 50) / 50) * 50 + 50; ly = Math.round((ay - pl.y - 50) / 50) * 50 + 50; }
  const q = { t: g.t, x: lx, y: ly, r: g.r, lv: g.lv, o: 0 }; return { q, pl, ok: BUILD.valid(pl, st, q) };
};
const LAYER = k => (k === 'floor' || k === 'tiles' || k === 'helipad' || k === 'carspot') ? 'f' : (k === 'platform' || k === 'stairs') ? 'p' : 's';
BUILD.valid = (pl, st, q) => {
  const D = PIECES[q.t]; const w = pieceWorld(pl, q); const R = Math.hypot(D.w, D.d) / 2;
  if (Math.hypot(q.x, q.y) + R > pl.r) return 'Zu nah am Rand des Grundstücks';
  if (st.pieces.length >= PIECE_MAX) return 'Maximal ' + PIECE_MAX + ' Bauteile';
  if (q.lv && (D.k === 'tower')) return 'Türme nur auf dem Boden';
  if (q.lv && (D.k === 'helipad' || D.k === 'carspot' || D.k === 'trader' || D.k === 'autogate')) return 'Das geht nur auf dem Boden';
  if (D.k === 'carspot' && st.pieces.filter(o => PIECES[o.t].k === 'carspot').length >= 6) return 'Maximal 6 Stellplätze';
  if (D.k === 'trader' && st.pieces.some(o => o.t === q.t)) return 'Diesen Händler hast du schon angeheuert';
  if (D.k === 'helipad' && st.pieces.some(o => PIECES[o.t].k === 'helipad')) return 'Du hast schon einen Landeplatz';
  if (D.k === 'helipad' || D.k === 'carspot') { const D2 = { x: w.x, y: w.y, w: D.w - 4, h: D.d - 4, a: w.a }; for (const o of st.pieces) { const E = PIECES[o.t]; if (E.k === 'helipad' || E.k === 'carspot' || E.k === 'floor' || E.k === 'tiles' || E.nos) continue; const ow = pieceWorld(pl, o); if (obbOverlap(D2, { x: ow.x, y: ow.y, w: E.w, h: Math.max(E.d, 6), a: ow.a })) return (D.k === 'carspot' ? 'Der Stellplatz' : 'Der Landeplatz') + ' muss frei sein (keine Wände/Möbel darauf)'; } }
  if (q.lv && !st.pieces.some(o => o.lv === 0 && PIECES[o.t].k === 'platform' && pointInOBB(w.x, w.y, Object.assign({ w: 100, h: 100 }, pieceWorld(pl, o)), 2))) return 'Obergeschoss braucht eine Plattform darunter';
  const thin = (E) => E.d <= 30 && E.w >= 100 ? E.d + 6 : 4; const me = { x: w.x, y: w.y, w: D.w - thin(D), h: Math.max(D.d, 6) - 4, a: w.a }; const L = LAYER(D.k);
  for (const o of st.pieces) { const E = PIECES[o.t]; if (o.lv !== q.lv || LAYER(E.k) !== L) continue; const ow = pieceWorld(pl, o); if (obbOverlap(me, { x: ow.x, y: ow.y, w: E.w - thin(E), h: Math.max(E.d, 6) - 4, a: ow.a })) return 'Da steht schon etwas'; }
  return '';
};
BUILD.click = () => {
  const pv = BUILD.preview(); if (!pv) return; const st = BUILD.plots[pv.pl.id];
  if (pv.del) { if (!pv.q) { msg('Kein Bauteil im Ziel.', 'warn'); return; } st.pieces.splice(st.pieces.indexOf(pv.q), 1); mats()[pv.q.t] = (mats()[pv.q.t] || 0) + 1; AUDIO.S.hit(); }
  else { if (pv.ok) { msg(pv.ok, 'warn'); return; } if ((mats()[pv.q.t] || 0) <= 0) { msg(`Kein ${PIECES[pv.q.t].n} mehr – im Baumenü (B) nachkaufen.`, 'warn'); return; } mats()[pv.q.t]--; st.pieces.push(pv.q); AUDIO.S.step(); noise(P.x, P.y, 300); }
  BUILD.reindex(); BUILD.dirtyMesh(pv.pl.id); BUILD.save(); BUILD.bar(); if (['carspot'].includes(PIECES[(pv.q || {}).t] ? PIECES[pv.q.t].k : '')) FLEET.syncSpots();
};
BUILD.savePieces = (pid) => { G.build = G.build || { pid, t: null, r: 0, lv: 0, del: false, idle: true }; BUILD.save(); if (G.build.idle) setTimeout(() => { if (G.build && G.build.idle && !G.build.pending) G.build = null; }, 3000); };
BUILD.toggleDoor = (pid, q) => { q.o = q.o ? 0 : 1; AUDIO.S.empty(); BUILD.reindex(); BUILD.dirtyMesh(pid); G.build = G.build || { pid, t: null, r: 0, lv: 0, del: false, idle: true }; BUILD.save(); if (G.build.idle) setTimeout(() => { if (G.build && G.build.idle && !G.build.pending) G.build = null; }, 3000); };

// ---------- Interaktion ----------
BUILD.interact = () => {
  const ez = P.bz || 0;
  if (P.tower) return { t: 'btower', s: P.tower, label: '[E] Vom Turm herunterklettern' };
  const tw = BUILD.towerAt(P.x, P.y); if (tw && ez < 20) return { t: 'btower', s: tw, label: '[E] Überwachungsturm hochklettern' };
  let best = null, bd = 62;
  for (const s of BUILD.hash.query(P.x - 120, P.y - 120, P.x + 120, P.y + 120).concat(BUILD.openDoors())) { const q = s.q, D = PIECES[q.t]; if (!['door', 'bed', 'menutable', 'chest', 'bench', 'trader', 'generator', 'sirene', 'autogate', 'beet', 'tonne', 'coop', 'pantry'].includes(D.k)) continue; if (D.k === 'autogate' && (!isMine(s.pid) || SURV.plotPowered(s.pid))) continue; if (Math.abs(q.lv * LVH - ez) > 40) continue; const d = dist(P.x, P.y, s.x, s.y) - Math.min(D.w, 100) / 3; if (d < bd) { bd = d; best = s; } }
  if (best) { const q = best.q, D = PIECES[q.t], mine = isMine(best.pid);
    if (D.k === 'door') return mine ? { t: 'bdoor', s: best, label: `[E] ${D.n} ${q.o ? 'schließen' : 'öffnen'}` } : { t: 'locked', label: `${D.n} ist verschlossen (Basis von ${BUILD.plots[best.pid].owner})` };
    if (D.k === 'trader') return { t: 'htrader', pt: q.t, label: `[E] ${D.n.replace(' anheuern', '')}: Handeln` + (mine ? '' : ` (Basis von ${BUILD.plots[best.pid].owner})`) };
    if (!mine) return null;
    if (['beet', 'tonne', 'coop', 'pantry'].includes(D.k)) return { t: 'farm', s: best, label: FARM.label(best) };
    if (D.k === 'bed') return { t: 'sleep', bed: true, label: '[E] Im eigenen Bett schlafen (speichert)' };
    if (D.k === 'menutable') return SURV.plotPowered(best.pid) ? { t: 'terminal', label: '[E] Menü-Tisch: Menü, Rangliste & Aufträge' } : { t: 'locked', label: 'Menü-Tisch: kein Strom – bau einen Generator und tank ihn auf' };
    if (D.k === 'generator') return { t: 'bgen', label: `[E] ${SURV.genLabel()} · ${power().fuel < 30 && invCount('kanister') ? 'Tanken (Benzinkanister)' : power().fuel <= 0 ? 'braucht Benzin' : power().on ? 'Ausschalten' : 'Einschalten'}` };
    if (D.k === 'sirene') return { t: 'bsiren', s: best, label: SURV.plotPowered(best.pid) || invCount('batterie') ? '[E] Sirene einschalten (lockt Zombies & Horden 60 s an)' : 'Sirene: braucht Strom oder Batterien' };
    if (D.k === 'autogate') return { t: 'bgate', s: best, label: `[E] Tor von Hand ${q.o ? 'schließen' : 'öffnen'} (kein Strom)` };
    if (D.k === 'chest') return { t: 'stash', label: `[E] Lagerkiste öffnen (${(G.storage || []).length}/${STORE_MAX})` };
    if (D.k === 'bench') return { t: 'bmenu', label: '[E] Werkbank: Baumenü' }; }
  for (const pl of WORLD.plots || []) { if (dist2(P.x, P.y, pl.x, pl.y) > 70 * 70) continue; const st = BUILD.plots[pl.id];
    if (!st) return { t: 'bclaim', pl, label: `[E] ${pl.n} nehmen und eigene Basis bauen (kostenlos)` };
    if (isMine(pl.id)) return { t: 'bmenu', label: `[E] Deine Basis: Baumenü (B)` };
    return { t: 'locked', label: `${pl.n} gehört ${st.owner} – belegt` }; }
  return null;
};
BUILD.openDoors = () => { const out = []; for (const pid in BUILD.plots) { const pl = WORLD.plots[pid]; if (dist2(pl.x, pl.y, P.x, P.y) > (pl.r + 150) ** 2) continue; for (const q of BUILD.plots[pid].pieces) if (q.o && PIECES[q.t].k === 'door') { const w = pieceWorld(pl, q); out.push({ x: w.x, y: w.y, q, pid: +pid }); } } return out; };
BUILD.doInteract = (it) => {
  switch (it.t) {
    case 'bclaim': BUILD.claim(it.pl); return true;
    case 'bmenu': BUILD.open(); return true;
    case 'bgen': SURV.genUse(); return true;
    case 'bsiren': { if (!SURV.plotPowered(it.s.pid)) { if (!invCount('batterie')) return true; invTake('batterie', 1); } SURV.addLure(it.s.x, it.s.y, 60, 2200, 'sirene'); msg('📢 Sirene heult! Zombies und Horden laufen jetzt dorthin – 60 Sekunden lang.', 'good'); return true; }
    case 'bgate': BUILD.toggleDoor(it.s.pid, it.s.q); return true;
    case 'htrader': FLEET.openTrader(it.pt); return true;
    case 'cars': UI.open('cars'); return true;
    case 'carspot': G.spotSel = it.key; UI.open('carspot'); return true;
    case 'bdoor': BUILD.toggleDoor(it.s.pid, it.s.q); return true;
    case 'btower': { if (P.tower) { const t = P.tower; P.tower = null; P.x = t.x + Math.cos(t.a + Math.PI / 2) * 70; P.y = t.y + Math.sin(t.a + Math.PI / 2) * 70; P.bz = 0; msg('Du kletterst herunter.'); } else { P.tower = it.s; P.x = it.s.x; P.y = it.s.y; P.bz = it.s.top; msg('Oben auf dem Turm: Zombies kommen nicht hoch, du hast freie Sicht.', 'good'); } AUDIO.S.step(); return true; }
  }
  return false;
};

// ---------- 3D ----------
const BMESH = { groups: new Map(), dirty: new Set(), ghost: null, ghostKey: '', lights: [], markers: [] };
BUILD.dirtyMesh = pid => BMESH.dirty.add(+pid);
// Bauteil als Liste von Quadern: [x, y(Mitte), z, sx, sy, sz, Farbe, Art] im lokalen System (x = Länge, z = Tiefe)
function pieceBoxes(q) {
  const D = PIECES[q.t], c = D.col, W = D.w, Dd = D.d, H = D.h, o = []; const B = (x, y, z, sx, sy, sz, col = c, m = 0) => o.push([x, y, z, sx, sy, sz, col, m]);
  switch (D.k) {
    case 'wall': B(0, H / 2, 0, W, H, Dd); B(0, H - 2, 0, W + 1, 4, Dd + 2, shade(c, -18)); break;
    case 'brick': B(0, H / 2, 0, W, H, Dd); for (let i = 1; i < 7; i++) B(0, i * H / 7, 0, W + 0.6, 1.2, Dd + 0.6, '#c9b9a0'); break;
    case 'ribbed': B(0, H / 2, 0, W, H, Dd * 0.6); for (let i = -4; i <= 4; i++) B(i * W / 9.5, H / 2, 0, 4, H, Dd, shade(c, i % 2 ? 10 : -10)); break;
    case 'window': B(0, 20, 0, W, 40, Dd); B(0, H - 15, 0, W, 30, Dd); B(-W / 2 + 15, H / 2, 0, 30, H, Dd); B(W / 2 - 15, H / 2, 0, 30, H, Dd); B(0, 57, 0, W - 60, 34, 2, '#9ad0e8', 1); B(0, 57, 0, 3, 34, Dd + 2, shade(c, -20)); break;
    case 'glass': B(0, H / 2, 0, W, H, Dd * 0.5, c, 1); B(0, 3, 0, W, 6, Dd, '#455a64'); B(0, H - 3, 0, W, 6, Dd, '#455a64'); B(-W / 2 + 3, H / 2, 0, 6, H, Dd, '#455a64'); B(W / 2 - 3, H / 2, 0, 6, H, Dd, '#455a64'); break;
    case 'palisade': for (let i = 0; i < 7; i++) { const hh = H - (i % 2) * 12; B(-W / 2 + 7 + i * (W - 14) / 6, hh / 2, 0, 13, hh, 13, shade(c, (i % 3) * 8)); B(-W / 2 + 7 + i * (W - 14) / 6, hh + 4, 0, 7, 8, 7, shade(c, 20)); } B(0, H * 0.6, Dd / 2, W, 8, 4, shade(c, -15)); break;
    case 'door': { const fw = 16, dw = W - 2 * fw; B(-W / 2 + fw / 2, H / 2, 0, fw, H, Dd, D.fr); B(W / 2 - fw / 2, H / 2, 0, fw, H, Dd, D.fr); B(0, H - 7, 0, W, 14, Dd, D.fr);
      const dh = H - 16; if (q.o) { B(-W / 2 + fw + 3, dh / 2 + 1, -dw / 2, 5, dh, dw, c); } else if (D.grid) { for (let i = 0; i < 7; i++) B(-dw / 2 + 4 + i * (dw - 8) / 6, dh / 2 + 1, 0, 3, dh, 3, c); B(0, 12, 0, dw, 4, 4, c); B(0, dh - 6, 0, dw, 4, 4, c); } else { B(0, dh / 2 + 1, 0, dw, dh, Dd * 0.6, c); B(dw / 2 - 10, 50, Dd * 0.4, 6, 3, 4, '#d4b040'); } break; }
    case 'floor': B(0, 1 + q.lv * 0, 0, W, 2, Dd); break;
    case 'beet': B(0, 4, 0, W, 8, Dd, '#4a2e1a'); B(0, 8.5, 0, W + 4, 3, 4, '#6d4c2f'); for (const s of [-1, 1]) { B(0, 6, s * (Dd / 2 + 1), W + 4, 12, 3, '#6d4c2f'); B(s * (W / 2 + 1), 6, 0, 3, 12, Dd + 4, '#6d4c2f'); } for (let i = -1; i <= 1; i++) B(0, 8.6, i * Dd / 3.2, W - 8, 1, 4, '#3a2414'); break;
    case 'tonne': B(0, H / 2, 0, W, H, Dd); B(0, H, 0, W + 2, 3, Dd + 2, shade(c, -20)); B(0, H * 0.3, 0, W + 1, 3, Dd + 1, shade(c, -30)); B(0, H * 0.7, 0, W + 1, 3, Dd + 1, shade(c, -30)); break;
    case 'coop': B(0, 25, 0, W, 50, Dd); B(0, 54, 0, W + 10, 8, Dd + 10, '#7a3a2a'); B(W / 2 - 14, 14, Dd / 2 + 0.5, 16, 22, 1, '#2a1e14'); B(-W / 2 - 30, 12, 0, 1.5, 24, Dd + 40, '#a89878'); B(-W / 2 - 15, 12, Dd / 2 + 20, 30, 24, 1.5, '#a89878'); B(-W / 2 - 15, 12, -Dd / 2 - 20, 30, 24, 1.5, '#a89878'); break;
    case 'pantry': B(0, H / 2, 0, W, H, Dd, '#7a7a72'); B(0, H + 1, 0, W - 10, 2, Dd - 10, '#5a4a3a'); B(-W / 4, H + 2.5, 0, W / 2 - 14, 1.5, Dd - 16, '#8d6e4a'); B(W / 4, H + 2.5, 0, W / 2 - 14, 1.5, Dd - 16, '#8d6e4a'); B(0, H + 3.5, 0, 4, 2, 6, '#333'); break;
    case 'generator': B(0, H / 2, 0, W, H - 6, Dd); B(0, 3, 0, W + 4, 6, Dd + 4, '#333'); B(0, H - 2, 0, W * 0.7, 4, Dd * 0.6, shade(c, -30)); B(W / 2 - 8, H + 8, -Dd / 4, 4, 16, 4, '#444'); B(-W / 4, H / 2, Dd / 2, 12, 8, 1, '#222'); B(W / 4, H / 2, Dd / 2 + 0.5, 5, 5, 1, q.o ? '#4aff6a' : '#552222', q.o ? 3 : 0); break;
    case 'akku': for (let i = 0; i < 3; i++) { B(0, 6 + i * 16, 0, W, 13, Dd, c); B(-W / 2 + 6, 6 + i * 16, Dd / 2 + 0.5, 6, 6, 1, '#4aff6a', 3); } B(0, H - 1, 0, W + 2, 2, Dd + 2, '#222'); break;
    case 'sirene': B(0, H / 2, 0, 6, H, 6); for (const a of [0, 1, 2, 3]) { const ca = Math.cos(a * Math.PI / 2), sa = Math.sin(a * Math.PI / 2); B(ca * 10, H - 12, sa * 10, a % 2 ? 6 : 16, 14, a % 2 ? 16 : 6, '#9e9e9e'); } B(0, H + 4, 0, 10, 8, 10, '#d32f2f', 3); B(0, 3, 0, 24, 6, 24, '#444'); break;
    case 'carspot': B(0, 1, 0, W, 2, Dd); for (const z of [-1, 1]) B(0, 2.3, z * (Dd / 2 - 4), W - 4, 0.6, 5, '#f2f2ea'); B(-W / 2 + 4, 2.3, 0, 5, 0.6, Dd - 4, '#f2f2ea'); B(-W / 2 + 14, 2.3, 0, 8, 1.2, 60, '#c8a020');
      B(-W / 2 - 4, 40, Dd / 2 - 10, 3, 80, 3, '#777'); B(-W / 2 - 4, 82, Dd / 2 - 10, 2, 22, 22, '#1d5fb4'); B(-W / 2 - 2.6, 82, Dd / 2 - 10, 0.6, 12, 4, '#ffffff', 3); B(-W / 2 - 2.6, 87, Dd / 2 - 7, 0.6, 3, 6, '#ffffff', 3); break;
    case 'autogate': { B(-W / 2 + 6, H / 2, 0, 12, H, Dd + 6, D.fr); B(W / 2 - 6, H / 2, 0, 12, H, Dd + 6, D.fr); B(0, H - 6, 0, W, 12, Dd + 8, D.fr); B(W / 2 - 6, H + 6, Dd / 2 + 2, 8, 8, 6, q.o ? '#4aff6a' : '#ff8a20', 3);
      if (q.o) B(0, H - 20, 0, W - 24, 16, Dd + 10, shade(c, -15)); else { B(0, (H - 12) / 2, 0, W - 24, H - 12, Dd * 0.6, c); for (let i = 1; i < 9; i++) B(0, i * (H - 12) / 9, 0, W - 24, 1.4, Dd * 0.6 + 1, shade(c, -20)); for (let i = 0; i < 9; i++) B(-W / 2 + 22 + i * (W - 44) / 8, 8, 0, (W - 44) / 16, 8, Dd * 0.6 + 1.4, i % 2 ? '#222' : '#e8c21a'); } break; }
    case 'trader': { B(0, 18, Dd / 2 - 8, W, 36, 14, '#6d5030'); B(0, 37, Dd / 2 - 8, W + 4, 3, 18, shade('#6d5030', 15)); for (const x of [-1, 1]) for (const z of [-1, 1]) B(x * (W / 2 - 3), H / 2, z * (Dd / 2 - 3), 5, H, 5, '#5a5a5a');
      B(0, H + 2, 0, W + 14, 5, Dd + 14, c); for (let i = 0; i < 6; i++) B(-W / 2 - 4 + (i + 0.5) * (W + 8) / 6, H - 4, Dd / 2 + 7, (W + 8) / 6, 8, 2, i % 2 ? '#f2f2ea' : c); B(0, H + 16, Dd / 2 + 2, 70, 18, 3, '#f2f2ea'); B(0, H + 16, Dd / 2 + 3.8, 60, 6, 1, c, 3);
      const sk = '#e0b896', sh = D.shirt; B(-8, 9, -6, 7, 18, 7, '#2a3550'); B(8, 9, -6, 7, 18, 7, '#2a3550'); B(0, 33, -6, 24, 30, 12, sh); for (const x of [-1, 1]) B(x * 15, 34, -2, 6, 22, 6, sh); for (const x of [-1, 1]) B(x * 15, 22, 3, 5, 6, 10, sk); B(0, 56, -6, 14, 14, 13, sk); B(0, 64, -7, 15, D.fem ? 8 : 4, 14, D.fem ? '#7a2a0a' : '#2a1a0a'); if (D.fem) B(0, 52, -13, 14, 16, 3, '#7a2a0a');
      if (D.cars) { B(-34, 42, Dd / 2 - 8, 16, 8, 10, '#2a2a2a'); B(-34, 44, Dd / 2 - 8, 12, 3, 12, '#d8d8d8'); } else if (q.t === 'h_waffen') B(30, 42, Dd / 2 - 8, 34, 5, 6, '#222'); else if (q.t === 'h_ruestung') B(30, 46, Dd / 2 - 8, 18, 14, 6, '#4b5320'); else { B(28, 43, Dd / 2 - 8, 8, 12, 8, '#4a9ae0'); B(40, 42, Dd / 2 - 8, 10, 8, 10, '#c62828'); } break; }
    case 'helipad': B(0, 1.5, 0, W, 3, Dd); B(0, 3.2, 0, W - 10, 0.6, Dd - 10, '#6a6a64'); for (const s of [-1, 1]) B(s * 30, 3.8, 0, 16, 0.8, 104, '#e8c21a'); B(0, 3.8, 0, 46, 0.8, 16, '#e8c21a');
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; B(Math.cos(a) * 78, 3.8, Math.sin(a) * 78, 12, 0.8, 12, '#f2f2ea'); }
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(x * (W / 2 - 6), 5, z * (Dd / 2 - 6), 8, 10, 8, '#7ec850', 3); break;
    case 'tiles': B(0, 1, 0, W, 2, Dd); for (let i = -2; i <= 2; i++) { B(i * 20, 2.2, 0, 0.8, 0.4, Dd, '#9aa4a8'); B(0, 2.2, i * 20, W, 0.4, 0.8, '#9aa4a8'); } break;
    case 'platform': B(0, LVH - 4, 0, W, 8, Dd); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(x * (W / 2 - 6), (LVH - 8) / 2, z * (Dd / 2 - 6), 10, LVH - 8, 10, shade(c, -15)); break;
    case 'stairs': for (let i = 0; i < 8; i++) { const h = (i + 1) * LVH / 8; B(-W / 2 + (i + 0.5) * W / 8, h - 3, 0, W / 8 + 0.5, 6, Dd * 0.7); B(-W / 2 + (i + 0.5) * W / 8, (h - 6) / 2, 0, W / 8, h - 6, 4, shade(c, -20)); } B(W / 2 - 4, (LVH) / 2, Dd * 0.35, 6, LVH, 6, shade(c, -25)); B(0, LVH * 0.55 + 30, Dd * 0.38, W, 4, 4, '#6d6d6d'); break;
    case 'box': B(0, H / 2, 0, W, H, Dd); B(0, H * 0.7, Dd / 2, W * 0.8, 2, 1, shade(c, -30)); break;
    case 'fence': for (const x of [-W / 2 + 3, 0, W / 2 - 3]) B(x, H / 2, 0, 6, H, 6, shade(c, -10)); B(0, H * 0.35, 0, W, 8, 3); B(0, H * 0.8, 0, W, 8, 3); break;
    case 'chain': for (const x of [-W / 2 + 2, W / 2 - 2]) B(x, H / 2, 0, 4, H, 4, '#7a8288'); B(0, H - 2, 0, W, 3, 3, '#7a8288'); B(0, H / 2, 0, W - 4, H - 4, 1, c, 2); break;
    case 'rail': for (const x of [-W / 2 + 2, 0, W / 2 - 2]) B(x, H / 2, 0, 4, H, 4); B(0, H - 2, 0, W, 4, 5); B(0, H * 0.5, 0, W, 2, 3); break;
    case 'solar': for (const x of [-W / 2 + 8, W / 2 - 8]) for (const z of [-Dd / 2 + 8, Dd / 2 - 8]) B(x, (z < 0 ? 18 : 34) / 2, z, 4, z < 0 ? 18 : 34, 4, '#777');
      for (let i = 0; i < 3; i++) B(-W / 3 + i * W / 3, 27, 0, W / 3 - 2, 2.5, Dd * 1.02, i % 2 ? '#24507e' : '#1e3a5a'); B(0, 28.6, 0, W, 0.6, 2, '#9ec5e8'); break;
    case 'turret': B(0, 15, 0, W, 30, Dd, '#3a3f36'); B(0, 33, 0, 10, 6, 10, '#222'); B(0, 44, 0, 26, 18, 24, c); B(18, 46, -5, 26, 3, 3, '#1a1a1a'); B(18, 46, 5, 26, 3, 3, '#1a1a1a'); B(-6, 54, 0, 8, 2, 8, '#ff3d00', 3); break;
    case 'efence': for (const x of [-W / 2 + 2, W / 2 - 2]) { B(x, H / 2, 0, 5, H, 5, '#5a5f62'); B(x, H - 4, 0, 7, 8, 7, '#f2c200'); } for (const y of [18, 36, 54, 72, 90]) B(0, y, 0, W - 4, 1.2, 1.2, '#cfd8dc'); B(0, 45, 3, 18, 12, 1, '#f2c200'); B(0, 45, 3.6, 4, 7, 0.5, '#111'); break;
    case 'wire': for (let i = 0; i < 5; i++) { const x = -W / 2 + 10 + i * (W - 20) / 4; B(x, H / 2, 0, 3, H, 3, '#6a5a40'); } for (const y of [10, 22, 34]) for (const z of [-6, 6]) B(0, y, z, W, 1.4, 1.4, '#888'); break;
    case 'sand': for (let r = 0; r < Math.round(H / 15); r++) for (let i = 0; i < 4; i++) B(-W / 2 + 12.5 + i * 25 + (r % 2 ? 6 : 0) - (r % 2 && i === 3 ? 12 : 0), 7.5 + r * 15, 0, 24, 14, Dd, shade(c, ((i + r) % 3) * 7 - 7)); break;
    case 'hedgehog': B(0, H / 2, 0, 8, H * 1.2, 8); B(0, H / 2, 0, W, 8, 8); B(0, H / 2, 0, 8, 8, Dd); break;
    case 'lamp': B(0, 2, 0, 16, 4, 16); B(0, H / 2, 0, 3, H, 3); B(0, H - 6, 0, 16, 12, 16, '#f2e2c0', 3); break;
    case 'streetlamp': B(0, H / 2, 0, 6, H, 6); B(12, H - 2, 0, 28, 4, 6); B(22, H - 6, 0, 14, 4, 10, '#fff2d0', 3); break;
    case 'spot': for (const x of [-10, 10]) for (const z of [-10, 10]) B(x, (H - 10) / 2, z, 3, H - 10, 3); B(0, H - 6, 0, 22, 18, 14); B(0, H - 6, 8, 18, 14, 2, '#ffffff', 3); break;
    case 'string': for (const x of [-W / 2 + 2, W / 2 - 2]) B(x, H / 2, 0, 3, H, 3, '#5a5a5a'); for (let i = 0; i < 9; i++) { const x = -W / 2 + 6 + i * (W - 12) / 8, sag = Math.sin(i / 8 * Math.PI) * 10; B(x, H - 4 - sag, 0, 3, 4, 3, ['#ff6060', '#ffd060', '#60ff80', '#60a0ff'][i % 4], 3); } break;
    case 'fire': B(0, 14, 0, W, 28, Dd, '#3a2a20'); B(0, 30, 0, W * 0.6, 10, Dd * 0.6, '#ff8a30', 3); break;
    case 'menutable': B(0, H - 2, 0, W, 4, Dd); for (const x of [-1, 1]) B(x * (W / 2 - 4), (H - 4) / 2, 0, 5, H - 4, Dd - 6, shade(c, -15)); B(0, H + 14, -4, 34, 24, 3, '#1a1a1a'); B(0, H + 14, -2.2, 30, 20, 1, '#3fbf60', 3); B(12, H + 2, 8, 16, 2, 8, '#2a2a2a'); break;
    case 'bench': B(0, H - 3, 0, W, 6, Dd); for (const x of [-1, 1]) B(x * (W / 2 - 5), (H - 6) / 2, 0, 6, H - 6, Dd - 4, shade(c, -20)); B(-20, H + 4, 0, 14, 8, 10, '#9e9e9e'); B(18, H + 1, 4, 22, 2, 6, '#b0b0b0'); break;
    case 'chest': B(0, H / 2, 0, W, H, Dd); B(0, H - 2, 0, W + 2, 4, Dd + 2, shade(c, -15)); B(0, H / 2, Dd / 2, 8, 8, 2, '#c0a020'); break;
    case 'bed': B(0, 8, 0, W, 16, Dd, '#5d4037'); B(0, 19, 0, W - 4, 6, Dd - 4, '#e8e4d8'); B(12, 22, 0, W * 0.6, 4, Dd - 2, c); B(-W / 2 + 10, 25, 0, 14, 6, Dd - 14, '#fafafa'); B(-W / 2 + 2, 20, 0, 4, 40, Dd, '#5d4037'); break;
    case 'table': B(0, H - 2, 0, W, 4, Dd); for (const x of [-1, 1]) for (const z of [-1, 1]) B(x * (W / 2 - 4), (H - 4) / 2, z * (Dd / 2 - 4), 4, H - 4, 4, shade(c, -15)); break;
    case 'chair': B(0, 20, 0, W, 3, Dd); for (const x of [-1, 1]) for (const z of [-1, 1]) B(x * (W / 2 - 2), 10, z * (Dd / 2 - 2), 3, 20, 3, shade(c, -15)); B(-W / 2 + 1.5, 32, 0, 3, 24, Dd); break;
    case 'sofa': B(0, 8, 0, W, 16, Dd); B(-Dd * 0 - 0, 22, -Dd / 2 + 5, W, 20, 10, shade(c, -10)); for (const x of [-1, 1]) B(x * (W / 2 - 5), 16, 0, 10, 16, Dd, shade(c, -10)); break;
    case 'shelf': for (const x of [-1, 1]) B(x * (W / 2 - 2), H / 2, 0, 4, H, Dd); for (let i = 0; i < 4; i++) B(0, 3 + i * (H - 6) / 3, 0, W, 3, Dd); for (let i = 0; i < 5; i++) B(-W / 2 + 10 + i * 10, 14 + (i % 3) * 26, 0, 6, 12, 10, ['#b71c1c', '#1565c0', '#f9a825', '#2e7d32'][i % 4]); break;
    case 'tv': B(0, 8, 0, W * 0.8, 16, Dd, '#5d4037'); B(0, 33, 0, W, 26, 4); B(0, 33, 2.2, W - 4, 22, 1, '#3a6a8a', 3); break;
    case 'plant': B(0, 7, 0, 14, 14, 14, '#8d5a3a'); B(0, 22, 0, 18, 18, 18, c); B(0, 34, 0, 10, 12, 10, shade(c, 15)); break;
    case 'barrel': B(0, H / 2, 0, W, H, Dd); B(0, H * 0.3, 0, W + 1, 2, Dd + 1, shade(c, -25)); B(0, H * 0.7, 0, W + 1, 2, Dd + 1, shade(c, -25)); break;
    case 'flag': { B(0, H / 2, 0, 3, H, 3, '#777'); if (!D.f) { B(18, H - 14, 0, 34, 22, 1, '#e8c21a'); B(18, H - 14, 0.6, 34, 7, 1, '#222'); break; } const fw = D.big ? 70 : 34, fh = D.big ? 44 : 22, n = D.f.length; D.f.forEach((c2, i) => B(fw / 2 + 1, H - 3 - fh / n * (i + 0.5), 0, fw, fh / n, 1, c2)); if (D.sym) { B(fw / 2 + 1, H - 3 - fh * 0.42, 0.7, 9, 8, 1, D.sym); B(fw / 2 + 1, H - 3 - fh * 0.72, 0.7, 12, 2.4, 1, D.sym); } break; }
    case 'alarm': B(0, H / 2, 0, 4, H, 4, '#666'); B(0, H - 8, 2, 14, 12, 8, c); B(0, H + 2, 2, 6, 5, 6, '#e53935', 3); B(0, H - 8, 6.5, 8, 4, 1, '#212121'); break;
    case 'post': for (const x of [-1, 1]) for (const z of [-1, 1]) B(x * 26, 40, z * 26, 5, 80, 5); for (const z of [-1, 1]) B(0, 20, z * 29, W, 40, 3); B(-29, 20, 0, 3, 40, Dd); B(0, 84, 0, W + 10, 4, Dd + 10, '#5a3a20'); B(0, 89, 0, W - 10, 6, Dd - 10, '#4a2e18'); B(30, 30, 18, 4, 4, 4, '#ffd54f', 3); break;
    case 'tower': for (const x of [-1, 1]) for (const z of [-1, 1]) B(x * 42, H / 2, z * 42, 9, H, 9); for (const y of [45, 105]) { B(0, y, 42, 92, 5, 4); B(0, y, -42, 92, 5, 4); B(42, y, 0, 4, 5, 92); B(-42, y, 0, 4, 5, 92); }
      B(0, H - 4, 0, 100, 8, 100, shade(c, 10)); for (const [x, z, sx, sz] of [[0, 48, 100, 4], [0, -48, 100, 4], [48, 0, 4, 100], [-48, 0, 4, 100]]) B(x, H + 18, z, sx, 36, sz, shade(c, -10)); B(0, H + 62, 0, 112, 6, 112, '#4a4a3a');
      for (const x of [-1, 1]) for (const z of [-1, 1]) B(x * 46, H + 40, z * 46, 5, 44, 5); for (let i = 0; i < 9; i++) B(-30 + i * 0, 10 + i * 19, 52, 30, 3, 3, '#8a8a8a'); B(-44, H / 2, 52, 3, H, 3, '#8a8a8a'); B(-16, H / 2, 52, 3, H, 3, '#8a8a8a'); B(30, H + 44, 50, 12, 10, 10, '#f4f6ff', 3); break;
  }
  return o;
}
function shade(hex, a) { const n = parseInt(hex.slice(1), 16); const f = v => clamp(v + a, 0, 255); return '#' + ((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1); }
const UNITBOX = (() => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); return { p: g.attributes.position.array, n: g.attributes.normal.array }; })();
function mergeBoxes(list) { // list: [wx, wy, wz, ang, box]
  const N = UNITBOX.p.length; const pos = new Float32Array(list.length * N), nor = new Float32Array(list.length * N), col = new Float32Array(list.length * N); const cc = new THREE.Color(); let o = 0;
  for (const [wx, wz, wy0, a, b] of list) { const ca = Math.cos(a), sa = Math.sin(a); cc.set(b[6]);
    for (let i = 0; i < N; i += 3) { const lx = UNITBOX.p[i] * b[3] + b[0], ly = UNITBOX.p[i + 1] * b[4] + b[1] + wy0, lz = UNITBOX.p[i + 2] * b[5] + b[2];
      pos[o] = wx + lx * ca - lz * sa; pos[o + 1] = ly; pos[o + 2] = wz + lx * sa + lz * ca;
      const nx = UNITBOX.n[i], nz = UNITBOX.n[i + 2]; nor[o] = nx * ca - nz * sa; nor[o + 1] = UNITBOX.n[i + 1]; nor[o + 2] = nx * sa + nz * ca;
      col[o] = cc.r; col[o + 1] = cc.g; col[o + 2] = cc.b; o += 3; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeBoundingSphere(); return g;
}
const BMAT = { solid: new THREE.MeshLambertMaterial({ vertexColors: true }), glass: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false }), chain: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
function buildPlotMesh(pid) {
  const old = BMESH.groups.get(pid); if (old) { R3.scene.remove(old); old.traverse(o => o.geometry && o.geometry.dispose()); BMESH.groups.delete(pid); }
  const st = BUILD.plots[pid]; if (!st || !st.pieces.length) return; const pl = WORLD.plots[pid];
  const pw = SURV.plotPowered(pid); const L = [[], [], [], []]; for (const q of st.pieces) { const w = pieceWorld(pl, q); const D0 = PIECES[q.t]; const needP = !pw && ((D0.light && D0.k !== 'fire') || D0.k === 'helipad' || D0.k === 'autogate' || D0.k === 'menutable' || D0.k === 'akku'); for (let b of pieceBoxes(q)) { if (needP && b[7] === 3) { b = b.slice(); b[6] = '#3a3a38'; b[7] = 0; } L[b[7]].push([w.x, w.y, q.lv * LVH + (PIECES[q.t].k === 'floor' || PIECES[q.t].k === 'tiles' ? 0.5 : 0), w.a, b]); } }
  const grp = new THREE.Group(); [BMAT.solid, BMAT.glass, BMAT.chain, BMAT.glow].forEach((m, i) => { if (!L[i].length) return; const mesh = new THREE.Mesh(mergeBoxes(L[i]), m); if (i === 0) { mesh.castShadow = true; mesh.receiveShadow = true; } grp.add(mesh); });
  R3.scene.add(grp); BMESH.groups.set(pid, grp);
}
function markerMesh(pl) {
  const g = new THREE.Group(); const post = new THREE.Mesh(new THREE.BoxGeometry(6, 90, 6), new THREE.MeshLambertMaterial({ color: '#6d4c2f' })); post.position.y = 45; g.add(post);
  const board = new THREE.Mesh(new THREE.BoxGeometry(60, 34, 3), new THREE.MeshLambertMaterial({ color: '#e8e4d0' })); board.position.y = 86; g.add(board);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(56, 8, 3.4), new THREE.MeshBasicMaterial({ color: '#3fbf60' })); stripe.position.y = 92; g.add(stripe);
  const ring = new THREE.Mesh(new THREE.RingGeometry(pl.r - 5, pl.r, 160), new THREE.MeshBasicMaterial({ color: '#3fbf60', transparent: true, opacity: 0.45, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; g.add(ring);
  const NP = Math.round(pl.r / 22); for (let i = 0; i < NP; i++) { const a = i / NP * TAU; const p = new THREE.Mesh(new THREE.BoxGeometry(4, 24, 4), stripe.material); p.position.set(Math.cos(a) * pl.r, 12, Math.sin(a) * pl.r); g.add(p); }
  g.position.set(pl.x, 0, pl.y); g.userData = { stripe, ring }; return g;
}
BUILD.frame = () => {
  if (!R3.scene || !WORLD.plots) return;
  FLEET.frame();
  if (!BMESH.markers.length) for (const pl of WORLD.plots) { const m = markerMesh(pl); R3.scene.add(m); BMESH.markers.push(m); }
  for (const pid of BMESH.dirty) buildPlotMesh(pid); BMESH.dirty.clear();
  const world = G.scene === 'world', cx = G.cam.x, cy = G.cam.y;
  WORLD.plots.forEach((pl, i) => { const m = BMESH.markers[i]; const near = world && Math.abs(pl.x - cx) < 3500 && Math.abs(pl.y - cy) < 3500; m.visible = near; if (!near) return; const st = BUILD.plots[pl.id]; const col = !st ? '#3fbf60' : isMine(pl.id) ? '#3f8fff' : '#d84030'; if (m.userData.col !== col) { m.userData.col = col; m.userData.stripe.material.color.set(col); m.userData.ring.material.color.set(col); } });
  for (const [pid, g] of BMESH.groups) { const pl = WORLD.plots[pid]; g.visible = world && Math.abs(pl.x - cx) < 3600 && Math.abs(pl.y - cy) < 3600; }
  // Lampen: die nächsten bekommen echtes Licht (nachts)
  if (!BMESH.lights.length) for (let i = 0; i < 5; i++) { const l = new THREE.PointLight('#ffd9a0', 0, 520, 1.4); R3.scene.add(l); BMESH.lights.push(l); }
  const dk = darkness(); const ls = world && dk > 0.25 ? BUILD.lamps.filter(l => l.k === 'fire' || SURV.plotPowered(l.pid)).map(l => [dist2(l.x, l.y, cx, cy), l]).filter(a => a[0] < 2400 * 2400).sort((a, b) => a[0] - b[0]) : [];
  const t = performance.now() / 1000; BMESH.lights.forEach((L, i) => { const e = ls[i]; if (!e) { L.intensity = 0; return; } const l = e[1]; L.position.set(l.x, l.z, l.y); L.color.set(l.col); L.distance = l.k === 'spot' || l.k === 'streetlamp' ? 900 : 520; L.intensity = (l.k === 'fire' ? 1.1 + Math.sin(t * 13 + i) * 0.15 : l.k === 'spot' ? 1.8 : 1.1) * clamp((dk - 0.25) * 2, 0, 1); });
  // Vorschau im Baumodus
  const pv = world && G.build && !G.build.idle ? BUILD.preview() : null;
  if (!pv || (pv.del && !pv.q)) { if (BMESH.ghost) BMESH.ghost.visible = false; return; }
  const q = pv.q; const key = q.t + ':' + (pv.del ? 'del' : pv.ok ? 'bad' : 'ok');
  if (BMESH.ghostKey !== key) { if (BMESH.ghost) { R3.scene.remove(BMESH.ghost); BMESH.ghost.geometry.dispose(); } BMESH.ghostKey = key;
    BMESH.ghost = new THREE.Mesh(mergeBoxes(pieceBoxes(Object.assign({}, q, { r: 0 })).map(b => [0, 0, 0, 0, b])), new THREE.MeshBasicMaterial({ color: pv.del || pv.ok ? '#ff3a2a' : '#4aff6a', transparent: true, opacity: 0.32, depthWrite: false })); R3.scene.add(BMESH.ghost); }
  const w = pieceWorld(pv.pl, q); BMESH.ghost.visible = true; BMESH.ghost.position.set(w.x, q.lv * LVH + (pv.del ? 1 : 0), w.y); BMESH.ghost.rotation.y = -w.a; if (pv.del) BMESH.ghost.scale.set(1.04, 1.04, 1.04); else BMESH.ghost.scale.set(1, 1, 1);
};
