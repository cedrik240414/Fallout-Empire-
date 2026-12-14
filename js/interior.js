// ===== Innenräume: Generierung & Rendering =====
'use strict';
const T = 32; // Kachelgröße innen
const INTERIORS = new Map(); // id -> Innenraum (bleibt erhalten, damit Geplündertes geplündert bleibt)

// Möbel: solid = blockiert, loot = Beutetabelle
const FURN = {
  bed: { w: 2, h: 3, loot: null, solid: true }, nightstand: { w: 1, h: 1, loot: 'night', n: 'Nachttisch' },
  wardrobe: { w: 2, h: 1, loot: 'wardrobe', n: 'Kleiderschrank' }, sofa: { w: 3, h: 1, solid: true }, table: { w: 2, h: 2, solid: true },
  tv: { w: 2, h: 1, solid: true }, kitchen: { w: 1, h: 1, loot: 'kitchen', n: 'Küchenschrank' }, stove: { w: 1, h: 1, solid: true }, sink: { w: 1, h: 1, solid: true },
  fridge: { w: 1, h: 1, loot: 'fridge', n: 'Kühlschrank' }, toilet: { w: 1, h: 1, solid: true }, bathcab: { w: 1, h: 1, loot: 'bath', n: 'Spiegelschrank' }, tub: { w: 2, h: 1, solid: true },
  desk: { w: 2, h: 1, loot: 'desk', n: 'Schreibtisch' }, shelf: { w: 3, h: 1, loot: 'shelf_food', n: 'Regal' }, cooler: { w: 2, h: 1, loot: 'shelf_drink', n: 'Kühlregal' },
  register: { w: 2, h: 1, loot: 'register', n: 'Kasse' }, locker: { w: 1, h: 1, loot: 'locker_police', n: 'Spind' }, gunsafe: { w: 1, h: 1, loot: 'gunsafe', n: 'Waffenschrank' },
  crate: { w: 1, h: 1, loot: 'tools', n: 'Kiste' }, pew: { w: 4, h: 1, solid: true }, altar: { w: 3, h: 1, loot: 'church', n: 'Altar' }, plant: { w: 1, h: 1, solid: true },
  hbed: { w: 1, h: 2, loot: 'hospital', n: 'Krankenbett' }, medcab: { w: 1, h: 1, loot: 'hospital', n: 'Medikamentenschrank' }, armory: { w: 2, h: 1, loot: 'military', n: 'Munitionskiste' },
  workbench: { w: 2, h: 1, loot: 'garage', n: 'Werkbank' }, carlift: { w: 2, h: 3, solid: false }, counter: { w: 3, h: 1, loot: 'fastfood', n: 'Theke' }, oven: { w: 2, h: 1, loot: 'bakery', n: 'Backstube' },
  trader: { w: 2, h: 1, solid: true }, terminal: { w: 2, h: 1, solid: true, n: 'Terminal' }, radio: { w: 2, h: 1, solid: true, n: 'Funkgerät' }, cot: { w: 1, h: 2, solid: true, n: 'Feldbett' }, stash: { w: 1, h: 1, loot: null, n: 'Vorratskiste' }, dossier: { w: 1, h: 1, solid: true, n: 'Geheimakte' }, train: { w: 20, h: 2, solid: true, n: 'U-Bahn' }, turbine: { w: 4, h: 3, solid: true }, switch: { w: 3, h: 1, solid: true, n: 'Leitstand' }, koffer: { w: 2, h: 1, loot: 'luggage', n: 'Koffer' }, planef: { w: 14, h: 8, solid: true }, pallet: { w: 2, h: 2, loot: 'tools', n: 'Palette' },
};

