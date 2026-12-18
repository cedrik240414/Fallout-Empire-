'use strict';
// ---------- Online-Modus & Rangliste ----------
// Konto mit Name + Passwort; nach dem Anmelden hält der Browser einen geheimen Sitzungs-Token.
const NET = (() => {
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const N = { ok: false, checked: false, ws: null, id: null, players: new Map(), count: 0, sid: LS('fe-sid') || '', user: null, name: 'Überlebender', sendT: 0, scoreT: 30, retry: 0, best: null, rank: null };
  const base = location.protocol.startsWith('http') ? '' : null;
  const post = (u, b) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json().catch(() => ({ error: 'Server nicht erreichbar' })));
  N.auth = (mode, name, pw) => post('/api/' + mode, { name, pw }).then(j => { if (j && j.ok) { N.sid = j.sid; LS('fe-sid', j.sid); N.user = j.name; N.name = j.name; N.admin = !!j.admin; N.owner = !!j.owner; N.connect(); } return j; }).catch(() => ({ error: 'Server nicht erreichbar' }));
  N.logout = () => { const sid = N.sid; N.sid = ''; N.user = null; N.admin = false; N.owner = false; G.god = false; LS('fe-sid', ''); if (sid) fetch('/api/logout?sid=' + sid).catch(() => { }); if (N.ws) { N.ws.onclose = null; N.ws.close(); N.ws = null; } N.players.clear(); N.count = 0; };
  N.hello = () => N.send({ t: 'hello', look: P.look });
  N.send = m => { if (N.ws && N.ws.readyState === 1) N.ws.send(JSON.stringify(m)); };
  N.connect = () => {
    if (!N.ok || !N.sid || (N.ws && N.ws.readyState <= 1)) return; const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ws?sid=' + N.sid;
    let ws; try { ws = new WebSocket(url); } catch (e) { return; } N.ws = ws;
    ws.onopen = () => { N.retry = 0; if (P.look) N.hello(); clearInterval(N.pingI); N.pingI = setInterval(() => { if (N.ws === ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping' })); }, 10000); };
    ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } N.onMsg(m); };
    ws.onclose = () => { if (N.ws !== ws) return; setTimeout(N.checkVersion, 1500); N.ws = null; N.players.clear(); N.count = 0; N.retry = Math.min(30, N.retry * 2 + 2); setTimeout(N.connect, N.retry * 1000); };
  };
  const upd = (m) => { let r = N.players.get(m.id); if (!r) { r = { id: m.id, name: m.name, x: m.x, y: m.y, a: m.a, ph: 0, kick: 0, flash: 0 }; N.players.set(m.id, r); }
    if (m.name) r.name = m.name; if (m.look) r.look = m.look; if (m.gid !== undefined) { r.gid = m.gid; r.gt = m.gt; } if (m.rd !== undefined) r.rd = m.rd; if (m.x !== undefined) { r.tx = m.x; r.ty = m.y; r.ta = m.a; r.w = m.w; r.mv = m.mv; r.sp = m.sp; r.sn = m.sn; r.in = m.in; r.car = m.car; r.ca = m.ca; r.hp = m.hp; r.am = m.am; r.ge = m.ge || ''; r.cr = m.cr || ''; r.seen = performance.now(); if (r.x === undefined) { r.x = m.x; r.y = m.y; r.a = m.a; } } return r; };
  N.onMsg = m => {
    switch (m.t) {
      case 'group': case 'gtag': case 'gchat': case 'ginvite': case 'sold': case 'paid': case 'ride': case 'kickride': SOC.onMsg(m); break;
      case 'carry': CHR.onMsg(m); break;
      case 'ops': case 'opsrec': case 'town': OPS.onMsg(m); break;
      case 'funrec': FUN.onMsg(m); break;
      case 'welcome': N.id = m.id; N.gid = m.gid || 0; N.gt = m.gt || ''; N.count = m.count; N.admin = !!m.admin; N.owner = !!m.owner; N.players.clear(); for (const p of m.players) upd(p); if (typeof BUILD !== 'undefined') BUILD.load(); break;
      case 'count': N.count = m.count; break;
      case 'adminset': N.admin = !!m.on; if (!m.on) { G.god = false; P.fly = false; if (G.panel === 'admin') UI.close(); } msg(m.on ? `🛡 ${m.by} hat dich zum Admin gemacht! Das Admin-Menü findest du jetzt im Spiel.` : `${m.by} hat dir die Admin-Rechte entzogen.`, m.on ? 'good' : 'warn'); UI.hudT = 0; break;
      case 'gift': { const c = Math.floor(Number(m.caps) || 0); if (c > 0) { P.caps += c; msg(`🎁 ${m.from} (Admin) hat dir ${c} D-Mark geschenkt!`, 'good'); AUDIO.S.pickup && AUDIO.S.pickup(); } break; }
      case 'banned': N.logout(); msg('Dein Konto wurde vom Admin gesperrt.', 'warn'); alert('Dein Konto wurde vom Admin gesperrt.'); break;
      case 'plot': if (typeof BUILD !== 'undefined') BUILD.setPlot(m.pid, m.owner, m.pieces); break;
      case 'sleepv': { const was = G.sleepVote ? G.sleepVote.n : 0; G.sleepVote = { n: m.n, total: m.total }; if (m.n > was && !G.sleeping && G.mode === 'play') msg(`${m.n} von ${m.total} Spielern schlafen – leg dich ins Bett, damit die Nacht übersprungen wird.`); break; }
      case 'night': G.sleepVote = null; nightSkipped(); break;
      case 'st': case 'hello': { const isNew = !N.players.has(m.id); const r = upd(m); if (isNew && m.t === 'hello' && G.mode === 'play') msg(r.name + ' ist online.'); break; }
      case 'leave': { const r = N.players.get(m.id); if (r) { if (P.ride === m.id) SOC.unride('Der Fahrer hat das Spiel verlassen.'); if (r.car >= 0 && WORLD.cars[r.car]) WORLD.cars[r.car].remote = null; N.players.delete(m.id); } break; }
      case 'shot': { const r = N.players.get(m.id); if (!r || r.in || G.scene !== 'world') break; r.kick = 1; r.flash = 0.06; const d = dist(r.x, r.y, P.x, P.y); if (d < 2600) AUDIO.S.shot(m.w); if (d < 4000) noise(r.x, r.y, 900); break; }
      case 'chat': msg(m.name + ': ' + m.txt); SOC.addLog(m.name, m.txt, false); break;
    }
  };
  N.init = () => { if (base === null) { N.checked = true; return Promise.resolve(); }
    return fetch('/api/ping').then(r => r.ok ? r.json() : null).then(j => { if (!(j && j.fe)) return; N.ok = true; N.ver = j.v; N.watchUpdates(); document.body.classList.add('online');
      if (N.sid) return fetch('/api/me?sid=' + N.sid).then(r => r.json()).then(m => { if (m && m.ok) { N.user = m.name; N.name = m.name; N.admin = !!m.admin; N.owner = !!m.owner; N.connect(); return N.board('score').then(b => { if (b && b.me) N.best = b.me.score; }).catch(() => { }); } else { N.sid = ''; LS('fe-sid', ''); } }); }).catch(() => { }).finally(() => { N.checked = true; }); };
  // ---------- Automatische Updates: neue Version erkennen und selbst neu laden ----------
  N.checkVersion = () => fetch('/api/version', { cache: 'no-store' }).then(r => r.json()).then(j => { if (j && j.v && N.ver && j.v !== N.ver) N.applyUpdate(); }).catch(() => { });
  N.applyUpdate = () => {
    if (N.updating) return; const a = document.activeElement; if (a && a.tagName === 'INPUT' && a.value) { setTimeout(N.applyUpdate, 3000); return; }
    N.updating = true; try { if (G.mode === 'play') { save(true); sessionStorage.setItem('fe-resume', '1'); } } catch (e) { }
    const o = document.createElement('div'); o.id = 'updbox'; o.textContent = 'Update wird geladen …'; document.body.appendChild(o);
    setTimeout(() => location.reload(), 600);
  };
  N.watchUpdates = () => { if (N.watching) return; N.watching = true; setInterval(N.checkVersion, 30000); const wake = () => { if (document.hidden) return; if (!N.ws || N.ws.readyState > 1) { N.retry = 0; N.connect(); } }; addEventListener('online', wake); addEventListener('pageshow', wake); document.addEventListener('visibilitychange', wake); document.addEventListener('visibilitychange', () => { if (!document.hidden) N.checkVersion(); }); };
  N.update = dt => {
    // Interpolation entfernter Spieler + von ihnen gefahrene Autos
    const k = Math.min(1, dt * 10);
    for (const r of N.players.values()) {
      if (r.tx === undefined) continue; if (performance.now() - r.seen > 15000) { N.players.delete(r.id); continue; }
      const dx = r.tx - r.x, dy = r.ty - r.y; if (dx * dx + dy * dy > 600 * 600) { r.x = r.tx; r.y = r.ty; } else { r.x += dx * k; r.y += dy * k; }
      r.a += angDiff(r.a, r.ta) * k; if (r.mv) r.ph += dt * (r.sp ? 26 : 16); r.kick = Math.max(0, r.kick - dt * 6); r.flash = Math.max(0, r.flash - dt);
      if (r.lastCar !== r.car) { const oc = r.lastCar >= 0 && WORLD.cars[r.lastCar]; if (oc) oc.remote = null; r.lastCar = r.car; }
      const c = r.car >= 0 ? WORLD.cars[r.car] : null;
      if (c && c !== P.car && !c.spotCar && !c.evCar && !c.xCar) { c.remote = r.id; c.x = r.x; c.y = r.y; c.a += angDiff(c.a, r.ca) * k; }
    }
    if (!N.ws || N.ws.readyState !== 1) return;
    if (!SOC.got && G.mode === 'play') { SOC.got = true; SOC.collect(); SOC.loadG(); }
    N.sendT -= dt; if (N.sendT <= 0) { N.sendT = 0.1;
      N.send({ t: 'st', x: Math.round(P.x), y: Math.round(P.y), a: +P.a.toFixed(3), w: P.weapon ? P.weapon.id : null, mv: P.moving ? 1 : 0, sp: P.sprinting ? 1 : 0, sn: P.sneak ? 1 : 0, z: Math.round(P.bz || 0), in: G.scene !== 'world' ? 1 : 0, car: P.car && !P.car.spotCar && !P.car.evCar && !P.car.xCar && !P.car.heli ? WORLD.cars.indexOf(P.car) : -1, ca: P.car ? +P.car.a.toFixed(3) : 0, hp: Math.round(P.hp), am: P.aiming ? 1 : 0, rd: P.ride || '', ge: P.gest ? P.gest.k : '', cr: P.carry || '' }); }
    N.scoreT -= dt; if (N.scoreT <= 0) { N.scoreT = 30; N.submit(false); }
    { const ri = N.rankOf(N.score()).i; if (G.rankI === undefined) G.rankI = ri; else if (ri > G.rankI) { G.rankI = ri; const r = N.rankOf(N.score()); msg('⬆ Neuer Rang: ' + r.n + '!', 'good'); AUDIO.S.pickup(); } }
  };
  N.adminApi = (act, body = {}) => post('/api/admin/' + act, Object.assign({ sid: N.sid }, body)).catch(() => ({ error: 'Server nicht erreichbar' }));
  N.shot = w => N.send({ t: 'shot', w });
  N.submit = final => { if (!N.ok || !N.sid) return; if (G.mode !== 'play' && G.mode !== 'dead') return Promise.resolve(); const body = JSON.stringify({ sid: N.sid, days: G.day, hours: G.time / 60, kills: G.stats.kills, looted: G.stats.looted, missions: G.stats.missions || 0, enemies: G.stats.enemies || 0, bases: G.stats.bases || 0 });
    return fetch('/api/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).then(r => r.json()).then(j => { if (j && j.ok) { if (j.best !== undefined) N.best = j.best; if (j.rank) N.rank = j.rank; if (final) msg(`Rangliste: Platz ${j.rank} (${j.best} Punkte)`, 'good'); } }).catch(() => { }); };
  N.board = (cat = 'score', tries = 4) => fetch('/api/leaderboard?cat=' + cat + (N.sid ? '&sid=' + N.sid : ''), { cache: 'no-store' }).then(r => r.json()).then(j => { if (!j || !Array.isArray(j.rows)) throw new Error('bad'); return j; })
    .catch(e => { if (tries <= 1) throw e; return new Promise(r => setTimeout(r, 1500)).then(() => N.board(cat, tries - 1)); });
  N.score = () => G.stats.kills * 10 + (G.stats.enemies || 0) * 25 + G.stats.looted * 2 + (G.stats.missions || 0) * 50 + (G.stats.bases || 0) * 200 + (G.day - 1) * 100 + Math.floor(G.time / 60) * 4;
  // Ränge nach Punkten
  N.RANKS = [[0, 'Zivilist', '#9a9a8a'], [150, 'Überlebender', '#b8b090'], [400, 'Plünderer', '#c9a227'], [900, 'Späher', '#8fc06a'], [1800, 'Jäger', '#5fb04a'], [3200, 'Veteran', '#4aa0d0'], [5500, 'Kommandant', '#7a6ae0'], [9000, 'Warlord', '#d0503a'], [15000, 'Legende von Ratingen', '#ffd700']];
  N.rankOf = s => { let i = 0; while (i + 1 < N.RANKS.length && s >= N.RANKS[i + 1][0]) i++; const r = N.RANKS[i], nx = N.RANKS[i + 1]; return { i, n: r[1], col: r[2], next: nx ? nx[1] : null, nextAt: nx ? nx[0] : null, from: r[0] }; };
  return N;
})();
