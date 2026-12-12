// ===== Etappe 7: Geheimbunker (versteckte Eingänge, Zugangskarten, Sicherheitssysteme, seltene Ausrüstung)
// und 10 neue Welt-Events (Geheimtransport, Flugzeugabsturz, Nuklearalarm, Notruf, Zombie-Ausbruch, Geisterstadt,
// Händlerfest, Wintereinbruch, Bunkeröffnung, Mega-Konvoi) =====
'use strict';
const SEC = { list: [], fx: [], walk: [], sirT: 0, dogT: 0, mods: [] };
SEC.mod = (m) => { SEC.mods.push(m); return m; };
const modAll = (f, ...a) => { for (const m of SEC.mods) if (m[f]) m[f](...a); };
const modAny = (f, ...a) => { for (const m of SEC.mods) { const r = m[f] && m[f](...a); if (r) return r; } return null; };
const modCat = (f, ...a) => { const out = []; for (const m of SEC.mods) if (m[f]) out.push(...m[f](...a)); return out; };
const QM = {}; // zusätzliche 3D-Modelle für questMesh (Name[:Zahl])
const secS = () => G.sec || (G.sec = SEC.fresh());
SEC.fresh = () => ({ found: {}, known: {}, acc: {}, off: {}, tur: {}, vault: {}, open: {}, nvc: 0, sniff: {} });
const ssc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GB_ID = 800000;
const CARDN = ['', 'Grün', 'Gelb', 'Rot'];
const GB_NAMES = ['Bunker „Maulwurf“', 'Anlage „Kellerassel“', 'Objekt „Schwarzspecht“', 'Anlage „Eisvogel“', 'Projekt „Nachtfalke“', 'Kommandostand „Uhu“'];
const GB_ENT = ['busch', 'schuppen', 'gully', 'fels', 'garage', 'trafo'];
const GB_HINT = { busch: 'Das Gebüsch wächst seltsam gleichmäßig', schuppen: 'Der Gartenschuppen hat einen auffällig neuen Boden', gully: 'Unter dem Kanaldeckel brummt etwas', fels: 'Zwischen den Felsen zieht kalte Luft heraus', garage: 'Die Betongarage hat ein Hochsicherheitsschloss', trafo: 'Das Trafohäuschen summt – obwohl es nirgends Strom gibt' };
const GB_LV = [1, 1, 2, 2, 3, 3];
const GB_RARE = ['', 'nachtsicht', 'tarnanzug', 'ekg7'];

// ---------- Weltgenerierung (eigener Zufall) ----------
SEC.gen = (seed) => {
  const rng = RNG((seed ^ 0x6b1ac) >>> 0); SEC.list = [];
  const freeAt = (x, y, r) => inYellow(x, y) && !inWater(x, y) && !nearWater(x, y, 50) && safeAt(x, y) < 0 && !WORLD.plots.some(o => dist(x, y, o.x, o.y) < o.r + 300)
    && !WORLD.bhash.query(x - r - 40, y - r - 40, x + r + 40, y + r + 40).some(b => pointInOBB(x, y, b, r));
  const bk = WORLD.bunker; const houses = WORLD.buildings.filter(b => b.kind === 'house' && b.door && inYellow(b.x, b.y));
  for (let i = 0; i < 6; i++) {
    const ent = GB_ENT[i]; let pos = null;
    for (let k = 0; k < 3000 && !pos; k++) {
      let x, y;
      if (ent === 'schuppen') { const h = rng.pick(houses); if (!h) break; const s = Math.max(h.w, h.h) / 2 + 70; x = h.x - h.door.nx * s + rng.range(-30, 30); y = h.y - h.door.ny * s + rng.range(-30, 30); }
      else if (ent === 'gully') { const sg = rng.pick(WORLD.segs); if (!sg || sg.t === 3) continue; const k2 = rng(); const dx = sg.bx - sg.ax, dy = sg.by - sg.ay, l = Math.hypot(dx, dy) || 1; const side = rng() < 0.5 ? 1 : -1; x = sg.ax + dx * k2 - dy / l * side * (sg.w / 2 + 14); y = sg.ay + dy * k2 + dx / l * side * (sg.w / 2 + 14); }
      else { x = rng.range(0, GEO.W); y = rng.range(0, GEO.H); }
      const d = dist(x, y, bk.x, bk.y); if (d < 2500 || d > 16000) continue;
      if ((ent === 'busch' || ent === 'fels') && !inForest(x, y)) continue;
      if ((ent === 'garage' || ent === 'trafo') && (inForest(x, y) || roadDist(x, y, 200)[0] < 40 || roadDist(x, y, 200)[0] > 160)) continue;
      if (ent !== 'gully' && !freeAt(x, y, 36)) continue; if (ent === 'gully' && (!inYellow(x, y) || safeAt(x, y) >= 0 || inWater(x, y))) continue;
      if (SEC.list.some(o => dist(o.x, o.y, x, y) < 3000)) continue;
      pos = [x, y];
    }
    if (!pos) continue;
    const a = rng.range(0, TAU);
    SEC.list.push({ gi: i, id: GB_ID + i, kind: 'gbunker', ent, lv: GB_LV[i], name: GB_NAMES[i], x: pos[0], y: pos[1], a, w: 40, h: 40, seed: rng.int(1, 1e9), door: { x: pos[0], y: pos[1], nx: Math.cos(a), ny: Math.sin(a) } });
  }
  modAll('gen', seed);
};
SEC.bld = (id) => SEC.list.find(b => b.id === id) || modAny('bld', id) || null;

