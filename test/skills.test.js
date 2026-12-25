// Every skill, item and gear effect, checked against the rules engine.
const S = require('../public/js/sim.js'), assert = require('assert');
function rig(j, lk, gr) { const G = S.create(j, 0, 0, 1, 5), u = { x: 7.5, y: 1.5, dx: 0, dy: 1, w: 0, g: 0, t: 0, z: 0, k: 0, u: 0, lk, gr }, run = s => { for (let i = 0; i < s * 60; i++) S.step(G, 1 / 60, [u]); }; run(3.6); G.gT = 1e9; G.next = 1e9; G.qT = 1e9; G.P[0].cd = 0; return { G, u, run, P: G.P[0], cast() { u.k++; run(.05); }, item(k) { G.P[0].it = k; u.u++; run(.05); } }; }
const ord = (need, rem = 30) => ({ id: 900 + Math.random(), need, rem, tot: 78, v: 0 }); let a;
a = rig(0, 0); a.cast(); assert(!a.P.cd, 'nothing to speed up: no cooldown'); let w = a.G.S.find(q => q.s.k === 'washer'); w.ph = 1; w.i = ['la0']; a.cast(); assert(w.p > .5 && a.P.cd > 20);
a = rig(0, 1); a.cast(); assert(a.P.fast > 5);
a = rig(0, 2); a.G.ord = [ord('Fa')]; a.cast(); assert(a.G.ord[0].rem > 47);
a = rig(0, 3); a.cast(); assert(a.G.B[0][0] > 7);
for (const [j, list, need] of [[0, ['la0', 'la1', 'la2', 'Fa']], [1, ['Kab', 'Jab', 'Zab2'], 'Zab2'], [2, ['sa', 'fa', 'wa']], [3, ['t0', 't1']], [4, ['mb0', 'mb1', 'mb2', 'mb3', 'nb2'], 'nb2'], [5, ['yab', 'zab']], [5, ['d0', 'y']], [6, ['Ca1', 'Ea1']], [6, ['o0', 'o1']], [7, ['Ub2', 'Sb2']], [7, ['U0', 'U1']], [8, ['ja', 'va']], [8, ['Hab', 'Lab']]]) { a = rig(j, 4); if (need) a.G.ord = [ord(need)]; a.P.h = list[0]; for (const n of list.slice(1)) { a.P.cd = 0; a.cast(); assert.equal(a.P.h, n); } a.P.cd = 0; a.cast(); assert.equal(a.P.cd, 0, 'finished item refuses'); }
a = rig(0, 5); a.cast(); a.G.ord = [ord('Fa')]; a.item(4); const dbl = a.G.sc[0]; a = rig(0, 5); a.G.ord = [ord('Fa')]; a.item(4); assert(Math.abs(dbl - 2 * a.G.sc[0]) <= 2 && dbl > 0); assert.equal(a.G.ord.length, 0); assert.equal(a.P.it, -1);
a = rig(0, 1); let l = a.G.left; a.item(0); assert(a.G.left > l + 9); a.item(1); assert(a.G.B[0][1] > 9); a.G.ord = [ord('Fa')]; a.item(2); l = a.G.ord[0].rem; a.run(5); assert.equal(a.G.ord[0].rem, l); a.item(3); assert(a.G.B[0][3] > 14);
a.P.it = -1; a.G.gf = [{ id: 1, x: 7.5, y: 1.6, k: 2, r: 9 }]; a.run(.05); assert.equal(a.P.it, 2, 'walk over a gift');
a = rig(0, 1, [9, -3, 'x', 2, 1]); assert.deepEqual(a.P.gr, [3, 0, 0, 2, 1], 'gear from the network is clamped'); assert(a.P.it >= 0, 'bag starts with an item');
a = rig(0, 1, [0, 0, 3]); a.cast(); assert(a.P.cd < 12);
// boss hearts, VIP pay and golden hour
{ const G = S.create(0, 0, 0, 1, 5, 8), p = S.newBody(7.5, 1.5); assert.deepEqual(G.z, [3, 0]); for (let i = 0; i < 60 * 12; i++) S.step(G, 1 / 60, [{ ...p, w: 0, g: 0, t: 0, z: 0 }]); assert(G.ord.some(o => o.vip === 2), 'boss places an order'); assert.equal(G.v, null); }
{ const pays = [0, 1].map(v => { const a = rig(0, 1); a.G.ord = [{ ...ord('Fa'), vip: v }]; a.item(4); return a.G.sc[0]; }); assert(Math.abs(pays[1] / pays[0] - 2.5) < .1, 'VIP pays 2.5x'); }
for (let j = 0; j < S.JOBS.length; j++) for (let m = 0; m < 4; m++) { const L = S.level(j, m); for (let t = 0; t < 90; t += .3) { const b = S.boss(L, t); assert(['floor', 'slip'].includes(L.tiles[Math.floor(b.y) * L.W + Math.floor(b.x)].k), 'boss stays on the floor ' + L.src.name); } }
assert.deepEqual(S.daily('2026-1-1').map(q => q.k), S.daily('2026-1-1').map(q => q.k)); assert.equal(new Set(S.daily('2026-1-2').map(q => q.k)).size, 3);
console.log('ok skills, items, gear');
