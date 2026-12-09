// Fallout Empire – Server: liefert das Spiel aus, Online-Modus (WebSocket) und Rangliste.
import { DurableObject } from 'cloudflare:workers';
import SITE from './site.js';

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' };
function serve(path) { if (path === '/' || path === '') path = '/index.html'; const body = SITE[path]; if (body === undefined) return new Response('Nicht gefunden', { status: 404 }); const ext = path.split('.').pop(); return new Response(body, { headers: { 'content-type': TYPES[ext] || 'text/plain', 'cache-control': ext === 'html' ? 'no-cache' : 'public, max-age=300' } }); }

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const cleanName = n => String(n || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 16) || 'Überlebender';
const okToken = t => typeof t === 'string' && /^[a-f0-9]{32}$/.test(t);
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fe:' + t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/ping') return json({ fe: 1 });
      const stub = env.LOBBY.get(env.LOBBY.idFromName('ratingen'));
      return stub.fetch(req);
    }
    return serve(url.pathname);
  }
};

export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scores (tok TEXT PRIMARY KEY, name TEXT, score INTEGER, days INTEGER, kills INTEGER, looted INTEGER, ts INTEGER)`);
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/api/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket erwartet' }, 426);
      const token = url.searchParams.get('token'); if (!okToken(token)) return json({ error: 'token' }, 400);
      if (this.ctx.getWebSockets().length >= 60) return json({ error: 'voll' }, 503);
      const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
      const id = crypto.randomUUID().slice(0, 8);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ id, name: cleanName(url.searchParams.get('name')), look: null, st: null });
      const others = this.ctx.getWebSockets().filter(w => w !== server).map(w => w.deserializeAttachment()).filter(a => a && a.st).map(a => ({ id: a.id, name: a.name, look: a.look, ...a.st }));
      server.send(JSON.stringify({ t: 'welcome', id, players: others, count: this.ctx.getWebSockets().length }));
      this.broadcast({ t: 'count', count: this.ctx.getWebSockets().length });
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === '/api/leaderboard') {
      const rows = this.sql.exec(`SELECT name, score, days, kills, looted, ts FROM scores ORDER BY score DESC LIMIT 50`).toArray();
      return json({ rows, online: this.ctx.getWebSockets().length });
    }
    if (url.pathname === '/api/score' && req.method === 'POST') {
      let b; try { b = await req.json(); } catch (e) { return json({ error: 'json' }, 400); }
      if (!okToken(b.token)) return json({ error: 'token' }, 400);
      const tok = await sha(b.token), name = cleanName(b.name);
      const days = Math.floor(num(b.days, 1, 100000)), kills = Math.floor(num(b.kills, 0, 1e6)), looted = Math.floor(num(b.looted, 0, 1e6));
      const score = kills * 10 + looted * 2 + (days - 1) * 100 + Math.floor(num(b.hours, 0, 24)) * 4;
      const old = this.sql.exec(`SELECT score, ts FROM scores WHERE tok = ?`, tok).toArray()[0];
      const now = Date.now();
      if (old && now - old.ts < 5000) return json({ ok: false, wait: true });
      if (!old) this.sql.exec(`INSERT INTO scores VALUES (?,?,?,?,?,?,?)`, tok, name, score, days, kills, looted, now);
      else if (score > old.score) this.sql.exec(`UPDATE scores SET name=?, score=?, days=?, kills=?, looted=?, ts=? WHERE tok=?`, name, score, days, kills, looted, now, tok);
      else this.sql.exec(`UPDATE scores SET name=?, ts=? WHERE tok=?`, name, now, tok);
      const rank = this.sql.exec(`SELECT COUNT(*) AS n FROM scores WHERE score > ?`, Math.max(score, old ? old.score : 0)).toArray()[0].n + 1;
      return json({ ok: true, score, best: Math.max(score, old ? old.score : 0), rank });
    }
    return json({ error: 'nicht gefunden' }, 404);
  }
  broadcast(msg, except) { const s = JSON.stringify(msg); for (const w of this.ctx.getWebSockets()) if (w !== except) { try { w.send(s); } catch (e) { } } }
  async webSocketMessage(ws, data) {
    if (typeof data !== 'string' || data.length > 2000) return;
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const a = ws.deserializeAttachment(); if (!a) return;
    if (m.t === 'st') {
      const st = { x: num(m.x, -1e5, 1e5), y: num(m.y, -1e5, 1e5), a: num(m.a, -100, 100), w: typeof m.w === 'string' ? m.w.slice(0, 16) : null, mv: m.mv ? 1 : 0, sp: m.sp ? 1 : 0, sn: m.sn ? 1 : 0, in: m.in ? 1 : 0, car: Number.isInteger(m.car) ? m.car : -1, ca: num(m.ca, -100, 100), hp: num(m.hp, 0, 100), am: m.am ? 1 : 0 };
      a.st = st; ws.serializeAttachment(a); this.broadcast({ t: 'st', id: a.id, name: a.name, ...st }, ws);
    } else if (m.t === 'hello') {
      a.name = cleanName(m.name); a.look = m.look && typeof m.look === 'object' ? Object.fromEntries(Object.entries(m.look).slice(0, 12).map(([k, v]) => [String(k).slice(0, 12), typeof v === 'string' ? v.slice(0, 20) : !!v])) : null;
      ws.serializeAttachment(a); this.broadcast({ t: 'hello', id: a.id, name: a.name, look: a.look }, ws);
    } else if (m.t === 'shot') {
      this.broadcast({ t: 'shot', id: a.id, w: typeof m.w === 'string' ? m.w.slice(0, 16) : '' }, ws);
    } else if (m.t === 'chat') {
      const txt = String(m.txt || '').slice(0, 120).trim(); if (txt) this.broadcast({ t: 'chat', id: a.id, name: a.name, txt });
    }
  }
  async webSocketClose(ws) { const a = ws.deserializeAttachment(); if (a) this.broadcast({ t: 'leave', id: a.id }, ws); this.broadcast({ t: 'count', count: this.ctx.getWebSockets().length - 1 }, ws); }
  async webSocketError(ws) { return this.webSocketClose(ws); }
}
