// Walks one order through every job end to end, then soaks every map with random input.
const S = require('../public/js/sim.js'), assert = require('assert');
function rig(j, m) {
  const G = S.create(j, m, 0, 1, 7), u = { x: 1, y: 1, dx: 0, dy: 1, w: 0, g: 0, t: 0, z: 0 };
  const run = s => { for (let i = 0; i < s * 60; i++) S.step(G, 1 / 60, [u]); };
  run(3.6);
  const face = f => { // stand on a free tile next to the station, looking at it
    const s = typeof f === 'function' ? G.S.find(f) : f;
    for (let y = s.s.y; y < s.s.y + s.s.h; y++) for (let x = s.s.x; x < s.s.x + s.s.w; x++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const t = G.L.tiles[(y + b) * G.L.W + x + a];
      if (x + a < 0 || y + b < 0 || x + a >= G.L.W || y + b >= G.L.H || t.k === 'solid' || t.k === 'void') continue;
      Object.assign(u, { x: x + a + .5 - a * .2, y: y + b + .5 - b * .2, dx: -a, dy: -b });
      if (S.target(G.L, u) === s.s) return s;
    }
    throw Error('unreachable station ' + s.s.k + ' ' + s.s.x + ',' + s.s.y);
  };
  const k = (kind, a) => q => q.s.k === kind && (a === undefined || q.s.a === a);
  return { G, u, run, k, face, tap: f => { const q = face(f); u.g++; run(.05); return q; }, hold: (f, s) => { face(f); u.w = 1; run(s); u.w = 0; run(.05); }, held: () => G.P[0].h };
}
const want = (G, need) => { const o = G.S.find(q => q.s.k === 'out'); G.ord = [{ id: 999, need, rem: 70, tot: 78, v: o && +o.s.a || 0 }]; };   // in the city: for the first address
S.JOBS.forEach((job, j) => job.maps.forEach((map, m) => {
  map.g.forEach(r => assert.equal(r.length, map.g[0].length, map.name));
  const r = rig(j, m), { G, k, tap, hold, run, held } = r;
  assert(G.L.spawns.length === 4, 'spawns ' + map.name);
  G.S.forEach(q => { try { r.face(q); } catch (e) { console.log(map.name, e.message); } });                                 // everything reachable
  if (job.id === 'pizza') {
    want(G, 'zab'); tap(k('src', 'd0')); tap(k('work')); hold(k('work'), 1.6); tap(k('work')); assert.equal(held(), 'y'); tap(k('oven')); assert.equal(held(), 'y', 'plain dough stays out of the oven');
    tap(k('src', 'qb')); tap(k('src', 'qa')); assert.equal(held(), 'yab'); tap(k('oven')); assert(!held()); run(7.1); tap(k('oven')); assert.equal(held(), 'zab'); tap(k('out'));
    const ov = G.S.find(k('oven')); ov.ph = 1; ov.i = ['ya']; run(23.5); assert.equal(ov.i[0], 'zx', 'burns when forgotten'); ov.ph = ov.p = 0; ov.i = [];
  } else if (job.id === 'boba') {
    want(G, 'Eb1'); tap(k('src', 'o0')); tap(k('pot')); run(6.1); assert.equal(G.S.find(k('pot')).i.length, 3, 'one pot, three scoops');
    tap(k('src', 'C')); tap(k('pot')); assert.equal(held(), 'C', 'tea first'); tap(k('tea', 'b')); tap(k('pot')); assert.equal(held(), 'Cb1'); assert.equal(G.S.find(k('pot')).i.length, 2);
    tap(k('work')); hold(k('work'), 1.3); tap(k('work')); assert.equal(held(), 'Eb1'); tap(k('out')); tap(k('src', 'C')); tap(k('tea', 'a')); tap(k('src', 'o2')); assert.equal(held(), 'Ca2'); tap(k('bin'));
  } else if (job.id === 'farm') {
    G.crT = G.vT = 1e9; const [b1, b2] = G.S.filter(k('bed')); want(G, 'La'); tap(k('src', 'ja')); tap(b1); assert.equal(held(), 'ja', 'grass has to be dug first'); tap(k('src', 'ja')); assert(!held());
    hold(b1, .9); hold(b2, .9); assert.deepEqual([b1.ph, b2.ph], [1, 1]); hold(k('well'), 1.6); assert.equal(b1.ph, 1, 'nothing planted, nothing watered');
    tap(k('src', 'ja')); tap(b1); tap(k('src', 'jb')); tap(b2); run(3); assert.equal(b1.ph, 2, 'waits for water'); hold(k('well'), 1.6); assert.deepEqual([b1.ph, b2.ph], [3, 3], 'one pump waters every planted bed'); run(9.1);
    tap(k('src', 'H')); tap(b1); tap(b1); assert.equal(held(), 'Ha', 'a crate takes one of each'); assert.equal(b1.i.length, 1);
    tap(k('work')); hold(k('work'), 1.4); tap(k('work')); assert.equal(held(), 'La'); tap(k('out')); tap(b2); assert.equal(held(), 'vb', 'bare hands work too'); tap(k('table')); run(28); assert.equal(b2.ph, 5, 'rots when forgotten'); hold(b2, .9); assert.equal(b2.ph, 1, 'dug under');
    for (const [kind, c, s] of [['nest', 've', 7], ['cow', 'vm', 8]]) if (G.S.some(k(kind))) { tap(k('src', 'h0')); tap(k(kind)); assert(!held()); run(s + .1); tap(k(kind)); assert.equal(held(), c); tap(k('bin')); assert.equal(G.S.find(k(kind)).i.length, 1); }
    if (G.S.some(k('pond'))) { hold(k('pond'), 2.3); tap(k('src', 'H')); tap(k('pond')); assert.equal(held(), 'Hf'); tap(k('bin')); }
    assert(G.L.menu.length > 10 && G.L.menu.every(d => S.DISH[d])); b1.ph = 2; b1.i = ['a']; G.v = { k: 1, r: 5 }; run(.1); assert.equal(b1.ph, 3, 'rain waters the beds'); G.v = null;
  } else if (job.id === 'noodle') {
    want(G, 'Sc2'); const rack = G.S.find(k('rack')), n0 = rack.i.length; tap(k('src', 'Nc0')); tap(k('pot')); run(6.1); tap(k('rack')); assert.equal(held(), 'U1'); tap(k('pot')); assert.equal(held(), 'Uc0');
    tap(k('src', 'G2')); tap(k('work')); hold(k('work'), 1.3); tap(k('work')); assert.equal(held(), 'Sc2'); tap(k('out')); assert.equal(rack.i.length, n0 - 1); run(6.3); tap(k('ret')); assert.equal(held(), 'U0', 'the bowl comes back dirty');
    tap(k('bin')); assert.equal(held(), 'U0', 'bowls cannot be thrown away'); tap(k('sink')); hold(k('sink'), 1.7); tap(k('sink')); assert.equal(held(), 'U1'); tap(k('rack')); assert.equal(rack.i.length, n0);
  } else if (job.id === 'pet') {
    want(G, 'na1'); tap(k('src', 'ma0')); tap(k('tub')); hold(k('tub'), 1.9); tap(k('tub')); assert.equal(held(), 'ma1'); tap(k('blow')); run(5.1); tap(k('blow')); assert.equal(held(), 'ma2');
    tap(k('work')); hold(k('work'), 1.8); tap(k('work')); assert.equal(held(), 'ma3'); tap(k('src', 'r1')); assert.equal(held(), 'na1'); tap(k('bin')); assert.equal(held(), 'ma3'); tap(k('bin')); assert.equal(held(), 'ma3'); tap(k('src', 'r1')); tap(k('out')); assert(!held());
    G.ord = []; tap(k('src', 'mb0')); tap(k('tub')); hold(k('tub'), 1.9); tap(k('tub')); tap(k('blow')); run(19); assert(G.fl.some(f => f.c[1] === 'b'), 'pet hops out'); G.fl = [];
  } else if (job.id === 'wash') {
    want(G, 'Fab'); const made = [];
    for (const c of 'ab') { tap(k('src', `l${c}0`)); tap(k('washer')); hold(k('washer'), .1); run(7.1); tap(k('washer')); assert.equal(held(), `l${c}1`);
      tap(k('dryer')); hold(k('dryer'), .1); run(6.1); tap(k('dryer')); tap(k('work')); hold(k('work'), 1.6); tap(k('work')); assert.equal(held(), 'F' + c); tap(k('table')); }
    tap(k('table')); assert.equal(held(), 'Fab'); tap(k('out'));
  } else if (job.id === 'ware') {
    want(G, 'Zac2'); tap(k('src', 'K')); tap(k('src', 'gc')); tap(k('src', 'ga')); assert.equal(held(), 'Kac');
    tap(k('work')); hold(k('work'), 1.5); tap(k('work')); tap(k('stamp', '2')); hold(k('stamp', '2'), .8); tap(k('stamp', '2')); assert.equal(held(), 'Zac2');
    while (!S.dockOpen(2, G.t)) run(.5); tap(k('dock', '1')); assert.equal(held(), 'Zac2', 'wrong dock refuses'); tap(k('dock', '2'));
  } else if (job.id === 'bloom') {
    G.crT = 1e9; want(G, 'wab'); const pl = G.S.filter(k('plot')).slice(0, 2);
    tap(k('src', 'sa')); tap(pl[0]); tap(k('src', 'sb')); tap(pl[1]); tap(k('table', 'can')); hold(pl[0], .8); hold(pl[1], .8); assert.equal(held(), 'c1'); tap(k('tap')); assert.equal(held(), 'c3'); tap(k('table', 'can'));
    run(8.1); tap(pl[0]); tap(pl[1]); assert.equal(held(), 'fab'); tap(k('work')); hold(k('work'), 1.5); tap(k('work')); tap(k('out'));
  } else {
    const b = G.S.find(k('bay')); run(2); const o = G.ord.find(o => o.id === b.o); o.need = 't1,e1,po'; b.i = o.need.split(',');
    tap(k('src', 't0')); tap(k('pump')); hold(k('pump'), 2.1); tap(k('pump')); tap(b);
    tap(k('src', 'e0')); tap(k('weld')); hold(k('weld'), 2.4); tap(k('weld')); tap(b);
    tap(k('src', 'pr')); tap(k('table')); tap(k('src', 'py')); tap(k('table')); tap(k('table')); assert.equal(held(), 'po'); tap(b); hold(b, 1.4);
  }
  assert.equal(held(), null); assert.equal(G.done, 1, job.name + ' ' + map.name); assert(G.sc[0] > 0);
  // soak
  let max = 0; const L = G.L, B = L.spawns.map(s => S.newBody(...s)), I = B.map(() => ({ x: 0, y: 0 })), N = B.map(() => ({ g: 0, t: 0, w: 0 }));
  const H = S.create(j, m, m % 3, 4, 3);
  for (let i = 0; i < 60 * 160; i++) {
    B.forEach((b, n) => { if (Math.random() < .03) I[n] = { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1 }; S.move(L, b, { ...I[n], dash: Math.random() < .01 }, 1 / 60, H.t, B.filter(q => q !== b));
      assert(b.x > 0 && b.y > 0 && b.x < L.W && b.y < L.H, 'escaped'); if (Math.random() < .04) N[n].g++; if (Math.random() < .01) N[n].t++; if (Math.random() < .02) N[n].w ^= 1; });
    S.step(H, 1 / 60, B.map((b, n) => ({ x: b.x, y: b.y, dx: b.dx, dy: b.dy, ...N[n], z: b.dead > 0 })));
    if (i % 30 === 0) max = Math.max(max, Buffer.byteLength(JSON.stringify(S.snapshot(H))));
  }
  assert(max < 3400, 'snapshot too big ' + max); if (job.id === 'bloom') assert.equal([...H.fl.map(f => f.c), ...H.S.flatMap(q => q.i), ...H.P.map(p => p.h || '')].filter(c => /^c\d/.test(c)).length, H.L.st.filter(s => s.a === 'can').length, 'cans');
  if (job.id === 'noodle') { const at = [...H.fl.map(f => f.c), ...H.S.flatMap(q => q.i), ...H.P.map(p => p.h || '')].filter(c => /^[US]/.test(c)).length; assert.equal(at + H.back.length, H.bowls, 'bowls'); }
  console.log('ok', job.name, '/', map.name, 'max snapshot', max, 'B');
}));
// stairs work across their whole width, ledges block, doors lead to the other place, cars knock you back
{ const L = S.level(0, 2), go = (L, x, y, ix, iy, t, sec = 1.5) => { const b = S.newBody(x, y); for (let i = 0; i < sec * 60; i++) S.move(L, b, { x: ix, y: iy }, 1 / 60, t, []); return b; };
  for (const x of [5.4, 5.8, 6, 6.2, 6.6]) { assert(go(L, x, 6.7, 0, -1, -9).y < 3.9, 'up at ' + x); assert(go(L, x, 2.5, 0, 1, -9).y > 6.1, 'down at ' + x); }
  assert(go(L, 3.5, 5, 0, -1, -9).y > 4.2); assert(go(L, 3.5, 2.5, 0, 1, -9).y < 3.8); assert(go(L, 4.4, 4.5, 1, 0, -9).x < 4.8);
  const D = S.level(2, 2); assert(go(D, 9, 2.5, 1, 0, -9, .6).x > 19);
  const C = S.level(1, 3), b = Object.assign(S.newBody(21.5, 6.5), { sx: 5.5, sy: 7.5 }); let hit = 0; for (let i = 0; i < 600; i++) { S.move(C, b, { x: 0, y: 0 }, 1 / 60, 1 + i / 60, []); hit ||= b.dead > 0; } assert(hit && b.x < 12);
  // the train hits only on the track, and the lights come on before it arrives
  { const c = C.src.cars.find(c => c.train); let lit = 0, hits = 0; for (let t = 1; t < 40; t += 1 / 60) { const on = S.newBody(32, 7), by = S.newBody(30.6, 7); S.move(C, on, { x: 0, y: 0 }, 1 / 60, t, []); S.move(C, by, { x: 0, y: 0 }, 1 / 60, t, []); lit = S.trainNear(c, t) ? lit + 1 / 60 : 0; assert(!by.dead); if (on.dead) { hits++; assert(lit > 1, 'warned in time'); } } assert(hits); }
  // an order for one address is refused at every other
  { const r = rig(0, 3); r.G.ord = [{ id: 9, need: 'Fa', rem: 70, tot: 78, v: 4 }]; r.G.next = 99; r.G.P[0].h = 'Fa'; r.tap(q => q.s.k === 'out' && q.s.a === '2'); assert.equal(r.held(), 'Fa'); r.tap(q => q.s.k === 'out' && q.s.a === '4'); assert.equal(r.held(), null); } console.log('ok stairs, doors, cars'); }
