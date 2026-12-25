// Team matches: extra stations, shoving and sabotage items.
const S = require('../public/js/sim.js'), assert = require('assert');
// n players standing in a row on the wide floor of the first laundry map; bodies move like on a real device
function rig(mode = 1, n = 2) {
  const G = S.create(0, 0, mode, n, 5), B = Array.from({ length: n }, (_, i) => Object.assign(S.newBody(3.5 + i * .8, 1.6), { dx: 1, dy: 0, g: 0, t: 0, k: 0, u: 0 })); let inp = {};
  const run = s => { for (let i = 0; i < s * 60; i++) { B.forEach((b, k) => { S.jolt(b, G.P[k]?.kb); S.move(G.L, b, { x: 0, y: 0, ...inp[k] }, 1 / 60, G.t, B.filter(o => o !== b)); if (inp[k]) inp[k].dash = 0; }); S.step(G, 1 / 60, B.map(b => ({ x: b.x, y: b.y, dx: b.dx, dy: b.dy, w: 0, g: b.g, t: b.t, z: b.dead > 0, k: b.k, u: b.u, s: b.dn, lk: 0 }))); } };
  run(3.7); G.gT = G.next = G.vT = 1e9; G.gf = [];
  return { G, B, P: G.P, run, dash(k) { inp[k] = { dash: 1 }; run(.6); inp = {}; }, item(k, it) { G.P[k].it = it; B[k].u++; run(.05); }, evs: () => G.ev.map(e => e[1]) };
}
let a = rig(); a.P[1].h = 'la0'; let x = a.B[1].x; a.dash(0);
assert(a.B[1].x - x > 1.8, 'a rival flies: ' + (a.B[1].x - x)); assert.equal(a.P[1].h, null, 'and drops what they carry'); assert(a.G.fl.length === 1 && a.evs().includes('shove'));
{ const c = a.P[1].kb[0]; a.B[0].x = a.B[1].x - .8; a.run(.2); a.dash(0); assert.equal(a.P[1].kb[0], c, 'nobody is shoved twice in a row'); a.run(1.5); a.B[0].x = 3.5; a.B[1].x = 4.3; a.B.forEach(b => { b.y = 1.6; b.dy = b.vx = b.vy = 0; }); a.run(.1); a.dash(0); assert.equal(a.P[1].kb[0], c + 1); }
a = rig(); a.B[0].dx = -1; a.dash(0); assert.equal(a.P[1].kb[0], 0, 'dashing away shoves nobody');
a = rig(0); a.P[1].h = 'la0'; x = a.B[1].x; a.dash(0); assert(a.P[1].kb[0] === 1 && a.B[1].x - x > .5 && a.P[1].h === 'la0', 'a teammate is bumped but keeps the item');
a = rig(1, 3); a.B[1].y = 5.5; a.B[2].x = 4.3; a.P[2].h = 'la0'; a.run(.1); a.dash(0); assert(a.P[2].kb[0] === 1 && a.P[2].h === 'la0', 'same colour in a team match: bump only');
a = rig(); a.B[1].x = 7; a.run(.1); a.item(0, 5); assert(a.G.tr.length === 1 && a.P[0].it === -1); const [tr] = a.G.tr; a.B[0].x = tr.x; a.run(.1); assert.equal(a.G.tr.length, 1, 'own skin is harmless'); a.B[0].x = 9; a.P[1].h = 'Fa'; a.B[1].x = tr.x; a.run(.1); assert(!a.G.tr.length && !a.P[1].h && a.evs().includes('slip'));
a = rig(); a.P[1].h = 'Fa'; a.B[1].x = 5.6; a.run(.1); a.item(0, 6); assert(a.P[1].kb[0] === 1 && !a.P[1].h && a.P[0].it === -1); a = rig(); a.B[1].x = 12; a.run(.1); a.item(0, 6); assert.equal(a.P[0].it, 6, 'nobody in reach: glove stays');
a = rig(); a.item(0, 7); assert.equal(a.P[0].it, 7); a.P[1].h = 'Fa'; a.item(0, 7); assert(a.P[0].h === 'Fa' && !a.P[1].h);
a = rig(); a.item(0, 8); assert(a.G.B[1][4] > 5 && !a.G.B[0][4]);
// what the boxes hold
const kinds = mode => { const G = S.create(0, 0, mode, 2, 3), s = new Set(), u = [{ x: 2, y: 2, dx: 0, dy: 1, g: 0, t: 0 }, { x: 5, y: 1.5, dx: 0, dy: 1, g: 0, t: 0 }]; for (let i = 0; i < 60 * 1500; i++) { G.left = 99; S.step(G, 1 / 60, u); G.gf.forEach(g => s.add(g.k)); G.gf = []; } return [...s].sort().join(''); };
assert.equal(kinds(1), '012345678'); assert.equal(kinds(0), '01234', 'no sabotage in co-op');
// every map: more stations than in co-op, all reachable from the start, starting points unchanged
S.JOBS.forEach((job, j) => job.maps.forEach((map, m) => {
  const A = S.level(j, m), L = S.level(j, m, 0, true), work = L => L.st.filter(s => !['table', 'bin', 'out', 'src', 'dock'].includes(s.k) || s.a === 'can').length; assert(work(L) >= work(A) + 2, map.name); assert.deepEqual(L.spawns, A.spawns, map.name);
  const seen = new Set(), Q = []; const add = i => { if (!seen.has(i) && !['solid'].includes(L.tiles[i]?.k ?? 'solid')) { seen.add(i); Q.push(i); } }; add(Math.floor(L.spawns[0][1]) * L.W + Math.floor(L.spawns[0][0]));
  for (const i of Q) { [1, -1, L.W, -L.W].forEach(d => { if (S.conn(L, i, i + d) || L.tiles[i + d]?.k === 'void' || L.tiles[i].k === 'void') add(i + d); }); const p = L.pads.findIndex(q => Math.floor(q[1]) * L.W + Math.floor(q[0]) === i); if (p >= 0) { const q = L.pads[L.to[p]]; add(Math.floor(q[1]) * L.W + Math.floor(q[0])); } }
  L.st.forEach(s => { let ok = false; for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + c, Y = y + d; if (X >= 0 && Y >= 0 && X < L.W && Y < L.H && seen.has(Y * L.W + X) && L.tiles[Y * L.W + X].k !== 'void') ok = true; } assert(ok, `${map.name}: ${s.k} at ${s.x},${s.y} cannot be reached`); });
}));
console.log('ok shoves, sabotage items, team maps');
