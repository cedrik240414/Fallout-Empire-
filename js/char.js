// ===== Etappe 5: Charakter – Aussehen, Herkunft & Geschichte, Kleidungsschichten, Gesten, Tragen von Mitspielern,
// Stimmen, Schlafen in Betten/Sofas/Schlafsack, Tagebuch, handgeschriebene Zettel, sichtbarer Schmutz, Inventar-Animationen =====
'use strict';
const CHR = { notes: [], notesT: 0, lookT: 0, sentLook: '', breathT: 0 };
const cesc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
CHR.OPT = {
  skin: [['#f1cfb0', 'Hell'], ['#e0b896', 'Hell-mittel'], ['#c99a74', 'Mittel'], ['#a8764e', 'Oliv'], ['#7a5234', 'Braun'], ['#4e3422', 'Dunkel']],
  face: [['rund', 'Rund'], ['schmal', 'Schmal'], ['kantig', 'Kantig']],
  hs: [['kurz', 'Kurz'], ['scheitel', 'Seitenscheitel'], ['lang', 'Lang'], ['zopf', 'Zopf'], ['locken', 'Locken'], ['irokese', 'Irokese'], ['glatze', 'Glatze']],
  hair: [['#1a1a1a', 'Schwarz'], ['#3a2a1a', 'Dunkelbraun'], ['#6a4a2a', 'Braun'], ['#a07040', 'Hellbraun'], ['#d8b868', 'Blond'], ['#b84a20', 'Rot'], ['#8a8a8a', 'Grau'], ['#e8e8e8', 'Weiß']],
  beard: [['', 'Kein Bart'], ['stoppeln', 'Stoppeln'], ['schnurr', 'Schnurrbart'], ['kinn', 'Kinnbart'], ['voll', 'Vollbart']],
  eye: [['#3a2410', 'Braun'], ['#2e6ab0', 'Blau'], ['#3a8a4a', 'Grün'], ['#7a8a90', 'Grau']],
  scar: [['', 'Keine Narbe'], ['wange', 'Wange'], ['auge', 'Über dem Auge'], ['stirn', 'Stirn']],
  tat: [['', 'Kein Tattoo'], ['arm', 'Unterarm'], ['hals', 'Hals'], ['gesicht', 'Gesicht']],
  voice: [['tief', 'Tief'], ['mittel', 'Mittel'], ['hoch', 'Hoch']],
};
CHR.BG = {
  polizist: { n: 'Polizist/in (Wache Ratingen)', d: 'Ruhige Hand: Schusswaffen streuen 10 % weniger.' },
  sani: { n: 'Sanitäter/in (Rettungswache)', d: 'Heilmittel wirken 30 % stärker.' },
  mechaniker: { n: 'Kfz-Mechaniker/in', d: 'Autoreparaturen wirken 50 % stärker.' },
  jaeger: { n: 'Jäger/in aus Homberg', d: 'Erlegte Tiere geben 1 Stück Fleisch mehr.' },
  soldat: { n: 'Soldat/in (Bundeswehr)', d: 'Waffen verschmutzen 40 % langsamer.' },
  koch: { n: 'Koch/Köchin', d: 'Essen macht 25 % satter.' },
  strasse: { n: 'Lebte auf der Straße', d: 'Kälte und Nässe machen dir nur halb so viel aus.' },
  schreiner: { n: 'Schreiner/in', d: 'Fenster vernageln braucht nur 1 Brett, Türen brichst du schneller auf.' },
};
CHR.HOME = ['Ratingen Mitte', 'Lintorf', 'Hösel', 'Breitscheid', 'Eggerscheidt', 'Homberg', 'Tiefenbroich', 'Ratingen West', 'Ratingen Ost'];
CHR.SLOTS = [['shirt', 'Oberteil'], ['jacket', 'Jacke'], ['pants', 'Hose'], ['shoes', 'Schuhe'], ['gloves', 'Handschuhe']];
CHR.st = () => G.chr || (G.chr = CHR.rand());
CHR.rand = () => { const p = (k) => R.pick(CHR.OPT[k])[0]; return { skin: p('skin'), face: p('face'), hs: p('hs'), hair: p('hair'), beard: R() < 0.5 ? '' : p('beard'), eye: p('eye'), scar: '', tat: '', voice: p('voice'), bg: '', home: R.pick(CHR.HOME), story: '', made: 0 }; };
CHR.has = (bg) => !!(G.chr && G.chr.bg === bg);
// Boni aus Herkunft & Kleidung
CHR.cl = () => P.cloth || (P.cloth = {});
const csum = (k) => { let s = 0; for (const it of Object.values(CHR.cl())) if (it && ITEMS[it.id]) s += ITEMS[it.id][k] || 0; return s; };
CHR.spreadK = () => CHR.has('polizist') ? 0.9 : 1;
CHR.healK = () => CHR.has('sani') ? 1.3 : 1;
CHR.repK = () => CHR.has('mechaniker') ? 1.5 : 1;
CHR.meatAdd = () => CHR.has('jaeger') ? 1 : 0;
CHR.dirtK = () => CHR.has('soldat') ? 0.6 : 1;
CHR.foodK = () => CHR.has('koch') ? 1.25 : 1;
CHR.coldK = () => CHR.has('strasse') ? 0.5 : 1;
CHR.boards = () => CHR.has('schreiner') ? 1 : 2;
CHR.warm = () => csum('warm');
CHR.dry = () => { let k = 1; for (const it of Object.values(CHR.cl())) if (it && ITEMS[it.id] && ITEMS[it.id].dry) k *= ITEMS[it.id].dry; return k; };
CHR.slots = () => csum('slots');
CHR.spdK = () => 1 + csum('spd') - (P.carry ? 0.35 : 0);
CHR.meleeK = () => 1 + csum('melee');
CHR.reloadK = () => 1 - csum('reload');
CHR.quietK = () => 1 - csum('quiet');
CHR.mudFree = () => Object.values(CHR.cl()).some(it => it && ITEMS[it.id] && ITEMS[it.id].mud);

