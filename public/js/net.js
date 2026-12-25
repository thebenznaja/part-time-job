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
  function viaServer() {
    return new Promise(done => {
      let ws; try { ws = new WebSocket(location.href.replace(/^http/, 'ws').replace(/[#?].*$/, '')); } catch { return done(null); }
      const fail = setTimeout(() => { done(null); ws.close(); }, 20000); let me = null, room = null, wait = null, open = [];
      const send = m => ws.readyState === 1 && ws.send(JSON.stringify(m));
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.hi) { me = m.hi; clearTimeout(fail); done(api); }
        if (m.open) open = m.open;
        if (m.in && wait) { room = { P: new Map(m.in), dirty: {}, timer: 0 }; if (!room.P.has(me)) room.P.set(me, {}); wait(room); wait = null; }
        if (!room) return;
        if (m.p) { const o = room.P.get(m.p[0]) || {}; room.P.set(m.p[0], { ...o, ...m.p[1] }); }
        if (m.bye) room.P.delete(m.bye);
      };
      ws.onclose = () => { clearTimeout(fail); done(null); if (room) room.lost = 1; api.lost = 1; };
      const api = {
        async join(code) {
          const r = await new Promise((ok, no) => { wait = ok; send({ join: code.toLowerCase() }); setTimeout(() => no(Error("timeout")), 12000); });
          const flush = () => { r.timer = 0; send({ set: r.dirty }); r.dirty = {}; };
          return { set: p => { r.P.set(me, { ...r.P.get(me), ...p }); Object.assign(r.dirty, p); if (!r.timer) r.timer = setTimeout(flush, 33); }, peers: () => [...r.P].map(([id, d]) => ({ id, me: id === me, d })), leave: () => { send({ leave: 1 }); room = null; }, lost: () => r.lost };
        },
        advertise: info => send({ ad: info }), open: () => open
      };
    });
  }
  const connect = async () => { try { return window.claude?.use ? await viaClaude() : /^http/.test(location.protocol) ? await viaServer() : null; } catch { return null; } };
  return { connect };
})();