// ---------- Innenraum eines Geheimbunkers ----------
SEC.interior = (I, rng, place, along, wallV, wallH) => {
  if (I.b.kind === 'mys') return I.b.build(I, rng, place, along, wallV, wallH);
  const { W, H } = I; const lv = I.b.lv; I.floor = 'concrete'; I.light = 0.3;
  wallH(11, 1, W - 2, 10); wallV(7, 1, 10, 6); wallV(15, 1, 10, 3); I.grid[3][15] = 1; I.grid[4][15] = 1;
  place('crate', 1, 12, 0, 'tools'); place('crate', W - 2, 15, 0, 'military'); place('cot', 19, 12);
  place('cot', 9, 1); place('cot', 11, 1); place('locker', 13, 1, 0, 'military'); place('armory', 12, 9, 0, 'military');
  place('desk', 1, 4, 0, 'desk'); place('gunsafe', 6, 1, 0, 'military'); place('cot', 1, 8);
  place('armory', 17, 1, 0, 'gb' + lv); place('gunsafe', 20, 1, 0, 'gb' + lv); place('crate', 20, 9, 0, 'gb' + lv); place('crate', 16, 9, 0, 'gb' + lv);
  const it = (id, x, y, q) => { const o = mkItem(id, q || 1); if (ITEMS[id].w && ITEMS[id].w.type === 'gun') o.ammo = ITEMS[id].w.mag; I.items.push({ x: x * T, y: y * T, a: 0, item: o }); };
  if (lv < 3) it('karte' + (lv + 1), 18.5, 5); it(GB_RARE[lv], 18.5, 7); if (lv === 3) it('762n', 17.5, 7.6, 60); if (lv >= 2) it('nanomed', 19.5, 5.5);
  const code = String(rng.int(1000, 9999));
  const sec = I.sec = { code, alarm: false, seen: 0, t: 0, fire: 0,
    lasers: [{ x0: 10 * T, y0: 11.5 * T, x1: 12 * T, y1: 11.5 * T, hi: false }, { x0: 8 * T, y0: 8.5 * T, x1: 15 * T, y1: 8.5 * T, hi: true }].concat(lv >= 2 ? [{ x0: 7.5 * T, y0: 6 * T, x1: 7.5 * T, y1: 8 * T, hi: false }] : []),
    turrets: [{ x: 8.6 * T, y: 1.7 * T, a: 0 }, { x: 14.4 * T, y: 1.7 * T, a: 0 }].concat(lv >= 2 ? [{ x: 20.4 * T, y: 15.2 * T, a: 0 }] : []).concat(lv >= 3 ? [{ x: 5.5 * T, y: 9.5 * T, a: 0 }] : []),
    cams: [{ x: 11.5 * T, y: 1.3 * T, b: Math.PI / 2, a: Math.PI / 2 }].concat(lv >= 2 ? [{ x: 2 * T, y: 12.3 * T, b: 0.2, a: 0.2 }] : []),
    fuse: { x: 1.25 * T, y: 14.5 * T }, term: { x: 3.5 * T, y: 1.6 * T }, note: { x: 2 * T, y: 4.5 * T }, pad: { x: 14.7 * T, y: 5.5 * T }, vault: { x: 15.5 * T, y: 4 * T } };
  const types = lv === 1 ? ['soldier', 'soldier', 'walker'] : lv === 2 ? ['soldier', 'soldier', 'soldier', 'runner'] : ['soldier', 'soldier', 'soldier', 'brute', 'soldier'];
  const spots = [[10, 5], [12, 6], [3, 7], [17, 13], [13, 13], [4, 2]]; types.forEach((t, j) => { const s = spots[j % spots.length]; I.zombies.push(mkZombie((s[0] + 0.5) * T, (s[1] + 0.5) * T, t, rng)); });
  if (lv === 3) { const z = mkZombie(18 * T, 4 * T, 'mutant', rng); z.hp = z.maxhp = 900; I.zombies.push(z); }
};
const inGB = () => G.scene === 'interior' && G.I && G.I.b && G.I.b.kind === 'gbunker';
function gbSync(I) { const S = secS(), i = I.b.gi; if (S.vault[i] && I.grid[3][15] === 1) { I.grid[3][15] = 0; I.grid[4][15] = 0; I.rev = (I.rev || 0) + 1; I.cv = null; if (!I.doors) DET.prep && DET.prep(I); } }
const secOff = (I) => !!secS().off[I.b.gi];
const turOn = (I, j) => !secOff(I) && !(secS().tur[I.b.gi] & (1 << j));
function segD(px, py, L) { const dx = L.x1 - L.x0, dy = L.y1 - L.y0; const k = clamp(((px - L.x0) * dx + (py - L.y0) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - L.x0 - dx * k, py - L.y0 - dy * k); }
function gbAlarm(I, why) {
  const sec = I.sec; if (sec.alarm || secOff(I)) return; sec.alarm = true; msg(`🚨 ALARM! ${why} Selbstschussanlagen sind scharf – schalte das Sicherheitssystem ab (Sicherungskasten am Eingang oder Terminal)!`, 'warn');
  for (const z of I.zombies) if (z.alive) z.state = 'chase'; G.cam.shake = 3;
}
function gbTick(dt) {
  const I = G.I; gbSync(I); const sec = I.sec; if (!sec) return; sec.t += dt; const off = secOff(I);
  document.body.classList.toggle('gb-alarm', !!sec.alarm && !off);
  if (off) { sec.alarm = false; return; }
  for (const c of sec.cams) c.a = c.b + Math.sin(sec.t * 0.6 + c.x) * 0.75;
  if (!sec.alarm) {
    for (const L of sec.lasers) { if (segD(P.x, P.y, L) < 9) { if (L.hi && P.sneak) { hintOnce('gbduck', '🔴 Geduckt unter dem Laser durch – gut gemacht!'); continue; } gbAlarm(I, 'Du hast eine Laserschranke durchbrochen.'); break; } }
    let seen = false; for (const c of sec.cams) { const d = dist(c.x, c.y, P.x, P.y); if (d > 300) continue; let da = Math.atan2(P.y - c.y, P.x - c.x) - c.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 0.33) seen = true; }
    if (seen) { sec.seen += dt * (P.sneak ? 0.45 : 1); hintOnce('gbcam', '📷 Eine Überwachungskamera schwenkt – bleib aus ihrem Blickfeld oder schleich dich vorbei!'); if (sec.seen > 1.6) gbAlarm(I, 'Eine Kamera hat dich erfasst.'); }
    else sec.seen = Math.max(0, sec.seen - dt * 0.5);
    return;
  }
  SEC.sirT -= dt; if (SEC.sirT <= 0) { SEC.sirT = 1.2; if (AUDIO.ok && AUDIO.tone) AUDIO.tone(620, 980, 0.55, 0.08, 'sawtooth'); }
  sec.fire -= dt; const arm = P.armor ? ITEMS[P.armor.id].armor : 0;
  sec.turrets.forEach((tu, j) => { if (!turOn(I, j)) return; const d = dist(tu.x, tu.y, P.x, P.y); tu.a = Math.atan2(P.y - tu.y, P.x - tu.x); if (d > 520 || sec.fire > 0) return;
    G.tracers.push({ x0: tu.x + Math.cos(tu.a) * 14, y0: tu.y + Math.sin(tu.a) * 14, x1: P.x + R.range(-8, 8), y1: P.y + R.range(-8, 8), life: 0.05 }); AUDIO.S.shot('mp5');
    if (!G.god && R() < (P.sneak ? 0.45 : 0.65)) { P.hp -= 4.5 * (1 - arm); if (R() < 0.05 && !(sec.wT > sec.t)) { sec.wT = sec.t + 6; addWound('schuss'); } AUDIO.S.hurt(); } });
  if (sec.fire <= 0) sec.fire = 0.42;
}
function gbOff(I, how) { const S = secS(); S.off[I.b.gi] = 1; I.sec.alarm = false; document.body.classList.remove('gb-alarm'); AUDIO.S.pickup(); msg(`🔌 ${how} Laserschranken, Kameras und Selbstschussanlagen sind aus.`, 'good'); save(true); }
SEC.term = () => {
  const I = G.I; if (!inGB()) return; const S = secS(), lv = I.b.lv, off = secOff(I); const card = SEC.card() >= lv; const half = I.sec.code.slice(2);
  const st = off ? '<b style="color:#81c784">ABGESCHALTET</b>' : I.sec.alarm ? '<b style="color:#ef5350">ALARM</b>' : '<b style="color:#ffb74d">AKTIV</b>';
  let h = `<p>SICHERHEITSSYSTEM ${ssc(I.b.name)} · Stufe ${lv} · Status: ${st}</p>`;
  if (!off) h += card ? `<p><button class="btn" onclick="SEC.termOff()">Mit Zugangskarte ${CARDN[lv]} abschalten</button></p>` : `<p class="muted">Abschalten nur mit Zugangskarte Stufe ${lv} (${CARDN[lv]}).</p>` + (invCount('werkzeug') && invCount('batterie') ? `<p><button class="btn" onclick="SEC.hack()">Hacken (Werkzeug + 1 Batterie · klappt nicht immer – sonst ALARM)</button></p>` : '<p class="muted">Hacken: Werkzeug + Batterie nötig.</p>');
  h += off || card ? `<p>Protokoll: <i>„Tresorcode nach Vorfall geändert. Endziffern: <b>${half}</b>. Anfang steht beim Wachhabenden.“</i></p>` : '<p class="muted">Protokoll gesperrt.</p>';
  h += `<p class="muted">Kameras: ${I.sec.cams.length} · Laserschranken: ${I.sec.lasers.length} · Selbstschussanlagen: ${I.sec.turrets.length} (${I.sec.turrets.filter((t, j) => turOn(I, j)).length} aktiv)</p>`;
  UI.info('🖥 Sicherheitsterminal', h);
};
SEC.termOff = () => { if (!inGB()) return; gbOff(G.I, 'Zugangskarte akzeptiert.'); SEC.term(); };
SEC.hack = () => { if (!inGB() || !invCount('werkzeug') || !invCount('batterie')) return; invTake('batterie', 1); if (R() < 0.55 + (CHR.has('mechaniker') || CHR.has('soldat') ? 0.25 : 0)) { gbOff(G.I, 'Hack erfolgreich!'); } else { UI.close(); gbAlarm(G.I, 'Der Hackversuch ist aufgeflogen.'); } };
SEC.pad = () => {
  if (!inGB()) return; const I = G.I; if (secS().vault[I.b.gi]) return; SEC.kp = '';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map(k => `<button class="btn kpb" onclick="SEC.key('${k}')">${k}</button>`).join('');
  UI.info('🔢 Tresortür', `<div id="kpd" class="kpd">····</div><div class="kpg">${keys}</div><p class="muted">Vierstelliger Code. Hinweise findest du im Bunker (Notiz, Terminal).</p>`);
};
SEC.key = (k) => {
  const el = document.getElementById('kpd'); if (!el || !inGB()) return; const I = G.I;
  if (k === 'C') SEC.kp = ''; else if (k === 'OK') {
    if (SEC.kp === I.sec.code) { secS().vault[I.b.gi] = 1; gbSync(I); UI.close(); AUDIO.S.door(); G.cam.shake = 3; msg('🔓 Die Tresortür schwingt auf!', 'good'); CHR.log(`Ich habe den Tresor von ${I.b.name} geöffnet.`); SYS.chron('secret', I.b.name); save(true); return; }
    SEC.kp = ''; AUDIO.S.empty(); el.textContent = 'FALSCH'; el.classList.add('bad'); setTimeout(() => { el.classList.remove('bad'); el.textContent = '····'; }, 700);
    if (I.sec && !secOff(I)) { I.sec.wrong = (I.sec.wrong || 0) + 1; if (I.sec.wrong >= 3) { UI.close(); gbAlarm(I, 'Dreimal der falsche Code.'); } } return;
  } else if (SEC.kp.length < 4) SEC.kp += k;
  el.textContent = (SEC.kp + '····').slice(0, 4); AUDIO.tone && AUDIO.ok && AUDIO.tone(900 + (+k || 0) * 40, 900, 0.05, 0.05, 'square');
};
SEC.interactI = (maxD) => {
  { const r = modAny('interactI', maxD); if (r) return r; }
  if (!inGB()) return null; const I = G.I, sec = I.sec, S = secS(), i = I.b.gi; if (!sec) return null; const nr = (o, r) => dist(o.x, o.y, P.x, P.y) < r;
  if (nr(sec.term, 46)) return { t: 'det', label: '[E] Sicherheitsterminal', tap: SEC.term };
  if (nr(sec.fuse, 44)) { if (secOff(I)) return { t: 'det', label: 'Sicherungskasten (abgeschaltet)', tap: () => { } };
    return invCount('werkzeug') ? { t: 'det', label: '[E halten] Sicherungskasten: Sicherheitssystem kurzschließen (Werkzeug)', dur: 5, verb: 'Schließe kurz', title: 'den Sicherungskasten', tap: () => { }, fin: () => gbOff(I, 'Kurzschluss!') } : { t: 'det', label: 'Sicherungskasten – mit Werkzeug könntest du das System kurzschließen', tap: () => { } }; }
  if (nr(sec.note, 40)) return { t: 'det', label: '[E] Notiz auf dem Schreibtisch lesen', tap: () => UI.info('📝 Notiz', `<div class="paper">Wachhabender ${ssc(I.b.name)}:<br><br>Neuer Tresorcode – die ersten beiden Ziffern: <b>${sec.code.slice(0, 2)}</b>.<br>Den Rest hat die Zentrale im Terminal-Protokoll.<br><br>Kameras schwenken langsam. Die obere Laserschranke im Mannschaftsraum hängt zu hoch – Rekruten kriechen ständig drunter durch.</div>`) };
  if (!S.vault[i] && nr(sec.pad, 44)) return { t: 'det', label: '[E] Tastenfeld der Tresortür', tap: SEC.pad };
  for (let j = 0; j < sec.turrets.length; j++) { const tu = sec.turrets[j]; if (turOn(I, j) && nr(tu, 46)) return { t: 'det', label: '[E halten] Selbstschussanlage: Kabel kappen', dur: 2.5, verb: 'Kappe', title: 'die Kabel', tap: () => { }, fin: () => { S.tur[i] = (S.tur[i] || 0) | (1 << j); AUDIO.S.hit && AUDIO.S.hit(); msg('Selbstschussanlage lahmgelegt.', 'good'); } }; }
  return null;
};
SEC.objsI = () => {
  if (!inGB()) return modCat('objsI'); const I = G.I, sec = I.sec, S = secS(), i = I.b.gi; if (!sec) return []; const off = secOff(I), out = [];
  if (!off) sec.lasers.forEach((L, j) => { const len = Math.hypot(L.x1 - L.x0, L.y1 - L.y0); out.push({ key: 'gbl' + i + j, k: 'laser:' + Math.round(len) + (L.hi ? 'h' : ''), x: (L.x0 + L.x1) / 2, y: (L.y0 + L.y1) / 2, a: Math.atan2(L.y1 - L.y0, L.x1 - L.x0) }); });
  sec.turrets.forEach((tu, j) => out.push({ key: 'gbt' + i + j + (turOn(I, j) ? '' : 'x'), k: turOn(I, j) ? 'turret' : 'turretx', x: tu.x, y: tu.y, a: tu.a }));
  sec.cams.forEach((c, j) => out.push({ key: 'gbc' + i + j, k: 'cam', x: c.x, y: c.y, a: off ? c.b : c.a }));
  out.push({ key: 'gbf' + i, k: 'fuse', x: sec.fuse.x, y: sec.fuse.y, a: 0 }, { key: 'gbte' + i, k: 'gbterm', x: sec.term.x, y: sec.term.y, a: 0 }, { key: 'gbn' + i, k: 'gbnote', x: sec.note.x, y: sec.note.y, a: 0 }, { key: 'gbp' + i + (S.vault[i] ? 'o' : ''), k: S.vault[i] ? 'keypado' : 'keypad', x: sec.pad.x, y: sec.pad.y, a: 0 }, { key: 'gbv' + i + (S.vault[i] ? 'o' : ''), k: S.vault[i] ? 'vaulto' : 'vault', x: sec.vault.x, y: sec.vault.y, a: 0 });
  return out;
};

