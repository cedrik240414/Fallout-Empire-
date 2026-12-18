'use strict';
// ===== Etappe 3 (online): Spieler-Gruppen, Chat, Spielermarktplatz, Mitfahren =====
const SOC = { tab: 'fac', log: [], g: null, mk: null, chatTo: 'all', pass: new Set() };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
SOC.on = () => !!(NET.ok && NET.sid && NET.user);
SOC.api = (path, body) => (body ? fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ sid: NET.sid }, body)) })
  : fetch('/api/' + path + (path.includes('?') ? '&' : '?') + 'sid=' + NET.sid, { cache: 'no-store' })).then(r => r.json()).catch(() => ({ error: 'Server nicht erreichbar' }));
SOC.addLog = (who, txt, g) => { SOC.log.push({ who, txt, g, t: Date.now() }); if (SOC.log.length > 60) SOC.log.shift(); if (G.panel === 'info' && SOC.tab === 'grp') SOC.render(); };

// ---------- Nachrichten vom Server ----------
SOC.onMsg = (m) => {
  switch (m.t) {
    case 'group': NET.gid = m.gid || 0; NET.gt = m.gt || ''; SOC.loadG(); break;
    case 'gtag': { const r = NET.players.get(m.id); if (r) { r.gid = m.gid; r.gt = m.gt; } break; }
    case 'gchat': SOC.addLog(m.name, m.txt, true); msg(`[Gruppe] ${m.name}: ${m.txt}`, 'good'); break;
    case 'ginvite': SOC.inv = true; msg(`✉ ${m.from} lädt dich in die Gruppe [${m.tag}] ${m.name} ein – P drücken (Gruppe), um anzunehmen.`, 'good'); if (G.panel === 'info' && SOC.tab === 'grp') SOC.loadG(); break;
    case 'sold': msg(`💰 ${m.buyer} hat dein ${ITEMS[m.id] ? ITEMS[m.id].n : m.id}${m.q > 1 ? ' ×' + m.q : ''} gekauft: +${m.caps} D-Mark.`, 'good'); SOC.collect(true); break;
    case 'ride': { if (m.on) { SOC.pass.add(m.id); msg(`🚗 ${m.name} fährt jetzt bei dir mit.`, 'good'); } else { SOC.pass.delete(m.id); msg(`${m.name} ist ausgestiegen.`); } break; }
    case 'paid': SOC.collect(true); break;
    case 'kickride': SOC.unride(`${m.name} hat dich aussteigen lassen.`); break;
  }
};
SOC.chat = (txt) => { txt = String(txt || '').trim().slice(0, 160); if (!txt || !SOC.on()) return; if (SOC.chatTo === 'grp') { if (!NET.gid) { msg('Du bist in keiner Gruppe.', 'warn'); return; } NET.send({ t: 'gchat', txt }); } else { NET.send({ t: 'chat', txt }); } };

// ---------- Mitfahren ----------
SOC.ride = (rid) => { const r = NET.players.get(rid); if (!r || r.car < 0 || !WORLD.cars[r.car]) return; if (P.car) return; P.ride = rid; NET.send({ t: 'ride', to: rid, on: 1 }); AUDIO.S.step(); msg(`🚗 Du fährst bei ${r.name} mit. Du kannst während der Fahrt schießen. F = aussteigen.`, 'good'); };
SOC.unride = (why) => { if (!P.ride) return; const id = P.ride; const r = NET.players.get(id); const c = r && r.car >= 0 ? WORLD.cars[r.car] : null; P.ride = null; NET.send({ t: 'ride', to: id, on: 0 });
  if (c) { for (const s of [1, -1]) { const x = c.x + Math.cos(c.a + s * Math.PI / 2) * 50, y = c.y + Math.sin(c.a + s * Math.PI / 2) * 50; if (!inWater(x, y)) { P.x = x; P.y = y; break; } } }
  msg(why || 'Ausgestiegen.'); };
