// Food that does not fit the first order goes to another order, or waits on a counter for the next one. It is not thrown away. `node test/rest.test.js`
const S = require('../public/js/sim.js'), Guide = require('../public/js/guide.js'), assert = require('assert'), J = id => S.JOBS.findIndex(j => j.id === id);
function ask(id, orders, h, table = [], rack) {                    // the arrow for one player holding h
  const G = S.create(J(id), 0, 0, 1, 7), L = G.L, T = L.st.filter(s => s.k === 'table'), st = S.snapshot(G), [x, y] = L.spawns[0]; st.h = [h]; st.o = orders.map((n, i) => [i + 1, n, 60 + i, 90, id === 'fix' ? i + 1 : 0, 0]);
  if (rack) st.s = st.s.map(q => L.st[q[0]].k === 'rack' ? [q[0], 0, 0, rack] : q); table.forEach((c, i) => st.s.push([T[i].n, 0, 0, c])); const g = Guide.next(L, st, { x, y }, h, 1, 0); return { ...g, k: g.s < 0 ? 'floor' : L.st[g.s].k, a: g.s < 0 ? '' : L.st[g.s].a, tables: T.length };
}
// the player's screenshot: a double sausage pizza while the orders are sausage+pineapple, sausage, pineapple, sausage+mushroom x2
let g = ask('pizza', ['zac', 'za', 'zc', 'zabb'], 'yaa'); assert.equal(g.k, 'table'); assert.equal(g.rest, 1);
// the finished one for the second or fourth order is served, never binned
for (const h of ['za', 'zabb']) assert.equal(ask('pizza', ['zac', 'za', 'zc', 'zabb'], h).k, 'out'); assert.deepEqual([ask('pizza', ['zac', 'zabb'], 'yab')].map(g => [g.k, g.a]), [['src', 'qb']]);
for (const [id, need, h, next, back] of [['pizza', 'zc', 'zab', 'zab', 'zab'], ['pizza', 'zc', 'yaa', 'zaab', 'yaa'], ['boba', 'Ea1', 'Eb2', 'Eb2', 'Eb2'], ['boba', 'Ea1', 'Cb2', 'Eb2', 'Cb2'], ['noodle', 'Sa1', 'Sb2', 'Sb2', 'Sb2'], ['bloom', 'wa', 'wbc', 'wbc', 'wbc'], ['bloom', 'wa', 'fb', 'wb', 'fb'], ['ware', 'Za1', 'Zbc2', 'Zbc2', 'Zbc2'], ['ware', 'Za1', 'Jbc', 'Zbc2', 'Jbc'], ['ware', 'Za1', 'Kb', 'Zb2', 'Kb'], ['fix', 'pr', 't1', 't1', 't1'], ['fix', 'pr', 'pb', 'pg', 'pb']]) {
  const w = [id, need, h].join(' '), a = ask(id, [need], h); assert.equal(a.k, 'table', w + ' -> ' + a.txt); assert.equal(a.rest, 1, w);
  const b = ask(id, [next], '', [back]); assert.equal(b.k, 'table', `${w}: not picked up again for ${next}: ${b.txt}`); assert.equal(b.ic, back);
  const c = ask(id, [need], '', [back]); assert(c.act && c.k !== 'table', `${w}: the waiting item stops the work: ${c.txt}`);
}
assert.equal(ask('noodle', ['Sa1'], 'Sb2', [], 'U1').k, 'bin', 'the last clean bowl is needed'); assert.equal(ask('pizza', ['zc'], 'zab', Array(ask('pizza', [], '').tables - 2).fill('zbb')).k, 'bin', 'full counters');
for (const [id, h] of [['pizza', 'zx'], ['wash', 'lx'], ['bloom', 'xx']]) assert.equal(ask(id, [], h).k, 'bin'); assert.equal(ask('ware', ['Za1'], 'ga').k, 'src');
console.log('ok: other orders first, then the counter, the bin last');