// ---------- Eingänge in der Welt ----------
SEC.card = () => [3, 2, 1].find(l => invCount('karte' + l)) || 0;
const gbFound = (b) => !!secS().found[b.gi];
function gbEnter(b, forced) {
  const S = secS(); S.found[b.gi] = 1; S.known[b.gi] = 1; const first = !S.acc[b.gi]; S.acc[b.gi] = 1; enterBuilding(b); const I = G.I; gbSync(I);
  if (first) { msg(`⛨ ${b.name} – ein vergessener Geheimbunker (Sicherheitsstufe ${b.lv}). Vorsicht: Laserschranken, Kameras und Selbstschussanlagen!`, 'warn'); CHR.log(`Ich habe ${b.name} entdeckt – einen geheimen Bunker.`); SYS.chron('secret', b.name); }
  if (forced && I.sec) gbAlarm(I, 'Die aufgebrochene Luke hat den Alarm ausgelöst.');
}
SEC.interact = () => {
  if (G.scene !== 'world' || P.car) return null; const S = secS();
  for (const b of SEC.list) {
    const d = dist(b.x, b.y, P.x, P.y); if (d > 75) continue;
    if (!gbFound(b)) { if (d > 62) continue; return { t: 'det', label: `[E halten] ${GB_HINT[b.ent]} … genauer untersuchen`, dur: 3, verb: 'Untersuche', title: 'die Stelle', tap: () => { }, fin: () => { S.found[b.gi] = 1; S.known[b.gi] = 1; AUDIO.S.door(); msg(`⛨ Ein versteckter Eingang! Darunter liegt ${b.name} (Sicherheitsstufe ${b.lv} – Zugangskarte ${CARDN[b.lv]}).`, 'good'); CHR.log(`Versteckter Eingang gefunden: ${b.name}.`); save(true); } }; }
    if (S.open[b.gi] && EV.is('gbopen')) return { t: 'det', label: `[E] ${b.name} betreten – die Panzerluke steht offen!`, tap: () => gbEnter(b) };
    if (S.acc[b.gi]) return { t: 'det', label: `[E] ${b.name} betreten`, tap: () => gbEnter(b) };
    if (SEC.card() >= b.lv) return { t: 'det', label: `[E] ${b.name}: Zugangskarte ${CARDN[SEC.card()]} einlesen`, tap: () => { AUDIO.tone && AUDIO.ok && AUDIO.tone(1200, 1500, 0.15, 0.08, 'sine'); gbEnter(b); } };
    if (b.lv === 1 && hasBar()) return { t: 'det', label: `[E halten] ${b.name}: Panzerluke aufbrechen (löst Alarm aus!)`, dur: 7, pry: true, verb: 'Hebele', title: 'die Panzerluke', tap: () => { }, fin: () => gbEnter(b, true) };
    return { t: 'locked', label: `🔒 ${b.name}: Zugangskarte Stufe ${b.lv} (${CARDN[b.lv]}) nötig` + (b.lv === 1 ? ' – oder mit einer Brechstange aufbrechen' : '') };
  }
  return SEC.evInteract() || modAny('interact');
};
SEC.objs = () => {
  const out = []; if (G.scene !== 'world') return out; const S = secS();
  for (const b of SEC.list) out.push({ key: 'gbe' + b.gi + (S.found[b.gi] ? 'o' : ''), k: 'gbe_' + b.ent + (S.found[b.gi] ? '_o' : ''), x: b.x, y: b.y, a: b.a });
  for (const o of SEC.fx) out.push(o);
  return out.concat(modCat('objs'));
};
SEC.mapMarks = () => { const S = secS(), out = []; for (const b of SEC.list) if (S.known[b.gi] || S.found[b.gi]) out.push({ x: b.x, y: b.y, t: '⛨', l: b.name + (S.found[b.gi] ? ` (Stufe ${b.lv})` : ' (vermutet)'), c: '#b0bec5' }); return out.concat(modCat('mapMarks')); };
SEC.reveal = (why) => { const S = secS(); const c = SEC.list.filter(b => !S.known[b.gi] && !S.found[b.gi]).sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; if (!c) return null; S.known[c.gi] = 1;
  const ang = Math.atan2(c.y - P.y, c.x - P.x); const dir = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
  msg(`🗺 ${why || 'Ein Hinweis'}: ${c.name} liegt etwa ${Math.round(dist(c.x, c.y, P.x, P.y) / 100) * 10} m im ${dir} (Karte: ⛨). Halte Ausschau nach: ${GB_HINT[c.ent].replace(/^Das |^Der |^Die |^Unter dem |^Zwischen den /, '')}.`, 'good'); return c; };