SOC.rideMove = () => { const r = NET.players.get(P.ride); const c = r && r.car >= 0 ? WORLD.cars[r.car] : null; if (!c || r.in) { SOC.unride('Der Fahrer ist ausgestiegen.'); return; } P.x = c.x - Math.cos(c.a) * 6; P.y = c.y - Math.sin(c.a) * 6; P.moving = false; };
SOC.mapMarks = () => { if (typeof NET === 'undefined' || !NET.gid) return []; const out = []; for (const r of NET.players.values()) if (r.gid === NET.gid && r.x !== undefined && !r.in) out.push({ x: r.x, y: r.y, t: '●', l: `[${r.gt}] ${r.name}`, c: '#8cff8c' }); return out; };

// ---------- Marktplatz ----------
SOC.atMarket = () => (G.scene === 'interior' && G.I && G.I.b && G.I.b.kind === 'bunker') || (G.scene === 'world' && (safeAt(P.x, P.y) >= 0 || (myPlot() && dist(P.x, P.y, myPlot().x, myPlot().y) < myPlot().r + 100)));
SOC.mkItem = (o) => { if (!o || !ITEMS[o.id]) return null; const it = Object.assign({ id: o.id, q: Math.max(1, o.q | 0) }, o.car ? { car: o.car } : {}, o.ammo !== undefined ? { ammo: o.ammo | 0 } : {}, o.fuel !== undefined ? { fuel: +o.fuel } : {}, XTR.ex(o)); return it; };
SOC.give = (it) => { if (!it) return; if (!invAdd(it)) { dropItem(it); msg('Inventar voll – der Gegenstand liegt vor dir.', 'warn'); } };
SOC.collect = (silent) => SOC.api('market/collect', {}).then(j => { if (j && j.caps > 0) { P.caps += j.caps; save(true); const tr = j.tr || []; for (const t of tr.slice(0, 5)) msg(`💸 ${t.from} hat dir ${t.caps} D-Mark gegeben!`, 'good'); if (tr.length) AUDIO.S.buy(); const rest = j.caps - tr.reduce((s, t) => s + t.caps, 0); if (!silent && rest > 0) msg(`💰 ${rest} D-Mark aus Marktverkäufen abgeholt.`, 'good'); } if (SOC.mk) SOC.mk.payout = 0; if (G.panel === 'info' && SOC.tab === 'mkt') SOC.render(); });
SOC.loadM = () => { if (!SOC.on()) return; SOC.api('market/list').then(j => { if (j && j.ok) { SOC.mk = j; if (j.payout > 0) SOC.collect(); } else SOC.mk = { err: (j && j.error) || 'Fehler' }; SOC.render(); }); };
SOC.loadG = () => { if (!SOC.on()) return; SOC.api('groups').then(j => { SOC.g = j && j.ok ? j : { err: (j && j.error) || 'Fehler' }; if (j && j.ok) { NET.gid = j.mine ? j.mine.gid : 0; NET.gt = j.mine ? j.mine.tag : ''; } SOC.render(); }); };

