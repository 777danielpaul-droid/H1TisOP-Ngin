// H!TisOP Online-Server: liefert das Spiel (dist/index.html) aus UND vermittelt Online-Kämpfe per WebSocket.
// Der Server kennt keine Spielregeln: er koppelt zwei Spieler (Raum-Code oder Schnellsuche) und reicht deren Nachrichten 1:1 weiter.
// Gerechnet wird auf beiden Geräten gleichzeitig (Lockstep, siehe src/core/netplay.js) – der Server hat dadurch kaum Last.
// Start: `npm start` (oder `node server/server.js`); Port aus der Umgebungsvariable PORT (Render setzt sie selbst), sonst 3000.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // ohne I und O (Verwechslung mit 1 / 0)
export const LIMITS = { maxPayload: 4096, ratePerSec: 400, burst: 600, maxSockets: 600, maxRooms: 300, idleUnpairedMs: 15 * 60 * 1000, heartbeatMs: 20000,
  maxPerIp: 8,                                   // gleichzeitige Verbindungen je Adresse (zwei Spieler hinter einem Router brauchen 2)
  ctlMax: 12, ctlWindowMs: 10000,                // Raum-/Suche-Befehle (host/join/quick/cancel/bye) je Verbindung und Zeitfenster
  strikesMax: 12, strikeWindowMs: 10000,         // ungültige Nachrichten je Zeitfenster, danach wird die Verbindung getrennt
  ipFailMax: 30, ipFailWindowMs: 10 * 60 * 1000, ipBlockMs: 10 * 60 * 1000 };   // Durchprobieren von Raum-Codes / Dauerfehler: Adresse wird kurz gesperrt