// ---------- Gegenstände ----------
SEC.use = (it) => {
  const id = it.id; if (modAny('use', it)) return true;
  if (id === 'bunkerplan') { if (SEC.reveal('Bunkerplan')) { invRemove(it); save(true); } else msg('Alle Bunker auf diesem Plan kennst du schon.', 'warn'); return true; }
  if (id === 'nachtsicht') { const S = secS(); if (!P.nv && S.nvc <= 0) { if (!invCount('batterie')) { msg('Das Nachtsichtgerät braucht eine Batterie.', 'warn'); return true; } invTake('batterie', 1); S.nvc = 1; }
    P.nv = !P.nv; msg(P.nv ? '🟢 Nachtsicht an' : 'Nachtsicht aus'); AUDIO.tone && AUDIO.ok && AUDIO.tone(P.nv ? 400 : 900, P.nv ? 1400 : 300, 0.25, 0.05, 'sine'); return true; }
  if (/^karte[123]$/.test(id)) { msg(`Zugangskarte Stufe ${id.slice(-1)} (${CARDN[+id.slice(-1)]}) – öffnet Geheimbunker dieser Stufe und darunter.`); return true; }
  if (id === 'flugschreiber') { msg('Der Flugschreiber ist versiegelt. Händler zahlen gut dafür.'); return true; }
  return false;
};
function nvTick(dt) {
  const S = secS(); if (P.nv && !invCount('nachtsicht')) P.nv = false;
  if (P.nv) { S.nvc -= dt / 300; if (S.nvc <= 0) { if (invCount('batterie')) { invTake('batterie', 1); S.nvc = 1; msg('🔋 Neue Batterie ins Nachtsichtgerät eingelegt.'); } else { P.nv = false; S.nvc = 0; msg('Nachtsichtgerät: Batterie leer.', 'warn'); } } }
  document.body.classList.toggle('nv', !!P.nv);
}

