// A bot that only ever does what the quest arrow says must finish jobs on every map.
const S = require('../public/js/sim.js'), Guide = require('../public/js/guide.js'), assert = require('assert');
function shift(j, m, n, seed, pro) {
  const G = S.create(j, m, 0, n, seed), L = G.L, B = L.spawns.slice(0, n).map(s => ({ x: s[0], y: s[1], dx: 0, dy: 1, w: 0, g: 0, t: 0, z: 0, busy: 0, log: [], k: 0, u: 0, lk: 0 })), dt = 1 / 30;
  while (!G.over) {
    if (pro) B.forEach((b, k) => { b.lk = (k + seed) % 6; if (G.t > 0 && G.P[k]) { if (G.P[k].cd <= 0 && G.ord.length) b.k ^= 1; if (G.P[k].it >= 0 && G.ord.length) b.u ^= 1; if (G.gf[0] && G.P[k].it < 0 && b.busy <= 0 && !b.todo && !b.plan) { G.P[k].it = G.gf[0].k; G.gf.shift(); b.busy = 1.4; } } });
    if (G.t > 0) B.forEach((b, k) => {
      b.busy -= dt; if (b.busy > 0) return; if (b.plan) { const q = b.plan; b.plan = null; Object.assign(b, q.at); b.busy = .15; b.todo = q.g; return; }
      if (b.todo) { const g = b.todo; b.todo = null; if (g.hold) return; if (g.act === 'g') { b.g++; b.busy = .25; } return; }
      const st = S.snapshot(G), h = st.h[k], g = Guide.next(L, st, b, h, G.t, k); assert(g && g.txt, 'no advice ' + L.src.name + ' ' + h); b.log.push(g.txt); b.w = g.act === 'w' ? 1 : 0;
      if (g.s < 0) { if (g.act === 'g') { const d = Math.hypot(g.x - b.x, g.y - b.y); if (g.drop) { const f = L.spawns.find(s => !S.target(L, { ...b, x: s[0], y: s[1] })) || L.spawns[0]; Object.assign(b, { x: f[0], y: f[1] }); b.g++; b.busy = .4; } else { b.plan = { at: { x: g.x, y: g.y - .3, dx: 0, dy: 1 }, g }; b.busy = d / 3.6 + .2; } } else b.busy = .3; return; }
      const s = L.st[g.s], F = Guide.field(L, b.x, b.y); let best = null, bd = 1e9;
      for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = (y + c) * L.W + x + a, t = L.tiles[i]; if (x + a < 0 || x + a >= L.W || !t || t.k === 'solid' || t.k === 'void') continue; const at = { x: x + a + .5 - a * .2, y: y + c + .5 - c * .2, dx: -a, dy: -c }; if (!S.conn(L, i, y * L.W + x) || S.target(L, at) !== s) continue; const d = F.D[i] === Infinity ? 30 + Math.abs(y - b.y) : F.D[i]; if (d < bd) { bd = d; best = at; } }
      assert(best, 'cannot stand at ' + s.k); if (Math.hypot(best.x - b.x, best.y - b.y) < .1) { Object.assign(b, best); b.busy = .1; b.todo = g; if (g.act === 'w') b.todo = null; } else { b.w = 0; b.plan = { at: best, g }; b.busy = bd / 3.4 + .2; }
    });
    S.step(G, dt, B);
  }
  return { sc: G.sc[0], d: G.done, m: G.miss, log: B[0].log };
}
S.JOBS.forEach((job, j) => (process.argv[2] === undefined || +process.argv[2] === j) && job.maps.forEach((map, m) => {   // node test/guide.test.js [job]
  const r = [1, 2, 4].map(n => { const a = [1, 2, 3, 4].map(s => shift(j, m, n, s * 77)); return { n, min: Math.min(...a.map(q => q.d)), mean: a.reduce((v, q) => v + q.d, 0) / 4, avg: a.reduce((v, q) => v + q.sc, 0) / 4, miss: a.reduce((v, q) => v + q.m, 0) / 4 }; });
  const pro = [1, 2, 4].map(n => [1, 2, 3, 4, 5, 6].reduce((v, s) => v + shift(j, m, n, s * 77, 1).sc, 0) / 6);
  console.log(map.name.padEnd(22), r.map(q => `${q.n}P: min jobs ${q.min} avg ฿${q.avg.toFixed(0)}, with skills+items ฿${pro[r.indexOf(q)].toFixed(0)} (stars ${S.targets(q.n, j, m)})`).join(' | ')); if (r[0].min < 3 && process.env.V) console.log('  LOW', shift(j, m, 1, 77).log.filter((a, i, l) => a !== l[i - 1]).slice(0, 40).join(' > '));
  r.forEach(q => assert(q.min >= 1 && q.mean >= 2, 'guide stalls on ' + map.name));
}));
