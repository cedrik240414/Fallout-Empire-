// ===== Figuren, Zombies, Autos, Partikel =====
'use strict';
// ----------------- Menschliche Figur (Draufsicht) -----------------
function drawHuman(g, x, y, a, look, st) {
  if (st.flash > 0.05) { const f = Math.min(0.85, st.flash); const m = c => typeof c === 'string' && c[0] === '#' ? shade(c, f) : c; look = Object.assign({}, look, { skin: m(look.skin), shirt: m(look.shirt), pants: m(look.pants), hair: m(look.hair), vest: look.vest && m(look.vest) }); }
  const sc = st.scale || 1; const ph = st.phase || 0; const mv = st.moving ? 1 : 0;
  g.save(); g.translate(x, y);
  // Schatten
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(3 * sc, 4 * sc, 11 * sc, 9 * sc, 0, 0, TAU); g.fill();
  g.rotate(a); g.scale(sc, sc);
  if (st.crawl) { // Kriecher: nur Oberkörper, zieht sich
    g.fillStyle = look.pants; g.fillRect(-14, -3, 8, 6); g.fillStyle = '#5a1010'; g.fillRect(-16, -3, 3, 6);
  } else {
    const s = Math.sin(ph) * 6 * mv;
    g.fillStyle = '#1b1b1b'; g.beginPath(); g.ellipse(s, -4.5, 4, 2.6, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-s, 4.5, 4, 2.6, 0, 0, TAU); g.fill();
    g.fillStyle = look.pants; g.fillRect(-3 + s * 0.4, -6.5, 4, 4); g.fillRect(-3 - s * 0.4, 2.5, 4, 4);
  }
  if (look.backpack) { g.fillStyle = look.backpack; g.beginPath(); g.roundRect(-12, -7, 7, 14, 3); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-12, -1, 7, 2); }
  // Arme
  const armC = look.shirt, hand = look.skin;
  const sway = Math.sin(ph * 0.5 + 1) * 2;
  const arm = (x1, y1, x2, y2) => { g.strokeStyle = armC; g.lineWidth = 4.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.fillStyle = hand; g.beginPath(); g.arc(x2, y2, 2.4, 0, TAU); g.fill(); };
  if (st.zombie) { arm(0, -8, 14 + sway, -6 + sway * 0.5); arm(0, 8, 13 - sway, 6 - sway * 0.5); }
  else if (st.weapon && ITEMS[st.weapon].w.type === 'gun') {
    const two = ['mp5', 'shotgun', 'g36', 'ak', 'k98'].includes(st.weapon); const kick = st.kick || 0;
    g.save(); g.translate(8 - kick, two ? 2 : 0); ICON.held(g, st.weapon); g.restore();
    if (two) { arm(0, -8, 16 - kick, 1); arm(0, 8, 8 - kick, 3); } else { arm(0, -8, 9 - kick, -1); arm(0, 8, 9 - kick, 1); }
  } else if (st.weapon) {
    const sw = st.swing || 0; const ang = -1.2 + sw * 2.4;
    g.save(); g.translate(2, 6); g.rotate(ang); g.translate(9, 0); ICON.held(g, st.weapon); g.restore();
    arm(0, 8, 2 + Math.cos(ang) * 9, 6 + Math.sin(ang) * 9); arm(0, -8, 5, -4);
  } else { const s = Math.sin(ph) * 5 * mv; arm(0, -8, -s, -10); arm(0, 8, s, 10); }
  // Torso
  const tg = g.createLinearGradient(0, -10, 0, 10); tg.addColorStop(0, shade(look.shirt, 0.25)); tg.addColorStop(0.5, look.shirt); tg.addColorStop(1, shade(look.shirt, -0.4));
  g.fillStyle = tg; g.beginPath(); g.ellipse(0, 0, 6.5, 10, 0, 0, TAU); g.fill();
  if (look.vest) { g.fillStyle = look.vest; g.beginPath(); g.ellipse(0.5, 0, 5.5, 8, 0, 0, TAU); g.fill(); }
  if (look.blood) for (const b of look.blood) { g.fillStyle = 'rgba(110,10,10,0.8)'; g.beginPath(); g.arc(b[0], b[1], b[2], 0, TAU); g.fill(); }
  if (look.glow) { g.fillStyle = 'rgba(140,255,60,0.5)'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); }
  // Kopf
  const hg = g.createRadialGradient(2, -1.5, 0.5, 1, 0, 6); hg.addColorStop(0, shade(look.skin, 0.25)); hg.addColorStop(1, shade(look.skin, -0.3));
  g.fillStyle = hg; g.beginPath(); g.arc(1, 0, 5.4, 0, TAU); g.fill();
  if (look.helmet) { g.fillStyle = '#3d4422'; g.beginPath(); g.arc(0.5, 0, 6.3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(-0.5, -1.5, 3, 0, TAU); g.fill(); }
  else if (look.cap) { g.fillStyle = look.capC || '#1f2f44'; g.beginPath(); g.arc(0, 0, 5.6, 0, TAU); g.fill(); g.fillRect(2, -4, 5, 8); }
  else { g.fillStyle = look.hair; g.beginPath(); g.arc(0, 0, 5.6, Math.PI * 0.55, Math.PI * 1.45); g.fill(); g.beginPath(); g.arc(-0.8, 0, 4.6, 0, TAU); g.fill(); }
  if (st.zombie) { g.fillStyle = look.eye || '#ffeb3b'; g.fillRect(4, -2.5, 1.6, 1.6); g.fillRect(4, 1, 1.6, 1.6); }
  g.restore();
}