// ===================== Neue Welt-Events =====================
Object.assign(EVDEF, {
  geheim: { n: 'Geheimtransport', w: 4 }, absturz: { n: 'Flugzeugabsturz', w: 4 }, nuklear: { n: 'Nuklearalarm', w: 3 }, notruf: { n: 'Vermisstenmeldung', w: 4 }, ausbruch: { n: 'Zombie-Ausbruch', w: 4 },
  geist: { n: 'Geisterstadt', w: 3 }, fest: { n: 'Händlerfest', w: 3 }, winter: { n: 'Wintereinbruch', w: 3 }, gbopen: { n: 'Bunkeröffnung', w: 3 }, mkonvoi: { n: 'Mega-Konvoi', w: 3 },
});
SEC.EVI = { geheim: '🚚', absturz: '✈', nuklear: '☢', notruf: 'SOS', ausbruch: '🧟', geist: '👻', fest: '🎪', gbopen: '⛨', mkonvoi: '🚛' };
SEC.EVHIDE = ['winter'];
function route(min, max, len) {
  const roads = WORLD.roads.filter(r => r.t !== 3 && r.pts.length > 1);
  let best = null; const cand = []; for (const r of roads) r.pts.forEach(([x, y], i) => { const d = dist(x, y, P.x, P.y); if (d >= min && d <= max && inYellow(x, y) && safeAt(x, y) < 0) cand.push([r, i]); });
  for (let k = 0; k < 60 && cand.length; k++) {
    let [r, i] = R.pick(cand);
    let dir = R() < 0.5 ? 1 : -1; const pts = [], cum = []; let L = 0, j = i; const used = new Set([r]);
    for (let guard = 0; guard < 4000; guard++) {
      const q = r.pts[j]; if (pts.length) L += dist(pts[pts.length - 1][0], pts[pts.length - 1][1], q[0], q[1]); pts.push(q); cum.push(L); if (L > len) break;
      j += dir; if (j >= 0 && j < r.pts.length) continue;
      // Straßenende: an eine anschließende Straße weiterfahren
      const [ex, ey] = pts[pts.length - 1]; let nx = null;
      for (const s2 of WORLD.shash.query(ex - 40, ey - 40, ex + 40, ey + 40)) { const r2 = s2.road; if (!r2 || used.has(r2) || r2.t === 3) continue; const a = r2.pts[0], b = r2.pts[r2.pts.length - 1];
        if (dist(a[0], a[1], ex, ey) < 40) { nx = [r2, 1, 1]; break; } if (dist(b[0], b[1], ex, ey) < 40) { nx = [r2, r2.pts.length - 2, -1]; break; } }
      if (!nx) break; [r, j, dir] = nx; used.add(r); if (j < 0 || j >= r.pts.length) break;
    }
    if (L >= len * 0.6) return { pts, cum, L }; if (L > 900 && (!best || L > best.L)) best = { pts, cum, L };
  }
  return best;
}
function rpos(rt, s) { s = clamp(s, 0, rt.L); let i = 1; while (i < rt.cum.length - 1 && rt.cum[i] < s) i++; const a = rt.pts[i - 1], b = rt.pts[i]; const k = clamp((s - rt.cum[i - 1]) / Math.max(1e-6, rt.cum[i] - rt.cum[i - 1]), 0, 1); const an = Math.atan2(b[1] - a[1], b[0] - a[0]); return [a[0] + (b[0] - a[0]) * k - Math.sin(an) * 22, a[1] + (b[1] - a[1]) * k + Math.cos(an) * 22, an]; }
const walker = (name, look, extra) => Object.assign({ name, role: 'ev', x: 0, y: 0, a: 0, w: null, ph: 0, mv: false, sp: false, kick: 0, sn: false, fireT: 0, look }, extra || {});
const LOOKS = [{ skin: '#e0b48c', shirt: '#6a2a2a', pants: '#2a2a3a', hair: '#3a2a1a' }, { skin: '#c99a74', shirt: '#2a5a3a', pants: '#3a3020', hair: '#1a1a1a', cap: true, capC: '#5a5a2a' }, { skin: '#f0c8a0', shirt: '#5a4a7a', pants: '#2a2a2a', hair: '#c8a060' }, { skin: '#8a5a3a', shirt: '#7a6a2a', pants: '#3a3a3a', hair: '#0a0a0a' }, { skin: '#e8c0a0', shirt: '#2a3a6a', pants: '#4a4a4a', hair: '#7a3a1a', backpack: '#4a3a22' }];
const SOSN = ['Lena', 'Mehmet', 'Frau Krüger', 'Pascal', 'Ivana', 'Herr Albers', 'Nico', 'Sabine'];
const FESTN = [['Raritäten-Rolf', 'rar'], ['Waffen-Wanda', 'waffen'], ['Apothekerin Ilse', 'med'], ['Schneider Jupp', 'stoff']];
SEC.FESTSHOP = {
  rar: { n: 'Händlerfest · Raritäten-Rolf', tabs: ['ausruestung'], disc: 1, sell: 1.3, list: [['ekg7', 3200], ['nachtsicht', 1100], ['tarnanzug', 900], ['nanomed', 450], ['karte1', 380], ['bunkerplan', 260], ['exo', 2600]] },
  waffen: { n: 'Händlerfest · Waffen-Wanda', tabs: ['waffen', 'munition'], disc: 0.8, sell: 1.2 },
  med: { n: 'Händlerfest · Apothekerin Ilse', tabs: ['versorgung'], disc: 0.7, sell: 1.2 },
  stoff: { n: 'Händlerfest · Schneider Jupp', tabs: ['ausruestung'], disc: 1, sell: 1.2, list: [['winterjacke', 70], ['thermohose', 45], ['regenjacke', 40], ['cargohose', 50], ['tarnanzug', 950], ['schlafsack', 60]] },
};
const evFx = (o) => { SEC.fx.push(o); return o; };
SEC.evStart = (k, e) => {
  const S = secS();
  switch (k) {
    case 'geheim': { const rt = route(900, 2000, 4200) || route(500, 3500, 4200); if (!rt) return false; e.rt = rt; e.s = 0; e.t = 600; const [x, y, a] = rpos(rt, 0);
      const c = evCar(x, y, a, 'transporter', { color: '#2b2f24', fuel: 14 }); Object.assign(c, { mil: true, maxFuel: 60, tArm: 0.4, convoy: true, locked: true, loot: rollLoot('ebunker', R, 2).concat([mkItem(R() < 0.6 ? 'karte2' : 'karte1'), mkItem('bunkerplan')], R() < 0.35 ? [mkItem('karte3')] : []) });
      const j = evCar(x, y, a, 'wolf', { color: '#556b2f', fuel: 10 }); Object.assign(j, { mil: true, convoy: true, loot: rollLoot('military', R, 2) }); e.cars = [c, j]; e.x = x; e.y = y;
      msg('🚚 Geheimtransport! Ein verschlossener Militärtransport fährt durch die Gegend (Karte). Stell dich ihm in den Weg – dann hält er an.', 'warn'); return true; }
    case 'absturz': { const p = evSpot(1000, 2300, (x, y) => inForest(x, y)) || evSpot(1000, 2300); if (!p) return false; [e.x, e.y] = p; e.t = 600; e.a = R.range(0, TAU); e.o = evFx({ key: 'crash' + R.int(0, 1e9), k: 'crash', x: e.x, y: e.y, a: e.a });
      dropItems(e.x, e.y, 'military', 4, 150); dropItems(e.x, e.y, 'ebunker', 1, 150); dropItems(e.x, e.y, 'kitchen', 3, 180);
      { const g = { x: e.x + R.range(-60, 60), y: e.y + R.range(-60, 60), a: 0, item: mkItem('flugschreiber') }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); }
      for (let i = 0; i < 3; i++) { const c = { x: e.x + R.range(-160, 160), y: e.y + R.range(-160, 160), a: R.range(0, TAU), kind: i ? 'civ' : 'soldier', loot: rollLoot(i ? 'corpse_civ' : 'corpse_soldier', R, R.int(2, 3)), searched: false, seed: R.int(1, 1e9), rot: 600 }; WORLD.corpses.push(c); WORLD.chash.insert(c, c.x, c.y, c.x, c.y); }
      addZ(e.x, e.y, ['walker', 'walker', 'runner', 'brute'], R.int(5, 8), 260); attract(e.x, e.y, 1600); G.cam.shake = 5;
      msg('✈ Ein Flugzeug ist im Wald abgestürzt! Rauchsäule auf der Karte – Fracht, Flugschreiber und Infizierte warten.', 'warn'); return true; }
    case 'nuklear': { const p = evSpot(1500, 2800); if (!p) return false; [e.x, e.y] = p; e.r = 950; e.t = 420; e.box = evFx({ key: 'nuke' + R.int(0, 1e9), k: 'nukebox', x: e.x, y: e.y, a: 0, loot: rollLoot('ebunker', R, 2).concat([mkItem('nanomed'), mkItem('radaway', 2), mkItem('jod')]) });
      addZ(e.x, e.y, ['glow', 'glow', 'glow', 'spucker'], 9, 700); msg('☢ NUKLEARALARM! Ein Gebiet wurde gesperrt – dort steigt die Strahlung stark (Karte). In der Mitte steht eine Strahlenschutz-Kiste.', 'warn'); return true; }
    case 'notruf': { const p = evSpot(900, 1900); if (!p) return false; [e.x, e.y] = p; e.t = 720; const nm = R.pick(SOSN);
      e.n = walker(nm, Object.assign({}, R.pick(LOOKS)), { x: e.x, y: e.y, hp: 100, mode: 'wait', qlbl: `SOS ${nm} (Notruf)` }); SEC.walk.push(e.n);
      addZ(e.x, e.y, ['walker', 'walker', 'runner', 'crawler'], R.int(6, 8), 240);
      msg(`📻 Notruf: „Hier ist ${nm}! Ich sitze fest, überall Zombies … bitte holt mich hier raus!“ (Karte: SOS). Bring ${nm} zu einer sicheren Siedlung.`, 'warn'); return true; }
    case 'ausbruch': { const bs = WORLD.bhash.query(P.x - 2200, P.y - 2200, P.x + 2200, P.y + 2200).filter(b => b.door && ['house', 'apartment', 'office', 'shop', 'supermarket', 'school', 'kiosk'].includes(b.kind) && safeAt(b.door.x, b.door.y) < 0 && !SURV.inBase(b.door.x, b.door.y, 300)).filter(b => { const d = dist(b.door.x, b.door.y, P.x, P.y); return d > 400 && d < 2200; }).sort((a, b) => dist2(a.door.x, a.door.y, P.x, P.y) - dist2(b.door.x, b.door.y, P.x, P.y)).slice(0, 8);
      const b = R.pick(bs); if (!b) return false; e.b = b; e.x = b.door.x; e.y = b.door.y; e.t = 480; e.n = R.int(12, 16); e.sp = 0; e.st = 0; e.zs = []; AUDIO.S.crash(); attract(e.x, e.y, 900);
      msg(`🧟 Zombie-Ausbruch! In ${b.name || 'einem Gebäude'} in der Nähe sind die Infizierten durchgebrochen – sie strömen heraus (Karte)!`, 'warn'); return true; }
    case 'geist': { const L = WORLD.safes.map((s, i) => [s, i]).filter(([s, i]) => i > 0 && dist(s.x, s.y, P.x, P.y) > 700).sort((a, b) => dist2(a[0].x, a[0].y, P.x, P.y) - dist2(b[0].x, b[0].y, P.x, P.y)).slice(0, 2); if (!L.length) return false; const [s, si] = R.pick(L);
      e.si = si; e.s = s; e.x = s.x; e.y = s.y; e.t = 540; e.hid = []; for (const n of WORLD.npcs || []) if (n.mode === 'free' && !n.hidden && dist(n.x, n.y, s.x, s.y) < (s.r || 300) + 200) { n.hidden = true; e.hid.push(n); }
      dropItems(s.x, s.y, 'stash', 2, 200); dropItems(s.x, s.y, 'kitchen', 3, 240); addZ(s.x, s.y, ['walker', 'walker', 'crawler'], 5, 260);
      e.note = evFx({ key: 'gnote' + R.int(0, 1e9), k: 'note', x: s.x + 50, y: s.y + 30, a: 0 });
      msg(`👻 Geisterstadt: ${s.n} ist plötzlich verlassen – niemand antwortet mehr. Was ist dort passiert? (Karte)`, 'warn'); return true; }
    case 'fest': { const p = evSpot(700, 1700, (x, y) => roadDist(x, y, 200)[0] < 160); if (!p) return false; [e.x, e.y] = p; e.t = 540; e.tr = [];
      FESTN.forEach(([nm, kind], j) => { const a = j / 4 * TAU; const x = e.x + Math.cos(a) * 110, y = e.y + Math.sin(a) * 110; const w = walker(nm, Object.assign({}, LOOKS[j % LOOKS.length], { cap: true, capC: ['#c62828', '#1565c0', '#2e7d32', '#f9a825'][j] }), { x, y, a: a + Math.PI, kind, qlbl: `$ ${nm} (Händlerfest)` }); e.tr.push(w); SEC.walk.push(w);
        evFx({ key: 'stall' + j + R.int(0, 1e9), k: 'stall:' + j, x: x + Math.cos(a) * 34, y: y + Math.sin(a) * 34, a: a + Math.PI / 2, ev: 1 }); });
      msg('🎪 Händlerfest! Seltene Händler haben sich getroffen – Raritäten, Waffen, Medizin und Kleidung, nur für kurze Zeit (Karte).', 'good'); return true; }
    case 'winter': { e.t = 420; const w = G.weather; w.kind = 'schnee'; w.snowT = 1; w.fogT = 0.6; w.target = 0; w.t = 420; msg('❄ WINTEREINBRUCH! Ein heftiger Schneesturm zieht auf – such dir Wärme, warme Kleidung und ein Dach über dem Kopf.', 'warn'); return true; }
    case 'gbopen': { const c = SEC.list.filter(b => !S.acc[b.gi]).sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; if (!c) return false; e.bi = c.gi; e.x = c.x; e.y = c.y; e.t = 480; S.open[c.gi] = 1; S.known[c.gi] = 1; S.found[c.gi] = 1;
      msg(`⛨ Bunkeröffnung! Durch einen Stromausfall hat sich die Panzerluke von ${c.name} geöffnet – solange es dauert, brauchst du keine Zugangskarte (Karte).`, 'good'); return true; }
    case 'mkonvoi': { const rt = route(1200, 2600, 6000) || route(600, 4500, 6000); if (!rt) return false; e.rt = rt; e.s = 0; e.t = 720; e.cars = []; e.camp = false;
      ['wolf', 'lkw', 'transporter', 'wohnmobil', 'lkw', 'kombi', 'lkw', 'wolf'].forEach((m, j) => { const [x, y, a] = rpos(rt, 0); const c = evCar(x, y, a, m, { color: ['#556b2f', '#4b5320', '#6a6a6a', '#e8e0d0', '#4b5320', '#8a2a2a', '#5a4a2a', '#556b2f'][j], fuel: R.int(8, 30) }); Object.assign(c, { convoy: true, off: j * 190, loot: rollLoot(j % 3 === 1 ? 'military' : 'car', R, 2) }); e.cars.push(c); });
      e.x = rt.pts[0][0]; e.y = rt.pts[0][1]; msg('🚛 MEGA-KONVOI! Eine riesige Fahrzeugkolonne rollt durch die Stadt – der Lärm lockt Zombies an. Wo sie rastet, wird gehandelt (Karte).', 'warn'); return true; }
  }
  return false;
};
function moveCars(e, dt, spd) { e.s += spd * dt; let any = false; for (const c of e.cars) { const s = e.s - (c.off || 0); if (s < 0) { c.hidden = true; continue; } const [x, y, a] = rpos(e.rt, s); c.x = x; c.y = y; c.a = a; c.spd = spd; any = true; }
  e.x = e.cars[0].x; e.y = e.cars[0].y; for (const c of e.cars) for (const z of G.zombies) if (z.alive && !z.T.animal && dist2(z.x, z.y, c.x, c.y) < 60 * 60) hitZombie(z, 200, Math.cos(c.a), Math.sin(c.a), 200, G.zombies); return any; }