// ---------- Aussehen in P.look übertragen ----------
const BPC = { turnbeutel: '#1565c0', schulrucksack: '#7b1fa2', wanderrucksack: '#2e7d32', militaerrucksack: '#556b2f' };
CHR.applyLook = () => {
  const c = CHR.st(), cl = CHR.cl(); const col = (s, d) => cl[s] && ITEMS[cl[s].id] ? ITEMS[cl[s].id].col : d;
  P.look = { skin: c.skin, hair: c.hair, hs: c.hs, beard: c.beard || '', eye: c.eye, scar: c.scar || '', tat: c.tat || '', face: c.face, shirt: col('shirt', '#5a5a3a'), jacket: col('jacket', ''), pants: col('pants', '#3a3a30'), shoes: col('shoes', '#1e1a16'), gloves: col('gloves', ''), backpack: P.backpack ? BPC[P.backpack.id] : null, vest: P.armor ? (ITEMS[P.armor.id].col || '#263238') : null, helmet: !!(P.armor && ITEMS[P.armor.id].helmet), dirt: P.dirt > 70 ? 3 : P.dirt > 45 ? 2 : P.dirt > 20 ? 1 : 0 };
  CHR.lookT = 0;
};
CHR.sendLook = () => { if (typeof NET === 'undefined' || !NET.ws || NET.ws.readyState !== 1) return; const k = JSON.stringify(P.look); if (k === CHR.sentLook) return; CHR.sentLook = k; NET.hello(); };

// ---------- Kleidung an- und ausziehen ----------
CHR.equip = (it) => { const d = ITEMS[it.id]; const cl = CHR.cl(); const old = cl[d.slot]; invRemove(it); cl[d.slot] = it; if (old && !invAdd(old)) { P.inv.push(old); dropItem(old); } fitInventory(); CHR.applyLook(); AUDIO.S.search(); msg(`${d.n} angezogen` + (CHR.clDesc(d) ? ' (' + CHR.clDesc(d) + ')' : '') + '.', 'good'); };
CHR.unequip = (slot) => { const cl = CHR.cl(); const it = cl[slot]; if (!it) return; if (P.inv.filter(Boolean).length >= cap() - (ITEMS[it.id].slots || 0)) { msg('Kein Platz im Inventar.', 'warn'); return; } cl[slot] = null; invAdd(it); fitInventory(); CHR.applyLook(); msg(ITEMS[it.id].n + ' ausgezogen.'); };
CHR.clDesc = (d) => { const p = []; if (d.warm) p.push('wärmt'); if (d.dry) p.push(d.dry < 0.5 ? 'hält trocken' : 'hält etwas trocken'); if (d.slots) p.push(`+${d.slots} Inventarplätze`); if (d.spd) p.push(`${d.spd > 0 ? '+' : '−'}${Math.round(Math.abs(d.spd) * 100)} % Tempo`); if (d.melee) p.push(`+${Math.round(d.melee * 100)} % Nahkampf`); if (d.reload) p.push(`${Math.round(d.reload * 100)} % schneller nachladen`); if (d.quiet) p.push('leiser'); if (d.mud) p.push('kein Dreck an den Schuhen'); return p.join(', '); };

