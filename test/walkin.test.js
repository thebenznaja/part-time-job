// Pickup mode: customers wait at numbered places along the counter. `node test/walkin.test.js`
process.env.LIB = 1; const { shift, S } = require('./bot.test.js'), assert = require('assert'), MODE = S.MODES.findIndex(m => m.id === 'walkin');
S.JOBS.forEach((job, j) => job.maps.forEach((map, m) => {
  const A = S.level(j, m), L = S.level(j, m, 0, S.variant(MODE)), fix = job.id === 'fix', outs = L.st.filter(s => s.k === 'out' || s.k === 'dock');
  assert(L.seats.length >= 3 && L.seats.length <= 4, 'places ' + map.name); if (!fix) assert.deepEqual(outs.map(s => [s.k, s.a, s.y + .5]), L.seats.map((s, i) => ['out', String(i + 1), s[1]]), 'one counter per place, nothing else takes orders: ' + map.name);
  const tools = L => L.st.filter(s => !['table', 'out', 'dock'].includes(s.k) || s.a === 'can').map(s => [s.k, s.a, s.x, s.y].join()).join(' '); assert.equal(tools(L), tools(A), 'no machine moves ' + map.name);
  assert(L.st.filter(s => s.k === 'table' && !s.a).length >= 2, 'tables left ' + map.name); assert.deepEqual(L.spawns, A.spawns, map.name);
  // nobody serves: places fill up one customer each, and never more customers than places
  const G = S.create(j, m, MODE, 4, 5), idle = L.spawns.map(s => ({ x: s[0], y: s[1], dx: 0, dy: 1, g: 0, t: 0 })); let top = 0;
  for (let i = 0; i < 60 * 100; i++) { S.step(G, 1 / 60, idle); const v = G.ord.map(o => o.v); assert(v.every(n => n >= 1 && n <= L.seats.length) && new Set(v).size === v.length, 'one customer per place'); top = Math.max(top, v.length); if (L.src.city) assert(G.gf.every(g => g.x < 12), 'gifts stay in the shop'); }
  assert.equal(top, L.seats.length, 'queue fills up ' + map.name); assert(G.miss > 0);
  for (const n of [1, 4]) { const r = shift(j, m, n, 77, MODE); assert(r.d >= 2 * n, `${n} bots on ${map.name}: ${r.d}`); }
}));
// food goes to the customer who ordered it, and to nobody else
{ const G = S.create(5, 0, MODE, 1, 7), u = { x: 1, y: 1, dx: 1, dy: 0, w: 0, g: 0, t: 0 }, run = s => { for (let i = 0; i < s * 60; i++) S.step(G, 1 / 60, [u]); }; run(3.6);
  G.ord = [{ id: 90, need: 'za', rem: 70, tot: 78, v: 3 }, { id: 91, need: 'zb', rem: 70, tot: 78, v: 1 }]; G.next = G.vT = 99; G.P[0].h = 'za';
  const give = a => { const s = G.L.st.find(s => s.k === 'out' && s.a === a); Object.assign(u, { x: s.x - .3, y: s.y + .5 }); u.g++; run(.05); };
  give('1'); assert.equal(G.P[0].h, 'za'); give('2'); assert.equal(G.P[0].h, 'za', 'nobody there'); give('3'); assert.equal(G.P[0].h, null); assert.deepEqual(G.ord.map(o => o.id), [91]); }
console.log('ok pickup mode: places, queue, right customer, bots');