SEC.evTick = (e, dt) => {
  const near = e.x !== undefined && dist2(e.x, e.y, P.x, P.y) < 2600 * 2600 && G.scene === 'world';
  switch (e.k) {
    case 'geheim': if (e.cars[0].convoy) { const stop = dist2(e.cars[0].x, e.cars[0].y, P.x, P.y) < 260 * 260 || e.s >= e.rt.L - 260 || e.cars.some(c => c.hp < 30);
        if (!stop) moveCars(e, dt, 150); else { for (const c of e.cars) { c.convoy = false; c.spd = 0; } addZ(e.cars[0].x, e.cars[0].y, ['soldier'], 3, 110); AUDIO.S.crash(); msg('🚚 Der Transport hält an! Bewaffnete Soldaten-Zombies springen heraus. Der Laderaum ist verriegelt – Brechstange!', 'warn'); } } break;
    case 'absturz': if (near && R() < dt * 14) G.parts.push({ t: R() < 0.3 ? 'spark' : 'smoke', x: e.x + R.range(-60, 60), y: e.y + R.range(-30, 30), vx: R.range(-15, 15), vy: R.range(-15, 15), life: R.range(1.2, 2.6), r: R.range(10, 20) }); break;
    case 'nuklear': if (G.scene === 'world') { const d = dist(P.x, P.y, e.x, e.y); if (d < e.r) { P.rad = Math.min(100, P.rad + dt * 1.6 * radK() * (1.4 - d / e.r)); hintOnce('nuk' + G.day, '☢ Du bist in der Sperrzone – die Strahlung steigt schnell!'); }
        SEC.sirT -= dt; if (d < e.r + 900 && SEC.sirT <= 0) { SEC.sirT = 4; AUDIO.ok && AUDIO.tone && AUDIO.tone(380, 760, 1.8, 0.05, 'sine'); }
        if (near && R() < dt * 8) { const a = R.range(0, TAU), r = Math.sqrt(R()) * e.r; G.parts.push({ t: 'smoke', x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, vx: 0, vy: 0, life: 1.6, r: 14, col: '#9ccc65' }); } } break;
    case 'notruf': { const n = e.n; if (n.dead) break; n.fireT -= dt; const zs = G.zombies.filter(z => z.alive && !z.T.animal && dist2(z.x, z.y, n.x, n.y) < 36 * 36); if (zs.length && G.scene === 'world') { n.hp -= dt * 9 * zs.length; if (n.fireT <= 0) { n.fireT = 1.5; AUDIO.S.hurt(); } }
      if (n.hp <= 0) { n.dead = true; SEC.walk = SEC.walk.filter(o => o !== n); const c = { x: n.x, y: n.y, a: n.a, kind: 'civ', loot: rollLoot('corpse_civ', R, 2), searched: false, seed: R.int(1, 1e9), rot: 600 }; WORLD.corpses.push(c); WORLD.chash.insert(c, c.x, c.y, c.x, c.y); msg(`✝ ${n.name} hat es nicht geschafft …`, 'warn'); CHR.log(`${n.name} ist gestorben, bevor ich helfen konnte.`); e.t = Math.min(e.t, 2); break; }
      if (n.mode === 'follow') { const tx = P.x - Math.cos(P.a) * 50, ty = P.y - Math.sin(P.a) * 50; const dx = tx - n.x, dy = ty - n.y, l = Math.hypot(dx, dy); n.mv = l > 40 && !P.car; if (P.car) { n.x = P.x; n.y = P.y; } else if (l > 1200) { n.x = tx; n.y = ty; } else if (n.mv) { const v = Math.min(l * 3, l > 300 ? 200 : 140) * dt; n.x += dx / l * v; n.y += dy / l * v; n.a = Math.atan2(dy, dx); n.ph += dt * 13; }
        e.x = n.x; e.y = n.y; const si = safeAt(n.x, n.y); if (si >= 0 && G.scene === 'world') { e.done = true; SEC.walk = SEC.walk.filter(o => o !== n); const rw = rollLoot('stash', R, 1)[0]; P.caps += 220; if (rw && !invAdd(rw)) dropItems(P.x, P.y, 'stash', 1, 20);
          msg(`★ ${n.name} ist in Sicherheit! „Danke … ohne dich wäre ich tot.“ +220 D-Mark${rw ? ' und ' + ITEMS[rw.id].n : ''}.`, 'good'); CHR.log(`Ich habe ${n.name} nach einem Notruf gerettet.`); SYS.chron('event', 'Notruf ' + n.name); e.t = 0; } } break; }
    case 'ausbruch': if (e.sp < e.n) { e.st -= dt; if (e.st <= 0 && G.scene === 'world') { e.st = R.range(0.6, 1.4); const b = e.b; const z = mkZombie(b.door.x + b.door.nx * 30 + R.range(-20, 20), b.door.y + b.door.ny * 30 + R.range(-20, 20), R.pick(['walker', 'walker', 'runner', 'crawler', 'brute'])); z.state = dist2(z.x, z.y, P.x, P.y) < 900 * 900 ? 'chase' : 'wander'; G.zombies.push(z); e.zs.push(z); e.sp++; if (R() < 0.3) AUDIO.S.crash(); } }
      else if (!e.paid && e.zs.filter(z => z.alive).length <= 2) { e.paid = true; e.t = Math.min(e.t, 3); P.caps += 160; dropItems(e.x + e.b.door.nx * 40, e.y + e.b.door.ny * 40, 'stash', 2, 30); msg('★ Der Ausbruch ist eingedämmt! +160 D-Mark – im Gebäude haben die Bewohner Vorräte zurückgelassen.', 'good'); SYS.chron('event', 'Zombie-Ausbruch'); } break;
    case 'winter': if (G.scene === 'world' && !P.car && !SURV.inBase(P.x, P.y, 300)) { P.temp = Math.max(33.5, (P.temp || 37) - dt * 0.006 * (1 - Math.min(0.8, (CHR.warm ? CHR.warm() : 0) * 0.5))); } G.weather.snowT = 1; break;
    case 'mkonvoi': if (!e.camp) { const go = moveCars(e, dt, 130); SEC.sirT -= dt; if (SEC.sirT <= 0) { SEC.sirT = 3; attract(e.x, e.y, 900); }
        if (!go || e.s - 190 * 7 >= e.rt.L - 40 || e.t < 520) { e.camp = true; for (const c of e.cars) { c.convoy = false; c.spd = 0; c.hidden = false; } const c0 = e.cars[0];
          e.lead = walker('Konvoiführerin Hanne', { skin: '#e0b48c', shirt: '#4a5a3a', pants: '#2e302a', hair: '#8a5a2a', vest: '#2a2c22', cap: true, capC: '#3a4a2a' }, { x: c0.x + 60, y: c0.y + 40, qlbl: '$ Konvoiführerin Hanne (Mega-Konvoi)' }); SEC.walk.push(e.lead); e.x = c0.x; e.y = c0.y;
          const a = R.range(0, TAU); e.g = migrGroup(e.x + Math.cos(a) * 1600, e.y + Math.sin(a) * 1600, e.x, e.y, R.int(22, 30), { stay: true });
          msg('🚛 Der Mega-Konvoi rastet – Hanne handelt mit dir. Aber eine Horde folgt dem Lärm: Hilf, das Lager zu verteidigen!', 'warn'); } }
      else if (e.g && e.g.n <= 3 && !e.paid) { e.paid = true; P.caps += 420; dropItems(e.x, e.y, 'military', 3, 60); if (R() < 0.6) { const g = { x: e.x, y: e.y + 40, a: 0, item: mkItem('karte1') }; WORLD.items.push(g); WORLD.ihash.insert(g, g.x, g.y, g.x, g.y); }
        msg('★ Der Konvoi ist gerettet! Hanne zahlt 420 D-Mark und lässt Ausrüstung da.', 'good'); SYS.chron('event', 'Mega-Konvoi verteidigt'); } break;
  }
};
SEC.evEnd = (e) => {
  if (e.cars) for (const c of e.cars) { c.convoy = false; c.hidden = false; }
  if (e.n) SEC.walk = SEC.walk.filter(o => o !== e.n); if (e.tr) SEC.walk = SEC.walk.filter(o => !e.tr.includes(o)); if (e.lead) SEC.walk = SEC.walk.filter(o => o !== e.lead);
  if (e.hid) for (const n of e.hid) n.hidden = false;
  SEC.fx = SEC.fx.filter(o => o !== e.o && o !== e.box && o !== e.note && !(e.k === 'fest' && o.ev));
  if (e.k === 'gbopen') secS().open[e.bi] = 0;
  const M = { geheim: '🚚 Der Geheimtransport ist verschwunden.', nuklear: '☢ Der Nuklearalarm ist aufgehoben – die Sperrzone ist frei.', winter: '🌤 Der Wintereinbruch ist vorbei, es taut.', fest: '🎪 Das Händlerfest ist vorbei – die Händler ziehen weiter.', gbopen: '⛨ Die Panzerluke hat sich wieder geschlossen.', geist: '👻 In der Siedlung kehren langsam Menschen zurück.', mkonvoi: '🚛 Der Mega-Konvoi zieht weiter.', absturz: 'Die Absturzstelle ist ausgebrannt.' };
  if (e.k === 'notruf' && !e.done && !(e.n && e.n.dead)) msg(`📻 Der Notruf von ${e.n.name} ist verstummt …`, 'warn'); else if (M[e.k] && !e.silent) msg(M[e.k]);
};
SEC.evInteract = () => {
  const e = EV.cur; if (!e) return null;
  if (e.k === 'notruf' && e.n && !e.n.dead && dist2(e.n.x, e.n.y, P.x, P.y) < 70 * 70) { if (e.n.mode === 'follow') return null; const left = G.zombies.filter(z => z.alive && !z.T.animal && dist2(z.x, z.y, e.n.x, e.n.y) < 300 * 300).length;
    return left ? { t: 'locked', label: `${e.n.name}: „Erst die Zombies! Da sind noch ${left}!“` } : { t: 'det', label: `[E] ${e.n.name}: „Bring mich in eine Siedlung!“ – mitnehmen`, tap: () => { e.n.mode = 'follow'; e.n.qlbl = e.n.name + ' (folgt dir)'; msg(`${e.n.name} folgt dir. Bring ${e.n.name} zu einer sicheren Siedlung (grüne Zone).`, 'good'); } }; }
  if (e.k === 'fest') for (const w of e.tr) if (dist2(w.x, w.y, P.x, P.y) < 70 * 70) return { t: 'det', label: `[E] ${w.name}: Handeln (Händlerfest)`, tap: () => { const SK = Object.assign({}, SEC.FESTSHOP[w.kind]); G.shopKind = SK; UI.shopTab = SK.tabs[0]; UI.open('shop'); } };
  if (e.k === 'mkonvoi' && e.lead && dist2(e.lead.x, e.lead.y, P.x, P.y) < 70 * 70) return { t: 'det', label: '[E] Konvoiführerin Hanne: Handeln', tap: () => { G.shopKind = { n: 'Mega-Konvoi · Hanne', tabs: ['waffen', 'munition', 'ruestung', 'versorgung', 'ausruestung'], disc: 0.9, sell: 1.15 }; UI.shopTab = 'waffen'; UI.open('shop'); } };
  if (e.k === 'nuklear' && e.box && dist2(e.box.x, e.box.y, P.x, P.y) < 55 * 55) return { t: 'det', label: '[E halten] Strahlenschutz-Kiste öffnen', dur: 2, verb: 'Öffne', title: 'die Kiste', tap: () => { }, fin: () => UI.openLoot(e.box.loot, 'Strahlenschutz-Kiste') };
  if (e.k === 'geist' && e.note && dist2(e.note.x, e.note.y, P.x, P.y) < 50 * 50) return { t: 'det', label: '[E] Zettel an der Wand lesen', tap: () => { UI.info('📝 Zettel', `<div class="paper">Wir gehen. Alle. Heute Nacht.<br><br>Das Funkgerät hat wieder diese Zahlen gesendet – und Jörg sagt, unter der Stadt gibt es Bunker, in denen noch Strom ist. Wir suchen einen davon.<br><br>Wer das liest: Folgt uns nicht. Oder doch. Es ist eure Entscheidung.</div>`); if (!e.read) { e.read = true; SEC.reveal('Der Zettel der Siedler'); } } };
  if (e.k === 'gbopen') return null;
  return null;
};
SEC.walkers = () => SEC.walk.concat(modCat('walkers'));
SEC.ghost = (si) => EV.is('geist') && EV.cur.si === si;
SEC.carBusy = (c) => !!c.convoy;

