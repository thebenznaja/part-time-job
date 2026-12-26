// Static files + a tiny relay. The game itself runs in the room host's browser.
const http = require('http'), fs = require('fs'), path = require('path'), { WebSocketServer } = require('ws');
const ROOT = path.join(__dirname, 'public'), PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400).end(); return; }
  const f = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403).end(); return; }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404).end('not found'); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': /\.(webp|png)$/.test(f) ? 'public, max-age=86400' : 'no-cache' }).end(b); });
});
const wss = new WebSocketServer({ server, maxPayload: 8192 }), rooms = new Map(); let next = 1;   // ids start with 'u': 'p2' already means the second player on one keyboard
const tell = (w, m) => w.readyState === 1 && w.send(typeof m === 'string' ? m : JSON.stringify(m));
const cast = (room, m, not) => { const s = JSON.stringify(m); room.forEach(w => w !== not && tell(w, s)); };
const GRACE = +process.env.GRACE || 60000;   // how long a dropped player keeps their seat
const lobby = () => { const open = [...rooms.values()].flatMap(r => [...r]).filter(w => w.ad).map(w => w.ad).slice(0, 20), s = JSON.stringify({ open }); wss.clients.forEach(w => !w.room && tell(w, s)); };
function leave(w) { const r = rooms.get(w.room); if (r) { r.delete(w); cast(r, { bye: w.id }); if (!r.size) rooms.delete(w.room); } w.room = null; w.data = {}; if (w.ad) { w.ad = null; } lobby(); }
wss.on('connection', w => {
  w.id = 'u' + next++; w.data = {}; w.alive = true; w.budget = 120; tell(w, { hi: w.id }); lobby();
  w.on('pong', () => w.alive = true); w.on('error', () => {});
  w.on('close', () => { if (w.room) setTimeout(() => { if (w.room) leave(w); }, GRACE); });
  w.on('message', b => {
    if (--w.budget < 0) return; let m; try { m = JSON.parse(b); } catch { return; } if (!m || typeof m !== 'object') return;
    if (typeof m.join === 'string' && /^[a-z0-9]{2,12}$/.test(m.join)) {
      if (w.room) leave(w); const r = rooms.get(m.join) || new Set(), key = typeof m.key === 'string' && m.key.length >= 16 ? m.key.slice(0, 64) : null, old = key && [...r].find(o => o.key === key);
      if (old) { r.delete(old); old.room = null; w.id = old.id; w.data = old.data; w.ad = old.ad; old.terminate(); }   // same player on a new socket
      else { if (r.size >= 12) return; w.id = 'u' + next++; }
      rooms.set(m.join, r); w.key = key; tell(w, { you: w.id, in: [...r].map(o => [o.id, o.data]) }); r.add(w); w.room = m.join; if (!old) cast(r, { p: [w.id, {}] }, w); lobby();
    }
    if (m.set && typeof m.set === 'object' && w.room) { const d = { ...w.data, ...m.set }; if (JSON.stringify(d).length > 8000) return; w.data = d; cast(rooms.get(w.room), { p: [w.id, m.set] }, w); }
    if (m.leave) leave(w);
    if (m.hb) tell(w, { hb: 1 });
    if ('ad' in m) { w.ad = w.room && m.ad && typeof m.ad === 'object' ? m.ad : null; lobby(); }
  });
});
setInterval(() => wss.clients.forEach(w => { w.budget = Math.min(120, w.budget + 60); }), 1000);
setInterval(() => wss.clients.forEach(w => { if (!w.alive) return w.terminate(); w.alive = false; w.ping(); }), 20000);
server.listen(PORT, () => console.log('Part Time Job: http://localhost:' + PORT));
