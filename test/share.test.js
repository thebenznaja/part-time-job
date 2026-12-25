// A person who follows the arrow works next to bots: neither may go for the other's job. `node test/share.test.js [job]`
const S = require('../public/js/sim.js'), Guide = require('../public/js/guide.js'), Bot = require('../public/js/bot.js'), assert = require('assert'), only = process.argv[2];
function shift(j, m, n, seed, old) {
  let a = seed; Math.random = () => { a = a * 16807 % 2147483647; return a / 2147483647; };
  const G = S.create(j, m, 0, n, seed), L = G.L, dt = 1 / 60, B = L.spawns.slice(0, n).map((s, i) => Object.assign(S.newBody(...s), { slot: i, g: 0, t: 0, w: 0, k: 0, u: 0, lk: (i + seed) % 6, m: Bot.make() }));
  const me = B[0], who = Bot.person(); let tick = 0, ph = '', clash = 0, going = 0, turns = 0; me.m.ask = () => ({ ...who.g });
  while (!G.over && G.t < 400) {
    const st = S.snapshot(G), h = st.h[0], bots = B.slice(1).map(b => Bot.claim(b.m, st, b.slot)), g0 = who.g;
    if ((tick -= dt) <= 0 || h !== ph) {
      tick = .12; const g = old ? (who.g = Guide.next(L, st, me, h, G.t, 0)) : Bot.advise(who, L, st, me, 0, G.t, .12, bots), k = g.s < 0 ? '' : L.st[g.s].k;
      if (g0 && g0.act && !h && !ph && !Bot.same(g0, g)) turns++;    // sent somewhere else halfway
      if (g.act && !h && !['src', 'rack', 'ret'].includes(k)) { going++; if (bots.some(c => c && !c.h && Bot.same(c, g))) clash++; }   // baskets and bowl racks hold enough for two
    }
    ph = h; B.forEach(b => {
      const me0 = b === me, i = Bot.step(b.m, L, st, b, b.slot, b.lk, G.t, dt, me0 ? [] : B.filter(o => o !== b && o !== me).map(o => Bot.claim(o.m, st, o.slot)), 1, [], old || me0 ? [] : [who.c]);
      if (G.t >= 0) S.move(L, b, i, dt, G.t, B.filter(o => o !== b && !o.dead)); b.w = i.w; b.g += i.g; b.k += i.k; b.u += i.u;
    });
    S.step(G, dt, B.map(b => ({ x: b.x, y: b.y, dx: b.dx, dy: b.dy, w: b.w, g: b.g, t: 0, z: b.dead > 0, s: b.dn, k: b.k, u: b.u, lk: b.lk })));
  }
  return { sc: G.sc[0], d: G.done, miss: G.miss, clash: 100 * clash / Math.max(1, going), turns };
}
module.exports = { shift };
{ // one wet shirt in a washer: whoever is there first keeps it, the person wins otherwise, and an idle person holds nothing back
  const G = S.create(0, 0, 0, 2, 7), L = G.L, w = L.st.find(s => s.k === 'washer'), F = Guide.spot(L, Guide.field(L, ...L.spawns[0]), w)[0], by = { x: F % L.W + .5, y: Math.floor(F / L.W) + .5, w: 0, dx: 0, dy: -1 };
  const st = { ...S.snapshot(G), o: [[1, 'Fa', 80, 90, 10, 0]], s: [[w.n, 2, 0, 'la1']], f: [], h: ['', ''] }, far = { x: L.spawns[1][0], y: L.spawns[1][1], w: 0, dx: 0, dy: 1 }, go = c => { const m = Bot.person(); Bot.advise(m, L, st, by, 0, 1, .12, c); return m; };
  const mine = go([]); assert.equal(mine.g.s, w.n); assert.equal(mine.c.s, w.n);
  const bot = Bot.make(); Bot.step(bot, L, st, far, 1, 0, 1, 1 / 60, [], 1, [], [mine.c]); assert.notEqual(bot.g.s, w.n, 'a bot must leave the job to the person');
  const b2 = Bot.make(); Bot.step(b2, L, st, by, 1, 0, 1, 1 / 60, [], 1, [], []); const held = Bot.claim(b2, st, 1); assert.equal(held.s, w.n); assert.equal(held.f, 1);
  assert.notEqual(go([held]).g.s, w.n, 'the arrow must not point at a job a bot is standing at');
  for (let i = 0; i < 40; i++) Bot.advise(mine, L, st, by, 0, 1, .12, []); assert.equal(mine.c, null, 'an idle person blocks the team');
  assert.deepEqual(Bot.unpack(L, Bot.pack(held)), { ...held, x: Math.round(held.x * 100) / 100, y: Math.round(held.y * 100) / 100 }); for (const v of [0, null, [999, 1, 1, 'g'], [1, 'x', 1, 'g'], [1.5, 1, 1, 'g'], [1, 1, 1, 'z']]) assert.equal(Bot.unpack(L, v), null);
}
if (require.main === module) S.JOBS.forEach((job, j) => { if (only !== undefined && +only !== j) return; [0, 1, 2, 3].forEach(m => {
  const av = (n, old) => { const r = [77, 154].map(s => shift(j, m, n, s, old)); return ['sc', 'd', 'clash', 'turns'].map(k => r.reduce((v, q) => v + q[k], 0) / r.length); };
  const f = a => `฿${a[0].toFixed(0)} jobs ${a[1]} clash ${a[2].toFixed(1)}% turns ${a[3]}`;
  console.log(job.maps[m].name, [2, 4].map(n => { const v = av(n); assert(v[1] >= 2 && v[2] < 12, `${n} on ${job.maps[m].name}: ${f(v)}`); if (!process.env.OLD) return `${n}: ${f(v)}`; return `${n}: ${f(av(n, 1))} -> ${f(v)}`; }).join(' | '));
}); });
