// Computer teammates. A bot follows the same quest helper as the players and moves with the same physics,
// so it returns a normal input ({x, y, w, g, k, u}) every frame. Only the host runs bots. Pure logic (no DOM).
const Bot = (() => {
  const S0 = typeof Sim !== 'undefined' ? Sim : require('./sim.js'), G0 = typeof Guide !== 'undefined' ? Guide : require('./guide.js');
  // speed: walking, react: pause before each press, rest: pause after it, cast: seconds between skill/item checks (0 = never)
  const LEVELS = [
    { name: 'เด็กฝึกงาน', desc: 'ช้าหน่อย ไม่ใช้สกิล', speed: .5, react: .9, rest: 1.5, cast: 0 },
    { name: 'พนักงานขยัน', desc: 'ช่วยกำลังดี ใช้สกิลบ้าง', speed: .66, react: .5, rest: .8, cast: 6 },
    { name: 'มือโปร', desc: 'เร็วมาก แบกทีมได้', speed: .88, react: .2, rest: .08, cast: 1 }
  ];

  const open = (L, x, y) => { for (const [a, b] of [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]]) { const t = L.tiles[Math.floor(y + b) * L.W + Math.floor(x + a)]; if (!t || t.k === 'solid' || t.k === 'void' || !S0.conn(L, Math.floor(y) * L.W + Math.floor(x), Math.floor(y + b) * L.W + Math.floor(x + a))) return false; } return true; };
  const clear = (L, x, y, X, Y) => { const n = Math.ceil(Math.hypot(X - x, Y - y) / .2); for (let i = 1; i <= n; i++) if (!open(L, x + (X - x) * i / n, y + (Y - y) * i / n)) return false; return true; };

  // What the other bots are already on their way to do counts as done, so two bots never chase one thing.
  function masked(L, st, claims) {
    const m = { ...st, h: [...st.h], s: st.s.map(q => [...q]), f: [...st.f], o: [...st.o] };
    for (const g of claims) {
      if (!g) continue;
      if (g.s < 0) { const i = m.f.findIndex(f => Math.hypot(f[1] - g.x, f[2] - g.y) < .4); if (i >= 0) m.h.push(m.f.splice(i, 1)[0][3]); continue; }
      const s = L.st[g.s], q = m.s.find(q => q[0] === g.s);
      if (s.k === 'src') m.h.push(s.a); else if (s.k === 'bay') m.o = m.o.filter(o => o[0] !== g.o);
      else if (q && q[3] && g.act === 'g' && ['pot', 'rack', 'ret', 'nest', 'cow', 'bed', 'pond'].includes(s.k)) { const a = q[3].split(','); m.h.push(a.pop()); q[3] = a.join(); if (!a.length) q[1] = q[2] = 0; }
      else if (s.k === 'bed') { if (q) q[1] = 9; else m.s.push([g.s, 9, 0, '']); }                    // being dug
      else if (s.k === 'pond') { m.h.push('vf'); if (q) q[3] = 'x'; else m.s.push([g.s, 0, 0, 'x']); }
      else if (s.k === 'well') m.s.forEach(b => { if (L.st[b[0]].k === 'bed' && b[1] === 2) b[1] = 3; });
      else if (q && S0.AUTO[s.k]) { if (g.act === 'g' && q[3]) { m.h.push(...q[3].split(',')); q[3] = ''; } q[1] = 1; }
      else if (q && q[3]) { m.h.push(...q[3].split(',')); q[3] = ''; q[1] = 0; }
    }
    return m;
  }
  const make = () => ({ think: 0, g: null, r: null, i: 1, wait: -1, rest: 0, stuck: 0, lx: 0, ly: 0, side: 0, sd: 1, cast: 5, shv: 4 });

  function decide(m, L, st, b, slot, t, claims) {
    const h = st.h[slot] || ''; let g = G0.next(L, h ? st : masked(L, st, claims), b, h, t, slot);
    if (!g.act && g.ic !== 'crow') {                               // nothing to do: fetch a gift, or go home and stay out of the way
      const F = G0.field(L, b.x, b.y), near = ([x, y]) => F.D[Math.floor(y) * L.W + Math.floor(x)], p = st.p[slot];
      const gift = p && p[2] < 0 && (st.i || []).map(a => [near([a[1], a[2]]), a]).filter(a => a[0] < 9).sort((a, c) => a[0] - c[0])[0], home = L.spawns[slot % L.spawns.length];
      if (gift) g = { s: -1, x: gift[1][1], y: gift[1][2], act: '', walk: 1 }; else g = { s: -1, x: near(home) < 99 ? home[0] : b.x, y: near(home) < 99 ? home[1] : b.y, act: '', walk: 1 };
    }
    m.g = g; m.r = g.drop ? { pts: [] } : G0.route(L, b, g, t); m.i = 1;
  }

  // One skill or item press when it would really help.
  function powers(L, st, slot, h, lk, far, foes) {
    const p = st.p[slot], o = st.o, late = o.some(a => a[2] < a[3] * .4), team = st.b; let k = 0, u = 0; if (!p || !o.length) return [0, 0];
    const last = h && ('ZnwzESL'.includes(h[0]) || h[0] === 'F' && o.some(a => a[1] === h) || L.job.id === 'fix' && /^(t1|e1|p)/.test(h));
    if (p[0] <= 0) k = [st.s.some(q => { const s = L.st[q[0]].k; return S0.AUTO[s] && q[1] === 1 && q[2] < .5 || (s === 'plot' && q[1] === 2 || s === 'bed' && q[1] === 3) && q[2] < .5; }), far > 5, late, st.s.some(q => q[3] && S0.process(L.job, L.st[q[0]], q[3].split(',')[0])), h && (/^l[abc][012]$/.test(h) || h[0] === 's' || h[0] === 'j' || h[0] === 'm' && h[2] < '3' || ['t0', 'e0', 'd0', 'o0', 'U0'].includes(h) || /^(y[abc]|H.|C.\d|N.0|U.[1-3])/.test(h) && o.some(a => a[1].slice(1) === h.slice(1) || h[0] === 'N') || L.job.id === 'ware' && h[0] === 'J' && o.some(a => a[1].slice(1, -1) === h.slice(1))), last && !p[4]][lk] ? 1 : 0;
    if (p[2] >= 0) u = [true, far > 4, late, last, late, foes.some(f => f.d < 5), foes.some(f => f.d < 2.8), !h && foes.some(f => st.h[f.n]), foes.length][p[2]] ? 1 : 0; return [k, u];
  }

  // L level, st snapshot, b body, claims = goals of the other bots with free hands, foes = the other team's bodies in a team match
  function step(m, L, st, b, slot, lk, t, dt, claims, lv = 1, foes = []) {
    const V = LEVELS[lv] || LEVELS[1], SPEED = V.speed, out = { x: 0, y: 0, w: 0, g: 0, k: 0, u: 0, dash: 0 }, h = st.h[slot] || ''; if (t < 0 || st.x || b.dead > 0 || b.stun > 0) { m.g = null; m.think = .2; return out; }
    m.think -= dt; m.rest -= dt; m.cast -= dt; m.shv -= dt; foes = foes.map(f => ({ n: f.slot, x: f.x, y: f.y, d: Math.hypot(f.x - b.x, f.y - b.y) }));
    // a rival walks past with something in their hands: shove, but not off a pier or into traffic
    const prey = V.cast && m.shv <= 0 && b.cd <= 0 && !h && foes.find(f => st.h[f.n] && f.d < 1.15 && f.d > .1); if (prey) { const x = (prey.x - b.x) / prey.d, y = (prey.y - b.y) / prey.d; if (clear(L, b.x, b.y, b.x + x * 1.9, b.y + y * 1.9)) { m.shv = V.cast + 14; out.x = x; out.y = y; out.dash = 1; return out; } }
    if (m.rest > 0 && L.tiles[Math.floor(b.y) * L.W + Math.floor(b.x)]?.k !== 'void') return out;
    if (!m.g || m.think <= 0 || b.tele) { m.think = .22; decide(m, L, st, b, slot, t, claims); }
    if (V.cast && m.cast <= 0) { m.cast = V.cast; [out.k, out.u] = powers(L, st, slot, h, lk, m.r.d || 0, foes); if (out.k || out.u) m.think = Math.min(m.think, .08); }
    const g = m.g, r = m.r, on = Math.floor(b.y) * L.W + Math.floor(b.x), wet = L.tiles[on]?.k === 'void'; let tx = b.x, ty = b.y, sp = SPEED;
    const go = (x, y, s = SPEED) => { tx = x; ty = y; sp = s; }, press = () => { if (m.wait < 0) m.wait = V.react; else if ((m.wait -= dt) <= 0) { out.g = 1; m.wait = -1; m.rest = V.rest * (.6 + Math.random() * .8); m.think = .1; } };
    if (L.src.movers && (r.txt || wet)) {                          // ride the raft
      const raft = L.src.movers.map(a => [a, S0.mover(a, t)]).sort((p, q) => Math.abs(p[1][1] + 1 - b.y) - Math.abs(q[1][1] + 1 - b.y))[0], [X, Y] = raft[1], right = g.x > L.W / 2, later = S0.mover(raft[0], t + .7)[0];
      const left = x => x < 5.12, rite = x => x > 7.88;
      if (wet) (right ? rite(X) : left(X)) ? go(right ? 10.6 : 4.4, Y + 1) : go(X + 1, Y + 1); else { const mine = b.x < L.W / 2, dock = mine ? left(X) && left(later) : rite(X) && rite(later), edge = mine ? 4.45 : 10.55; dock && Math.abs(b.y - Y - 1) < .5 ? go(X + 1, Y + 1) : go(edge, Y + 1); }
    } else if (g.drop) { const a = S0.target(L, b); if (!a) press(); else { const c = L.spawns[slot % L.spawns.length]; go(c[0], c[1]); } }
    else {
      const P = r.pts || []; while (m.i < P.length - 1 && Math.hypot(P[m.i][0] - b.x, P[m.i][1] - b.y) < .3) m.i++;
      let i = Math.min(m.i, Math.max(0, P.length - 1)); while (i < P.length - 1 && Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) < 1.5 && clear(L, b.x, b.y, ...P[i + 1])) i++;
      const end = P.length ? P[P.length - 1] : [b.x, b.y], close = i >= P.length - 1 && Math.hypot(end[0] - b.x, end[1] - b.y);
      if (g.s < 0) {                                               // something on the floor, or a place to stand
        const d = Math.hypot(g.x - b.x, g.y - b.y), a = S0.target(L, b);
        if (d > (g.walk ? .3 : .45)) close !== false && close < .3 ? go(g.x, g.y) : go(...(P[i] || [g.x, g.y])); else if (g.act === 'g') { if (a && (a.k === 'src' || st.s.some(q => q[0] === a.n && q[3]))) go(b.x * 2 - a.x - a.w / 2, b.y * 2 - a.y - a.h / 2, .35); else press(); }
      } else {
        const s = L.st[g.s], hit = S0.target(L, b)?.n === g.s;
        if (hit && (close === false || close < .75) && g.ic !== 'crow') { if (g.act === 'w') out.w = 1; else if (g.act === 'g' && !(g.hold && !S0.dockOpen(+s.a, t, L))) press(); }
        else if (close !== false && close < .3) { const x = Math.max(s.x + .5, Math.min(s.x + s.w - .5, b.x)), y = Math.max(s.y + .5, Math.min(s.y + s.h - .5, b.y)); if (g.ic !== 'crow') go(x, y, .5); }
        else if (P.length) go(...P[i]);
      }
    }
    // look both ways before crossing
    for (const c of L.src.cars || []) { const side = Math.sign(tx - b.x), gap = (c.x - b.x) * side; if (gap > (c.hw || .7) && gap < (c.hw || .7) + 1.05) for (let q = 0; q < 1; q += .1) if (Math.abs(S0.car(c, t + q)[1] - b.y) < (c.hl || 1.15) + .55) { tx = b.x; ty = b.y; break; } }
    const lead = L.src.glide || L.tiles[on]?.k === 'slip' ? .28 : b.wet ? .22 : L.tiles[on]?.k === 'road' ? .13 : .06, dx = tx - b.x, dy = ty - b.y; let x = dx - b.vx * lead, y = dy - b.vy * lead; const d = Math.hypot(x, y);
    if (d > .06 && (tx !== b.x || ty !== b.y)) {
      const v = Math.min(sp, sp === SPEED ? Math.max(.25, d * 2.4) : sp); out.x = x / d * v; out.y = y / d * v;
      // blocked by somebody: step aside for a moment
      if ((m.stuck += dt) > .6) { if (Math.hypot(b.x - m.lx, b.y - m.ly) < .2 && Math.hypot(dx, dy) > .5) { m.side = .45; m.sd = Math.random() < .5 ? 1 : -1; } m.stuck = 0; m.lx = b.x; m.ly = b.y; }
      if (m.side > 0) { m.side -= dt; const a = out.x * .3 - out.y * m.sd, c = out.y * .3 + out.x * m.sd; if (open(L, b.x + a * .5, b.y + c * .5)) { out.x = a; out.y = c; } }
    } else m.stuck = 0;
    return out;
  }
  // Goal other bots should leave alone: only while the hands are free.
  const claim = (m, st, slot) => !st.h[slot] && m.g && m.g.act ? m.g : null;
  return { LEVELS, make, step, claim };
})();
if (typeof module !== 'undefined') module.exports = Bot;