// ---------- Hund wittert Geheimeingänge ----------
function sniffTick(dt) {
  SEC.dogT -= dt; if (SEC.dogT > 0) return; SEC.dogT = 2; const d = SYS.dog && SYS.dog(); if (!d || d.mode !== 'follow' || G.scene !== 'world') return; const S = secS();
  for (const b of SEC.list) if (!S.found[b.gi] && !S.sniff[b.gi] && dist2(b.x, b.y, d.x, d.y) < 260 * 260) { S.sniff[b.gi] = 1; S.known[b.gi] = 1; msg(`🐕 ${d.name} scharrt aufgeregt am Boden und bellt – irgendwo hier ist etwas versteckt (Karte: ⛨).`, 'good'); break; }
}

// ---------- Lebenszyklus ----------
SEC.update = (dt) => {
  nvTick(dt); sniffTick(dt); modAll('update', dt);
  if (inGB()) gbTick(dt); else document.body.classList.remove('gb-alarm');
  for (const w of SEC.walk) { w.kick = Math.max(0, (w.kick || 0) - dt * 6); if (!w.mv) { const d = dist2(w.x, w.y, P.x, P.y); if (d < 300 * 300) w.a = Math.atan2(P.y - w.y, P.x - w.x); } }
};
SEC.save = () => { const S = secS(); return { found: S.found, known: S.known, acc: S.acc, off: S.off, tur: S.tur, vault: S.vault, nvc: +(S.nvc || 0).toFixed(3), sniff: S.sniff, mods: Object.fromEntries(SEC.mods.filter(m => m.save).map(m => [m.name, m.save()])) }; };
SEC.load = (d) => { G.sec = Object.assign(SEC.fresh(), d && typeof d === 'object' ? d : {}); G.sec.open = {}; P.nv = false; SEC.fx = []; SEC.walk = []; const md = (d && d.mods) || {}; for (const m of SEC.mods) if (m.load) m.load(md[m.name]); };
SEC.reset = () => { G.sec = SEC.fresh(); P.nv = false; SEC.fx = []; SEC.walk = []; document.body.classList.remove('nv', 'gb-alarm'); modAll('reset'); };

// ---------- 3D-Modelle ----------
QM.gbe_busch = (bx, g, lam, n, o) => { const sp = (r, x, y, z, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), lam(c)); m.position.set(x, y, z); m.scale.y = 0.75; g.add(m); };
  if (o) { bx(30, 2, 30, '#2a2d30', 0, 0); bx(24, 2.4, 24, '#4a4f52', 0, 1); bx(24, 1, 3, '#e8c21a', 0, 3.4, -8); sp(20, -34, 12, 4, '#2f5a2a'); sp(18, 34, 10, -6, '#3a6a32'); sp(14, 0, 8, 34, '#2f5a2a'); }
  else { sp(26, 0, 16, 0, '#3a6a32'); sp(20, -22, 12, 10, '#2f5a2a'); sp(19, 20, 12, -8, '#33612d'); sp(16, 8, 10, 20, '#2f5a2a'); } };
QM.gbe_schuppen = (bx, g, lam, n, o) => { bx(64, 52, 50, '#7a5a3a'); bx(70, 4, 56, '#4a3a2a', 0, 52, 0, 0, 0.12); for (let i = -2; i <= 2; i++) bx(1, 50, 51, '#5a4026', i * 13, 0); bx(20, 40, 1.5, o ? '#111' : '#5a3a22', 0, 0, 25.5); bx(3, 3, 3, '#c9a227', 7, 20, 26.5);
  if (o) { bx(20, 40, 1.5, '#5a3a22', 14, 0, 34, 1.2); bx(18, 1, 18, '#3a3d40', 0, 0.5, 10); } };
QM.gbe_gully = (bx, g, lam, n, o) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 1.5, 16), lam('#3a3a3a')); c.position.set(o ? 26 : 0, o ? 1 : 0.8, 0); g.add(c); for (let i = -2; i <= 2; i++) bx(24, 0.6, 1.6, '#222', o ? 26 : 0, 1.4, i * 5);
  if (o) { const h = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 1, 16), new THREE.MeshBasicMaterial({ color: '#050505' })); h.position.y = 0.6; g.add(h); bx(2, 1, 22, '#888', -5, 1.2, 0); bx(2, 1, 22, '#888', 5, 1.2, 0); } };
QM.gbe_fels = (bx, g, lam, n, o) => { const rk = (r, x, y, z, c) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), lam(c)); m.position.set(x, y, z); m.rotation.set(x * 0.1, z * 0.1, 0.3); g.add(m); };
  rk(32, -24, 18, 0, '#6e6a62'); rk(28, 24, 16, 8, '#7a766c'); rk(22, 0, 34, -14, '#68645c'); rk(18, 6, 10, 26, '#75716a'); if (o) { bx(22, 34, 2, '#3a3f44', 0, 0, 24); bx(18, 30, 1, '#111', 0, 2, 25.2); bx(4, 4, 1, '#43a047', 8, 28, 25.6); } };