// ----------------- Zombies -----------------
const ZTYPES = {
  walker: { n: 'Beißer', hp: 70, spd: [32, 52], dmg: 12, scale: 1, sight: 230 },
  runner: { n: 'Renner', hp: 48, spd: [105, 130], dmg: 9, scale: 0.92, sight: 300 },
  brute: { n: 'Koloss', hp: 300, spd: [36, 44], dmg: 30, scale: 1.45, sight: 220 },
  glow: { n: 'Strahler', hp: 95, spd: [48, 60], dmg: 14, scale: 1.05, sight: 250, rad: 9 },
  crawler: { n: 'Kriecher', hp: 40, spd: [18, 26], dmg: 10, scale: 1, sight: 160 },
  soldier: { n: 'Soldat', hp: 150, spd: [45, 58], dmg: 16, scale: 1.05, sight: 260, armor: 0.35 },
  schreier: { n: 'Schreier', hp: 60, spd: [42, 56], dmg: 8, scale: 0.95, sight: 300, scream: true },
  spucker: { n: 'Spucker', hp: 70, spd: [38, 50], dmg: 8, scale: 1, sight: 320, spit: true },
  blaehling: { n: 'Blähling', hp: 90, spd: [28, 36], dmg: 10, scale: 1.25, sight: 200, boom: true },
  springer: { n: 'Springer', hp: 55, spd: [62, 76], dmg: 12, scale: 0.95, sight: 280, leap: true },
  polizist: { n: 'Polizei-Zombie', hp: 90, spd: [36, 50], dmg: 12, scale: 1, sight: 240, armor: 0.3 },
  feuerwehr: { n: 'Feuerwehr-Zombie', hp: 110, spd: [34, 46], dmg: 13, scale: 1.05, sight: 230, armor: 0.2 },
  bauarbeiter: { n: 'Bauarbeiter-Zombie', hp: 120, spd: [34, 46], dmg: 15, scale: 1.1, sight: 220, armor: 0.25 },
  patient: { n: 'Patient', hp: 45, spd: [85, 105], dmg: 9, scale: 0.95, sight: 280 },
  haeftling: { n: 'Häftling', hp: 140, spd: [92, 118], dmg: 15, scale: 1.05, sight: 360 },
  mutant: { n: 'Mutant', hp: 900, spd: [55, 66], dmg: 38, scale: 1.8, sight: 340, armor: 0.3, boss: true },
  reh: { n: 'Reh', hp: 40, spd: [150, 175], dmg: 0, scale: 1, sight: 150, animal: true, meat: 2, fur: 1 },
  wildschwein: { n: 'Wildschwein', hp: 110, spd: [95, 115], dmg: 14, scale: 1, sight: 110, animal: true, charge: true, meat: 3, fur: 1 },
  hase: { n: 'Hase', hp: 12, spd: [160, 190], dmg: 0, scale: 0.5, sight: 90, animal: true, meat: 1, fur: 0 },
  seuchenhund: { n: 'Seuchenhund', hp: 45, spd: [150, 172], dmg: 10, scale: 1, sight: 360, dog: true },
  wurzel: { n: 'Wurzelgänger', hp: 260, spd: [24, 32], dmg: 18, scale: 1.25, sight: 220, armor: 0.2 },
  enemy: { n: 'Feindsoldat', hp: 120, spd: [70, 85], dmg: 9, scale: 1, sight: 760, armor: 0.25, human: true, range: 640, guns: ['g36', 'ak', 'mp5'] },
  kultist: { n: 'Kultist', hp: 85, spd: [78, 95], dmg: 7, scale: 1, sight: 620, armor: 0.05, human: true, range: 470, acc: 0.55, guns: ['k98', 'shotgun', 'revolver', 'glock', 'doppelflinte'], loot: 'cult' },
  kultfuehrer: { n: 'Hohepriester der Glut', hp: 420, spd: [62, 72], dmg: 12, scale: 1.12, sight: 700, armor: 0.3, human: true, range: 600, acc: 0.8, guns: ['ak'], loot: 'cultboss' },
};
function mkZombie(x, y, type, rng = R) {
  const T = ZTYPES[type];
  const skins = ['#8a9a78', '#9aa088', '#7a8a6a', '#a3a08a', '#6e7a5a', '#8f8a70', '#b0a690'];
  const clothes = ['#3b4b6a', '#6a3030', '#4a4a4a', '#2e4a3a', '#8a7a5a', '#5a3a5a', '#a0a0a0', '#3a3020', '#6a5a2a', '#1e2a3a'];
  const look = { skin: rng.pick(skins), shirt: rng.pick(clothes), pants: rng.pick(['#2a3040', '#3a3a3a', '#4a3a2a', '#1a2030', '#505060']), hair: rng.pick(['#2a1a0a', '#4a3a2a', '#1a1a1a', '#7a7a7a', '#a08050', 'rgba(0,0,0,0)']),
    blood: Array.from({ length: rng.int(1, 4) }, () => [rng.range(-4, 5), rng.range(-8, 8), rng.range(1.5, 4)]) };
  if (type === 'soldier') { look.shirt = '#4b5320'; look.pants = '#4b5320'; look.helmet = true; look.vest = '#3a4020'; }
  if (type === 'enemy') { look.skin = rng.pick(['#e0b896', '#c99a74', '#a8764e', '#f1cfb0']); look.shirt = '#3d3f36'; look.pants = '#2e302a'; look.helmet = true; look.vest = '#1f211c'; look.blood = null; look.hair = '#2a1a0a'; }
  if (type === 'kultist' || type === 'kultfuehrer') { const L = type === 'kultfuehrer'; look.skin = rng.pick(['#e0c8b0', '#d8b898', '#c9a68a']); look.shirt = L ? '#2a0606' : rng.pick(['#4a0e0e', '#5a1a12', '#3a0a0a']); look.pants = L ? '#2a0606' : '#2a1010'; look.vest = L ? '#c9a227' : '#1a0505'; look.cap = true; look.capC = L ? '#c9a227' : '#2a0606'; look.blood = null; look.hair = '#1a1a1a'; look.glow = false; }
  if (ZTYPES[type].animal) { look.fur = type === 'reh' ? rng.pick(['#8a5a32', '#9a6a3c', '#7a4e2a']) : type === 'hase' ? rng.pick(['#8a7a62', '#9a8a70', '#6e6250']) : rng.pick(['#3a2e24', '#4a3a2c', '#2e2620']); look.blood = null; }
  if (type === 'schreier') { look.skin = '#c8c0b0'; look.shirt = rng.pick(['#6a2a2a', '#3a3a3a', '#5a4a6a']); look.hair = '#1a1a1a'; look.scream = true; }
  if (type === 'spucker') { look.skin = '#b8c040'; look.shirt = '#5a5a2a'; look.blood = [[0, 4, 4], [2, -3, 3]]; look.spit = true; }
  if (type === 'blaehling') { look.skin = '#9aa878'; look.shirt = '#6a6048'; look.pants = '#4a4030'; look.hair = 'rgba(0,0,0,0)'; }
  if (type === 'springer') { look.skin = '#8a8a70'; look.shirt = '#2a2a2a'; look.pants = '#1a1a1a'; }
  if (type === 'polizist') { look.shirt = '#1f3e5a'; look.pants = '#1a2a3a'; look.vest = '#1a1a1a'; look.cap = true; look.capC = '#1f3e5a'; }
  if (type === 'feuerwehr') { look.shirt = '#2a2a2a'; look.pants = '#2a2a2a'; look.vest = '#c9a227'; look.cap = true; look.capC = '#b71c1c'; }
  if (type === 'bauarbeiter') { look.shirt = '#5a6a7a'; look.pants = '#3a4a6a'; look.vest = '#e86a10'; look.cap = true; look.capC = '#f2c200'; }
  if (type === 'haeftling') { look.shirt = '#ef6c00'; look.pants = '#e65100'; look.hair = rng.pick(['#1a1a1a', '#3a2a1a', 'rgba(0,0,0,0)']); }
  if (type === 'patient') { look.shirt = '#a8c8d8'; look.pants = '#a8c8d8'; look.hair = rng.pick(['rgba(0,0,0,0)', '#7a7a7a']); }
  if (type === 'mutant') { look.skin = '#7a4a5a'; look.shirt = '#3a1a1a'; look.pants = '#2a1a1a'; look.hair = 'rgba(0,0,0,0)'; look.glow = false; look.blood = [[0, 0, 4], [3, 5, 3], [-3, -4, 4]]; look.mutant = true; }
  if (type === 'seuchenhund') { look.fur = rng.pick(['#4a3a2e', '#5a4a3a', '#3a302a']); look.sick = true; }
  if (type === 'wurzel') { look.skin = '#6a5a3a'; look.shirt = '#3a4a22'; look.pants = '#4a3a22'; look.hair = '#2e4a1e'; look.root = true; look.blood = null; }
  if (type === 'glow') { look.skin = '#a8d080'; look.glow = true; look.eye = '#b6ff3a'; }
  if (type === 'brute') { look.shirt = rng.pick(['#5a4a3a', '#3a3a3a', '#7a2a1a']); }
  return { x, y, a: rng.range(0, TAU), type, T, hp: T.hp, maxhp: T.hp, spd: rng.range(T.spd[0], T.spd[1]), look, gun: T.guns ? rng.pick(T.guns) : null, state: 'idle', tx: x, ty: y, phase: rng.range(0, 10), atk: 0, flash: 0, groan: rng.range(2, 12), wander: 0, kx: 0, ky: 0, stuck: 0, alive: true };
}

