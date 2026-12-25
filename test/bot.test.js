// Bots play whole shifts with the real movement physics; nobody touches a key. `node test/bot.test.js [job]`
const S = require('../public/js/sim.js'), Bot = require('../public/js/bot.js'), assert = require('assert'), only = process.argv[2];
function shift(j, m, n, seed, mode = 0, log, lv = 1, sg = 0) {
  let a = seed; Math.random = () => { a = a * 16807 % 2147483647; return a / 2147483647; };
  const G = S.create(j, m, mode, n, seed, sg), L = G.L, dt = 1 / 60, B = L.spawns.slice(0, n).map((s, i) => Object.assign(S.newBody(...s), { slot: i, g: 0, t: 0, w: 0, k: 0, u: 0, lk: (i + seed) % 6, m: Bot.make() })); let falls = 0, no = 0, seen = 0, st; const evs = {};
  while (!G.over && G.t < 400) {
    st = S.snapshot(G); st.e.forEach(e => { if (e[0] > seen) { seen = e[0]; if (e[1] === 'no') no++; evs[e[1]] = (evs[e[1]] || 0) + 1; } });
    const chief = S.isBoss(sg) ? [S.boss(L, G.t)] : []; B.forEach(b => {
      b.wet = st.v && st.v[0] === 1; const i = Bot.step(b.m, L, st, b, b.slot, b.lk, G.t, dt, B.filter(o => o !== b).map(o => Bot.claim(o.m, st, o.slot)), lv, mode === 1 ? B.filter(o => o.slot % 2 !== b.slot % 2 && !(o.dead > 0)) : []), was = b.dead; b.tele = 0;
      const boost = (st.p[b.slot]?.[3] > 0 ? 1.6 : 1) * (st.b[mode === 1 ? b.slot % 2 : 0][1] > 0 ? 1.3 : 1) * (st.b[mode === 1 ? b.slot % 2 : 0][4] > 0 ? .55 : 1);
      if (G.t >= 0) { S.jolt(b, st.kb[b.slot]); S.move(L, b, i, dt, G.t, [...B.filter(o => o !== b && !o.dead), ...chief], boost); } if (b.dead > was) falls++; b.w = i.w; b.g += i.g; b.k += i.k; b.u += i.u;
      if (log && b.slot === 0 && b.m.g?.txt !== b.last) { b.last = b.m.g?.txt; console.log(G.t.toFixed(1), b.last || 'idle', b.x.toFixed(1), b.y.toFixed(1), st.h[0]); }
    });
    S.step(G, dt, B.map(b => ({ x: b.x, y: b.y, dx: b.dx, dy: b.dy, w: b.w, g: b.g, t: 0, z: b.dead > 0, s: b.dn, k: b.k, u: b.u, lk: b.lk })));
  }
  return { sc: G.sc[0] + G.sc[1], d: G.done, miss: G.miss, falls, no, z: G.z, evs, both: G.sc };
}
if (process.env.LOG) { console.log(shift(+only, +process.env.LOG[0], +process.env.LOG[1] || 1, 77, 0, 1)); process.exit(); }
module.exports = { shift, S };
if (!process.env.LIB) S.JOBS.forEach((job, j) => { if (only !== undefined && +only !== j) return; job.maps.forEach((map, m) => {
  for (const lv of [0, 1, 2]) console.log(map.name.padEnd(20), 'lv' + lv, [1, 2, 4].map(n => { const r = [77, 154, 231].map(s => shift(j, m, n, s, 0, 0, lv)), av = k => (r.reduce((v, q) => v + q[k], 0) / 3).toFixed(0), min = Math.min(...r.map(q => q.d)); assert(process.env.SOFT || min >= 1 + (lv > 0), `${n} bots stall on ${map.name}: ${min}`); return `${n}: ฿${av('sc')} jobs ${min}+ falls ${av('falls')} no ${av('no')} (${S.targets(n, j, m)})`; }).join(' | '));
  const t = shift(j, m, 4, 9, 1), o = shift(j, m, 2, 9, 2); assert(t.d > 1 && o.d > 1, 'team/overtime ' + map.name); console.log('  team', t.both.join(':'), 'jobs', t.d, 'shoves', t.evs.shove || 0, 'slips', t.evs.slip || 0, 'thefts', t.evs.steal || 0, 'glue', t.evs.glue || 0);
}); });