function genInterior(b) {
  if (INTERIORS.has(b.id)) return INTERIORS.get(b.id);
  const rng = RNG(b.seed + 7); const kind = b.kind === 'ebunker' ? 'military' : b.kind;
  let W, H;
  const big = { gbunker: [22, 17], supermarket: [26, 18], hardware: [28, 20], hospital: [24, 18], arena: [24, 16], industrial: [22, 16], police: [20, 14], fire: [20, 14], military: [18, 14], church: [14, 22], apartment: [20, 14], electronics: [20, 14], pool: [22, 16], museum: [18, 14], office: [20, 14], school: [22, 16], garage: [16, 12], station: [16, 10], zoo: [16, 12], farm: [16, 12], huette: [12, 9], versteck: [12, 9], labor: [22, 15], eclipse: [30, 22], ...W2.SIZES };
  [W, H] = b.isz || big[kind] || (kind === 'house' ? [rng.int(12, 16), rng.int(10, 12)] : kind === 'bunker' ? [16, 12] : [14, 10]);
  const I = { b, W, H, grid: [], furn: [], zombies: [], items: [], decals: [], doorX: Math.floor(W / 2), floor: 'wood', light: kind === 'bunker' ? 1 : 0.2, rooms: [] };
  for (let y = 0; y < H; y++) { I.grid.push([]); for (let x = 0; x < W; x++) I.grid[y].push(x === 0 || y === 0 || x === W - 1 || y === H - 1 ? 1 : 0); }
  I.grid[H - 1][I.doorX] = 2; // Ausgang unten
  const place = (type, x, y, rot = 0, table) => { const f = FURN[type]; const w = rot ? f.h : f.w, h = rot ? f.w : f.h; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { if (yy <= 0 || xx <= 0 || yy >= H - 1 || xx >= W - 1 || I.grid[yy][xx] !== 0) return null; } if (Math.abs(x + w / 2 - I.doorX - 0.5) < 1.5 && y + h >= H - 3) return null; for (const o of I.furn) if (x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y) return null; const lt = table !== undefined ? table : f.loot; const o = { type, x, y, w, h, rot, loot: lt ? rollLoot(lt, rng, rng.int(0, 3) + (rng() < 0.4 ? 1 : 0)) : null, table: lt, searched: false, solid: f.solid !== false, n: f.n || type }; I.furn.push(o); return o; };
  const wallH = (y, x0, x1, door) => { for (let x = x0; x <= x1; x++) if (x !== door && x !== door + 1) I.grid[y][x] = 1; };
  const wallV = (x, y0, y1, door) => { for (let y = y0; y <= y1; y++) if (y !== door && y !== door + 1) I.grid[y][x] = 1; };
  const along = (type, rx0, ry0, rx1, ry1, n, table) => { for (let i = 0; i < n * 6 && n > 0; i++) { const f = FURN[type]; const side = rng.int(0, 3); let x, y, rot = 0; if (side === 0) { x = rng.int(rx0, rx1 - f.w); y = ry0; } else if (side === 1) { x = rng.int(rx0, rx1 - f.w); y = ry1 - f.h; } else if (side === 2) { rot = 1; x = rx0; y = rng.int(ry0, ry1 - f.w); } else { rot = 1; x = rx1 - f.h; y = rng.int(ry0, ry1 - f.w); } if (place(type, x, y, rot, table)) n--; } };

  if (kind === 'house' || kind === 'apartment') {
    I.floor = rng.pick(['wood', 'wood', 'laminate']);
    // Räume: Teilung horizontal/vertikal
    const mx = rng.int(Math.floor(W * 0.4), Math.floor(W * 0.6)), my = rng.int(Math.floor(H * 0.4), Math.floor(H * 0.55));
    wallH(my, 1, W - 2, rng.int(2, mx - 3)); wallV(mx, 1, my - 1, rng.int(2, my - 3)); wallV(mx + (rng() < 0.5 ? 2 : -2), my + 1, H - 2, rng.int(my + 2, H - 4));
    if (I.doorX === mx || I.doorX === mx + 2 || I.doorX === mx - 2) I.grid[H - 2][I.doorX] = 0;
    const rooms = [[1, 1, mx, my], [mx + 1, 1, W - 1, my], [1, my + 1, W / 2 | 0, H - 1], [(W / 2 | 0) + 1, my + 1, W - 1, H - 1]];
    const types = rng() < 0.5 ? ['bed', 'kitchen', 'living', 'bath'] : ['kitchen', 'bed', 'bath', 'living']; I.rooms = rooms.map((r, i) => ({ r, t: types[i] }));
    rooms.forEach((r, i) => {
      const t = types[i]; const [x0, y0, x1, y1] = r;
      if (t === 'bed') { I.floorRooms = I.floorRooms || []; I.floorRooms.push({ r, f: 'carpet' }); place('bed', x0 + 1, y0, 0) || place('bed', x1 - 3, y0, 0); along('nightstand', x0, y0, x1, y1, 1); along('wardrobe', x0, y0, x1, y1, 1); along('desk', x0, y0, x1, y1, rng() < 0.4 ? 1 : 0); }
      if (t === 'kitchen') { I.floorRooms = I.floorRooms || []; I.floorRooms.push({ r, f: 'tile' }); for (let x = x0; x < x1 - 1; x++) { const ty = x === x0 + 1 ? 'stove' : x === x0 + 2 ? 'sink' : 'kitchen'; place(ty, x, y0); } place('fridge', x1 - 1, y0) || along('fridge', x0, y0, x1, y1, 1); place('table', ((x0 + x1) / 2 | 0) - 1, ((y0 + y1) / 2 | 0)); }
      if (t === 'living') { place('sofa', x0 + 1, y1 - 2) || along('sofa', x0, y0, x1, y1, 1); place('tv', x0 + 1, y0) || along('tv', x0, y0, x1, y1, 1); along('plant', x0, y0, x1, y1, 1); along('wardrobe', x0, y0, x1, y1, 1, 'desk'); }
      if (t === 'bath') { I.floorRooms = I.floorRooms || []; I.floorRooms.push({ r, f: 'tile2' }); along('toilet', x0, y0, x1, y1, 1); along('bathcab', x0, y0, x1, y1, 1); along('tub', x0, y0, x1, y1, 1); }
    });
    if (kind === 'apartment') { along('wardrobe', 1, 1, W - 1, H - 1, 1, 'night'); along('kitchen', 1, 1, W - 1, H - 1, 2); }
  } else if (['supermarket', 'drugstore', 'kiosk', 'electronics', 'shop', 'hardware', 'gunshop', 'pharmacy'].includes(kind)) {
    I.floor = 'shop';
    const back = H - 4 > 8 ? 4 : 3; wallH(back, 1, W - 2, rng.int(2, W - 4)); // Lagerraum hinten
    const table = { supermarket: 'shelf_food', drugstore: 'shelf_drug', kiosk: 'shelf_food', electronics: 'electronics', shop: 'kitchen', hardware: 'tools', gunshop: 'gunsafe', pharmacy: 'pharmacy' }[kind];
    for (let x = 1; x < W - 3; x += 3) place(kind === 'supermarket' ? 'cooler' : 'shelf', x, back + 1, 0, kind === 'supermarket' ? 'shelf_drink' : table);
    for (let x = 3; x < W - 4; x += 5) for (let y = back + 3; y < H - 4; y += 3) { place('shelf', x, y, 0, table); }
    place('register', 2, H - 3) || place('register', W - 4, H - 3); if (W > 18) place('register', W - 5, H - 3);
    for (let i = 0; i < 4; i++) place(kind === 'hardware' ? 'pallet' : 'crate', rng.int(1, W - 3), rng.int(1, back - 1), 0, kind === 'gunshop' ? 'gunsafe' : kind === 'hardware' ? 'tools' : table);
    if (kind === 'gunshop') { place('gunsafe', 1, back + 1); place('gunsafe', W - 2, back + 1); }
  } else if (kind === 'police' || kind === 'military') {
    I.floor = 'tile';
    wallV(W / 2 | 0, 1, H - 2, rng.int(3, H - 5)); for (let y = 1; y < H - 2; y += 2) { place(kind === 'police' ? 'locker' : 'armory', 1, y); }
    for (let x = (W / 2 | 0) + 2; x < W - 2; x += 2) place(kind === 'police' ? 'gunsafe' : 'armory', x, 1, 0, kind === 'police' ? 'locker_police' : 'military');
    place('desk', (W / 2 | 0) + 2, 5) ; place('desk', (W / 2 | 0) + 5, 5); if (kind === 'military') { place('cot', W - 3, 6); place('cot', W - 5, 6); }
  } else if (kind === 'hospital') {
    I.floor = 'tile2'; for (let x = 2; x < W - 2; x += 3) { place('hbed', x, 2); place('hbed', x, H - 6); } for (let y = 5; y < H - 5; y += 2) { place('medcab', 1, y); place('medcab', W - 2, y); }
  } else if (kind === 'church') {
    I.floor = 'stone'; for (let y = 6; y < H - 3; y += 2) { place('pew', 2, y); place('pew', W - 6, y); } place('altar', (W / 2 | 0) - 1, 2);
  } else if (kind === 'fire' || kind === 'garage' || kind === 'industrial') {
    I.floor = 'concrete'; place('carlift', 3, 3); place('carlift', 8, 3);
    for (let x = 1; x < W - 2; x += 3) place('workbench', x, 1, 0, kind === 'fire' ? 'fire' : 'garage');
    for (let i = 0; i < 6; i++) place(kind === 'industrial' ? 'pallet' : 'crate', rng.int(2, W - 4), rng.int(4, H - 4), 0, kind === 'fire' ? 'fire' : 'garage');
  } else if (kind === 'fastfood' || kind === 'bakery') {
    I.floor = 'tile'; wallH(4, 1, W - 2, 2); place(kind === 'bakery' ? 'oven' : 'counter', 2, 5); place(kind === 'bakery' ? 'oven' : 'counter', 6, 5); place('fridge', 1, 1); place('fridge', 2, 1, 0, 'fridge'); place('kitchen', 4, 1, 0, kind === 'bakery' ? 'bakery' : 'fastfood'); for (let x = 2; x < W - 2; x += 4) place('table', x, 7);
  } else if (kind === 'bunker') {
    I.floor = 'concrete'; I.safe = true; place('trader', 6, 2); place('cot', 1, 2); place('cot', 1, 6); place('stash', W - 2, 1); place('crate', W - 2, 3, 0, null); place('terminal', 9, 6); place('radio', 11, 2);
  } else if (kind === 'gbunker' || kind === 'mys') {
    SEC.interior(I, rng, place, along, wallV, wallH);
  } else if (W2.has(kind)) {
    W2.interior(I, kind, rng, place, along, wallV, wallH);
  } else if (kind === 'huette' || kind === 'versteck' || kind === 'labor' || kind === 'eclipse') {
    WILD.interior(I, kind, rng, place, along, wallV, wallH);
  } else if (kind === 'school' || kind === 'office' || kind === 'museum' || kind === 'station' || kind === 'bank') {
    I.floor = kind === 'museum' ? 'wood' : 'tile'; for (let x = 2; x < W - 3; x += 4) for (let y = 2; y < H - 3; y += 3) place('desk', x, y, 0, kind === 'school' ? 'school' : 'desk'); along('wardrobe', 1, 1, W - 1, H - 1, 2, kind === 'bank' ? 'night' : 'desk');
  } else { // Hallen: Arena, Bad, Zoo, Hof
    I.floor = kind === 'pool' ? 'tile2' : 'concrete'; for (let i = 0; i < 8; i++) place(rng.pick(['crate', 'pallet', 'desk']), rng.int(1, W - 3), rng.int(1, H - 4), 0, kind === 'farm' ? 'farm' : kind === 'arena' ? 'kitchen' : 'desk');
    if (kind === 'farm') { place('fridge', 1, 1); place('gunsafe', W - 2, 1, 0, 'farm'); }
  }
  // Zombies & Bodenfunde
  if (kind !== 'bunker') {
    const nz = rng.int(0, kind === 'house' ? 2 : kind === 'apartment' ? 3 : 5) + (['supermarket', 'hospital', 'police', 'military'].includes(kind) ? 2 : 0);
    for (let i = 0; i < nz; i++) { for (let k = 0; k < 20; k++) { const x = rng.int(1, W - 2), y = rng.int(1, H - 5); if (I.grid[y][x] === 0 && !I.furn.some(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h)) { const zt = kind === 'military' ? 'soldier' : kind === 'hospital' && rng() < 0.55 ? 'patient' : kind === 'police' && rng() < 0.6 ? 'polizist' : kind === 'fire' && rng() < 0.6 ? 'feuerwehr' : (kind === 'industrial' || kind === 'hardware') && rng() < 0.4 ? 'bauarbeiter' : rng() < 0.08 ? 'brute' : rng() < 0.12 ? 'crawler' : rng() < 0.06 ? 'blaehling' : rng() < 0.05 ? 'schreier' : 'walker'; const z = mkZombie(x * T + T / 2, y * T + T / 2, zt, rng); I.zombies.push(z); break; } } }
    if (rng() < 0.35) { for (let k = 0; k < 20; k++) { const x = rng.int(1, W - 2), y = rng.int(1, H - 3); if (I.grid[y][x] === 0) { I.items.push({ x: x * T + 16, y: y * T + 16, a: rng.range(0, TAU), item: rollLoot('ground', rng, 1)[0] }); break; } } }
    for (let i = 0; i < rng.int(1, 6); i++) I.decals.push({ x: rng.range(T, (W - 1) * T), y: rng.range(T, (H - 1) * T), r: rng.range(6, 22), t: rng() < 0.5 ? 'blood' : 'dirt', s: rng.int(1, 1e6) });
  }
  // Fenster (Licht von außen)
  I.windows = []; for (let x = 2; x < W - 2; x += rng.int(3, 5)) { if (I.grid[0][x] === 1) I.windows.push([x, 0]); if (I.grid[H - 1][x] === 1 && x !== I.doorX) I.windows.push([x, H - 1]); }
  for (let y = 2; y < H - 2; y += rng.int(3, 5)) { I.windows.push([0, y]); I.windows.push([W - 1, y]); }
  if (kind === 'gbunker' || (kind === 'mys' && !b.win)) { I.windows = []; I.nosw = 1; }
  if (b.kind === 'ebunker') { // Feindbunker: bessere Beute, alles verschlossen, mehr Soldaten
    for (const f of I.furn) if (f.loot) { f.loot.push(...rollLoot('ebunker', rng, rng.int(1, 2))); f.locked = f.type === 'armory' || f.type === 'gunsafe' || rng() < 0.5; }
    for (let i = 0; i < 4; i++) { for (let k = 0; k < 20; k++) { const x = rng.int(1, W - 2), y = rng.int(1, H - 5); if (I.grid[y][x] === 0 && !I.furn.some(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h)) { I.zombies.push(mkZombie(x * T + T / 2, y * T + T / 2, rng() < 0.25 ? 'brute' : 'soldier', rng)); break; } } }
  }
  if (typeof SURV !== 'undefined') SURV.biomeLoot(I);
  INTERIORS.set(b.id, I); I.cv = null; return I;
}