// ---------- Fenster (Taste P) ----------
SOC.open = (tab) => { if (tab) SOC.tab = tab; UI.info('Fraktionen · Gruppe · Markt', '<div id="soc"></div>'); SOC.render(); if (SOC.tab === 'grp') SOC.loadG(); if (SOC.tab === 'mkt') SOC.loadM(); };
SOC.render = () => {
  const el = document.getElementById('soc'); if (!el || G.panel !== 'info') return;
  const T = [['fac', 'Fraktionen'], ['grp', 'Gruppe & Chat'], ['mkt', 'Marktplatz'], ['pay', '💸 Geld geben']];
  let h = '<div class="shoptabs">' + T.map(([k, n]) => `<button class="btn small${SOC.tab === k ? ' on' : ''}" data-a="tab" data-v="${k}">${n}</button>`).join('') + '</div>';
  if (SOC.tab === 'fac') h += FAC.html();
  else if (!SOC.on()) h += '<p class="muted">Gruppen, Chat und Marktplatz gibt es nur im Online-Modus. Melde dich im Hauptmenü mit deinem Konto an.</p>';
  else if (SOC.tab === 'grp') h += SOC.grpHTML(); else if (SOC.tab === 'pay') h += SOC.payHTML(); else h += SOC.mktHTML();
  el.innerHTML = h;
  el.querySelectorAll('[data-a]').forEach(b => { const ev = b.tagName === 'SELECT' || (b.tagName === 'INPUT' && b.type === 'checkbox') ? 'onchange' : 'onclick'; b[ev] = (e) => { e.stopPropagation(); SOC.act(b.dataset.a, b.dataset, b, el); }; });
  const ci = el.querySelector('#socmsg'); if (ci) ci.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') { SOC.chat(ci.value); ci.value = ''; } };
  el.querySelectorAll('input[type=text],input[type=number]').forEach(i => { if (i.id !== 'socmsg') i.onkeydown = e => e.stopPropagation(); });
  const lg = el.querySelector('.clog'); if (lg) lg.scrollTop = lg.scrollHeight;
};
SOC.grpHTML = () => { const g = SOC.g; if (!g) return '<p class="muted">Lade …</p>'; if (g.err) return `<p class="warn">${esc(g.err)}</p>`; let h = '';
  if (g.mine) { const M = g.mine; h += `<div class="talkh">[${esc(M.tag)}] ${esc(M.name)} <small class="muted">· ${M.open ? 'offen (jeder kann beitreten)' : 'geschlossen (nur mit Einladung)'}</small></div><div class="gmem">`
      + M.members.map(m => `<div class="li"><span style="color:${m.online ? '#8cff8c' : '#777'}">●</span> ${esc(m.name)}${m.boss ? ' ★ Chef' : ''}${M.owner && !m.boss ? ` <button class="btn small" data-a="kick" data-v="${esc(m.name)}">Rauswerfen</button>` : ''}</div>`).join('') + '</div>';
    if (M.owner) h += `<p><input type="text" id="ginv" maxlength="16" placeholder="Spielername"> <button class="btn small" data-a="invite">Einladen</button> <label><input type="checkbox" data-a="gopen" ${M.open ? 'checked' : ''}> offen für alle</label></p>`;
    h += `<p class="muted">Mitglieder siehst du grün auf der Karte, und euer Kürzel steht über euren Köpfen.</p><p><button class="btn small" data-a="leave">Gruppe verlassen</button></p>`; }
  else {
    if (g.inv && g.inv.length) h += '<div class="talkh">✉ Einladungen</div>' + g.inv.map(i => `<div class="li">[${esc(i.tag)}] ${esc(i.name)} <button class="btn small" data-a="join" data-v="${i.gid}">Annehmen</button></div>`).join('');
    h += `<div class="talkh">Neue Gruppe gründen</div><p><input type="text" id="gname" maxlength="20" placeholder="Name (z. B. Ratinger Wölfe)"> <input type="text" id="gtag" maxlength="4" size="5" placeholder="Kürzel"> <label><input type="checkbox" id="gopen" checked> offen</label> <button class="btn small" data-a="create">Gründen</button></p>`;
    h += '<div class="talkh">Gruppen</div>' + (g.list.length ? g.list.map(x => `<div class="li">[${esc(x.tag)}] ${esc(x.name)} <small class="muted">${x.n} Mitglieder · ${x.open ? 'offen' : 'geschlossen'}</small> ${x.open ? `<button class="btn small" data-a="join" data-v="${x.gid}">Beitreten</button>` : ''}</div>`).join('') : '<p class="muted">Noch keine Gruppen – gründe die erste!</p>'); }
  h += `<div class="talkh">💬 Chat</div><div class="clog">${SOC.log.slice(-40).map(l => `<div${l.g ? ' class="g"' : ''}><b>${l.g ? '[Gruppe] ' : ''}${esc(l.who)}:</b> ${esc(l.txt)}</div>`).join('') || '<div class="muted">Noch keine Nachrichten.</div>'}</div>
    <p><select data-a="chatto"><option value="all"${SOC.chatTo === 'all' ? ' selected' : ''}>An alle</option><option value="grp"${SOC.chatTo === 'grp' ? ' selected' : ''}${NET.gid ? '' : ' disabled'}>An Gruppe</option></select> <input type="text" id="socmsg" maxlength="160" placeholder="Nachricht … (Enter)" style="width:60%"> <button class="btn small" data-a="send">Senden</button></p>`;
  return h; };