// ----------------- Autos -----------------
const CARSPR = new Map();
function carSprite(c) {
  const key = c.seed + (c.wreck ? 'w' : '') + (c.damage | 0);
  if (CARSPR.has(key)) return CARSPR.get(key);
  const pad = 8, W = c.w + pad * 2, H = c.h + pad * 2; const cv = makeCanvas(W, H); const g = cv.getContext('2d'); const r = RNG(c.seed);
  g.translate(W / 2, H / 2); const w = c.w, h = c.h, hw = w / 2, hh = h / 2;
  const col = c.wreck ? '#2a2622' : c.model === 'polizei' ? '#d8dde2' : c.model === 'wolf' ? '#4b5320' : c.color;
  // Räder
  g.fillStyle = '#111'; for (const [x, y] of [[-hw + 8, -hh - 1.5], [hw - 11, -hh - 1.5], [-hw + 8, hh - 3.5], [hw - 11, hh - 3.5]]) g.fillRect(x, y, 8, 5);
  if (c.model === 'lkw') {
    g.fillStyle = '#d0d0c8'; g.fillRect(-hw, -hh, w * 0.74, h); g.fillStyle = 'rgba(0,0,0,0.15)'; for (let x = -hw + 4; x < -hw + w * 0.74; x += 6) g.fillRect(x, -hh, 1, h);
    g.fillStyle = '#7a1a1a'; g.fillRect(hw - w * 0.24, -hh + 1, w * 0.24, h - 2); g.fillStyle = '#223'; g.fillRect(hw - 6, -hh + 3, 4, h - 6);
    if (c.wreck) { g.fillStyle = 'rgba(20,15,10,0.6)'; g.beginPath(); g.arc(r.range(-hw, hw), 0, 14, 0, TAU); g.fill(); }
  } else {
    const bg = g.createLinearGradient(0, -hh, 0, hh); bg.addColorStop(0, shade(col, -0.35)); bg.addColorStop(0.25, shade(col, 0.2)); bg.addColorStop(0.5, col); bg.addColorStop(0.8, shade(col, -0.2)); bg.addColorStop(1, shade(col, -0.5));
    g.fillStyle = bg; g.beginPath(); g.roundRect(-hw, -hh, w, h, [8, 5, 5, 8].map(v => c.model === 'transporter' ? 3 : v)); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.stroke();
    // Spiegel
    g.fillStyle = shade(col, -0.3); g.fillRect(hw * 0.25, -hh - 2.5, 3, 3); g.fillRect(hw * 0.25, hh - 0.5, 3, 3);
    const glassG = (x0, x1) => { const gg = g.createLinearGradient(x0, -hh, x1, hh); gg.addColorStop(0, '#2a3a4a'); gg.addColorStop(0.5, '#4a6278'); gg.addColorStop(1, '#1a2430'); return gg; };
    const van = c.model === 'transporter';
    const fw = van ? hw - 6 : hw * 0.42, roofF = van ? hw - 10 : hw * 0.15, roofB = van ? -hw + 4 : -hw * 0.55, rw = -hw * 0.75;
    if (!c.wreck) {
      g.fillStyle = glassG(roofF, fw); g.beginPath(); g.moveTo(fw, -hh + 3); g.lineTo(roofF, -hh + 2.5); g.lineTo(roofF, hh - 2.5); g.lineTo(fw, hh - 3); g.fill(); // Frontscheibe
      if (!van) { g.fillStyle = glassG(rw, roofB); g.beginPath(); g.moveTo(rw, -hh + 4); g.lineTo(roofB, -hh + 3); g.lineTo(roofB, hh - 3); g.lineTo(rw, hh - 4); g.fill(); }
      g.fillStyle = '#2a3846'; g.fillRect(roofB, -hh + 0.8, roofF - roofB, 2); g.fillRect(roofB, hh - 2.8, roofF - roofB, 2); // Seitenscheiben
      const rg = g.createLinearGradient(0, -hh, 0, hh); rg.addColorStop(0, shade(col, 0.05)); rg.addColorStop(0.4, shade(col, 0.3)); rg.addColorStop(1, shade(col, -0.25)); g.fillStyle = rg; g.beginPath(); g.roundRect(roofB, -hh + 3, roofF - roofB, h - 6, 3); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(roofB + 3, -hh + 5); g.lineTo(roofF - 3, -hh + 5); g.stroke();
      if (c.glass) { g.strokeStyle = 'rgba(220,230,240,0.7)'; g.lineWidth = 0.6; const gx = (fw + roofF) / 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx + r.range(-5, 5), r.range(-hh, hh)); g.stroke(); } }
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(fw + 2, -hh + 4); g.quadraticCurveTo(hw - 2, -hh * 0.3, hw - 2, 0); g.quadraticCurveTo(hw - 2, hh * 0.3, fw + 2, hh - 4); g.stroke();
    } else { g.fillStyle = '#121010'; g.fillRect(roofB, -hh + 3, fw - roofB, h - 6); g.fillStyle = 'rgba(120,60,20,0.5)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(r.range(-hw, hw), r.range(-hh, hh), r.range(2, 6), 0, TAU); g.fill(); } }
    // Lichter
    g.fillStyle = c.wreck ? '#333' : '#f0ecd0'; g.fillRect(hw - 2.5, -hh + 2, 2.5, 4); g.fillRect(hw - 2.5, hh - 6, 2.5, 4);
    g.fillStyle = c.wreck ? '#311' : '#b01818'; g.fillRect(-hw, -hh + 2, 2, 4); g.fillRect(-hw, hh - 6, 2, 4);
    if (c.model === 'polizei') { g.fillStyle = '#1f6b3a'; g.fillRect(-hw + 4, -hh, w - 8, 2.5); g.fillRect(-hw + 4, hh - 2.5, w - 8, 2.5); g.fillStyle = '#1565c0'; g.fillRect(-2, -hh + 4, 4, h - 8); g.fillStyle = '#90caf9'; g.fillRect(-1.5, -hh + 5, 3, 4); g.fillRect(-1.5, hh - 9, 3, 4); }
    if (c.model === 'wolf') { g.fillStyle = '#3a4018'; g.fillRect(-hw + 2, -hh + 2, w * 0.45, h - 4); g.fillStyle = '#222'; g.fillRect(-hw - 2, -4, 3, 8); }
    // Rost & Dreck
    for (let i = 0; i < c.rust * 14; i++) { g.fillStyle = r() < 0.6 ? 'rgba(120,60,20,0.55)' : 'rgba(60,45,30,0.4)'; g.beginPath(); g.ellipse(r.range(-hw + 2, hw - 2), r.range(-hh + 1, hh - 1), r.range(1, 4), r.range(1, 3), r.range(0, 3), 0, TAU); g.fill(); }
    if (c.doorsOpen && !c.wreck) { g.fillStyle = shade(col, -0.2); g.save(); g.translate(hw * 0.1, -hh); g.rotate(-0.7); g.fillRect(-12, -2, 12, 2.5); g.restore(); }
  }
  CARSPR.set(key, cv); return cv;
}
function drawCar(g, c, night) {
  const spr = carSprite(c);
  g.save(); g.translate(c.x, c.y);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.save(); g.translate(4, 5); g.rotate(c.a); g.beginPath(); g.roundRect(-c.w / 2, -c.h / 2, c.w, c.h, 6); g.fill(); g.restore();
  g.rotate(c.a); g.drawImage(spr, -spr.width / 2, -spr.height / 2);
  if (c.lights && c.fuel > 0) { g.fillStyle = 'rgba(255,250,200,0.9)'; g.fillRect(c.w / 2 - 2, -c.h / 2 + 2, 3, 4); g.fillRect(c.w / 2 - 2, c.h / 2 - 6, 3, 4); }
  if (c.brake) { g.fillStyle = '#ff2020'; g.fillRect(-c.w / 2 - 1, -c.h / 2 + 2, 2, 4); g.fillRect(-c.w / 2 - 1, c.h / 2 - 6, 2, 4); }
  g.restore();
}
