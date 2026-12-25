// Online play. Every player owns one small "presence" object that everyone in the room sees.
// Two carriers with the same interface: claude.ai rooms (when published there) or our own server.js.
// room = { set(patch), peers() -> [{id, me, d}], leave() }
const Net = (() => {
  async function viaClaude() {
    const lobby = await window.claude.use('room'); if (!lobby) return null;
    return {
      async join(code) {
        const r = await lobby.join('ptj-' + code.toLowerCase());
        return { set: p => { r.presence(p).catch(() => {}); }, peers: () => r.peers().filter(p => p.kind === 'viewer').map(p => ({ id: p.peer, me: p.sameTab, d: p.presence })), leave: () => { r.leave().catch(() => {}); } };
      },
      advertise: info => { lobby.presence({ open: info }).catch(() => {}); },
      open: () => lobby.peers().filter(p => !p.sameTab && p.presence.open).map(p => p.presence.open)
    };
  }
  // Phones cut the socket whenever the player switches apps (say, to send the room code to a friend).
  // So the socket is reopened on demand, and a player who drops out of a room slips back into the same seat.
  function viaServer() {
    const url = location.href.replace(/^http/, 'ws').replace(/[#?].*$/, ''), key = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    let ws = null, opening = null, room = null, wait = null, open = [], alive = 0, tries = 0, timer = 0;
    const send = m => ws?.readyState === 1 && ws.send(JSON.stringify(m)), sleep = ms => new Promise(r => setTimeout(r, ms));
    function drop(w) { if (w !== ws) return; ws = null; w.onclose = w.onmessage = null; w.close(); retry(); }
    // One socket at a time; resolves once the server has said hello. A sleeping free host can take a minute to wake.
    function ready(ms) {
      if (ws?.readyState === 1) return Promise.resolve();
      return opening ||= new Promise((ok, no) => {
        const w = new WebSocket(url), t = setTimeout(() => w.close(), ms);
        w.onclose = () => { clearTimeout(t); no(Error('closed')); if (w === ws) drop(w); };
        w.onmessage = e => { const m = JSON.parse(e.data); alive = Date.now(); if (m.hi) { clearTimeout(t); ws = w; ok(); } else if (w === ws) got(m); };
      }).finally(() => { opening = null; });
    }
    function got(m) {
      if (m.open) open = m.open;
      if (m.in && wait) { wait(m); wait = null; }
      if (!room) return;
      if (m.p) { const o = room.P.get(m.p[0]) || {}; room.P.set(m.p[0], { ...o, ...m.p[1] }); }
      if (m.bye) room.P.delete(m.bye);
    }
    async function seat(code, ms) {
      for (let n = 0; ; n++) {
        await ready(ms);
        const w = ws, m = await Promise.race([new Promise(ok => { wait = ok; send({ join: code, key }); }), sleep(5000)]);
        if (m) return m;
        if (w) drop(w); if (n) throw Error('timeout');   // the socket looked open but was dead: once more on a fresh one
      }
    }
    async function retry() {
      if (!room || timer) return; const r = room; timer = 1;
      while (room === r && ws?.readyState !== 1) {
        if (tries > 9) { r.lost = 1; break; }
        await sleep(Math.min(8000, 500 * 2 ** tries++));
        try { const m = await seat(r.code, 30000); if (room !== r) break; const mine = r.P.get(r.id); r.P = new Map(m.in); r.id = m.you; r.P.set(r.id, mine); r.dirty = {}; send({ set: mine }); if (r.ad) send({ ad: r.ad }); tries = 0; } catch {}
      }
      timer = 0; if (room && room !== r) retry();
    }
    async function wake() {   // back in the foreground: is the socket still real?
      if (document.hidden) return; tries = 0; const w = ws; if (!w) return retry();
      const t = Date.now(); send({ hb: 1 }); await sleep(3000); if (alive < t) drop(w);
    }
    document.addEventListener('visibilitychange', wake); addEventListener('online', wake);
    addEventListener('pagehide', e => { if (!e.persisted) send({ leave: 1 }); });   // really closing: free the seat now
    const api = {
      async join(code) {
        code = code.toLowerCase(); const m = await seat(code, 70000), r = room = { code, id: m.you, P: new Map(m.in), dirty: {}, timer: 0, ad: null }; tries = 0; r.P.set(r.id, {});
        const flush = () => { r.timer = 0; if (room !== r || ws?.readyState !== 1) return; send({ set: r.dirty }); r.dirty = {}; };
        return { set: p => { r.P.set(r.id, { ...r.P.get(r.id), ...p }); Object.assign(r.dirty, p); if (!r.timer) r.timer = setTimeout(flush, 33); }, peers: () => [...r.P].map(([id, d]) => ({ id, me: id === r.id, d })), leave: () => { send({ leave: 1 }); if (room === r) room = null; }, lost: () => r.lost };
      },
      advertise: info => { if (room) room.ad = info; send({ ad: info }); }, open: () => open
    };
    return ready(20000).then(() => api);
  }
  const connect = async () => { try { return window.claude?.use ? await viaClaude() : /^http/.test(location.protocol) ? await viaServer() : null; } catch { return null; } };
  return { connect };
})();