function interiorSolid(I, x, y, r) { // Kreis gegen Wände/Möbel -> Push
  let px = 0, py = 0;
  const tx0 = Math.floor((x - r) / T), tx1 = Math.floor((x + r) / T), ty0 = Math.floor((y - r) / T), ty1 = Math.floor((y + r) / T);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const v = (ty < 0 || tx < 0 || ty >= I.H || tx >= I.W) ? 1 : I.grid[ty][tx]; if (v === 0) continue; if (v === 2) continue;
    const p = circleOBB(x + px, y + py, r, { x: tx * T + T / 2, y: ty * T + T / 2, w: T, h: T, a: 0 }); if (p) { px += p[0]; py += p[1]; }
  }
  for (const f of I.furn) { if (!f.solid) continue; const p = circleOBB(x + px, y + py, r, { x: (f.x + f.w / 2) * T, y: (f.y + f.h / 2) * T, w: f.w * T - 4, h: f.h * T - 4, a: 0 }); if (p) { px += p[0]; py += p[1]; } }
  if (typeof DET !== 'undefined') return DET.solid(I, x, y, r, px, py);
  return [px, py];
}

function renderInteriorBase(I) {
  const cv = makeCanvas(I.W * T, I.H * T); const g = cv.getContext('2d'); const rng = RNG(I.b.seed + 99);
  const floorTile = (f, x, y, w, h) => {
    if (f === 'wood' || f === 'laminate') { const base = f === 'wood' ? '#6b4a2c' : '#9a7a54'; for (let yy = y; yy < y + h; yy += 8) { for (let xx = x - rng.int(0, 40); xx < x + w; xx += 44) { g.fillStyle = shade(base, rng.range(-0.15, 0.12)); g.fillRect(Math.max(x, xx), yy, Math.min(44, x + w - xx), 8); } g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, yy, w, 1); } }
    else if (f === 'tile' || f === 'tile2' || f === 'shop') { const c1 = f === 'tile' ? '#b8b4aa' : f === 'shop' ? '#c9c6bd' : '#a8c4c8', c2 = shade(c1, -0.1); const s = f === 'shop' ? 32 : 16; for (let yy = y; yy < y + h; yy += s) for (let xx = x; xx < x + w; xx += s) { g.fillStyle = ((xx + yy) / s) % 2 ? c1 : c2; g.fillRect(xx, yy, s, s); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.strokeRect(xx, yy, s, s); } }
    else if (f === 'carpet') { g.fillStyle = rng.pick(['#5a3a3a', '#3a4a5a', '#5a5a3a', '#4a3a5a']); g.fillRect(x, y, w, h); for (let i = 0; i < w * h / 30; i++) { g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x + rng() * w, y + rng() * h, 2, 2); } }
    else if (f === 'grass') { g.fillStyle = '#3f6a32'; g.fillRect(x, y, w, h); for (let i = 0; i < w * h / 12; i++) { g.fillStyle = shade('#4a7a3a', rng.range(-0.2, 0.15)); g.fillRect(x + rng() * w, y + rng() * h, 3, 3); } }
    else if (f === 'moist') { g.fillStyle = '#b8a66a'; g.fillRect(x, y, w, h); for (let i = 0; i < w * h / 14; i++) { g.fillStyle = rng() < 0.5 ? 'rgba(90,70,20,0.08)' : 'rgba(255,240,180,0.06)'; g.fillRect(x + rng() * w, y + rng() * h, 2, 2); } for (let i = 0; i < w * h / 9000; i++) { g.fillStyle = 'rgba(80,60,20,0.18)'; g.beginPath(); g.ellipse(x + rng() * w, y + rng() * h, rng.range(10, 40), rng.range(6, 24), rng() * 3, 0, 7); g.fill(); } }
    else if (f === 'stone') { for (let yy = y; yy < y + h; yy += 24) for (let xx = x + ((yy / 24) % 2) * 12; xx < x + w; xx += 24) { g.fillStyle = shade('#8a8478', rng.range(-0.15, 0.1)); g.fillRect(xx, yy, 23, 23); } }
    else { g.fillStyle = '#7f7d76'; g.fillRect(x, y, w, h); for (let i = 0; i < w * h / 20; i++) { g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; g.fillRect(x + rng() * w, y + rng() * h, 2, 2); } }
  };
  floorTile(I.floor, 0, 0, I.W * T, I.H * T);
  if (I.floorRooms) for (const fr of I.floorRooms) { const [x0, y0, x1, y1] = fr.r; floorTile(fr.f, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T); }
  for (const d of I.decals) { const r = RNG(d.s); g.fillStyle = d.t === 'blood' ? 'rgba(90,8,8,0.7)' : 'rgba(40,30,20,0.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(d.x + r.range(-d.r, d.r) * 0.6, d.y + r.range(-d.r, d.r) * 0.6, d.r * r.range(0.3, 0.7), d.r * r.range(0.2, 0.5), r.range(0, 3), 0, TAU); g.fill(); } }
  // Wände
  for (let y = 0; y < I.H; y++) for (let x = 0; x < I.W; x++) {
    const v = I.grid[y][x]; if (v === 1) { g.fillStyle = '#2a2622'; g.fillRect(x * T, y * T, T, T); const gr = g.createLinearGradient(x * T, y * T, x * T, y * T + T); gr.addColorStop(0, '#5a544c'); gr.addColorStop(1, '#3a352f'); g.fillStyle = gr; g.fillRect(x * T + 2, y * T + 2, T - 4, T - 4); g.fillStyle = 'rgba(0,0,0,0.35)'; if (y < I.H - 1 && I.grid[y + 1][x] === 0) g.fillRect(x * T, y * T + T, T, 8); }
    if (v === 2) { g.fillStyle = '#3a2412'; g.fillRect(x * T, y * T, T, T); g.fillStyle = '#8a6a3a'; g.fillRect(x * T + 4, y * T + 6, T - 8, T - 6); g.fillStyle = '#e8d080'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('AUSGANG', x * T + 16, y * T + 22); }
  }
  for (const [x, y] of I.windows) { g.fillStyle = '#8ab0c8'; if (y === 0 || y === I.H - 1) g.fillRect(x * T + 4, y * T + 12, T - 8, 8); else g.fillRect(x * T + 12, y * T + 4, 8, T - 8); }
  for (const f of I.furn) drawFurniture(g, f, rng);
  return cv;
}
function drawFurniture(g, f, rng) {
  const x = f.x * T, y = f.y * T, w = f.w * T, h = f.h * T;
  const box = (c, pad = 2, rad = 3) => { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, shade(c, 0.2)); gr.addColorStop(1, shade(c, -0.3)); g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(x + pad + 3, y + pad + 4, w - pad * 2, h - pad * 2, rad); g.fill(); g.fillStyle = gr; g.beginPath(); g.roundRect(x + pad, y + pad, w - pad * 2, h - pad * 2, rad); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1; g.stroke(); };
  const products = (cols) => { for (let yy = y + 5; yy < y + h - 5; yy += 7) for (let xx = x + 5; xx < x + w - 6; xx += 5) { if (rng() < (f.searched ? 0.75 : 0.2)) continue; g.fillStyle = rng.pick(cols); g.fillRect(xx, yy, 4, 5); } };
  switch (f.type) {
    case 'bed': box('#5a4030'); g.fillStyle = '#e8e4d8'; g.fillRect(x + 5, y + 5, w - 10, 18); g.fillStyle = rng.pick(['#3a5a8a', '#8a3a3a', '#5a7a4a', '#7a6a9a']); g.fillRect(x + 4, y + 26, w - 8, h - 30); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 4, y + 26, w - 8, 4); break;
    case 'nightstand': box('#6b4a2c'); g.fillStyle = '#e8d8a0'; g.beginPath(); g.arc(x + 16, y + 16, 6, 0, TAU); g.fill(); break;
    case 'wardrobe': box('#5a3a22'); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.moveTo(x + w / 2, y + 3); g.lineTo(x + w / 2, y + h - 3); g.stroke(); break;
    case 'sofa': box('#4a5a6a', 2, 8); g.fillStyle = shade('#4a5a6a', -0.2); g.fillRect(x + 4, y + 3, w - 8, 9); for (let i = 1; i < 3; i++) g.fillRect(x + i * w / 3, y + 12, 1, h - 16); break;
    case 'terminal': box('#4a3a26'); g.fillStyle = '#1a1a1a'; g.fillRect(x + w * 0.3, y + 4, w * 0.4, 10); g.fillStyle = '#3aff7a'; g.fillRect(x + w * 0.32, y + 5, w * 0.36, 7); g.fillStyle = '#2a2a2a'; g.fillRect(x + w * 0.28, y + 16, w * 0.44, 8); break;
    case 'table': box('#7a5a3a'); g.fillStyle = '#ddd'; g.beginPath(); g.arc(x + w * 0.3, y + h * 0.4, 5, 0, TAU); g.fill(); g.fillStyle = '#5a3a2a'; for (const [cx, cy] of [[x - 4, y + h / 2], [x + w + 4, y + h / 2]]) { g.fillRect(cx - 5, cy - 6, 10, 12); } break;
    case 'tv': g.fillStyle = '#5a3a22'; g.fillRect(x + 2, y + 6, w - 4, h - 10); g.fillStyle = '#111'; g.fillRect(x + 8, y + 2, w - 16, 6); break;
    case 'kitchen': box('#d8d4c8'); g.fillStyle = '#8a8478'; g.fillRect(x + 2, y + h - 8, w - 4, 2); break;
    case 'stove': box('#e0e0e0'); g.fillStyle = '#222'; for (const [a, b] of [[8, 8], [22, 8], [8, 22], [22, 22]]) { g.beginPath(); g.arc(x + a, y + b, 5, 0, TAU); g.fill(); } break;
    case 'sink': box('#d8d4c8'); g.fillStyle = '#9ab'; g.beginPath(); g.roundRect(x + 6, y + 6, w - 12, h - 12, 4); g.fill(); break;
    case 'fridge': box('#e8e8ea'); g.fillStyle = '#999'; g.fillRect(x + w - 8, y + 6, 2, 10); break;
    case 'toilet': g.fillStyle = '#f0f0f0'; g.beginPath(); g.ellipse(x + 16, y + 18, 8, 10, 0, 0, TAU); g.fill(); g.fillRect(x + 8, y + 2, 16, 7); break;
    case 'bathcab': box('#cfd8dc'); g.fillStyle = '#9ec'; g.fillRect(x + 6, y + 6, w - 12, h - 14); break;
    case 'tub': box('#f0f0f0', 2, 10); g.fillStyle = '#b0c8d0'; g.beginPath(); g.roundRect(x + 6, y + 6, w - 12, h - 12, 8); g.fill(); break;
    case 'desk': box('#6b5a44'); g.fillStyle = '#ddd'; g.fillRect(x + 8, y + 6, 12, 9); g.fillStyle = '#222'; g.fillRect(x + w - 22, y + 5, 14, 10); break;
    case 'shelf': box('#8a8a8a', 1, 1); products(['#c62828', '#1565c0', '#f9a825', '#2e7d32', '#6a1b9a', '#ef6c00', '#eee']); break;
    case 'cooler': box('#cfd8dc', 1, 1); g.fillStyle = 'rgba(120,180,220,0.35)'; g.fillRect(x + 2, y + 2, w - 4, h - 4); products(['#e53935', '#1e88e5', '#43a047', '#fdd835']); break;
    case 'register': box('#555'); g.fillStyle = '#222'; g.fillRect(x + 8, y + 6, 14, 12); g.fillStyle = '#4a4'; g.fillRect(x + 10, y + 8, 10, 4); g.fillStyle = '#333'; g.fillRect(x + 28, y + 12, w - 32, 4); break;
    case 'locker': box('#4a5a6a', 1, 1); g.fillStyle = '#222'; for (let i = 0; i < 3; i++) g.fillRect(x + 6, y + 6 + i * 4, 20, 1.5); break;
    case 'gunsafe': box('#2a2a2a', 1, 2); g.fillStyle = '#888'; g.beginPath(); g.arc(x + 16, y + 16, 5, 0, TAU); g.fill(); break;
    case 'crate': box('#8a6a3a', 3, 1); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + w - 3, y + h - 3); g.moveTo(x + w - 3, y + 3); g.lineTo(x + 3, y + h - 3); g.stroke(); break;
    case 'pallet': box('#a08050', 2, 1); g.fillStyle = '#6a6a6a'; g.fillRect(x + 8, y + 8, w - 16, h - 16); break;
    case 'pew': box('#5a3a22', 6, 2); break;
    case 'altar': box('#e8e0d0'); g.fillStyle = '#c9a227'; g.fillRect(x + w / 2 - 1, y + 6, 2, 14); g.fillRect(x + w / 2 - 5, y + 10, 10, 2); break;
    case 'plant': g.fillStyle = '#6a4a2a'; g.beginPath(); g.arc(x + 16, y + 16, 8, 0, TAU); g.fill(); g.fillStyle = '#3a6a2a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + 16 + Math.cos(i) * 7, y + 16 + Math.sin(i) * 7, 6, 0, TAU); g.fill(); } break;
    case 'hbed': box('#dfe6ea'); g.fillStyle = '#fff'; g.fillRect(x + 6, y + 4, w - 12, 12); g.fillStyle = '#9ab'; g.fillRect(x + 4, y + 20, w - 8, h - 24); break;
    case 'medcab': box('#fafafa'); g.fillStyle = '#c62828'; g.fillRect(x + 13, y + 8, 6, 16); g.fillRect(x + 8, y + 13, 16, 6); break;
    case 'armory': box('#4b5320', 2, 1); g.fillStyle = '#e8d8a0'; g.font = '8px sans-serif'; g.fillText('MUN', x + 8, y + 20); break;
    case 'workbench': box('#6a5a4a'); g.fillStyle = '#999'; g.fillRect(x + 6, y + 6, 10, 4); g.fillRect(x + 22, y + 8, 18, 3); break;
    case 'carlift': g.strokeStyle = '#e8c21a'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, w - 8, h - 8); break;
    case 'counter': box('#8a6a4a'); g.fillStyle = '#ccc'; g.fillRect(x + 6, y + 6, 20, 10); break;
    case 'oven': box('#9a9a9a'); g.fillStyle = '#222'; g.fillRect(x + 6, y + 8, w - 12, h - 14); g.fillStyle = 'rgba(255,120,30,0.3)'; g.fillRect(x + 8, y + 10, w - 16, h - 18); break;
    case 'radio': box('#4b5320'); g.fillStyle = '#e8c21a'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('FUNK', x + w / 2, y + 20); break;
    case 'trader': box('#6a5a3a'); g.fillStyle = '#c9a227'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('HANDEL', x + w / 2, y + 20); break;
    case 'cot': box('#4b5320', 3, 2); g.fillStyle = '#ddd'; g.fillRect(x + 6, y + 6, w - 12, 10); break;
    case 'stash': box('#3a5a3a', 2, 2); g.fillStyle = '#e8c21a'; g.fillRect(x + 6, y + 14, w - 12, 3); break;
  }
}
