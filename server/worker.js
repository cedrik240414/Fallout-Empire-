// Fallout Empire – Server: liefert das Spiel aus, Online-Modus (WebSocket) und Rangliste.
import { DurableObject } from 'cloudflare:workers';
import SITE, { VERSION } from './site.js';

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' };
function serve(path, req) { if (path === '/' || path === '') path = '/index.html'; const body = SITE[path]; if (body === undefined) return new Response('Nicht gefunden', { status: 404 }); const ext = path.split('.').pop(); const etag = '"' + VERSION + '"'; const h = { 'content-type': TYPES[ext] || 'text/plain', 'cache-control': 'no-cache', etag }; if (req && req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: h }); return new Response(body, { headers: h }); }

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const cleanName = n => String(n || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 16) || 'Überlebender';
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
const okName = n => typeof n === 'string' && /^[\p{L}\p{N}_.\-]{3,16}$/u.test(n);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rnd = n => { const b = new Uint8Array(n); crypto.getRandomValues(b); return hex(b); };
async function pwHash(pw, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256)); }
const ADMINS = new Set(['crim', 'entity_2806']); // Haupt-Admins (kleingeschrieben): immer Admin, können Admin-Rechte vergeben, niemals bannbar
// ---------- Etappe 9: gemeinsame Online-Aktionen (gleiche Auswahl wie im Spiel: js/coop.js) ----------
const OP_SLOT = 40 * 60 * 1000;
const OP_KINDS = ['expedition', 'klinik', 'konvoi', 'rennen', 'boss', 'verteidigung', 'versorgung', 'forschung'];
const OP_GOAL = { expedition: 4, klinik: 12, konvoi: 50, boss: 5000, versorgung: 40, forschung: 25 };
const OP_STEP = { expedition: 1, klinik: 1, konvoi: 5, boss: 900, versorgung: 15, forschung: 5 };
const OP_REC = { rennen: 1, verteidigung: -1 }; // 1: kleiner ist besser (Zeit), -1: größer ist besser (Punkte)
const opHash = (n) => { n = (n ^ 0x9e3779b9) >>> 0; n = Math.imul(n ^ (n >>> 16), 0x85ebca6b) >>> 0; n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35) >>> 0; return (n ^ (n >>> 16)) >>> 0; };
const opActive = (slot) => { const L = OP_KINDS.slice(), out = []; let h = opHash(slot); for (let i = 0; i < 4; i++) { out.push(L.splice(h % L.length, 1)[0]); h = opHash(h + i + 1); } return out; };
const opMarkt = (slot) => slot % 3 === 0;
// Etappe 10: Freizeit-Bestenlisten (1: kleiner ist besser, -1: größer ist besser) und erlaubte Wertebereiche
const FUN_REC = { schiessen: [-1, 0, 2000], bowling: [-1, 0, 300], billard: [1, 7, 200], dart: [1, 6, 300], armdruecken: [-1, 0, 100000], orient: [1, 30, 7200], foto: [-1, 0, 200], angeln: [-1, 0, 60], kochen: [-1, 0, 200], blackjack: [-1, 0, 1e6], schach: [-1, 0, 100000] };
const opCar = (c) => (c && typeof c === 'object' && typeof c.m === 'string' && /^[a-z]{2,16}$/.test(c.m)) ? { m: c.m, col: typeof c.col === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.col) ? c.col : '#7a2a1a', hp: Math.round(num(c.hp, 1, 100)), fuel: Math.round(num(c.fuel, 0, 200)) } : null;
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/ping' || url.pathname === '/api/version') return json({ fe: 1, v: VERSION });
      const id = env.LOBBY.idFromName('ratingen'); const isWs = req.headers.get('Upgrade') === 'websocket';
      const body = !isWs && req.method === 'POST' ? await req.text() : null;
      for (let i = 0; i < 3; i++) {
        try { return await env.LOBBY.get(id).fetch(body !== null ? new Request(req, { body }) : req); }
        catch (e) { if (isWs || i === 2) return json({ error: 'Server startet gerade neu – gleich nochmal versuchen' }, 503); await new Promise(r => setTimeout(r, 300 * (i + 1))); }
      }
    }
    return serve(url.pathname, req);
  }
};