QM.gbe_garage = (bx, g, lam, n, o) => { bx(80, 50, 70, '#8a8a84'); bx(84, 4, 74, '#6a6a64', 0, 50); bx(64, 40, 1.5, o ? '#151515' : '#5a6066', 0, 0, 35.5); for (let i = 0; i < 6; i++) bx(62, 1, 0.6, '#454a50', 0, 4 + i * 6, 36.4); bx(6, 6, 2, '#333', 30, 22, 36.5); bx(2, 2, 1, o ? '#43a047' : '#e53935', 30, 26, 37.6); };
QM.gbe_trafo = (bx, g, lam, n, o) => { bx(44, 64, 44, '#9a968c'); bx(48, 5, 48, '#5a564c', 0, 64); bx(26, 46, 1.5, o ? '#111' : '#6a6a62', 0, 0, 22.5); bx(12, 10, 0.6, '#f9a825', 0, 50, 23.4); bx(8, 1.5, 0.8, '#111', 0, 54, 23.8, 0, 0.8); };
for (const k of GB_ENT) { const f = QM['gbe_' + k]; QM['gbe_' + k + '_o'] = (bx, g, lam, n) => f(bx, g, lam, n, true); }
QM.crash = (bx, g, lam) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(22, 20, 230, 12), lam('#dedad2')); f.rotation.z = Math.PI / 2 - 0.06; f.position.set(0, 20, 0); g.add(f);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(20, 16, 90, 12), lam('#cfcac0')); t.rotation.z = Math.PI / 2 + 0.25; t.rotation.y = 0.5; t.position.set(-170, 22, 50); g.add(t); bx(40, 50, 4, '#b71c1c', -205, 22, 66, 0.5);
  bx(80, 4, 210, '#c8c4ba', 10, 18, -20, 0.15, 0.12); bx(70, 4, 60, '#c8c4ba', 30, 4, 140, 0.9, -0.2); bx(232, 2, 3, '#1565c0', 0, 26, 21, 0, -0.06); for (let i = 0; i < 6; i++) bx(8, 6, 1, '#223', -80 + i * 26, 30, 21.5); bx(260, 0.5, 260, '#1a1612', 0, 0.2, 0); };
QM.nukebox = (bx, g, lam) => { bx(50, 34, 40, '#f9a825'); bx(52, 3, 42, '#5a4a10', 0, 34); const s = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1, 3), lam('#111')); s.rotation.x = Math.PI / 2; s.position.set(0, 18, 20.6); g.add(s); bx(4, 120, 4, '#888', 40, 0); bx(30, 16, 2, '#f9a825', 40, 108); bx(10, 10, 2.4, '#111', 40, 111); };
QM.stall = (bx, g, lam, n) => { const c = ['#c62828', '#1565c0', '#2e7d32', '#f9a825'][n | 0] || '#c62828'; bx(70, 30, 34, '#7a5a3a'); bx(72, 3, 36, '#5a4026', 0, 30); for (const x of [-34, 34]) for (const z of [-16, 16]) bx(3, 80, 3, '#5a4026', x, 0, z); bx(80, 3, 46, c, 0, 80, 0, 0, 0.08); for (let i = 0; i < 4; i++) bx(10, 8, 8, ['#8d6e4a', '#9e9e9e', '#4a6a3a', '#c9a227'][i], -26 + i * 17, 34, 0); };
QM.laser = (bx, g, lam, n, o, arg) => { const len = n || 64; const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.4, 1.4), new THREE.MeshBasicMaterial({ color: '#ff1a1a' })); m.position.y = /h$/.test(arg) ? 34 : 14; g.add(m);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(len, 4, 4), new THREE.MeshBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: 0.25 })); gl.position.y = m.position.y; g.add(gl); for (const s of [-1, 1]) bx(4, 44, 4, '#2a2a2a', s * len / 2, 0); };
QM.turret = (bx, g, lam, n, o) => { bx(16, 30, 16, '#3a3d40'); bx(20, 10, 18, o ? '#2a2a2a' : '#4b5320', 2, 30); bx(26, 3, 3, '#1a1a1a', 16, 34); bx(26, 3, 3, '#1a1a1a', 16, 34, 0, 0, 0); if (!o) bx(2, 2, 2, '#ff1a1a', 10, 41); };
QM.turretx = (bx, g, lam, n) => QM.turret(bx, g, lam, n, true);
QM.cam = (bx, g, lam) => { bx(3, 70, 3, '#555', 0, 0); bx(18, 8, 8, '#d8d8d8', 8, 66); bx(2, 4, 4, '#111', 17.5, 68); bx(1.5, 1.5, 1.5, '#ff1a1a', 4, 75); };
QM.fuse = (bx, g, lam) => { bx(6, 40, 26, '#7a7a74', 0, 24); bx(6.4, 3, 26.4, '#f9a825', 0, 58); bx(6.6, 6, 4, '#333', 0, 40, 6); };
QM.gbterm = (bx, g, lam) => { bx(56, 26, 22, '#4a4a48'); bx(58, 2, 24, '#333', 0, 26); for (const x of [-16, 16]) { bx(22, 18, 3, '#222', x, 28, -6); const s = new THREE.Mesh(new THREE.PlaneGeometry(19, 14), new THREE.MeshBasicMaterial({ color: '#1b5e20' })); s.position.set(x, 37, -4.3); g.add(s); } bx(26, 1.5, 8, '#1a1a1a', 0, 28, 6); };
QM.gbnote = (bx, g, lam) => { bx(10, 0.6, 14, '#6d4c2f', 0, 24); bx(9, 0.8, 12, '#efe6c8', 0, 24.4); };
QM.keypad = (bx, g, lam, n, o) => { bx(4, 14, 10, '#333', 0, 40); bx(4.4, 2, 2, o ? '#43a047' : '#e53935', 0, 50); };
QM.keypado = (bx, g, lam, n) => QM.keypad(bx, g, lam, n, true);
QM.vault = (bx, g, lam, n, o) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 10, 24), lam('#8a9096')); d.rotation.z = Math.PI / 2; d.position.set(o ? -26 : 0, 32, o ? -30 : 0); if (o) d.rotation.y = 1.2; g.add(d);
  for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(BOXG, lam('#5a6066')); sp.scale.set(12, 3, 3); sp.position.set(o ? -26 : -7, 32, o ? -30 : 0); sp.rotation.x = i * Math.PI / 3; if (o) sp.rotation.y = 1.2; g.add(sp); } };
QM.vaulto = (bx, g, lam, n) => QM.vault(bx, g, lam, n, true);
const BOXG = new THREE.BoxGeometry(1, 1, 1);
SEC.mesh = (k, bx, g, lam) => { const [kk, arg] = k.split(':'); const f = QM[kk]; if (!f) return false; f(bx, g, lam, parseFloat(arg) || 0, undefined, arg || ''); return true; };

// ---------- Icons ----------
XICON.karte1 = (c) => cardIcon(c, '#2e7d32'); XICON.karte2 = (c) => cardIcon(c, '#f9a825'); XICON.karte3 = (c) => cardIcon(c, '#c62828');
function cardIcon(c, col) { c.fillStyle = '#eceff1'; c.beginPath(); c.roundRect(8, 16, 48, 32, 4); c.fill(); c.fillStyle = col; c.fillRect(8, 20, 48, 8); c.fillStyle = '#c9a227'; c.fillRect(14, 33, 10, 9); c.fillStyle = '#455a64'; c.fillRect(30, 34, 20, 2); c.fillRect(30, 39, 14, 2); }
XICON.bunkerplan = (c) => { c.fillStyle = '#d8ccb0'; c.fillRect(8, 10, 48, 44); c.strokeStyle = '#1565c0'; c.lineWidth = 1.5; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(12, 16 + i * 8); c.lineTo(52, 16 + i * 8); c.stroke(); } c.strokeStyle = '#c62828'; c.lineWidth = 3; c.beginPath(); c.moveTo(34, 26); c.lineTo(44, 36); c.moveTo(44, 26); c.lineTo(34, 36); c.stroke(); };
XICON.nachtsicht = (c) => { c.fillStyle = '#2e3a2a'; c.fillRect(12, 22, 40, 18); for (const x of [20, 44]) { c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(x, 31, 9, 0, 7); c.fill(); c.fillStyle = '#76ff03'; c.beginPath(); c.arc(x, 31, 5, 0, 7); c.fill(); } c.fillStyle = '#3a3a3a'; c.fillRect(26, 14, 12, 8); };
XICON.tarnanzug = (c) => { c.fillStyle = '#4a5a3a'; c.beginPath(); c.moveTo(16, 10); c.lineTo(48, 10); c.lineTo(56, 24); c.lineTo(50, 28); c.lineTo(48, 56); c.lineTo(16, 56); c.lineTo(14, 28); c.lineTo(8, 24); c.closePath(); c.fill(); for (const [x, y, col] of [[22, 20, '#2e3a22'], [38, 30, '#6a6a3a'], [26, 42, '#2e3a22'], [42, 48, '#5a4a2a'], [30, 16, '#6a6a3a']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 7, 4, 0.6, 0, 7); c.fill(); } };
XICON.nanomed = (c) => { c.fillStyle = '#eceff1'; c.fillRect(22, 14, 20, 40); c.fillStyle = '#00acc1'; c.fillRect(22, 26, 20, 16); c.fillStyle = '#455a64'; c.fillRect(27, 6, 10, 8); c.fillStyle = '#fff'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText('N', 32, 39); };
XICON.flugschreiber = (c) => { c.fillStyle = '#ff6d00'; c.fillRect(12, 18, 40, 30); c.fillStyle = '#212121'; c.fillRect(12, 18, 40, 5); c.fillRect(12, 43, 40, 5); c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('FLIGHT REC.', 32, 37); };
