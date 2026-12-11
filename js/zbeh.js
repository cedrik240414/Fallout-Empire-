'use strict';
// Zombie-Verhalten: Rudel ziehen über Straßen, Fressende an Leichen, Schlafende, Hämmernde an Türen
// und Spezialfähigkeiten (Schreier, Spucker, Blähling, Springer, Mutant)
const ZB = { spits: [] };
ZB.pickType = (x, y, night) => {
  const bi = SURV.biome(x, y).k; const r = R();
  const T = [['walker', 40], ['runner', 11], ['crawler', 7], ['brute', 5], ['glow', 6], ['soldier', bi === 'mil' ? 14 : 3], ['schreier', 5], ['spucker', 4], ['blaehling', 4], ['springer', night ? 6 : 3],
    ['polizist', bi === 'city' || bi === 'town' ? 5 : 2], ['feuerwehr', 2], ['bauarbeiter', bi === 'ind' ? 8 : 2], ['patient', bi === 'city' ? 3 : 1]];
  let sum = 0; for (const t of T) sum += t[1]; let k = r * sum; for (const t of T) { k -= t[1]; if (k <= 0) return t[0]; } return 'walker';
};
// Verhalten für frisch gespawnte Zombies (tagsüber eher Schlafen/Fressen, nachts eher Rudel auf Wanderschaft)
ZB.assign = (z, night) => {
  if (z.T.human || z.T.animal || z.T.boss) return; const r = R();
  if (night) z.beh = r < 0.45 ? 'pack' : r < 0.6 ? 'feed' : r < 0.75 ? 'bang' : 'wander';
  else z.beh = r < 0.3 ? 'sleep' : r < 0.5 ? 'feed' : r < 0.65 ? 'bang' : r < 0.85 ? 'pack' : 'wander';
  if (z.beh === 'sleep' && z.type === 'crawler') z.beh = 'wander';
};
ZB.packOf = (x, y) => ({ x, y, a: R.range(0, TAU), tx: x, ty: y, t: 0 });
// Ziel für ein Rudel: bevorzugt Straßen in 500–900 Entfernung
function packTarget(p) { let best = null, bd = 1e9; for (let i = 0; i < 6; i++) { const a = p.a + R.range(-1.2, 1.2), d = R.range(500, 900); const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (!inYellow(x, y) || inWater(x, y)) continue; const rd = roadDist(x, y, 300)[0]; if (rd < bd) { bd = rd; best = [x, y, a]; } } if (best) { p.tx = best[0]; p.ty = best[1]; p.a = best[2]; } else p.a += Math.PI; }
// gibt [tx, ty, spdMul] oder null zurück (dann normales Herumstreifen)
ZB.steer = (z, dt) => {
  const b = z.beh; if (!b || z.state === 'chase' || z.state === 'investigate') return null;
  if (b === 'sleep') { z.state = 'idle'; return [z.x, z.y, 0]; }
  if (b === 'pack') {
    let p = z.pack; if (!p) p = z.pack = ZB.packOf(z.x, z.y);
    if (p.lead === undefined || !p.lead || !p.lead.alive) p.lead = z;
    if (p.lead === z) { p.x = z.x; p.y = z.y; p.t -= dt; if (p.t <= 0 || dist2(z.x, z.y, p.tx, p.ty) < 60 * 60) { p.t = R.range(25, 45); packTarget(p); } return [p.tx, p.ty, 0.42]; }
    const o = z.slot ?? (z.slot = R.range(0, TAU)); const L = p.lead; return [L.x + Math.cos(o) * 45 - Math.cos(L.a) * 30, L.y + Math.sin(o) * 45 - Math.sin(L.a) * 30, dist(z.x, z.y, L.x, L.y) > 120 ? 0.6 : 0.42];
  }
  if (b === 'feed') {
    if (!z.food || z.food.rot <= 0) { z.food = null; let best = null, bd = 500 * 500; for (const c of WORLD.chash.query(z.x - 500, z.y - 500, z.x + 500, z.y + 500)) { const d = dist2(c.x, c.y, z.x, z.y); if (d < bd) { bd = d; best = c; } } if (!best) { z.beh = 'wander'; return null; } z.food = best; z.fa = R.range(0, TAU); }
    const tx = z.food.x + Math.cos(z.fa) * 18, ty = z.food.y + Math.sin(z.fa) * 18; if (dist2(z.x, z.y, tx, ty) < 10 * 10) { z.feeding = true; z.a = Math.atan2(z.food.y - z.y, z.food.x - z.x); return [z.x, z.y, 0]; } z.feeding = false; return [tx, ty, 0.4];
  }
  if (b === 'bang') {
    if (!z.door) { let best = null, bd = 600 * 600; for (const bb of WORLD.bhash.query(z.x - 600, z.y - 600, z.x + 600, z.y + 600)) { if (!bb.door || bb.kind === 'bunker') continue; const d = dist2(bb.door.x, bb.door.y, z.x, z.y); if (d < bd) { bd = d; best = bb; } } if (!best) { z.beh = 'wander'; return null; } z.door = best; }
    const d = z.door.door; const tx = d.x + d.nx * 22, ty = d.y + d.ny * 22; if (dist2(z.x, z.y, tx, ty) < 14 * 14) { z.banging = true; z.a = Math.atan2(-d.ny, -d.nx); z.bangT = (z.bangT || R.range(1, 3)) - dt; if (z.bangT <= 0) { z.bangT = R.range(1.2, 2.6); if (dist2(z.x, z.y, P.x, P.y) < 700 * 700) AUDIO.S.hit(); } return [z.x, z.y, 0]; } z.banging = false; return [tx, ty, 0.4];
  }
  return null;
};
ZB.sightMul = (z) => z.beh === 'sleep' ? 0.25 : z.feeding ? 0.55 : z.banging ? 0.7 : 1;
ZB.wake = (z) => { if (z.beh) { z.beh = null; z.feeding = z.banging = false; if (z.pack && z.pack.lead === z) z.pack.lead = null; } };