export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scores (tok TEXT PRIMARY KEY, name TEXT, score INTEGER, days INTEGER, kills INTEGER, looted INTEGER, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS accounts (nlc TEXT PRIMARY KEY, name TEXT, salt TEXT, hash TEXT, created INTEGER, fails INTEGER DEFAULT 0, lock INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, nlc TEXT, ts INTEGER)`);
    this.sql.exec(`DELETE FROM scores WHERE tok NOT LIKE 'acc:%'`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS bans (nlc TEXT PRIMARY KEY, name TEXT, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS admins (nlc TEXT PRIMARY KEY, name TEXT, by TEXT, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS plots (pid INTEGER PRIMARY KEY, nlc TEXT, name TEXT, data TEXT, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS plot_hist (id INTEGER PRIMARY KEY AUTOINCREMENT, nlc TEXT, pid INTEGER, n INTEGER, data TEXT, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS groups (gid INTEGER PRIMARY KEY AUTOINCREMENT, nlc TEXT UNIQUE, name TEXT, tag TEXT, owner TEXT, open INTEGER, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS gmembers (nlc TEXT PRIMARY KEY, gid INTEGER, name TEXT, role INTEGER, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS ginvites (nlc TEXT, gid INTEGER, ts INTEGER, PRIMARY KEY (nlc, gid))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS market (id INTEGER PRIMARY KEY AUTOINCREMENT, nlc TEXT, name TEXT, item TEXT, price INTEGER, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS payouts (nlc TEXT PRIMARY KEY, caps INTEGER, sold INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS transfers (id INTEGER PRIMARY KEY AUTOINCREMENT, nlc TEXT, frm TEXT, caps INTEGER, ts INTEGER, got INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS chron (id INTEGER PRIMARY KEY AUTOINCREMENT, nlc TEXT, name TEXT, k TEXT, a TEXT, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, nlc TEXT, name TEXT, x INTEGER, y INTEGER, txt TEXT, ts INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS ops (slot INTEGER, k TEXT, nlc TEXT, name TEXT, amt REAL, claimed INTEGER DEFAULT 0, ts INTEGER, PRIMARY KEY (slot, k, nlc))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS fun_rec (k TEXT, nlc TEXT, name TEXT, val REAL, ts INTEGER, PRIMARY KEY (k, nlc))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS towns (fid TEXT PRIMARY KEY, pts INTEGER)`); this.opT = new Map();
    for (const c of ['missions', 'enemies', 'bases']) { try { this.sql.exec(`ALTER TABLE scores ADD COLUMN ${c} INTEGER DEFAULT 0`); } catch (e) { } }
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/api/register' || url.pathname === '/api/login') {
      if (req.method !== 'POST') return json({ error: 'POST erwartet' }, 405);
      let b; try { b = await req.json(); } catch (e) { return json({ error: 'Ungültige Anfrage' }, 400); }
      const name = String(b.name || '').trim(), pw = String(b.pw || '');
      if (!okName(name)) return json({ error: 'Name: 3–16 Zeichen (Buchstaben, Zahlen, _ . -)' }, 400);
      if (pw.length < 4 || pw.length > 64) return json({ error: 'Passwort: mindestens 4 Zeichen' }, 400);
      const nlc = name.toLowerCase(); const acc = this.sql.exec(`SELECT * FROM accounts WHERE nlc = ?`, nlc).toArray()[0]; const now = Date.now();
      if (url.pathname === '/api/register') {
        if (acc) return json({ error: 'Dieser Name ist schon vergeben' }, 409);
        const salt = rnd(16); this.sql.exec(`INSERT INTO accounts (nlc, name, salt, hash, created) VALUES (?,?,?,?,?)`, nlc, name, salt, await pwHash(pw, salt), now);
        const sid = rnd(24); this.sql.exec(`INSERT INTO sessions VALUES (?,?,?)`, sid, nlc, now); return json({ ok: true, sid, name, admin: this.isAdm(nlc), owner: ADMINS.has(nlc) });
      }
      if (!acc) return json({ error: 'Name oder Passwort falsch' }, 401);
      if (this.isAdm(nlc)) this.sql.exec(`DELETE FROM bans WHERE nlc = ?`, nlc); else if (this.sql.exec(`SELECT nlc FROM bans WHERE nlc = ?`, nlc).toArray()[0]) return json({ error: 'Dieses Konto wurde vom Admin gesperrt.' }, 403);
      if (acc.lock > now) return json({ error: 'Zu viele Fehlversuche – bitte in ein paar Minuten nochmal' }, 429);
      if (!same(await pwHash(pw, acc.salt), acc.hash)) { const f = acc.fails + 1; this.sql.exec(`UPDATE accounts SET fails = ?, lock = ? WHERE nlc = ?`, f >= 5 ? 0 : f, f >= 5 ? now + 10 * 60000 : 0, nlc); return json({ error: 'Name oder Passwort falsch' }, 401); }
      this.sql.exec(`UPDATE accounts SET fails = 0, lock = 0 WHERE nlc = ?`, nlc);
      const sid = rnd(24); this.sql.exec(`INSERT INTO sessions VALUES (?,?,?)`, sid, nlc, now);
      this.sql.exec(`DELETE FROM sessions WHERE ts < ?`, now - 90 * 86400000);
      return json({ ok: true, sid, name: acc.name, admin: this.isAdm(nlc), owner: ADMINS.has(nlc) });
    }
    if (url.pathname === '/api/me') { const a = this.who(url.searchParams.get('sid')); return a ? json({ ok: true, name: a.name, admin: this.isAdm(a.nlc), owner: ADMINS.has(a.nlc) }) : json({ ok: false }, 401); }
    if (url.pathname.startsWith('/api/admin/') && req.method === 'POST') return this.admin(url.pathname.slice(11), req);
    if (url.pathname === '/api/logout') { const sid = url.searchParams.get('sid'); if (sid) this.sql.exec(`DELETE FROM sessions WHERE sid = ?`, sid); return json({ ok: true }); }
    if (url.pathname === '/api/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket erwartet' }, 426);
      const who = this.who(url.searchParams.get('sid')); if (!who) return json({ error: 'nicht angemeldet' }, 401);
      if (this.ctx.getWebSockets().length >= 60) return json({ error: 'voll' }, 503);
      const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
      const id = crypto.randomUUID().slice(0, 8);
      this.ctx.acceptWebSocket(server);
      const gm = this.gOf(who.nlc); server.serializeAttachment({ id, name: who.name, nlc: who.nlc, gid: gm ? gm.gid : 0, gt: gm ? gm.tag : '', look: null, st: null, seen: Date.now() });
      const others = this.live().filter(w => w !== server).map(w => w.deserializeAttachment()).filter(a => a && a.st).map(a => ({ id: a.id, name: a.name, gid: a.gid, gt: a.gt, look: a.look, ...a.st }));
      server.send(JSON.stringify({ t: 'welcome', id, gid: gm ? gm.gid : 0, gt: gm ? gm.tag : '', players: others, count: this.live().length, admin: this.isAdm(who.nlc), owner: ADMINS.has(who.nlc) }));
      this.broadcast({ t: 'count', count: this.live().length });
      return new Response(null, { status: 101, webSocket: client });
    }
    // Eigene Basen: Grundstücke (jeder Spieler höchstens eins)
    if (url.pathname === '/api/plots') return json({ plots: this.sql.exec(`SELECT pid, name, data FROM plots`).toArray().map(r => ({ pid: r.pid, owner: r.name, pieces: JSON.parse(r.data || '[]') })) });
    if (url.pathname.startsWith('/api/plot/') && req.method === 'POST') {
      let b; try { b = await req.json(); } catch (e) { return json({ error: 'json' }, 400); }
      const who = this.who(b.sid); if (!who) return json({ error: 'Bitte anmelden (Online-Modus), um eine Basis zu bauen.' }, 401);
      const pid = Number(b.pid); if (!Number.isInteger(pid) || pid < 0 || pid > 63) return json({ error: 'Unbekanntes Grundstück' }, 400);
      const row = this.sql.exec(`SELECT pid, nlc, name, data FROM plots WHERE pid = ?`, pid).toArray()[0];
      const act = url.pathname.slice(10);
      if (act === 'claim') {
        if (row) return json({ error: row.nlc === who.nlc ? 'Das ist schon deine Basis.' : `Dieses Grundstück gehört schon ${row.name}.`, owner: row.name, pieces: JSON.parse(row.data || '[]') });
        const mine = this.sql.exec(`SELECT pid FROM plots WHERE nlc = ?`, who.nlc).toArray()[0]; if (mine) return json({ error: 'Du hast schon eine Basis. Gib sie erst auf, um ein anderes Grundstück zu nehmen.' });
        // Schutz: hatte der Spieler hier schon einmal gebaut, kommt alles zurück
        const old = this.sql.exec(`SELECT data FROM plot_hist WHERE nlc = ? AND pid = ? ORDER BY n DESC, ts DESC LIMIT 1`, who.nlc, pid).toArray()[0]; const data = old ? old.data : '[]';
        this.sql.exec(`INSERT INTO plots VALUES (?,?,?,?,?)`, pid, who.nlc, who.name, data, Date.now());
        const pcs = JSON.parse(data); this.broadcast({ t: 'plot', pid, owner: who.name, pieces: pcs }); return json({ ok: true, owner: who.name, pieces: pcs, restored: pcs.length });
      }
      if (!row || row.nlc !== who.nlc) return json({ error: 'Das ist nicht dein Grundstück.' }, 403);
      if (act === 'abandon') { this.hist(who.nlc, pid, row.data); this.sql.exec(`DELETE FROM plots WHERE pid = ?`, pid); this.broadcast({ t: 'plot', pid, owner: null, pieces: [] }); return json({ ok: true }); }
      if (act === 'restore') { const h = this.sql.exec(`SELECT data, n FROM plot_hist WHERE nlc = ? AND pid = ? ORDER BY n DESC, ts DESC LIMIT 1`, who.nlc, pid).toArray()[0]; const cur = JSON.parse(row.data || '[]');
        if (!h || h.n <= cur.length) return json({ error: 'Es gibt keinen größeren gespeicherten Stand deiner Basis.' });
        this.hist(who.nlc, pid, row.data); this.sql.exec(`UPDATE plots SET data = ?, ts = ? WHERE pid = ?`, h.data, Date.now(), pid); const pcs = JSON.parse(h.data); this.broadcast({ t: 'plot', pid, owner: who.name, pieces: pcs }); return json({ ok: true, pieces: pcs, n: pcs.length }); }
      if (act === 'save') {
        if (!Array.isArray(b.pieces) || b.pieces.length > 750) return json({ error: 'Zu viele Bauteile' }, 400);
        const pieces = []; for (const q of b.pieces) { if (!Array.isArray(q) || typeof q[0] !== 'string' || !/^[a-z_]{2,16}$/.test(q[0])) continue; pieces.push([q[0], Math.round(num(q[1], -720, 720)), Math.round(num(q[2], -720, 720)), Math.round(num(q[3], 0, 3)), q[4] ? 1 : 0, q[5] ? 1 : 0]); }
        const oldN = JSON.parse(row.data || '[]').length;
        // Schutz: nie viele Bauteile auf einmal verlieren (z. B. durch einen fehlerhaften Spielstand)
        if (oldN - pieces.length > 25 && !b.force) return json({ error: `Schutz: ${oldN - pieces.length} Bauteile auf einmal entfernt – nicht gespeichert. Lade die Seite neu.`, pieces: JSON.parse(row.data || '[]') });
        if (pieces.length < oldN) this.hist(who.nlc, pid, row.data);
        this.sql.exec(`UPDATE plots SET data = ?, ts = ? WHERE pid = ?`, JSON.stringify(pieces), Date.now(), pid);
        this.broadcast({ t: 'plot', pid, owner: who.name, pieces }); return json({ ok: true });
      }
      return json({ error: 'unbekannt' }, 404);
    }
    if (url.pathname === '/api/ops' || url.pathname.startsWith('/api/ops/')) return this.ops(url, req);
    if (url.pathname === '/api/fun/top' || url.pathname === '/api/fun/rec') {
      let b = {}; if (req.method === 'POST') { try { b = await req.json(); } catch (e) { return json({ error: 'json' }, 400); } }
      const who = this.who(req.method === 'POST' ? b.sid : url.searchParams.get('sid')); if (!who) return json({ error: 'Bitte online anmelden.' }, 401);
      const k = String((req.method === 'POST' ? b.k : url.searchParams.get('k')) || ''); const D = FUN_REC[k]; if (!D) return json({ error: 'unbekannt' });
      const ord = D[0] > 0 ? 'ASC' : 'DESC';
      if (req.method === 'POST') { const v = num(b.val, D[1], D[2]); const old = this.sql.exec(`SELECT val FROM fun_rec WHERE k = ? AND nlc = ?`, k, who.nlc).toArray()[0];
        const better = !old || (D[0] > 0 ? v < old.val : v > old.val); if (better) this.sql.exec(`INSERT OR REPLACE INTO fun_rec VALUES (?,?,?,?,?)`, k, who.nlc, who.name, v, Date.now());
        const best = better ? v : old.val; const rank = this.sql.exec(`SELECT COUNT(*) AS n FROM fun_rec WHERE k = ? AND val ${D[0] > 0 ? '<' : '>'} ?`, k, best).toArray()[0].n + 1;
        if (better && rank <= 3) this.broadcast({ t: 'funrec', k, name: who.name, v, rank });
        return json({ ok: true, better, best, rank }); }
      const rows = this.sql.exec(`SELECT name, val FROM fun_rec WHERE k = ? AND nlc NOT IN (SELECT nlc FROM bans) ORDER BY val ${ord} LIMIT 10`, k).toArray(); const me = this.sql.exec(`SELECT val FROM fun_rec WHERE k = ? AND nlc = ?`, k, who.nlc).toArray()[0];
      return json({ ok: true, rows, me: me ? me.val : null });
    }
    if (url.pathname.startsWith('/api/group') || url.pathname === '/api/pay' || url.pathname.startsWith('/api/market') || url.pathname.startsWith('/api/notes') || url.pathname.startsWith('/api/chron')) return this.social(url, req);
    if (url.pathname === '/api/leaderboard') {
      const CAT = { score: 'score', kills: 'kills', enemies: 'enemies', days: 'days', missions: 'missions', looted: 'looted', bases: 'bases' };
      const col = CAT[url.searchParams.get('cat')] || 'score';
      const rows = this.sql.exec(`SELECT name, score, days, kills, looted, missions, enemies, bases, ts FROM scores WHERE tok NOT IN (SELECT 'acc:' || nlc FROM bans) ORDER BY ${col} DESC, score DESC LIMIT 50`).toArray();
      let me = null; const w = this.who(url.searchParams.get('sid'));
      if (w) { const r = this.sql.exec(`SELECT name, score, days, kills, looted, missions, enemies, bases FROM scores WHERE tok = ?`, 'acc:' + w.nlc).toArray()[0]; if (r) { me = r; me.place = this.sql.exec(`SELECT COUNT(*) AS n FROM scores WHERE ${col} > ?`, r[col]).toArray()[0].n + 1; } }
      const total = this.sql.exec(`SELECT COUNT(*) AS n FROM scores`).toArray()[0].n;
      return json({ cat: col, rows, me, total, online: this.live().length });
    }
    if (url.pathname === '/api/score' && req.method === 'POST') {
      let b; try { b = await req.json(); } catch (e) { return json({ error: 'json' }, 400); }
      const who = this.who(b.sid); if (!who) return json({ error: 'nicht angemeldet' }, 401);
      const tok = 'acc:' + who.nlc, name = who.name;
      const days = Math.floor(num(b.days, 1, 100000)), kills = Math.floor(num(b.kills, 0, 1e6)), looted = Math.floor(num(b.looted, 0, 1e6));
      const missions = Math.floor(num(b.missions, 0, 1e5)), enemies = Math.floor(num(b.enemies, 0, 1e6)), bases = Math.floor(num(b.bases, 0, 1e5));
      const score = kills * 10 + enemies * 25 + looted * 2 + missions * 50 + bases * 200 + (days - 1) * 100 + Math.floor(num(b.hours, 0, 24)) * 4;
      const old = this.sql.exec(`SELECT score, ts FROM scores WHERE tok = ?`, tok).toArray()[0];
      const now = Date.now();
      if (old && now - old.ts < 2000) return json({ ok: true, wait: true, best: old.score });
      if (!old) this.sql.exec(`INSERT INTO scores (tok, name, score, days, kills, looted, ts, missions, enemies, bases) VALUES (?,?,?,?,?,?,?,?,?,?)`, tok, name, score, days, kills, looted, now, missions, enemies, bases);
      else this.sql.exec(`UPDATE scores SET name=?, score=MAX(score,?), days=MAX(days,?), kills=MAX(kills,?), looted=MAX(looted,?), missions=MAX(COALESCE(missions,0),?), enemies=MAX(COALESCE(enemies,0),?), bases=MAX(COALESCE(bases,0),?), ts=? WHERE tok=?`, name, score, days, kills, looted, missions, enemies, bases, now, tok);
      const best = this.sql.exec(`SELECT score FROM scores WHERE tok = ?`, tok).toArray()[0].score;
      const rank = this.sql.exec(`SELECT COUNT(*) AS n FROM scores WHERE score > ?`, best).toArray()[0].n + 1;
      return json({ ok: true, score, best, rank });
    }
    return json({ error: 'nicht gefunden' }, 404);
  }
  who(sid) { if (typeof sid !== 'string' || !/^[a-f0-9]{48}$/.test(sid)) return null; const r = this.sql.exec(`SELECT a.nlc, a.name FROM sessions s JOIN accounts a ON a.nlc = s.nlc WHERE s.sid = ? AND a.nlc NOT IN (SELECT nlc FROM bans)`, sid).toArray()[0]; return r || null; }
  // Admin: Spieler sperren/entsperren, D-Mark verschenken
  async admin(act, req) {
    let b; try { b = await req.json(); } catch (e) { return json({ error: 'json' }, 400); }
    const me = this.who(b.sid); if (!me || !this.isAdm(me.nlc)) return json({ error: 'Keine Admin-Rechte' }, 403);
    const sockOf = nlc => this.ctx.getWebSockets().filter(w => { const a = w.deserializeAttachment(); return a && a.name && a.name.toLowerCase() === nlc; });
    if (act === 'list') { const online = [...new Set(this.live().map(w => w.deserializeAttachment()).filter(a => a && a.name).map(a => a.name))]; const adm = this.sql.exec(`SELECT name FROM admins ORDER BY ts`).toArray().map(r => r.name); const flag = online.map(n => ({ name: n, admin: this.isAdm(n.toLowerCase()), owner: ADMINS.has(n.toLowerCase()) })); const banned = this.sql.exec(`SELECT name FROM bans ORDER BY ts DESC`).toArray().map(r => r.name); return json({ ok: true, online, banned, admins: adm, flag, owner: ADMINS.has(me.nlc) }); }
    const name = String(b.name || '').trim(); const nlc = name.toLowerCase(); const acc = this.sql.exec(`SELECT nlc, name FROM accounts WHERE nlc = ?`, nlc).toArray()[0];
    if (!acc) return json({ error: `Kein Konto „${name.slice(0, 20)}“ gefunden` });
    if (act === 'grant') { if (!ADMINS.has(me.nlc)) return json({ error: 'Nur Haupt-Admins dürfen Admin-Rechte vergeben.' }, 403);
      if (ADMINS.has(nlc)) return json({ error: `${acc.name} ist Haupt-Admin – das lässt sich nicht ändern.` });
      if (b.on) { this.sql.exec(`INSERT OR REPLACE INTO admins VALUES (?,?,?,?)`, nlc, acc.name, me.name, Date.now()); this.sql.exec(`DELETE FROM bans WHERE nlc = ?`, nlc); }
      else this.sql.exec(`DELETE FROM admins WHERE nlc = ?`, nlc);
      this.sendTo(nlc, { t: 'adminset', on: b.on ? 1 : 0, by: me.name }); return json({ ok: true }); }
    if (act === 'ban') {
      if (b.on) { if (this.isAdm(nlc)) return json({ error: `${acc.name} ist Admin und kann nicht gebannt werden.` });
        this.sql.exec(`INSERT OR REPLACE INTO bans VALUES (?,?,?)`, nlc, acc.name, Date.now()); this.sql.exec(`DELETE FROM sessions WHERE nlc = ?`, nlc);
        for (const w of sockOf(nlc)) { try { w.send(JSON.stringify({ t: 'banned' })); w.close(4003, 'gebannt'); } catch (e) { } const a = w.deserializeAttachment(); if (a) this.broadcast({ t: 'leave', id: a.id }, w); }
        this.broadcast({ t: 'chat', id: 'admin', name: 'Admin', txt: acc.name + ' wurde gebannt.' }); return json({ ok: true }); }
      this.sql.exec(`DELETE FROM bans WHERE nlc = ?`, nlc); return json({ ok: true });
    }
    if (act === 'gift') { const caps = Math.floor(num(b.caps, 1, 1000000)); const ws = sockOf(nlc).filter(w => this.live().includes(w)); if (!ws.length) return json({ error: acc.name + ' ist gerade nicht online' });
      for (const w of ws) { try { w.send(JSON.stringify({ t: 'gift', caps, from: me.name })); } catch (e) { } } return json({ ok: true, caps }); }
    return json({ error: 'unbekannt' }, 404);
  }
  // Sicherungskopien der Basis (die 15 neuesten pro Spieler + immer die größte)
  hist(nlc, pid, data) { const n = JSON.parse(data || '[]').length; if (n < 3) return; this.sql.exec(`INSERT INTO plot_hist (nlc, pid, n, data, ts) VALUES (?,?,?,?,?)`, nlc, pid, n, data, Date.now());
    const keep = this.sql.exec(`SELECT id FROM plot_hist WHERE nlc = ? ORDER BY ts DESC LIMIT 15`, nlc).toArray().map(r => r.id); const big = this.sql.exec(`SELECT id FROM plot_hist WHERE nlc = ? ORDER BY n DESC LIMIT 1`, nlc).toArray()[0];
    if (big) keep.push(big.id); this.sql.exec(`DELETE FROM plot_hist WHERE nlc = ? AND id NOT IN (${keep.map(Number).join(',')})`, nlc); }
  gOf(nlc) { return this.sql.exec(`SELECT g.gid, g.name, g.tag, g.owner, g.open, m.role FROM gmembers m JOIN groups g ON g.gid = m.gid WHERE m.nlc = ?`, nlc).toArray()[0] || null; }
  toGroup(gid, msg) { const s = JSON.stringify(msg); for (const w of this.ctx.getWebSockets()) { const b = w.deserializeAttachment(); if (b && b.gid === gid) try { w.send(s); } catch (e) { } } }
  // Gruppe in offenen Verbindungen aktualisieren (Tag über dem Kopf, Gruppenchat)
  regroup(nlc) { const gm = this.gOf(nlc); for (const w of this.ctx.getWebSockets()) { const b = w.deserializeAttachment(); if (b && b.nlc === nlc) { b.gid = gm ? gm.gid : 0; b.gt = gm ? gm.tag : ''; w.serializeAttachment(b); try { w.send(JSON.stringify({ t: 'group', gid: b.gid, gt: b.gt })); } catch (e) { } this.broadcast({ t: 'gtag', id: b.id, gid: b.gid, gt: b.gt }, w); } } }
  isAdm(nlc) { return ADMINS.has(nlc) || !!this.sql.exec(`SELECT nlc FROM admins WHERE nlc = ?`, nlc).toArray()[0]; }
  sendTo(nlc, msg) { const s = JSON.stringify(msg); for (const w of this.ctx.getWebSockets()) { const b = w.deserializeAttachment(); if (b && b.nlc === nlc) try { w.send(s); } catch (e) { } } }
  async social(url, req) {
    const p = url.pathname; let b = {}; if (req.method === 'POST') { try { b = await req.json(); } catch (e) { return json({ error: 'json' }, 400); } }
    const who = this.who(req.method === 'POST' ? b.sid : url.searchParams.get('sid')); if (!who) return json({ error: 'Bitte online anmelden.' }, 401);
    const now = Date.now(); const onl = new Set(this.live().map(w => w.deserializeAttachment()).filter(a => a && a.nlc).map(a => a.nlc));
    // ----- Gruppen -----
    if (p === '/api/groups') { const gm = this.gOf(who.nlc); let mine = null;
      if (gm) mine = { gid: gm.gid, name: gm.name, tag: gm.tag, open: !!gm.open, owner: gm.owner === who.nlc, members: this.sql.exec(`SELECT nlc, name, role FROM gmembers WHERE gid = ? ORDER BY role DESC, name`, gm.gid).toArray().map(r => ({ name: r.name, boss: r.nlc === gm.owner, online: onl.has(r.nlc) })) };
      const list = this.sql.exec(`SELECT g.gid, g.name, g.tag, g.open, (SELECT COUNT(*) FROM gmembers m WHERE m.gid = g.gid) AS n FROM groups g ORDER BY n DESC LIMIT 60`).toArray().map(r => ({ gid: r.gid, name: r.name, tag: r.tag, open: !!r.open, n: r.n }));
      const inv = this.sql.exec(`SELECT g.gid, g.name, g.tag FROM ginvites i JOIN groups g ON g.gid = i.gid WHERE i.nlc = ?`, who.nlc).toArray();
      return json({ ok: true, mine, list, inv }); }
    if (p === '/api/market/list') { const rows = this.sql.exec(`SELECT id, nlc, name, item, price, ts FROM market ORDER BY ts DESC LIMIT 300`).toArray().map(r => ({ id: r.id, name: r.name, item: JSON.parse(r.item), price: r.price, ts: r.ts, mine: r.nlc === who.nlc, online: onl.has(r.nlc) }));
      const po = this.sql.exec(`SELECT caps, sold FROM payouts WHERE nlc = ?`, who.nlc).toArray()[0]; return json({ ok: true, markt: opMarkt(Math.floor(now / OP_SLOT)), rows, payout: po ? po.caps : 0, sold: po ? po.sold : 0 }); }
    // ----- Handgeschriebene Zettel in der Welt -----
    if (p === '/api/notes') return json({ ok: true, notes: this.sql.exec(`SELECT id, nlc, name, x, y, txt FROM notes WHERE nlc NOT IN (SELECT nlc FROM bans) ORDER BY ts DESC LIMIT 400`).toArray().map(r => ({ id: r.id, name: r.name, x: r.x, y: r.y, txt: r.txt, mine: r.nlc === who.nlc ? 1 : 0 })) });
    // ----- Weltchronik -----
    if (p === '/api/chron') return json({ ok: true, rows: this.sql.exec(`SELECT name, k, a, ts FROM chron WHERE nlc NOT IN (SELECT nlc FROM bans) ORDER BY id DESC LIMIT 80`).toArray() });
    if (req.method !== 'POST') return json({ error: 'POST erwartet' }, 405);
    if (p === '/api/chron/add') {
      const K = ['dog', 'boat', 'train', 'ws', 'snd', 'boss', 'kills', 'death', 'day', 'lv', 'secret', 'event', 'myst', 'coop']; const k = String(b.k || ''); if (!K.includes(k)) return json({ error: 'unbekannt' });
      const last = this.sql.exec(`SELECT MAX(ts) AS t FROM chron WHERE nlc = ?`, who.nlc).toArray()[0]; if (last && last.t && now - last.t < 15000) return json({ error: 'zu schnell' });
      const a = String(b.a || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 40);
      this.sql.exec(`INSERT INTO chron (nlc, name, k, a, ts) VALUES (?, ?, ?, ?, ?)`, who.nlc, who.name, k, a, now); this.sql.exec(`DELETE FROM chron WHERE id <= (SELECT MAX(id) - 500 FROM chron)`); return json({ ok: true }); }
    if (p === '/api/notes/add') {
      const txt = String(b.txt || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 160); if (!txt) return json({ error: 'Leerer Zettel.' });
      const last = this.sql.exec(`SELECT MAX(ts) AS t, COUNT(*) AS n FROM notes WHERE nlc = ?`, who.nlc).toArray()[0];
      if (last && last.t && now - last.t < 10000) return json({ error: 'Nicht so schnell – warte ein paar Sekunden.' });
      if (last && last.n >= 15) return json({ error: 'Du hast schon 15 Zettel verteilt. Nimm erst einen weg.' });
      this.sql.exec(`INSERT INTO notes (nlc, name, x, y, txt, ts) VALUES (?, ?, ?, ?, ?, ?)`, who.nlc, who.name, Math.round(num(b.x, -1e5, 1e5)), Math.round(num(b.y, -1e5, 1e5)), txt, now); return json({ ok: true }); }
    if (p === '/api/notes/del') {
      const r = this.sql.exec(`SELECT nlc FROM notes WHERE id = ?`, Math.floor(num(b.id, 0, 1e12))).toArray()[0]; if (!r) return json({ error: 'Zettel gibt es nicht mehr.' });
      if (r.nlc !== who.nlc && !this.isAdm(who.nlc)) return json({ error: 'Das ist nicht dein Zettel.' });
      this.sql.exec(`DELETE FROM notes WHERE id = ?`, Math.floor(num(b.id, 0, 1e12))); return json({ ok: true }); }
    if (p === '/api/group/create') {
      if (this.gOf(who.nlc)) return json({ error: 'Du bist schon in einer Gruppe.' });
      const name = cleanName(b.name).slice(0, 20), tag = String(b.tag || '').toUpperCase().replace(/[^A-Z0-9ÄÖÜ]/g, '').slice(0, 4);
      if (name.length < 3 || tag.length < 2) return json({ error: 'Name: mind. 3 Zeichen · Kürzel: 2–4 Buchstaben/Zahlen' });
      if (this.sql.exec(`SELECT gid FROM groups WHERE nlc = ? OR tag = ?`, name.toLowerCase(), tag).toArray()[0]) return json({ error: 'Name oder Kürzel ist schon vergeben.' });
      this.sql.exec(`INSERT INTO groups (nlc, name, tag, owner, open, ts) VALUES (?,?,?,?,?,?)`, name.toLowerCase(), name, tag, who.nlc, b.open ? 1 : 0, now);
      const gid = this.sql.exec(`SELECT gid FROM groups WHERE nlc = ?`, name.toLowerCase()).toArray()[0].gid;
      this.sql.exec(`INSERT OR REPLACE INTO gmembers VALUES (?,?,?,?,?)`, who.nlc, gid, who.name, 2, now); this.regroup(who.nlc); return json({ ok: true, gid });
    }
    if (p === '/api/group/join') {
      if (this.gOf(who.nlc)) return json({ error: 'Verlass erst deine jetzige Gruppe.' });
      const g = this.sql.exec(`SELECT * FROM groups WHERE gid = ?`, Math.floor(num(b.gid, 0, 1e9))).toArray()[0]; if (!g) return json({ error: 'Gruppe gibt es nicht mehr.' });
      const invited = this.sql.exec(`SELECT nlc FROM ginvites WHERE nlc = ? AND gid = ?`, who.nlc, g.gid).toArray()[0];
      if (!g.open && !invited) return json({ error: 'Diese Gruppe ist geschlossen – du brauchst eine Einladung.' });
      if (this.sql.exec(`SELECT COUNT(*) AS n FROM gmembers WHERE gid = ?`, g.gid).toArray()[0].n >= 20) return json({ error: 'Die Gruppe ist voll (20).' });
      this.sql.exec(`DELETE FROM ginvites WHERE nlc = ?`, who.nlc); this.sql.exec(`INSERT OR REPLACE INTO gmembers VALUES (?,?,?,?,?)`, who.nlc, g.gid, who.name, 0, now);
      this.regroup(who.nlc); this.toGroup(g.gid, { t: 'gchat', name: 'Gruppe', txt: who.name + ' ist beigetreten.' }); return json({ ok: true });
    }
    const gm = this.gOf(who.nlc);
    if (p === '/api/group/leave') { if (!gm) return json({ ok: true });
      this.sql.exec(`DELETE FROM gmembers WHERE nlc = ?`, who.nlc); this.regroup(who.nlc);
      if (gm.owner === who.nlc) { const nx = this.sql.exec(`SELECT nlc FROM gmembers WHERE gid = ? ORDER BY ts LIMIT 1`, gm.gid).toArray()[0];
        if (nx) { this.sql.exec(`UPDATE groups SET owner = ? WHERE gid = ?`, nx.nlc, gm.gid); this.sql.exec(`UPDATE gmembers SET role = 2 WHERE nlc = ?`, nx.nlc); }
        else { this.sql.exec(`DELETE FROM groups WHERE gid = ?`, gm.gid); this.sql.exec(`DELETE FROM ginvites WHERE gid = ?`, gm.gid); } }
      this.toGroup(gm.gid, { t: 'gchat', name: 'Gruppe', txt: who.name + ' hat die Gruppe verlassen.' }); return json({ ok: true }); }
    if (p === '/api/group/invite' || p === '/api/group/kick' || p === '/api/group/open') {
      if (!gm) return json({ error: 'Du bist in keiner Gruppe.' }); if (gm.owner !== who.nlc) return json({ error: 'Nur der Gruppenchef darf das.' });
      if (p === '/api/group/open') { this.sql.exec(`UPDATE groups SET open = ? WHERE gid = ?`, b.open ? 1 : 0, gm.gid); return json({ ok: true }); }
      const nlc = String(b.name || '').trim().toLowerCase(); const acc = this.sql.exec(`SELECT nlc, name FROM accounts WHERE nlc = ?`, nlc).toArray()[0]; if (!acc) return json({ error: 'Kein Spieler mit diesem Namen.' });
      if (p === '/api/group/invite') { this.sql.exec(`INSERT OR REPLACE INTO ginvites VALUES (?,?,?)`, nlc, gm.gid, now); this.sendTo(nlc, { t: 'ginvite', name: gm.name, tag: gm.tag, from: who.name }); return json({ ok: true }); }
      if (nlc === who.nlc) return json({ error: 'Du kannst dich nicht selbst rauswerfen.' });
      this.sql.exec(`DELETE FROM gmembers WHERE nlc = ? AND gid = ?`, nlc, gm.gid); this.regroup(nlc); this.sendTo(nlc, { t: 'gchat', name: 'Gruppe', txt: 'Du wurdest aus ' + gm.name + ' entfernt.' }); return json({ ok: true });
    }
    // ----- Marktplatz -----
    if (p === '/api/market/sell') { const it = b.item; const price = Math.floor(num(b.price, 1, 1000000));
      if (!it || typeof it.id !== 'string' || !/^[a-z0-9_]{2,24}$/.test(it.id)) return json({ error: 'Ungültiger Gegenstand' }, 400);
      const item = { id: it.id, q: Math.floor(num(it.q, 1, 9999)) }; if (it.ammo !== undefined) item.ammo = Math.floor(num(it.ammo, 0, 999)); if (it.fuel !== undefined) item.fuel = num(it.fuel, 0, 200);
      if (it.car !== undefined) { const c = opCar(it.car); if (!c || it.id !== 'fahrzeug') return json({ error: 'Ungültiges Fahrzeug' }, 400); item.car = c; item.q = 1; }
      if (Array.isArray(it.tr)) item.tr = it.tr.filter(t => typeof t === 'string' && /^[a-z]{2,16}$/.test(t)).slice(0, 2); if (typeof it.lg === 'string' && /^[a-z]{2,16}$/.test(it.lg)) item.lg = it.lg;
      if (this.sql.exec(`SELECT COUNT(*) AS n FROM market WHERE nlc = ?`, who.nlc).toArray()[0].n >= 8) return json({ error: 'Du kannst höchstens 8 Angebote gleichzeitig haben.' });
      if (this.sql.exec(`SELECT COUNT(*) AS n FROM market`).toArray()[0].n >= 400) return json({ error: 'Der Markt ist gerade voll.' });
      this.sql.exec(`INSERT INTO market (nlc, name, item, price, ts) VALUES (?,?,?,?,?)`, who.nlc, who.name, JSON.stringify(item), price, now); return json({ ok: true }); }
    if (p === '/api/market/buy' || p === '/api/market/cancel') { const id = Math.floor(num(b.id, 0, 1e12)); const r = this.sql.exec(`SELECT * FROM market WHERE id = ?`, id).toArray()[0];
      if (!r) return json({ error: 'Dieses Angebot gibt es nicht mehr.' });
      if (p === '/api/market/cancel') { if (r.nlc !== who.nlc) return json({ error: 'Nicht dein Angebot.' }, 403); this.sql.exec(`DELETE FROM market WHERE id = ?`, id); return json({ ok: true, item: JSON.parse(r.item) }); }
      if (r.nlc === who.nlc) return json({ error: 'Das ist dein eigenes Angebot.' });
      if (num(b.caps, 0, 1e9) < r.price) return json({ error: 'Nicht genug D-Mark.' });
      this.sql.exec(`DELETE FROM market WHERE id = ?`, id); const get = Math.floor(r.price * (opMarkt(Math.floor(now / OP_SLOT)) ? 1 : 0.95));
      this.sql.exec(`INSERT INTO payouts (nlc, caps, sold) VALUES (?,?,1) ON CONFLICT(nlc) DO UPDATE SET caps = caps + excluded.caps, sold = sold + 1`, r.nlc, get);
      const item = JSON.parse(r.item); this.sendTo(r.nlc, { t: 'sold', id: item.id, q: item.q, caps: get, buyer: who.name }); return json({ ok: true, item, price: r.price }); }
    if (p === '/api/market/collect') { const po = this.sql.exec(`SELECT caps FROM payouts WHERE nlc = ?`, who.nlc).toArray()[0]; const caps = po ? po.caps : 0; if (caps) this.sql.exec(`UPDATE payouts SET caps = 0 WHERE nlc = ?`, who.nlc);
      const tr = this.sql.exec(`SELECT frm, caps FROM transfers WHERE nlc = ? AND got = 0`, who.nlc).toArray(); if (tr.length) this.sql.exec(`UPDATE transfers SET got = 1 WHERE nlc = ? AND got = 0`, who.nlc);
      return json({ ok: true, caps, tr: tr.map(t => ({ from: t.frm, caps: t.caps })) }); }
    // ----- Geld an andere Spieler geben -----
    if (p === '/api/pay') { const caps = Math.floor(num(b.caps, 0, 1000000)); if (caps < 1) return json({ error: 'Gib einen Betrag ein.' });
      if (num(b.have, 0, 1e12) < caps) return json({ error: 'So viele D-Mark hast du nicht.' });
      const nlc = String(b.name || '').trim().toLowerCase(); const acc = this.sql.exec(`SELECT nlc, name FROM accounts WHERE nlc = ?`, nlc).toArray()[0]; if (!acc) return json({ error: 'Kein Spieler mit diesem Namen.' });
      if (nlc === who.nlc) return json({ error: 'Du kannst dir nicht selbst Geld geben.' });
      if (this.sql.exec(`SELECT COUNT(*) AS n FROM transfers WHERE frm = ? AND ts > ?`, who.name, now - 3600e3).toArray()[0].n >= 30) return json({ error: 'Zu viele Überweisungen – warte etwas.' });
      this.sql.exec(`INSERT INTO payouts (nlc, caps, sold) VALUES (?,?,0) ON CONFLICT(nlc) DO UPDATE SET caps = caps + excluded.caps`, nlc, caps);
      this.sql.exec(`INSERT INTO transfers (nlc, frm, caps, ts) VALUES (?,?,?,?)`, nlc, who.name, caps, now); this.sql.exec(`DELETE FROM transfers WHERE ts < ?`, now - 30 * 86400e3);
      this.sendTo(nlc, { t: 'paid', from: who.name, caps }); return json({ ok: true, caps, to: acc.name }); }
    return json({ error: 'unbekannt' }, 404);
  }
  // ---------- Etappe 9: gemeinsame Aktionen ----------
  opState(slot, nlc) {
    return opActive(slot).map(k => { const rows = this.sql.exec(`SELECT nlc, name, amt, claimed FROM ops WHERE slot = ? AND k = ?`, slot, k).toArray(); const rec = OP_REC[k];
      const prog = rec ? rows.length : rows.reduce((a, r) => a + r.amt, 0); const mine = rows.find(r => r.nlc === nlc);
      const top = rows.filter(r => r.amt > 0).sort((a, b) => rec ? rec * (a.amt - b.amt) : b.amt - a.amt).slice(0, 8).map(r => ({ name: r.name, v: Math.round(r.amt * 10) / 10 }));
      return { k, goal: OP_GOAL[k] || 0, prog: Math.round(prog), done: !rec && prog >= OP_GOAL[k], n: rows.length, mine: mine ? Math.round(mine.amt * 10) / 10 : 0, claimed: mine ? !!mine.claimed : false, top }; });
  }
  async ops(url, req) {
    const p = url.pathname; let b = {}; if (req.method === 'POST') { try { b = await req.json(); } catch (e) { return json({ error: 'json' }, 400); } }
    const who = this.who(req.method === 'POST' ? b.sid : url.searchParams.get('sid')); if (!who) return json({ error: 'Bitte online anmelden.' }, 401);
    const now = Date.now(), slot = Math.floor(now / OP_SLOT);
    if (p === '/api/ops') { const towns = Object.fromEntries(this.sql.exec(`SELECT fid, pts FROM towns`).toArray().map(r => [r.fid, r.pts]));
      return json({ ok: true, now, slot, ends: (slot + 1) * OP_SLOT, markt: opMarkt(slot), ops: this.opState(slot, who.nlc), prev: this.opState(slot - 1, who.nlc), towns }); }
    if (req.method !== 'POST') return json({ error: 'POST erwartet' }, 405);
    const last = this.opT.get(who.nlc) || 0; if (now - last < 800) return json({ error: 'zu schnell', wait: true }); this.opT.set(who.nlc, now);
    const k = String(b.k || '');
    if (p === '/api/ops/add') { if (!opActive(slot).includes(k) || OP_REC[k] || !OP_STEP[k]) return json({ error: 'Diese Aktion läuft gerade nicht.' });
      const amt = num(b.amt, 0, OP_STEP[k]); if (!(amt > 0)) return json({ error: 'nichts' });
      const before = this.sql.exec(`SELECT COALESCE(SUM(amt), 0) AS s FROM ops WHERE slot = ? AND k = ?`, slot, k).toArray()[0].s;
      this.sql.exec(`INSERT INTO ops (slot, k, nlc, name, amt, claimed, ts) VALUES (?,?,?,?,?,0,?) ON CONFLICT(slot, k, nlc) DO UPDATE SET amt = amt + excluded.amt, ts = excluded.ts`, slot, k, who.nlc, who.name, amt, now);
      const prog = before + amt, goal = OP_GOAL[k]; const done = prog >= goal;
      this.broadcast({ t: 'ops', k, prog: Math.round(prog), goal, by: who.name, done, fresh: done && before < goal });
      return json({ ok: true, prog: Math.round(prog), goal, done }); }
    if (p === '/api/ops/rec') { if (!opActive(slot).includes(k) || !OP_REC[k]) return json({ error: 'Dieser Wettbewerb läuft gerade nicht.' });
      const v = k === 'rennen' ? num(b.val, 20, 3600) : Math.floor(num(b.val, 0, 100000)); const old = this.sql.exec(`SELECT amt FROM ops WHERE slot = ? AND k = ? AND nlc = ?`, slot, k, who.nlc).toArray()[0];
      const better = !old || (OP_REC[k] > 0 ? v < old.amt : v > old.amt);
      if (better) { this.sql.exec(`INSERT OR REPLACE INTO ops (slot, k, nlc, name, amt, claimed, ts) VALUES (?,?,?,?,?,0,?)`, slot, k, who.nlc, who.name, v, now); this.broadcast({ t: 'opsrec', k, name: who.name, v }); }
      const rows = this.sql.exec(`SELECT amt FROM ops WHERE slot = ? AND k = ?`, slot, k).toArray(); const best = better ? v : old.amt; const rank = rows.filter(r => OP_REC[k] > 0 ? r.amt < best : r.amt > best).length + 1;
      return json({ ok: true, better, best, rank }); }
    if (p === '/api/ops/claim') { const sl = Math.floor(num(b.slot, 0, 1e9)); if (sl !== slot && sl !== slot - 1) return json({ error: 'Zu spät – diese Aktion ist schon zu lange vorbei.' });
      if (!opActive(sl).includes(k)) return json({ error: 'unbekannt' }); const mine = this.sql.exec(`SELECT amt, claimed FROM ops WHERE slot = ? AND k = ? AND nlc = ?`, sl, k, who.nlc).toArray()[0];
      if (!mine || !(mine.amt > 0)) return json({ error: 'Du hast hier nicht mitgemacht.' }); if (mine.claimed) return json({ error: 'Belohnung schon abgeholt.' });
      let caps, rank = 0; const rec = OP_REC[k];
      if (rec) { if (sl === slot) return json({ error: 'Der Wettbewerb läuft noch – die Belohnung gibt es, wenn er vorbei ist.' }); const rows = this.sql.exec(`SELECT amt FROM ops WHERE slot = ? AND k = ?`, sl, k).toArray(); rank = rows.filter(r => rec > 0 ? r.amt < mine.amt : r.amt > mine.amt).length + 1; caps = 150 + ([500, 300, 180][rank - 1] || 0); }
      else { const sum = this.sql.exec(`SELECT COALESCE(SUM(amt), 0) AS s FROM ops WHERE slot = ? AND k = ?`, sl, k).toArray()[0].s; if (sum < OP_GOAL[k]) return json({ error: 'Das gemeinsame Ziel wurde noch nicht erreicht.' }); caps = Math.round(200 + 600 * Math.min(1, (mine.amt / OP_GOAL[k]) * 3)); }
      this.sql.exec(`UPDATE ops SET claimed = 1 WHERE slot = ? AND k = ? AND nlc = ?`, sl, k, who.nlc); this.sql.exec(`DELETE FROM ops WHERE slot < ?`, slot - 48);
      return json({ ok: true, caps, rank }); }
    if (p === '/api/ops/town') { const fid = String(b.fid || ''); if (!/^[a-z0-9_]{2,16}$/.test(fid)) return json({ error: 'unbekannt' }); const amt = Math.floor(num(b.amt, 1, 2000));
      this.sql.exec(`INSERT INTO towns (fid, pts) VALUES (?, ?) ON CONFLICT(fid) DO UPDATE SET pts = pts + excluded.pts`, fid, amt); const pts = this.sql.exec(`SELECT pts FROM towns WHERE fid = ?`, fid).toArray()[0].pts;
      this.broadcast({ t: 'town', fid, pts, by: who.name, amt }); return json({ ok: true, pts }); }
    return json({ error: 'unbekannt' }, 404);
  }
  // Nur Verbindungen zählen, die sich in den letzten 20 s gemeldet haben; tote Verbindungen schließen
  live() { const now = Date.now(); return this.ctx.getWebSockets().filter(w => { const a = w.deserializeAttachment(); const age = now - ((a && a.seen) || 0); if (age > 60000) { try { w.close(1000, 'timeout'); } catch (e) { } return false; } return age < 20000; }); }
  // Nacht überspringen, sobald die Mehrheit der Spieler schläft
  sleepCheck(gone) { const live = this.live().filter(w => w !== gone); const sl = live.filter(w => { const a = w.deserializeAttachment(); return a && a.sl; }); const n = sl.length, total = live.length;
    if (n > 0 && n * 2 > total) { for (const w of sl) { const a = w.deserializeAttachment(); a.sl = false; w.serializeAttachment(a); } this.broadcast({ t: 'night', n, total }, gone); } else this.broadcast({ t: 'sleepv', n, total }, gone); }
  broadcast(msg, except) { const s = JSON.stringify(msg); for (const w of this.ctx.getWebSockets()) if (w !== except) { try { w.send(s); } catch (e) { } } }
  async webSocketMessage(ws, data) {
    if (typeof data !== 'string' || data.length > 2000) return;
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const a = ws.deserializeAttachment(); if (!a) return; a.seen = Date.now();
    if (m.t === 'st') {
      const st = { x: num(m.x, -1e5, 1e5), y: num(m.y, -1e5, 1e5), a: num(m.a, -100, 100), w: typeof m.w === 'string' ? m.w.slice(0, 16) : null, mv: m.mv ? 1 : 0, sp: m.sp ? 1 : 0, sn: m.sn ? 1 : 0, in: m.in ? 1 : 0, car: Number.isInteger(m.car) ? m.car : -1, ca: num(m.ca, -100, 100), z: Math.round(num(m.z, 0, 1500)), hp: num(m.hp, 0, 100), am: m.am ? 1 : 0, rd: typeof m.rd === 'string' ? m.rd.slice(0, 8) : '', ge: typeof m.ge === 'string' ? m.ge.slice(0, 10) : '', cr: typeof m.cr === 'string' ? m.cr.slice(0, 8) : '' };
      a.st = st; ws.serializeAttachment(a); this.broadcast({ t: 'st', id: a.id, name: a.name, gid: a.gid, gt: a.gt, ...st }, ws);
    } else if (m.t === 'hello') {
      a.look = m.look && typeof m.look === 'object' ? Object.fromEntries(Object.entries(m.look).slice(0, 24).map(([k, v]) => [String(k).slice(0, 12), typeof v === 'string' ? v.slice(0, 20) : typeof v === 'number' ? Math.max(0, Math.min(9, v | 0)) : !!v])) : null;
      ws.serializeAttachment(a); this.broadcast({ t: 'hello', id: a.id, name: a.name, look: a.look }, ws);
    } else if (m.t === 'ping') {
      ws.serializeAttachment(a); try { ws.send(JSON.stringify({ t: 'count', count: this.live().length })); } catch (e) { }
    } else if (m.t === 'sleep') {
      a.sl = !!m.on; ws.serializeAttachment(a); this.sleepCheck();
    } else if (m.t === 'shot') {
      this.broadcast({ t: 'shot', id: a.id, w: typeof m.w === 'string' ? m.w.slice(0, 16) : '' }, ws);
    } else if (m.t === 'chat') {
      const txt = String(m.txt || '').slice(0, 120).trim(); if (txt) this.broadcast({ t: 'chat', id: a.id, name: a.name, txt });
    } else if (m.t === 'gchat') {
      const txt = String(m.txt || '').slice(0, 160).trim(); if (txt && a.gid) this.toGroup(a.gid, { t: 'gchat', name: a.name, txt });
    } else if (m.t === 'ride') { // Mitfahren: Fahrer bekommt Bescheid
      const to = this.ctx.getWebSockets().find(w => { const b = w.deserializeAttachment(); return b && b.id === m.to; }); if (to) try { to.send(JSON.stringify({ t: 'ride', id: a.id, name: a.name, on: !!m.on })); } catch (e) { }
    } else if (m.t === 'carry') { // verletzten Mitspieler tragen
      const to = this.ctx.getWebSockets().find(w => { const b = w.deserializeAttachment(); return b && b.id === m.to; }); if (to) try { to.send(JSON.stringify({ t: 'carry', id: a.id, name: a.name, on: !!m.on })); } catch (e) { }
    } else if (m.t === 'kick') { // Fahrer wirft Mitfahrer raus
      const to = this.ctx.getWebSockets().find(w => { const b = w.deserializeAttachment(); return b && b.id === m.to; }); if (to) try { to.send(JSON.stringify({ t: 'kickride', name: a.name })); } catch (e) { }
    }
  }
  async webSocketClose(ws) { const a = ws.deserializeAttachment(); if (a) this.broadcast({ t: 'leave', id: a.id }, ws); this.broadcast({ t: 'count', count: this.live().filter(w => w !== ws).length }, ws); this.sleepCheck(ws); }
  async webSocketError(ws) { return this.webSocketClose(ws); }
}