// ---------- Charakter-Editor ----------
CHR.edit = (first) => {
  const c = Object.assign({}, CHR.st()); CHR.tmp = c; CHR.first = !!first;
  const row = (k, lab) => `<div class="chrow"><b>${lab}</b><span>${CHR.OPT[k].map(([v, n]) => `<button class="btn chb${c[k] === v ? ' acc' : ''}" data-k="${k}" data-v="${cesc(v)}" ${/^#/.test(v) ? `style="border-left:14px solid ${v}"` : ''}>${cesc(n)}</button>`).join('')}</span></div>`;
  const bgLocked = c.made && c.bg;
  UI.info(first ? 'Wer bist du? – Charakter erstellen' : 'Dein Charakter', `<div id="chred"><canvas id="chpv" width="190" height="250" title="Vorschau"></canvas>
    ${row('skin', 'Haut')}${row('face', 'Gesicht')}${row('hs', 'Frisur')}${row('hair', 'Haarfarbe')}${row('beard', 'Bart')}${row('eye', 'Augen')}${row('scar', 'Narbe')}${row('tat', 'Tattoo')}${row('voice', 'Stimme')}
    <div class="chrow"><b>Herkunft</b><span><select id="chhome">${CHR.HOME.map(h => `<option${h === c.home ? ' selected' : ''}>${h}</option>`).join('')}</select></span></div>
    <div class="chrow"><b>Früher</b><span>${bgLocked ? `<i>${cesc(CHR.BG[c.bg].n)} – ${cesc(CHR.BG[c.bg].d)}</i>` : Object.entries(CHR.BG).map(([k, b]) => `<button class="btn chb${c.bg === k ? ' acc' : ''}" data-k="bg" data-v="${k}" title="${cesc(b.d)}">${cesc(b.n)}</button>`).join('')}</span></div>
    <p class="muted" id="chbgd"${bgLocked ? ' hidden' : ''}>${c.bg ? cesc(CHR.BG[c.bg].d) : 'Dein früherer Beruf gibt dir einen dauerhaften Vorteil. Er lässt sich später nicht mehr ändern.'}</p>
    <div class="chrow"><b>Geschichte</b><span><textarea id="chstory" maxlength="300" rows="3" placeholder="Wer warst du, bevor alles zusammenbrach? (wird ins Tagebuch übernommen)">${cesc(c.story)}</textarea></span></div>
    <div class="row"><button class="btn" id="chrand">🎲 Zufall</button><button class="btn acc" id="chok">${first ? 'Los geht’s' : 'Speichern'}</button></div></div>`);
  const box = document.getElementById('chred');
  box.querySelectorAll('.chb').forEach(b => b.onclick = () => { const k = b.dataset.k; c[k] = b.dataset.v; box.querySelectorAll(`.chb[data-k="${k}"]`).forEach(x => x.classList.toggle('acc', x === b)); if (k === 'bg') document.getElementById('chbgd').textContent = CHR.BG[c.bg].d; CHR.preview(c); });
  document.getElementById('chrand').onclick = () => { const r = CHR.rand(); r.bg = bgLocked ? c.bg : c.bg; r.story = document.getElementById('chstory').value; r.home = c.home; r.made = c.made; G.chr = r; CHR.applyLook(); CHR.edit(first); };
  document.getElementById('chok').onclick = () => { c.home = document.getElementById('chhome').value; c.story = document.getElementById('chstory').value.slice(0, 300); if (!c.bg) { msg('Wähle noch aus, was du früher gemacht hast.', 'warn'); return; } const neu = !c.made; c.made = 1; G.chr = c; CHR.applyLook(); CHR.sendLook(); UI.close(); if (neu) CHR.log(`Ich bin ${CHR.BG[c.bg].n.replace(/\s*\(.*\)/, '')} aus ${c.home}.${c.story ? ' ' + c.story : ''}`, 1); msg('Charakter gespeichert.', 'good'); save(true); };
  CHR.preview(c); CHR.pvLoop();
};
CHR.pvLoop = () => { if (CHR.pvOn) return; CHR.pvOn = true; const t0 = performance.now(); let last = 0; const tick = (ts) => { const cv = document.getElementById('chpv'); if (!cv || G.panel !== 'info') { CHR.pvOn = false; if (CHR.tmp && !G.chr.made) { } CHR.applyLook(); return; } if (ts - last > 66) { last = ts; try { R3.preview(cv, P.look, (ts - t0) / 1000); } catch (e) { } } requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
CHR.preview = (c) => { const old = G.chr; G.chr = c; CHR.applyLook(); G.chr = old; };

// ---------- Gesten ----------
CHR.GEST = [['winken', '👋 Winken'], ['zeigen', '👉 Zeigen'], ['klatschen', '👏 Klatschen'], ['daumen', '👍 Daumen hoch'], ['stopp', '✋ Stopp'], ['folgen', '🤙 Folgt mir'], ['jubeln', '🙌 Jubeln']];
CHR.GEMO = { winken: '👋', zeigen: '👉', klatschen: '👏', daumen: '👍', stopp: '✋', folgen: '🤙', jubeln: '🙌' };
CHR.gestMenu = () => UI.info('Gesten', `<div class="row" style="flex-wrap:wrap;gap:8px">${CHR.GEST.map(([k, n]) => `<button class="btn" onclick="CHR.gest('${k}')">${n}</button>`).join('')}</div><p class="muted">Andere Spieler sehen deine Geste an deiner Figur und über deinem Namen.</p>`);
CHR.gest = (k) => { UI.close(); if (P.car) { msg('Im Auto geht das nicht.', 'warn'); return; } DET.stand(); P.gest = { k, t: k === 'klatschen' || k === 'winken' ? 2.6 : 2.2 }; if (k === 'klatschen' && AUDIO.noise) for (let i = 0; i < 6; i++) setTimeout(() => AUDIO.noise(0.05, 1800, 2, 0.25), i * 300); };
CHR.poseGest = (u, k, t) => {
  if (k === 'winken') { u.armR.rotation.set(Math.sin(t * 10) * 0.45, 0, 2.9); }
  else if (k === 'zeigen') { u.armR.rotation.set(0, -0.1, Math.PI / 2); }
  else if (k === 'klatschen') { const s = Math.abs(Math.sin(t * 10)); u.armR.rotation.set(0.45 - s * 0.35, 0, 1.35); u.armL.rotation.set(-0.45 + s * 0.35, 0, 1.35); }
  else if (k === 'daumen') { u.armR.rotation.set(0, 0, 1.25); }
  else if (k === 'stopp') { u.armR.rotation.set(0, 0, 2.2); }
  else if (k === 'folgen') { u.armR.rotation.set(0, 0, 2.2 + Math.sin(t * 7) * 0.5); u.body.rotation.y = 0.3; }
  else if (k === 'jubeln') { u.armR.rotation.set(-0.2, 0, 2.9); u.armL.rotation.set(0.2, 0, 2.9); u.body.position.y += Math.abs(Math.sin(t * 6)) * 3; }
};

// ---------- Stimmen ----------
CHR.voice = (k) => { if (!AUDIO.tone || !AUDIO.ok) return; const p = { tief: 0.72, mittel: 1, hoch: 1.4 }[(G.chr && G.chr.voice) || 'mittel'];
  if (k === 'pain') { AUDIO.tone(230 * p, 130 * p, 0.28, 0.1, 'sawtooth'); AUDIO.noise(0.18, 700 * p, 1.5, 0.08); }
  else if (k === 'effort') { AUDIO.tone(170 * p, 125 * p, 0.14, 0.05, 'sawtooth'); }
  else if (k === 'breath') { AUDIO.noise(0.32, 1100 * p, 0.7, 0.05, 'bandpass'); setTimeout(() => AUDIO.noise(0.28, 800 * p, 0.7, 0.04, 'bandpass'), 420); }
  else if (k === 'cold') { for (let i = 0; i < 4; i++) setTimeout(() => AUDIO.noise(0.04, 2500, 3, 0.05), i * 70); } };
let lastHp = null;

// ---------- Schlafen in Betten, auf Sofas, im Schlafsack ----------
CHR.risk = () => {
  if (G.scene === 'interior') { const I = G.I; if (I.safe) return 0; let r = 0.3; if (!I.doors) DET.prep(I); r += I.wst.filter(s => s === 1).length * 0.12; r -= I.wst.filter(s => s === 2).length * 0.04; if (I.cur) r -= 0.05; if (DET.light(I) && !I.cur) r += 0.2; const lockedDoor = I.doors.some(d => !d.open && d.locked); if (lockedDoor) r -= 0.12; return clamp(r, 0.03, 0.9); }
  if (safeAt(P.x, P.y) > 0 || dist2(P.x, P.y, WORLD.bunker.x, WORLD.bunker.y) < 900 * 900) return 0; let r = 0.45; if (SURV.inBase(P.x, P.y, 0)) r = 0.08; if (DET.fireNear(150)) r -= 0.08; if (P.car) r = 0.2; return clamp(r, 0.03, 0.9);
};
CHR.sleepHere = (kind) => {
  if (G.horde) { msg('Die Horde greift an – jetzt kannst du nicht schlafen!', 'warn'); return; }
  const h = G.time / 60; if (h >= 7 && h < 19) { msg('Es ist noch hell – schlafen kannst du ab 19 Uhr.', 'warn'); return; }
  const list = G.scene === 'interior' ? G.I.zombies : G.zombies; if (list.some(z => z.alive && !z.T.animal && dist2(z.x, z.y, P.x, P.y) < (G.scene === 'interior' ? 2000 : 600) ** 2)) { msg('Zu gefährlich – hier sind Zombies in der Nähe!', 'warn'); return; }
  const online = typeof NET !== 'undefined' && NET.ws && NET.ws.readyState === 1 && NET.count > 1;
  if (online) { goSleep(false); if (G.sleeping) G.sleeping.any = true; return; }
  const risk = CHR.risk(); DET.setPose('lie');
  if (R() < risk) { // Überfall in der Nacht
    const hrs = R.range(2, 4); G.time += hrs * 60; if (G.time >= 1440) { G.time -= 1440; G.day++; } P.stam = 100; P.hp = Math.min(100, P.hp + 10); DET.stand(); fade();
    if (G.scene === 'interior') { const I = G.I; const wi = I.wst.findIndex(s => s !== 2); const [cx, cy] = wi >= 0 ? [(I.windows[wi][0] + 0.5) * T, (I.windows[wi][1] + 0.5) * T] : [(I.doorX + 0.5) * T, (I.H - 1.5) * T]; if (wi >= 0) DET.breakWin(I, wi, true); for (let i = 0; i < 2; i++) { const z = mkZombie(clamp(cx, T * 1.5, (I.W - 1.5) * T) + R.range(-10, 10), clamp(cy, T * 1.5, (I.H - 1.5) * T) + R.range(-10, 10), 'walker'); z.state = 'chase'; I.zombies.push(z); } }
    else for (let i = 0; i < 3; i++) { const a = R.range(0, TAU); const z = mkZombie(P.x + Math.cos(a) * 220, P.y + Math.sin(a) * 220, R() < 0.3 ? 'runner' : 'walker'); z.state = 'chase'; G.zombies.push(z); }
    msg(`😱 Nach ${hrs.toFixed(1)} Stunden wecken dich Geräusche – Zombies! (Gefahr hier war ${Math.round(risk * 100)} %: Türen abschließen, Fenster vernageln, Licht aus.)`, 'warn'); CHR.log('Mitten in der Nacht von Zombies geweckt worden.'); return; }
  sleep(); DET.stand(); if (kind === 'sofa') P.hp = Math.max(1, P.hp - 15); if (kind === 'sack') P.hp = Math.max(1, P.hp - 20); msg(kind === 'sofa' ? 'Auf dem Sofa geschlafen – der Rücken tut weh, aber du hast es überlebt.' : kind === 'sack' ? 'Im Schlafsack geschlafen. Nicht bequem, aber sicher.' : 'Im Bett geschlafen – erholsam.', 'good');
};

// ---------- Mitspieler tragen (online, Gruppe) ----------
CHR.carryIt = () => {
  if (typeof NET === 'undefined' || !NET.ws || G.scene !== 'world' || P.car) return null;
  if (P.carry) { const r = NET.players.get(P.carry); return { t: 'det', label: `[E] ${r ? cesc(r.name) : 'Mitspieler'} absetzen`, tap: () => CHR.drop() }; }
  for (const r of NET.players.values()) { if (r.x === undefined || r.in || r.car >= 0 || !NET.gid || r.gid !== NET.gid || !(r.hp < 30) || CHR.carriedBy(r.id)) continue; if (dist2(r.x, r.y, P.x, P.y) > 55 * 55) continue; return { t: 'det', label: `[E] ${r.name} ist schwer verletzt – auf den Rücken nehmen`, tap: () => { P.carry = r.id; NET.send({ t: 'carry', to: r.id, on: 1 }); DET.stand(); msg(`Du trägst ${r.name}. Langsamer laufen – E = absetzen.`, 'good'); CHR.voice('effort'); } }; }
  return null;
};
CHR.carriedBy = (id) => { if (P.carry === id) return 'me'; for (const p of NET.players.values()) if (p.cr === id) return p; return null; };
CHR.drop = (why) => { if (!P.carry) return; NET.send({ t: 'carry', to: P.carry, on: 0 }); P.carry = null; msg(why || 'Du setzt deinen Mitspieler ab.'); };
CHR.getDown = (why) => { if (!P.carried) return; NET.send({ t: 'carry', to: P.carried, on: 0 }); P.carried = null; msg(why || 'Du bist wieder auf den Beinen.'); };
CHR.onMsg = (m) => {
  if (m.t !== 'carry') return;
  if (m.on) { if (P.hp < 30 && !P.car && G.scene === 'world') { P.carried = m.id; P.carryT = 0; DET.stand(); msg(`🤝 ${m.name} trägt dich in Sicherheit. (F = absteigen)`, 'good'); } else NET.send({ t: 'carry', to: m.id, on: 0 }); }
  else { if (P.carry === m.id) { P.carry = null; msg(`${m.name} ist abgestiegen.`); } if (P.carried === m.id) { P.carried = null; msg(`${m.name} hat dich abgesetzt.`); } }
};
function carryTick(dt) {
  if (P.carried) { const r = NET.players.get(P.carried); P.carryT = (P.carryT || 0) + dt; if (!r || r.in || r.car >= 0 || r.x === undefined || (P.carryT > 3 && r.cr !== NET.id)) { CHR.getDown('Du bist wieder auf dem Boden.'); return; } P.x = r.x - Math.cos(r.a) * 8; P.y = r.y - Math.sin(r.a) * 8; P.a = r.a; P.moving = false; P.hp = Math.min(40, P.hp + dt * 0.3); }
  if (P.carry) { const r = NET.players.get(P.carry); if (!r || r.in) { P.carry = null; return; } if (P.car || G.scene !== 'world') CHR.drop(); }
}

// ---------- Tagebuch ----------
CHR.log = (t, own) => { const D = G.diary || (G.diary = []); D.push({ d: G.day, h: Math.floor(G.time / 60) % 24, m: Math.floor(G.time % 60), t: String(t).slice(0, 400), o: own ? 1 : 0 }); if (D.length > 300) D.splice(0, D.length - 300); };
const DIARY_RX = /legendär|Legende |ausgeräuchert|Auftrag erledigt|Mission .*erledigt|Set komplett|Bauplan gelernt|gerettet|Zahlenstation|Die Zahlen|Ritual|Geheimakte|Kraftwerk|freigeschaltet|eingeschlagen|Grundstück|aufgestiegen|Rang/;
CHR.hookMsg = () => { if (CHR.hooked || typeof msg !== 'function') return; CHR.hooked = true; const o = msg; window.msg = msg = function (t, c) { try { if (G.mode === 'play' && typeof t === 'string' && (c === 'good' || c === 'warn') && DIARY_RX.test(t)) { const D = G.diary || []; const s = t.replace(/^[^\wÄÖÜäöü„]+/, ''); if (!D.length || D[D.length - 1].t !== s) CHR.log(s); } } catch (e) { } return o.apply(this, arguments); }; };
CHR.diary = () => {
  const c = CHR.st(); const D = (G.diary || []).slice().reverse();
  const online = typeof NET !== 'undefined' && NET.ok && NET.sid && NET.user;
  UI.info('📔 Tagebuch', `<div class="diary">
    <div class="dhead"><b>${cesc(typeof NET !== 'undefined' && NET.user ? NET.user : 'Überlebende/r')}</b> · aus ${cesc(c.home)}${c.bg ? ' · früher ' + cesc(CHR.BG[c.bg].n) : ''}${c.story ? `<div class="hand">${cesc(c.story)}</div>` : ''}</div>
    <div class="row"><button class="btn" onclick="CHR.edit()">Aussehen &amp; Charakter</button><button class="btn" onclick="CHR.gestMenu()">Gesten</button></div>
    <textarea id="dnote" maxlength="400" rows="2" placeholder="Eigene Notiz ins Tagebuch schreiben …"></textarea>
    <div class="row"><button class="btn acc" onclick="CHR.addNote()">Eintragen</button>${G.scene === 'world' ? `<button class="btn" onclick="CHR.placeNote()">📝 Als Zettel hier hinlegen${online ? ' (alle sehen ihn)' : ''}</button>` : ''}</div>
    <div class="dlist">${D.length ? D.map(e => `<div class="dent${e.o ? ' own' : ''}"><small>Tag ${e.d} · ${String(e.h).padStart(2, '0')}:${String(e.m).padStart(2, '0')}</small><div class="${e.o ? 'hand' : ''}">${cesc(e.t)}</div></div>`).join('') : '<p class="muted">Noch keine Einträge. Wichtige Erlebnisse werden automatisch eingetragen.</p>'}</div></div>`);
};
CHR.addNote = () => { const el = document.getElementById('dnote'); const t = el && el.value.trim(); if (!t) return; CHR.log(t, 1); save(true); CHR.diary(); };

// ---------- Handgeschriebene Zettel in der Welt ----------
CHR.placeNote = () => {
  const el = document.getElementById('dnote'); const t = el && el.value.trim().slice(0, 160); if (!t) { msg('Schreib zuerst etwas ins Feld.', 'warn'); return; } if (G.scene !== 'world') return;
  const x = Math.round(P.x + Math.cos(P.a) * 24), y = Math.round(P.y + Math.sin(P.a) * 24);
  if (typeof NET !== 'undefined' && NET.ok && NET.sid && NET.user) { SOC.api('notes/add', { x, y, txt: t }).then(j => { if (j && j.ok) { msg('📝 Zettel hingelegt – andere Spieler können ihn lesen.', 'good'); CHR.loadNotes(true); } else msg((j && j.error) || 'Ging nicht.', 'warn'); }); }
  else { const L = G.notesL || (G.notesL = []); L.push({ id: 'l' + Date.now(), x, y, txt: t, name: 'Du', mine: 1 }); if (L.length > 30) L.shift(); msg('📝 Zettel hingelegt.', 'good'); save(true); }
  CHR.log('Zettel hinterlassen: „' + t + '“', 1); UI.close();
};
CHR.loadNotes = (force) => { if (typeof NET === 'undefined' || !NET.ok || !NET.sid || !NET.user) { CHR.notes = []; return; } if (!force && performance.now() - CHR.notesT < 60000) return; CHR.notesT = performance.now(); SOC.api('notes').then(j => { if (j && j.ok) CHR.notes = j.notes || []; }); };
CHR.allNotes = () => CHR.notes.concat(G.notesL || []);
CHR.objs = () => G.scene === 'world' ? CHR.allNotes().map(n => ({ key: n, x: n.x, y: n.y, k: 'note', a: (n.x * 7 + n.y) % 6 })) : [];
CHR.readNote = (n) => { UI.info('📝 Zettel' + (n.name && n.name !== 'Du' ? ' von ' + n.name : ''), `<div class="paper"><div class="hand big">${cesc(n.txt)}</div><div class="sig">– ${cesc(n.name || '?')}</div></div>${n.mine || (typeof NET !== 'undefined' && NET.admin) ? `<div class="row"><button class="btn" onclick="CHR.delNote('${cesc(n.id)}')">Zettel wegnehmen</button></div>` : ''}`); };
CHR.delNote = (id) => { if (String(id).startsWith('l')) { G.notesL = (G.notesL || []).filter(n => n.id !== id); UI.close(); return; } SOC.api('notes/del', { id: +id }).then(j => { if (j && j.ok) { CHR.notes = CHR.notes.filter(n => n.id !== +id); UI.close(); msg('Zettel weggenommen.'); } else msg((j && j.error) || 'Ging nicht.', 'warn'); }); };

// ---------- Interaktion ----------
CHR.interact = () => {
  const c = CHR.carryIt(); if (c) return c; if (G.scene !== 'world' || P.car) return null;
  for (const n of CHR.allNotes()) if (Math.abs(n.x - P.x) < 40 && Math.abs(n.y - P.y) < 40 && dist2(n.x, n.y, P.x, P.y) < 34 * 34) return { t: 'det', label: `[E] Zettel lesen${n.name && n.name !== 'Du' ? ' (von ' + n.name + ')' : ''}`, tap: () => CHR.readNote(n) };
  return null;
};
CHR.useSack = () => { if (P.car) { msg('Steig erst aus.', 'warn'); return; } CHR.sleepHere(G.scene === 'interior' ? 'bed' : 'sack'); };

// ---------- Hauptschleife: Schmutz sichtbar, Atmen, Gesten, Tragen ----------
let dirtLv = -1;
CHR.update = (dt) => {
  if (G.mode !== 'play') return;
  if (P.gest) { P.gest.t -= dt; if (P.gest.t <= 0 || P.moving) P.gest = null; }
  if (P.useA) { P.useA.t -= dt; if (P.useA.t <= 0) P.useA = null; }
  if (P.drawT > 0) P.drawT = Math.max(0, P.drawT - dt);
  const lv = P.dirt > 70 ? 3 : P.dirt > 45 ? 2 : P.dirt > 20 ? 1 : 0; if (lv !== dirtLv) { dirtLv = lv; if (P.look) P.look.dirt = lv; }
  CHR.lookT += dt; if (CHR.lookT > 3) { CHR.lookT = 0; CHR.sendLook(); }
  if (lastHp !== null && P.hp < lastHp - 3 && !G.god) CHR.voice('pain'); lastHp = P.hp;
  CHR.breathT -= dt; if (CHR.breathT <= 0) { CHR.breathT = 0.95; if (P.stam < 22 && !P.car) CHR.voice('breath'); else if (P.temp < 35.4 && R() < 0.3) CHR.voice('cold'); }
  if (typeof NET !== 'undefined') { carryTick(dt); CHR.loadNotes(); }
};
CHR.newGame = () => { G.chr = CHR.rand(); G.diary = []; G.notesL = []; P.cloth = {}; CHR.applyLook(); CHR.log('Ich bin im Bunker aufgewacht. Ratingen ist nicht mehr, was es war.'); setTimeout(() => { if (G.mode === 'play' && !G.panel) CHR.edit(true); }, 600); };
CHR.save = () => ({ chr: G.chr, diary: G.diary || [], notesL: G.notesL || [], cloth: Object.fromEntries(Object.entries(CHR.cl()).filter(([, v]) => v).map(([k, v]) => [k, v.id])) });
CHR.load = (d) => { G.chr = (d && d.chr) || CHR.rand(); if (!d || !d.chr) G.chr.made = 0; G.diary = (d && d.diary) || []; G.notesL = (d && d.notesL) || []; P.cloth = {}; for (const [k, id] of Object.entries((d && d.cloth) || {})) if (ITEMS[id] && ITEMS[id].slot === k) P.cloth[k] = mkItem(id); P.carry = null; P.carried = null; P.gest = null; CHR.applyLook(); if (!G.chr.made) setTimeout(() => { if (G.mode === 'play' && !G.panel) CHR.edit(true); }, 800); };