// ---------- Spezialfähigkeiten ----------
ZB.special = (z, dt, d, px, py, list, interior) => {
  const T = z.T; z.scrT = (z.scrT || 0) - dt; z.spitT = (z.spitT || R.range(1, 2.5)) - dt; z.leapT = (z.leapT || 0) - dt; if (z.screamA > 0) z.screamA -= dt;
  if (z.state !== 'chase') return null;
  if (T.scream && z.scrT <= 0 && d < 650) { z.scrT = 14; z.screamA = 1.3; AUDIO.S.groan(panOf(z.x, z.y), 1); G.cam.shake = Math.max(G.cam.shake, 2); let n = 0;
    for (const o of list) { if (!o.alive || o === z || o.T.human || o.T.animal) continue; if (dist2(o.x, o.y, z.x, z.y) < 1000 * 1000) { o.state = 'chase'; ZB.wake(o); n++; } }
    hintOnce('scream', `Ein Schreier hat ${n} Zombies alarmiert! Schalte Schreier zuerst aus.`); }
  if (T.spit) { // Abstand halten und Säure spucken
    if (z.spitT <= 0 && d < 320 && d > 50 && (interior || losClear(z.x, z.y, px, py))) { z.spitT = R.range(2.2, 3.2); const a = Math.atan2(py - z.y, px - z.x); ZB.spits.push({ x: z.x + Math.cos(a) * 14, y: z.y + Math.sin(a) * 14, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, life: 1.3, interior: !!interior }); AUDIO.S.splat(); }
    if (d < 170) { const a = Math.atan2(z.y - py, z.x - px); return [z.x + Math.cos(a) * 60, z.y + Math.sin(a) * 60, 0.9]; } if (d < 260) return [z.x, z.y, 0];
  }
  if (T.leap && z.leapT <= 0 && d < 230 && d > 60) { z.leapT = R.range(3.5, 5); z.lunge = 0.5; z.leaping = 0.5; AUDIO.S.groan(panOf(z.x, z.y), 0.6); }
  if (z.leaping > 0) z.leaping -= dt;
  if (T.boom && d < 26) ZB.burst(z, list);
  return null;
};
// Blähling platzt: giftige Wolke, verletzt Spieler und Zombies in der Nähe
ZB.burst = (z, list) => {
  if (z.burst) return; z.burst = true; z.alive = false; z.deadT = 0;
  bloodBurst(z.x, z.y, 1, 0, '#8ab030', 18); bloodBurst(z.x, z.y, -1, 0, '#8ab030', 18); addDecal(z.x, z.y, 'pool', '#4a6a10', 30); AUDIO.S.splat(); AUDIO.S.crash();
  for (let i = 0; i < 16; i++) { const a = R.range(0, TAU), s = R.range(30, 140); G.parts.push({ t: 'smoke', x: z.x, y: z.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: R.range(0.8, 1.6), r: R.range(8, 16) }); }
  const dp = dist(z.x, z.y, P.x, P.y); if (dp < 100 && !P.car) { const arm = P.armor ? ITEMS[P.armor.id].armor : 0; P.hp -= 30 * (1 - dp / 100) * (1 - arm * 0.5); P.rad = Math.min(100, P.rad + 8); AUDIO.S.hurt(); G.hurtT = 0.4; msg('Ein Blähling ist geplatzt – giftiges Gas!', 'warn'); }
  for (const o of list) { if (!o.alive || o === z) continue; const d = dist(o.x, o.y, z.x, z.y); if (d < 100) hitZombie(o, 55 * (1 - d / 100), (o.x - z.x) / (d || 1), (o.y - z.y) / (d || 1), 150, list); }
};
ZB.update = (dt) => {
  for (let i = ZB.spits.length - 1; i >= 0; i--) { const s = ZB.spits[i]; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if ((G.scene === 'interior') !== s.interior) { ZB.spits.splice(i, 1); continue; }
    G.parts.push({ t: 'blood', x: s.x, y: s.y, vx: R.range(-20, 20), vy: R.range(-20, 20), life: 0.25, col: '#b8e040', r: 3.5 });
    if (!P.car && dist2(s.x, s.y, P.x, P.y) < 18 * 18) { const arm = P.armor ? ITEMS[P.armor.id].armor : 0; P.hp -= 10 * (1 - arm * 0.6); P.rad = Math.min(100, P.rad + 3); AUDIO.S.hurt(); G.hurtT = 0.3; hintOnce('spit', 'Säure! Spucker greifen aus der Ferne an.'); s.life = 0; }
    if (s.life <= 0) { addDecal(s.x, s.y, 'pool', '#6a8a20', 6); ZB.spits.splice(i, 1); } }
};
// Mutant: seltener Boss, nachts oder bei Events
ZB.mutantDrop = (z) => { if (z.maxhp >= 3000) { P.caps += 1500; msg('★★ Patient 0 ist besiegt! +1500 D-Mark. Lies jetzt den ECLIPSE-Hauptrechner.', 'good'); } P.caps += 300; G.stats.mutants = (G.stats.mutants || 0) + 1; msg('★ Mutant erlegt! +300 D-Mark – er hat etwas fallen lassen.', 'good');
  for (const it of rollLoot('ebunker', R, 3)) { const e = { x: z.x + R.range(-30, 30), y: z.y + R.range(-30, 30), a: R.range(0, TAU), item: it }; if (G.scene === 'interior') G.I.items.push(e); else { WORLD.items.push(e); WORLD.ihash.insert(e, e.x, e.y, e.x, e.y); } } };
ZB.spawnMutant = (x, y) => { const z = mkZombie(x, y, 'mutant'); z.state = 'wander'; G.zombies.push(z); return z; };