SOC.mktHTML = () => { const M = SOC.mk; if (!M) return '<p class="muted">Lade …</p>'; if (M.err) return `<p class="warn">${esc(M.err)}</p>`; const here = SOC.atMarket(); let h = '';
  h += `<p class="muted">Hier verkaufen Spieler einander Gegenstände und Fahrzeuge für D-Mark (${M.markt ? '<b style="color:#ffd54f">heute Markttag – keine Gebühr!</b>' : '5 % Marktgebühr'}). Du hast <b>${P.caps}</b> D-Mark.${here ? '' : ' <b>Kaufen und Anbieten geht nur im Bunker, in sicheren Siedlungen oder auf deinem Grundstück.</b>'}</p>`;
  const mine = M.rows.filter(r => r.mine), other = M.rows.filter(r => !r.mine);
  const row = (r) => { const it = SOC.mkItem(r.item); if (!it) return ''; return `<div class="li mk${XTR.cls(it) ? ' ' + XTR.cls(it) : ''}"><img src="${ICON.url(it.id)}"><div class="mkn"><b>${it.car ? '🚗 ' + esc(OPS.carName(it.car)) : esc(XTR.name(it))}${it.q > 1 ? ' ×' + it.q : ''}</b><small class="muted">${r.mine ? 'dein Angebot' : 'von ' + esc(r.name) + (r.online ? ' (online)' : '')}${it.tr || it.lg ? ' · ' + esc(XTR.desc(it).slice(0, 90)) : ''}</small></div><b class="pr">${r.price} DM</b>`
    + (r.mine ? `<button class="btn small" data-a="cancel" data-v="${r.id}">Zurückziehen</button>` : `<button class="btn small" data-a="buy" data-v="${r.id}" ${!here || P.caps < r.price ? 'disabled' : ''}>Kaufen</button>`) + '</div>'; };
  h += `<div class="talkh">Angebote (${other.length})</div>` + (other.map(row).join('') || '<p class="muted">Gerade bietet niemand etwas an.</p>');
  h += `<div class="talkh">Deine Angebote (${mine.length}/8)</div>` + (mine.map(row).join('') || '<p class="muted">Keine.</p>');
  if (here) { h += '<div class="talkh">Aus dem Inventar anbieten</div>'; P.inv.forEach((it, i) => { if (!it || it.horde) return; const sug = Math.max(1, Math.round(ITEMS[it.id].v * it.q * (it.lg ? 4 : it.tr ? 1.5 : 1)));
    h += `<div class="li mk"><img src="${ICON.url(it.id)}"><div class="mkn"><b>${esc(XTR.name(it))}${it.q > 1 ? ' ×' + it.q : ''}</b><small class="muted">Händlerwert ${Math.max(1, Math.floor(ITEMS[it.id].v / 2) * it.q)} DM</small></div><input type="number" min="1" max="1000000" value="${sug}" id="mp${i}" style="width:90px"> <button class="btn small" data-a="sell" data-v="${i}">Anbieten</button></div>`; }); }
  if (here) { const F = fleet(); const cars = F.map((c, i) => [c, i]).filter(([c, i]) => i !== G.mainCar); if (cars.length) { h += '<div class="talkh">Fahrzeug anbieten</div>'; for (const [c, i] of cars) { const sug = Math.round((CARSHOP[c.m] ? CARSHOP[c.m].p : 800) * 0.6 * (0.5 + c.hp / 200));
    h += `<div class="li mk"><img src="${ICON.url('fahrzeug')}"><div class="mkn"><b>🚗 ${esc(OPS.carName(c))}</b><small class="muted">aus deinem Fuhrpark</small></div><input type="number" min="1" max="1000000" value="${sug}" id="mc${i}" style="width:90px"> <button class="btn small" data-a="sellcar" data-v="${i}">Anbieten</button></div>`; } } }
  return h; };
