'use strict';
// ===== Fahrzeuge: Reifen- und Motorverschleiß, Boote, Wohnmobil, Anhänger =====
const VEH = { boats: [] };

// ---------- Verschleiß ----------
VEH.k = (c) => {
  if (c.heli || c.boat) return { acc: 1, spd: 1, grip: 1 };
  const t = c.tire ?? 100, e = c.eng ?? 100; const tow = G.trailer && G.trailer.car === c;
  return { acc: (c.stallT > 0 ? 0 : e < 35 ? 0.45 + e / 64 : 1) * (tow ? 0.85 : 1), spd: (e < 35 ? 0.6 + e / 88 : 1) * (c.flat ? 0.55 : 1) * (tow ? 0.85 : 1), grip: c.flat ? 0.5 : t < 30 ? 0.75 + t / 120 : 1 };
};
VEH.canRun = (c) => c.heli || c.boat || (c.eng ?? 100) > 0;
VEH.wear = (c, moved, dt, thr, fwd, maxF) => {
  if (c.heli || c.boat) return; if (c.tire === undefined) c.tire = 100; if (c.eng === undefined) c.eng = 100; if (c.stallT > 0) c.stallT -= dt;
  const tt = c.own ? tune().tires : 0, mt = c.own ? tune().motor : 0;
  c.tire = Math.max(0, c.tire - moved * 0.00042 * (1 - 0.15 * tt) * (c.model === 'lkw' ? 0.7 : 1));
  c.eng = Math.max(0, c.eng - moved * 0.00028 * (1 + 0.1 * mt) - (thr > 0 && fwd > maxF * 0.85 ? dt * 0.05 : 0));
  if (P.car === c) {
    if (!c.flat && c.tire < 25 && R() < dt * 0.03 * (1 + (25 - c.tire) / 10)) { c.flat = true; AUDIO.S.crash(); G.cam.shake = 3; msg('💥 Reifen geplatzt! Du brauchst einen Ersatzreifen (Kofferraum-Menü) oder die Werkstatt.', 'warn'); }
    if (c.eng > 0 && c.eng < 20 && R() < dt * 0.05) { c.stallT = 1.6; msg('Der Motor stottert … Motor warten lassen (Werkzeugkasten + Motoröl).', 'warn'); AUDIO.S.empty(); }
    if (c.eng <= 0 && !c.engMsg) { c.engMsg = true; msg('🔧 Motorschaden durch Verschleiß! Wartung nötig: Werkzeugkasten + Motoröl oder Werkstatt.', 'warn'); }
  }
};
VEH.hit = (c, imp) => { if (c.heli || c.boat) return; c.tire = Math.max(0, (c.tire ?? 100) - imp / 160); };
VEH.state = (c) => { const t = Math.round(c.tire ?? 100), e = Math.round(c.eng ?? 100); return `Reifen ${c.flat ? 'PLATT' : t + ' %'} · Motor ${e} %`; };
VEH.fixTire = (c) => { if (!c.flat && (c.tire ?? 100) > 98) { msg('Die Reifen sind noch gut.'); return; } if (!invCount('reifen')) { msg('Du brauchst einen Ersatzreifen (Werkstätten, Tankstellen, Autowracks).', 'warn'); return; } invTake('reifen', 1); c.tire = 100; c.flat = false; AUDIO.S.reload(); msg('Reifen gewechselt.', 'good'); VEH.store(c); };
VEH.service = (c) => { if ((c.eng ?? 100) > 98) { msg('Der Motor läuft rund.'); return; } if (!invCount('werkzeug') || !invCount('motoroel')) { msg('Für die Motorwartung brauchst du einen Werkzeugkasten und Motoröl.', 'warn'); return; } invTake('motoroel', 1); c.eng = 100; c.engMsg = false; c.stallT = 0; AUDIO.S.reload(); msg('Motor gewartet – läuft wieder wie neu.', 'good'); VEH.store(c); };
VEH.store = (c) => { const r = FLEET.recOf(c); if (r) { r.tire = Math.round(c.tire ?? 100); r.eng = Math.round(c.eng ?? 100); r.flat = c.flat ? 1 : 0; } };
VEH.fromRec = (c, r) => { c.tire = r.tire ?? 100; c.eng = r.eng ?? 100; c.flat = !!r.flat; c.engMsg = false; };

// ---------- Boote ----------
VEH.initBoats = () => {
  for (const b of VEH.boats) { const i = WORLD.cars.indexOf(b); if (i >= 0) WORLD.cars.splice(i, 1); } VEH.boats = [];
  const rng = RNG(90210); const cols = ['#eceff1', '#1565c0', '#c62828', '#2e7d32', '#f9a825'];
  for (const w of GEO.water) { const bb = polyBBox(w.p); const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2; let placed = 0;
    for (let k = 0; k < 300 && placed < 2; k++) { const v = rng.pick(w.p); const t = rng.range(0.02, 0.25); const x = v[0] + (cx - v[0]) * t, y = v[1] + (cy - v[1]) * t;
      if (!inWater(x, y) || !inYellow(x, y)) continue; const e = polyEdgeDist(x, y, w.p); if (e < 45 || e > 140) continue; if (VEH.boats.some(b => dist(b.x, b.y, x, y) < 1500)) continue;
      const c = mkCar(x, y, rng.range(0, TAU), 'boot', rng, { color: rng.pick(cols), fuel: rng.int(6, 20) }); Object.assign(c, { wreck: false, hp: 100, rust: 0, glass: false, doorsOpen: false, boat: true, xCar: true, maxFuel: 40, searched: false, loot: rollLoot('camp', rng, rng.int(1, 3)), tAcc: 0.8, tSpd: 0.75, tGrip: 0.8, tArm: 1 });
      WORLD.cars.push(c); VEH.boats.push(c); placed++; } }
};
VEH.shoreSpot = (c) => { for (let r = c.h / 2 + 14; r < 260; r += 16) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (inYellow(x, y) && !inWater(x, y) && !WORLD.bhash.query(x - 40, y - 40, x + 40, y + 40).some(b => pointInOBB(x, y, b, 8))) return [x, y]; } return null; };