// Prüfung der Nachrichten, die der Server zwischen den beiden Spielern weiterreicht (Lockstep-Eingaben, Prüfwerte, Figurenwahl, Start, Ping). Gibt eine bereinigte Kopie zurück (nur bekannte Felder) oder null.
// Neue Nachrichtenarten im Spiel müssen hier ergänzt werden (sonst werden sie verworfen) – tests/online-security.test.js zeigt das.
const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const smallOk = (v, depth = 0) => {   // beliebige kleine Werte (z. B. cfg.tune): Zahlen/Texte/Wahrheitswerte/kurze Listen/kleine Objekte
  if (v === null || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') return v.length <= 64;
  if (depth >= 3) return false;
  if (Array.isArray(v)) return v.length <= 16 && v.every(x => smallOk(x, depth + 1));
  if (typeof v === 'object') { const k = Object.keys(v); return k.length <= 16 && k.every(x => /^[A-Za-z0-9_]{1,24}$/.test(x) && x !== '__proto__' && smallOk(v[x], depth + 1)); }
  return false;
};
const ID_RE = /^[A-Za-z0-9_]{1,24}$/;
export function cleanRelay(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  switch (d.t) {
    case 'i': return isInt(d.e, 0, 1e6) && isInt(d.f, 0, 1e8) && Array.isArray(d.a) && d.a.length >= 1 && d.a.length <= 64 && d.a.every(v => isInt(v, 0, 2047)) ? { t: 'i', e: d.e, f: d.f, a: d.a } : null;
    case 'h': return isInt(d.e, 0, 1e6) && isInt(d.f, 0, 1e8) && isInt(d.h, 0, 0xFFFFFFFF) ? { t: 'h', e: d.e, f: d.f, h: d.h } : null;
    case 'p': case 'q': return typeof d.ts === 'number' && Number.isFinite(d.ts) && d.ts >= 0 && d.ts < 1e14 ? { t: d.t, ts: d.ts } : null;
    case 'rdy': case 'rm': return isInt(d.e, 0, 1e6) ? { t: d.t, e: d.e } : null;
    case 'pick': return typeof d.id === 'string' && ID_RE.test(d.id) && isInt(d.skin, 0, 99) && typeof d.ready === 'boolean' ? { t: 'pick', id: d.id, skin: d.skin, ready: d.ready } : null;
    case 'go': {
      const c = d.cfg;
      if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
      if (!Array.isArray(c.ids) || c.ids.length !== 2 || !c.ids.every(x => typeof x === 'string' && ID_RE.test(x))) return null;
      if (!Array.isArray(c.skins) || c.skins.length !== 2 || !c.skins.every(x => isInt(x, 0, 99)) || !isInt(c.stage, 0, 99) || !isInt(c.e, 0, 1e6)) return null;
      if (!smallOk(c)) return null;
      return { t: 'go', cfg: c };
    }
    default: return null;
  }
}

export function startServer({ port = 3000, host = '0.0.0.0', distDir = path.join(ROOT, 'dist'), quiet = false, limits = {}, allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
  trustProxy = !!process.env.RENDER || process.env.TRUST_PROXY === '1', adminToken = process.env.ADMIN_TOKEN || '' } = {}) {
  const LIM = { ...LIMITS, ...limits };   // Tests dürfen die Grenzen anheben (sie rechnen schneller als in Echtzeit)
  const log = quiet ? () => {} : (...a) => console.log('[H!TisOP]', ...a);
  const rooms = new Map();      // code -> { host, guest, born }
  let queue = [];               // wartende Schnellsuche-Spieler
  const socks = new Set();
  const stats = { pairs: 0, started: Date.now() };

  // ---------- Sicherheit: Adressen, Sperren, Ereignisse (nur im Speicher; Adressen nur als kurzer Hash) ----------
  const salt = crypto.randomBytes(8).toString('hex'), hid = ip => crypto.createHash('sha256').update(salt + ip).digest('hex').slice(0, 8);
  const events = [], sec = { rejected: 0, strikes: 0, blocked: 0, adminDenied: 0, ipLimit: 0 };
  const ev = (kind, ip, detail = '') => { events.push({ at: Date.now(), kind, who: hid(ip || ''), detail: String(detail).slice(0, 80) }); if (events.length > 200) events.shift(); };
  const ipConns = new Map(), ipFails = new Map(), ipBlock = new Map();
  const ipOf = req => {   // hinter Render: letzte Adresse in x-forwarded-for (vom Render-Proxy angehängt, vom Spieler nicht fälschbar); sonst die echte Socket-Adresse
    let ip = req.socket.remoteAddress || '';
    if (trustProxy) { const xf = String(req.headers['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean); if (xf.length) ip = xf[xf.length - 1]; }
    return ip.replace(/^::ffff:/, '') || 'unbekannt';
  };
  const blocked = ip => { const u = ipBlock.get(ip); if (!u) return false; if (u <= Date.now()) { ipBlock.delete(ip); return false; } return true; };
  const failIp = (ip, why) => {
    const now = Date.now(); let f = ipFails.get(ip); if (!f || now - f.t > LIM.ipFailWindowMs) f = { n: 0, t: now };
    f.n++; ipFails.set(ip, f);
    if (f.n > LIM.ipFailMax) { ipBlock.set(ip, now + LIM.ipBlockMs); ipFails.delete(ip); sec.blocked++; ev('ip_blocked', ip, why); }
  };
  const snapshot = () => ({ ok: true, sockets: socks.size, rooms: rooms.size, queue: queue.length, pairs: stats.pairs, uptimeS: Math.round((Date.now() - stats.started) / 1000), ...sec, blockedIps: ipBlock.size, recent: events.slice(-50) });

  // ---------- HTTP: Spiel ausliefern ----------
  const cache = { tag: '', raw: null, br: null, gz: null, building: null };
  async function loadGame() {
    const file = path.join(distDir, 'index.html');
    if (!fs.existsSync(file)) return null;
    const st = fs.statSync(file), tag = `"${st.size.toString(16)}-${Math.round(st.mtimeMs).toString(16)}"`;
    if (cache.tag === tag && cache.raw) return cache;
    if (cache.building) return cache.building;
    cache.building = (async () => {
      const raw = fs.readFileSync(file);
      const [br, gz] = await Promise.all([
        new Promise((res, rej) => zlib.brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }, (e, b) => e ? rej(e) : res(b))),
        new Promise((res, rej) => zlib.gzip(raw, { level: 6 }, (e, b) => e ? rej(e) : res(b)))]);
      Object.assign(cache, { tag, raw, br, gz, building: null });
      return cache;
    })();
    return cache.building;
  }
  const http_ = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x'), p = url.pathname;
      if (p === '/healthz') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ ok: true, rooms: rooms.size, queue: queue.length, sockets: socks.size, pairs: stats.pairs, uptimeS: Math.round((Date.now() - stats.started) / 1000) })); }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      if (p === '/admin/stats') {   // Betriebsübersicht für Administratoren: nur mit ADMIN_TOKEN (Bearer), sonst gibt es die Adresse nicht
        if (!adminToken) { res.writeHead(404); return res.end(); }
        const ip = ipOf(req); if (blocked(ip)) { res.writeHead(429); return res.end(); }
        const got = String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''), h = x => crypto.createHash('sha256').update(x).digest();
        if (!crypto.timingSafeEqual(h(got), h(adminToken))) { sec.adminDenied++; ev('admin_denied', ip); failIp(ip, 'admin'); res.writeHead(401, { 'cache-control': 'no-store' }); return res.end(); }
        res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify(snapshot()));
      }
      if (p === '/' || p === '/index.html' || p === '/hitisop.html') {
        const g = await loadGame();
        if (!g) { res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('dist/index.html fehlt – bitte zuerst bauen: npm run build'); }
        if (req.headers['if-none-match'] === g.tag) { res.writeHead(304, { etag: g.tag }); return res.end(); }
        const ae = String(req.headers['accept-encoding'] || ''), enc = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : '';
        const body = enc === 'br' ? g.br : enc === 'gzip' ? g.gz : g.raw;
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': body.length, etag: g.tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', vary: 'accept-encoding', ...(enc ? { 'content-encoding': enc } : {}) });
        return res.end(req.method === 'HEAD' ? undefined : body);
      }
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Nicht gefunden');
    } catch (e) { try { res.writeHead(500); res.end('Fehler'); } catch (_) {} }
  });

  // ---------- WebSocket: Raum / Schnellsuche / Relay ----------
  const wss = new WebSocketServer({ server: http_, path: '/ws', maxPayload: LIM.maxPayload,
    // Optional: ALLOWED_ORIGINS="https://hit-isop.onrender.com,https://deinname.itch.io" -> fremde Webseiten können den Server nicht als Gratis-Relay nutzen. Ohne Liste (oder ohne Origin-Header, z. B. Tests) wird nichts geprüft.
    verifyClient: ({ origin }) => !allowedOrigins.length || !origin || allowedOrigins.includes(origin) });
  const send = (s, o) => { if (s.readyState === 1) s.send(typeof o === 'string' ? o : JSON.stringify(o)); };
  const newCode = () => { for (let k = 0; k < 200; k++) { let c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]; if (!rooms.has(c)) return c; } return null; };

  function unqueue(s) { queue = queue.filter(q => q !== s); }
  function closeRoom(s) {   // s war Gastgeber eines noch offenen Raums
    if (s.room && rooms.get(s.room) && rooms.get(s.room).host === s && !rooms.get(s.room).guest) rooms.delete(s.room);
    if (!s.peer) s.room = null;
  }
  function pair(host, guest, code) {
    host.peer = guest; guest.peer = host; host.role = 'host'; guest.role = 'guest'; host.room = guest.room = code || null; host.since = guest.since = Date.now(); stats.pairs++;
    send(host, { t: 'paired', role: 'host', code: code || null }); send(guest, { t: 'paired', role: 'guest', code: code || null });
    log('Paar gebildet', code || '(Schnellsuche)');
  }
  function unpair(s, notify = true) {   // beendet die Verbindung zum Gegner; beide Sockets bleiben offen und dürfen neu suchen
    const o = s.peer; if (!o) return;
    s.peer = null; o.peer = null; s.role = o.role = null;
    if (s.room) { rooms.delete(s.room); s.room = null; } if (o.room) { rooms.delete(o.room); o.room = null; }
    if (notify) send(o, { t: 'left' });
  }

  wss.on('connection', (ws, req) => {
    const ip = ipOf(req);
    if (blocked(ip)) { ws.close(1008, 'gesperrt'); return; }
    if (socks.size >= LIM.maxSockets) { ws.close(1013, 'voll'); return; }
    const nConn = ipConns.get(ip) || 0;
    if (nConn >= LIM.maxPerIp) { sec.ipLimit++; ev('ip_limit', ip); ws.close(1013, 'zu viele Verbindungen'); return; }
    ipConns.set(ip, nConn + 1); ws.ip = ip;
    const strike = why => {   // ungültige Nachricht: zählen; zu viele in kurzer Zeit -> trennen
      sec.strikes++; const n = Date.now(); ws.st = (ws.st || []).filter(x => n - x < LIM.strikeWindowMs); ws.st.push(n);
      if (ws.st.length >= LIM.strikesMax) { ev('strikes_close', ip, why); failIp(ip, 'strikes'); ws.close(1008, 'ungültige Nachrichten'); }
    };
    ws.alive = true; ws.fails = 0; ws.peer = null; ws.room = null; ws.role = null; ws.tokens = LIM.burst; ws.tAt = Date.now(); ws.since = Date.now();
    socks.add(ws);
    ws.on('pong', () => { ws.alive = true; });
    ws.on('message', (data, isBinary) => {
      if (isBinary) return;
      const now = Date.now(); ws.tokens = Math.min(LIM.burst, ws.tokens + (now - ws.tAt) * LIM.ratePerSec / 1000); ws.tAt = now;
      if (--ws.tokens < 0) { ws.close(1008, 'zu schnell'); return; }
      const raw = data.toString();
      let m; try { m = JSON.parse(raw); } catch (e) { strike('json'); return; }
      if (!m || typeof m.t !== 'string') { strike('form'); return; }
      if (m.t === 'host' || m.t === 'join' || m.t === 'quick' || m.t === 'cancel' || m.t === 'bye') {   // Raum-/Suche-Befehle: nicht im Sekundentakt
        ws.ctl = (ws.ctl || []).filter(x => now - x < LIM.ctlWindowMs);
        if (ws.ctl.length >= LIM.ctlMax) { strike('ctl'); return send(ws, { t: 'err', code: 'slow', msg: 'Bitte etwas langsamer.' }); }
        ws.ctl.push(now);
      }
      switch (m.t) {
        case 'x': {   // Spiel-Nachricht an den Gegner: nur bekannte Arten/Felder (cleanRelay), bereinigte Kopie wird weitergereicht; der Server wertet das Spiel nicht aus
          const d = cleanRelay(m.d); if (!d) { sec.rejected++; strike('relay'); return; }
          if (ws.peer) send(ws.peer, { t: 'x', d }); return;
        }
        case 'ping': send(ws, { t: 'pong', ts: typeof m.ts === 'number' && Number.isFinite(m.ts) ? m.ts : 0 }); return;
        case 'host': {
          if (ws.peer || ws.room || queue.includes(ws)) return send(ws, { t: 'err', code: 'busy', msg: 'Du bist schon in einem Raum oder in der Suche.' });
          if (rooms.size >= LIM.maxRooms) return send(ws, { t: 'err', code: 'full', msg: 'Der Server ist gerade voll.' });
          const code = newCode(); if (!code) return send(ws, { t: 'err', code: 'full', msg: 'Kein Raum-Code frei.' });
          rooms.set(code, { host: ws, guest: null, born: Date.now() }); ws.room = code; ws.role = 'host';
          return send(ws, { t: 'hosted', code });
        }
        case 'join': {
          if (ws.peer || ws.room || queue.includes(ws)) return send(ws, { t: 'err', code: 'busy', msg: 'Du bist schon in einem Raum oder in der Suche.' });
          const code = String(m.code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4), r = rooms.get(code);
          if (!r || r.host.readyState !== 1) { failIp(ip, 'join'); if (++ws.fails > 8) { ev('join_close', ip); ws.close(1008, 'zu viele Versuche'); return; } return send(ws, { t: 'err', code: 'noroom', msg: 'Diesen Raum gibt es nicht (mehr).' }); }   // Schutz vor Durchprobieren der Raum-Codes
          if (r.guest) return send(ws, { t: 'err', code: 'taken', msg: 'In diesem Raum ist schon jemand.' });
          if (r.host === ws) return;
          r.guest = ws; pair(r.host, ws, code); return;
        }
        case 'quick': {
          if (ws.peer || ws.room || queue.includes(ws)) return send(ws, { t: 'err', code: 'busy', msg: 'Du bist schon in einem Raum oder in der Suche.' });
          queue = queue.filter(q => q.readyState === 1);
          const o = queue.shift();
          if (o) pair(o, ws, null); else { queue.push(ws); send(ws, { t: 'queued' }); }
          return;
        }
        case 'cancel': unqueue(ws); closeRoom(ws); if (ws.room && !ws.peer) ws.room = null; send(ws, { t: 'idle' }); return;
        case 'bye': unpair(ws); send(ws, { t: 'idle' }); return;
        default: strike('type');
      }
    });
    ws.on('close', () => { socks.delete(ws); unqueue(ws); closeRoom(ws); unpair(ws); const c = (ipConns.get(ip) || 1) - 1; if (c > 0) ipConns.set(ip, c); else ipConns.delete(ip); });
    ws.on('error', () => {});
    send(ws, { t: 'hello', v: 1 });
  });

  const beat = setInterval(() => {   // Lebenszeichen (hält auch Render-Proxys wach) + tote Verbindungen / ewig Wartende aufräumen
    const now = Date.now();
    for (const s of socks) {
      if (!s.alive) { s.terminate(); continue; }
      s.alive = false; try { s.ping(); } catch (e) {}
      if (!s.peer && now - s.since > LIM.idleUnpairedMs) s.close(1000, 'Zeit abgelaufen');
    }
    for (const [k, v] of ipBlock) if (v <= now) ipBlock.delete(k);
    for (const [k, v] of ipFails) if (now - v.t > LIM.ipFailWindowMs) ipFails.delete(k);
  }, LIM.heartbeatMs);
  beat.unref();

  return new Promise((resolve) => {
    http_.listen(port, host, () => {
      const addr = http_.address();
      log(`läuft auf Port ${addr.port}`);
      resolve({ port: addr.port, http: http_, wss, rooms, stats, security: { sec, events, ipBlock, ipFails, ipConns, snapshot }, close: () => new Promise(r => { clearInterval(beat); for (const s of socks) s.terminate(); wss.close(); http_.close(() => r()); }) });
    });
  });
}

export function lanUrls(port) {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const i of list || []) if (i.family === 'IPv4' && !i.internal) out.push(`http://${i.address}:${port}`);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = +process.env.PORT || 3000;
  startServer({ port }).then(s => {
    console.log(`\n  H!TisOP Online-Server läuft.\n  Dieser Rechner:      http://localhost:${s.port}`);
    const l = lanUrls(s.port); if (l.length) console.log(`  Anderes Gerät (WLAN): ${l.join('   ')}\n`);
    const stop = () => { s.close().then(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref(); };
    process.on('SIGTERM', stop); process.on('SIGINT', stop);
  });
}