SOC.payHTML = () => { const on = [...new Set([...NET.players.values()].map(r => r.name).filter(n => n && n !== NET.user))].slice(0, 30);
  return `<p>Du hast <b style="color:#ffd54f">${P.caps} D-Mark</b>. Schick einem anderen Spieler Geld – auch wenn er gerade nicht online ist (er bekommt es beim nächsten Einloggen).</p>
    <p><input type="text" id="payname" maxlength="16" placeholder="Spielername" list="payl" value="${esc(SOC.payTo || '')}"><datalist id="payl">${on.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <input type="number" id="payamt" min="1" max="${P.caps}" placeholder="Betrag" style="width:110px"> <button class="btn acc" data-a="pay">Geld geben</button></p>
    <p>${[50, 100, 500, 1000].map(v => `<button class="btn small" data-a="payq" data-v="${v}" ${P.caps < v ? 'disabled' : ''}>${v}</button>`).join(' ')}</p>
    ${on.length ? '<div class="talkh">Gerade online</div>' + on.map(n => `<div class="li">● ${esc(n)} <button class="btn small" data-a="payto" data-v="${esc(n)}">auswählen</button></div>`).join('') : '<p class="muted">Gerade ist niemand sonst online – du kannst den Namen trotzdem eintippen.</p>'}`; };