// ---------- Anhänger ----------
const TRAILER_MAX = 30, TRAILER_P = 1200;
VEH.tr = () => G.trailer && G.trailer.has ? G.trailer : null;
VEH.buyTrailer = () => { if (VEH.tr()) { msg('Du hast schon einen Anhänger.'); return; } if (P.caps < TRAILER_P) { msg('Nicht genug D-Mark.', 'warn'); return; } P.caps -= TRAILER_P;
  const c = WORLD.ownCar; const b = WORLD.bunker; const x = c ? c.x - Math.cos(c.a) * 190 : b.door.x, y = c ? c.y - Math.sin(c.a) * 190 : b.door.y;
  G.trailer = { has: true, x, y, a: c ? c.a : 0, car: null }; G.trailerInv = G.trailerInv || []; AUDIO.S.buy(); msg(`★ Anhänger gekauft! Er steht hinter deinem Auto am Bunker. Im Auto: [E] → „Anhänger ankoppeln“. ${TRAILER_MAX} Plätze Stauraum.`, 'good'); save(true); FLEET.renderCars && G.panel === 'cars' && FLEET.renderCars(); };
VEH.canTow = (c) => c && c.own && !c.heli && !c.boat && c.model !== 'motorrad';
VEH.hitch = (c) => [c.x - Math.cos(c.a) * (c.w / 2 + 6), c.y - Math.sin(c.a) * (c.w / 2 + 6)];
VEH.nearTrailer = (c) => { const T = VEH.tr(); if (!T || !c) return false; const [hx, hy] = VEH.hitch(c); return dist(hx, hy, T.x + Math.cos(T.a) * 70, T.y + Math.sin(T.a) * 70) < 170; };
VEH.toggleTow = () => { const T = VEH.tr(); const c = G.menuCar; if (!T || !c) return; if (T.car) { T.car = null; msg('Anhänger abgekoppelt.'); } else if (VEH.canTow(c) && VEH.nearTrailer(c)) { T.car = c; msg('Anhänger angekoppelt – dein Auto ist etwas langsamer.', 'good'); } else msg('Fahr rückwärts näher an den Anhänger heran.', 'warn'); AUDIO.S.reload(); UI.close(); };
VEH.openTrailer = () => { UI.openLoot(G.trailerInv || (G.trailerInv = []), 'Anhänger', true, TRAILER_MAX); };
VEH.updTrailer = () => {
  const T = VEH.tr(); if (!T) return; const c = T.car; if (c && !WORLD.cars.includes(c)) T.car = null; if (!T.car) return;
  const [hx, hy] = VEH.hitch(c); const L = 72; if (dist(T.x, T.y, hx, hy) > 300) T.a = c.a; else T.a = Math.atan2(hy - T.y, hx - T.x);
  T.x = hx - Math.cos(T.a) * L; T.y = hy - Math.sin(T.a) * L;
};
VEH.nearBoat = () => { if (P.car || G.scene !== 'world') return null; let best = null, bd = 230; for (const b of VEH.boats) { const d = dist(P.x, P.y, b.x, b.y); if (d < bd) { bd = d; best = b; } } return best; };
VEH.interact = () => { if (P.car || G.scene !== 'world') return null; const T = VEH.tr(); if (T && dist2(T.x, T.y, P.x, P.y) < 90 * 90) return { t: 'trailer', label: `[E] Anhänger: Stauraum (${(G.trailerInv || []).length}/${TRAILER_MAX})` }; const b = VEH.nearBoat(); if (b && !nearestCar(40)) return { t: 'car', c: b, label: `[F/E] Ins Motorboot steigen (${b.fuel.toFixed(0)} L)` }; return null; };

// ---------- Wohnmobil ----------
VEH.camper = (c) => c && c.model === 'wohnmobil';

// ---------- Speichern ----------
VEH.update = (dt) => { VEH.updTrailer(dt); };
VEH.save = () => ({ boats: VEH.boats.map(b => [b.x | 0, b.y | 0, +b.a.toFixed(3), +b.fuel.toFixed(1), b.hp | 0]), tr: VEH.tr() ? [G.trailer.x | 0, G.trailer.y | 0, +G.trailer.a.toFixed(3)] : null,
  tinv: (G.trailerInv || []).filter(Boolean).map(it => ({ id: it.id, q: it.q, ammo: it.ammo, fuel: it.fuel, tr: it.tr, lg: it.lg })) });
VEH.load = (d) => { VEH.initBoats(); G.trailer = null; G.trailerInv = []; if (!d) return;
  (d.boats || []).forEach((s, i) => { const b = VEH.boats[i]; if (b && s) [b.x, b.y, b.a, b.fuel, b.hp] = s; });
  if (d.tr) G.trailer = { has: true, x: d.tr[0], y: d.tr[1], a: d.tr[2], car: null };
  G.trailerInv = (d.tinv || []).filter(o => o && ITEMS[o.id]).map(o => Object.assign({ id: o.id, q: o.q || 1 }, o.ammo !== undefined ? { ammo: o.ammo } : {}, o.fuel !== undefined ? { fuel: o.fuel } : {}, XTR.ex(o))); };
VEH.reset = () => { VEH.initBoats(); G.trailer = null; G.trailerInv = []; };