SOC.act = (a, d, b, el) => {
  const v = d.v; const val = (id) => (el.querySelector('#' + id) || {}).value || '';
  const done = (j, ok) => { if (j && j.error) { msg(j.error, 'warn'); return false; } if (ok) msg(ok, 'good'); return true; };
  switch (a) {
    case 'tab': SOC.tab = v; SOC.render(); if (v === 'grp') SOC.loadG(); if (v === 'mkt') SOC.loadM(); break;
    case 'create': SOC.api('group/create', { name: val('gname'), tag: val('gtag'), open: el.querySelector('#gopen').checked }).then(j => { if (done(j, 'Gruppe gegründet!')) SOC.loadG(); }); break;
    case 'join': SOC.api('group/join', { gid: +v }).then(j => { if (done(j, 'Du bist der Gruppe beigetreten.')) SOC.loadG(); }); break;
    case 'leave': UI.confirm('Gruppe wirklich verlassen?', () => SOC.api('group/leave', {}).then(j => { done(j, 'Gruppe verlassen.'); SOC.open('grp'); }), 'Verlassen'); break;
    case 'invite': SOC.api('group/invite', { name: val('ginv') }).then(j => done(j, 'Einladung verschickt.')); break;
    case 'kick': SOC.api('group/kick', { name: v }).then(j => { if (done(j, v + ' wurde entfernt.')) SOC.loadG(); }); break;
    case 'gopen': SOC.api('group/open', { open: b.checked }).then(j => { if (done(j)) SOC.loadG(); }); break;
    case 'payto': SOC.payTo = v; SOC.render(); break;
    case 'payq': { const i = el.querySelector('#payamt'); if (i) i.value = v; break; }
    case 'pay': { const name = val('payname').trim(), c = Math.floor(+val('payamt')); if (!name) { msg('Spielername eingeben.', 'warn'); return; } if (!(c >= 1)) { msg('Betrag eingeben.', 'warn'); return; } if (c > P.caps) { msg('So viele D-Mark hast du nicht.', 'warn'); return; }
      UI.confirm(`${c} D-Mark an ${esc(name)} geben?`, () => { if (c > P.caps) return; P.caps -= c; save(true); SOC.api('pay', { name, caps: c, have: P.caps + c }).then(j => { if (!j || j.error) { P.caps += c; save(true); msg((j && j.error) || 'Keine Verbindung zum Server.', 'warn'); } else { AUDIO.S.buy(); msg(`💸 ${c} D-Mark an ${j.to} gegeben.`, 'good'); SOC.payTo = ''; } SOC.open('pay'); }); }, 'Geben'); break; }
    case 'chatto': SOC.chatTo = b.value; break;
    case 'send': { const i = el.querySelector('#socmsg'); SOC.chat(i.value); i.value = ''; break; }
    case 'sell': { const it = P.inv[+v]; if (!it || !SOC.atMarket()) return; const price = Math.floor(+val('mp' + v)); if (!(price >= 1)) { msg('Preis eingeben.', 'warn'); return; }
      const o = { id: it.id, q: it.q, ammo: it.ammo, fuel: it.fuel, tr: it.tr, lg: it.lg }; b.disabled = true;
      SOC.api('market/sell', { item: o, price }).then(j => { if (!done(j, `${XTR.name(it)} für ${price} D-Mark angeboten.`)) { b.disabled = false; return; } if (P.weapon === it) P.weapon = null; invRemove(it); save(true); SOC.loadM(); }); break; }
    case 'sellcar': { const F = fleet(); const c = F[+v]; if (!c || +v === G.mainCar || !SOC.atMarket()) return; const price = Math.floor(+val('mc' + v)); if (!(price >= 1)) { msg('Preis eingeben.', 'warn'); return; } if (FLEET.spotCars.some(x => x === P.car)) { msg('Steig erst aus.', 'warn'); return; } b.disabled = true;
      FLEET.store(); SOC.api('market/sell', { item: { id: 'fahrzeug', q: 1, car: { m: c.m, col: c.col, hp: c.hp, fuel: c.fuel } }, price }).then(j => { if (!done(j, `${OPS.carName(c)} für ${price} D-Mark angeboten.`)) { b.disabled = false; return; } FLEET.remove(F.indexOf(c)); save(true); SOC.loadM(); }); break; }
    case 'buy': { const r = SOC.mk.rows.find(x => x.id === +v); if (!r || P.caps < r.price || !SOC.atMarket()) return; const rr = SOC.mk.rows.find(x => x.id === +v); if (rr && rr.item.car && fleet().length >= 12) { msg('Du hast schon 12 Autos.', 'warn'); return; } b.disabled = true;
      SOC.api('market/buy', { id: r.id, caps: P.caps }).then(j => { if (!done(j)) { SOC.loadM(); return; } P.caps -= j.price; const it = SOC.mkItem(j.item); if (j.item.car) { fleet().push({ m: j.item.car.m, col: j.item.car.col, hp: j.item.car.hp, fuel: j.item.car.fuel }); AUDIO.S.buy(); msg(`🚗 ${OPS.carName(j.item.car)} gekauft! Wähle es in der Werkstatt am Bunker oder an einem Stellplatz.`, 'good'); save(true); SOC.loadM(); return; } SOC.give(it); AUDIO.S.buy(); msg(`Gekauft: ${XTR.name(it)} für ${j.price} D-Mark.`, 'good'); save(true); SOC.loadM(); }); break; }
    case 'cancel': SOC.api('market/cancel', { id: +v }).then(j => { if (!done(j)) return; if (j.item.car) { fleet().push(Object.assign({}, j.item.car)); msg('Fahrzeug zurückgezogen – es steht wieder in deinem Fuhrpark.', 'good'); save(true); SOC.loadM(); return; } SOC.give(SOC.mkItem(j.item)); msg('Angebot zurückgezogen – der Gegenstand ist wieder bei dir.', 'good'); save(true); SOC.loadM(); }); break;
  }
};
