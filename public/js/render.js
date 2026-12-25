// Everything you see in 3D is built here from primitives: no model or image files.
const View = (() => {
  const T = THREE, mats = {}, geos = {};
  const M = (c, o) => mats[c + (o ? JSON.stringify(o) : '')] ||= new T.MeshLambertMaterial({ color: c, ...o });
  const glow = c => M(c, { emissive: c, emissiveIntensity: .75 });
  const geo = (k, f) => geos[k] ||= f();
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'object' ? m : M(m)); o.position.set(x, y, z); return o; };
  function rbox(w, h, d, r) {
    return geo('b' + [w, h, d, r], () => {
      r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const a = w / 2 - r, b = d / 2 - r, s = new T.Shape();
      const q = Math.max(.001, r * .9);
      s.moveTo(-a, -b - q); s.lineTo(a, -b - q); s.quadraticCurveTo(a + q, -b - q, a + q, -b); s.lineTo(a + q, b); s.quadraticCurveTo(a + q, b + q, a, b + q);
      s.lineTo(-a, b + q); s.quadraticCurveTo(-a - q, b + q, -a - q, b); s.lineTo(-a - q, -b); s.quadraticCurveTo(-a - q, -b - q, -a, -b - q);
      const g = new T.ExtrudeGeometry(s, { depth: h - r * 1.0, bevelThickness: r * .5, bevelSize: r * .1, bevelSegments: 2, curveSegments: 3, steps: 1 });
      g.translate(0, 0, r * .5); g.rotateX(-Math.PI / 2); return g;               // sits on y=0
    });
  }
  const box = (w, h, d, c, x, y, z, r = .05) => mesh(rbox(w, h, d, r), c, x, y, z);
  const cyl = (a, b, h, c, x, y, z, n = 16) => mesh(geo('c' + [a, b, h, n], () => new T.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0)), c, x, y, z);
  const ball = (r, c, x, y, z, sy = 1) => { const m = mesh(geo('s' + r, () => new T.SphereGeometry(r, 14, 10)), c, x, y, z); m.scale.y = sy; return m; };
  const cone = (r, h, c, x, y, z, n = 14) => cyl(.001, r, h, c, x, y, z, n);
  const ring = (R, r, c, x, y, z) => mesh(geo('t' + [R, r], () => new T.TorusGeometry(R, r, 8, 20)), c, x, y, z);
  const G = (...a) => { const g = new T.Group(); a.flat().forEach(o => o && g.add(o)); return g; };
  const rot = (o, x, y, z) => { o.rotation.set(x || 0, y || 0, z || 0); return o; };
  const at = (o, x, y, z, s) => { o.position.set(x, y, z); if (s) o.scale.setScalar(s); return o; };

  const CLOTH = { a: '#ffffff', b: '#ff7ba5', c: '#3f8cf0', x: '#8d8468' };
  const FLOW = { a: '#ff5a5f', b: '#ffb81c', c: '#9a6bf0' };
  const PAINT = { r: '#e8352e', y: '#ffc913', b: '#2f6fe4', o: '#ff8412', v: '#8a3fd1', g: '#2fae4e', k: '#6b5a48' };
  const DOCK = { 1: '#e8443a', 2: '#2f7de0', 3: '#29a85a' };

  // --- carried things -------------------------------------------------------
  function garment(c, flat) {
    const m = CLOTH[c];
    if (flat) return c === 'a' ? G(box(.46, .13, .36, m, 0, 0, 0), box(.2, .04, .1, '#d5e4ea', 0, .13, .1, .02)) : c === 'b' ? G(box(.2, .15, .38, m, -.11, 0, 0, .07), box(.2, .15, .38, m, .11, 0, 0, .07), box(.42, .05, .08, '#fff', 0, .13, .12, .02)) : G(box(.46, .17, .32, m, 0, 0, 0, .08), box(.07, .18, .33, '#bcd9ff', .1, 0, 0, .02));
    if (c === 'a') return G(box(.34, .13, .42, m), rot(box(.2, .11, .17, m, -.24, 0, -.11), 0, .5), rot(box(.2, .11, .17, m, .24, 0, -.11), 0, -.5), box(.12, .03, .07, '#c9dbe2', 0, .12, -.17, .02));
    if (c === 'b') return G(box(.17, .15, .36, m, 0, 0, -.06, .07), box(.32, .15, .17, m, .08, 0, .15, .07), box(.19, .16, .08, '#fff', 0, 0, -.22, .03));
    if (c === 'x') return G(ball(.2, m, -.08, .13, 0, .7), ball(.17, '#6f6a58', .11, .11, .06, .7));
    return G(box(.42, .11, .46, m), box(.43, .12, .07, '#bcd9ff', 0, 0, .13, .02), box(.43, .12, .07, '#bcd9ff', 0, 0, -.13, .02));
  }
  function goods(c) {
    if (c === 'a') return G(cyl(.13, .15, .05, '#5b3a86', 0, 0, 0), cyl(.03, .03, .2, '#e8c25a', 0, .04, 0), cyl(.11, .21, .2, '#ffd84d', 0, .22, 0));
    if (c === 'b') return G(box(.27, .2, .2, '#35b8a6', 0, 0, 0), box(.2, .16, .17, '#6fe0cf', 0, .22, 0), ball(.03, '#13343b', -.05, .31, .09), ball(.03, '#13343b', .05, .31, .09), cyl(.012, .012, .09, '#13343b', 0, .37, 0), ball(.03, '#ff5a5f', 0, .47, 0));
    if (c === 'c') return G(box(.34, .1, .26, '#d6336c', 0, 0, 0, .02), box(.32, .09, .25, '#3b5bdb', .02, .1, 0, .02), box(.3, .08, .24, '#fff4d6', -.01, .19, .01, .02));
    return G(cyl(.14, .11, .25, '#f8f9fa', 0, 0, 0), rot(ring(.08, .025, '#f8f9fa', .16, .13, 0), 0, 0, 0), cyl(.12, .12, .01, '#6b3f22', 0, .245, 0), cyl(.143, .13, .07, '#ff6b6b', 0, .1, 0));
  }
  function flower(c, s = 1) {
    const p = FLOW[c], g = G(cyl(.022, .022, .34, '#3f9b46', 0, 0, 0, 6), rot(box(.14, .02, .06, '#5cbd57', .07, .12, 0, .01), 0, 0, .5));
    if (c === 'a') g.add(ball(.1, p, 0, .4, 0, 1.25), cone(.05, .1, p, -.05, .46, 0), cone(.05, .1, p, .05, .46, 0), cone(.05, .1, p, 0, .46, .05));
    if (c === 'b') { for (let i = 0; i < 8; i++) g.add(ball(.052, p, Math.cos(i * .785) * .11, .42, Math.sin(i * .785) * .11, .6)); g.add(ball(.075, '#6b3f16', 0, .43, 0, .6)); }
    if (c === 'c') for (let i = 0; i < 5; i++) g.add(ball(.075 - i * .011, p, (i % 2 - .5) * .03, .27 + i * .07, 0));
    g.scale.setScalar(s); return g;
  }
  function item(c) {
    const k = c[0], v = c[1];
    if (k === 'l') { const g = garment(v); if (c[2] === '0') g.add(ball(.05, '#8a6a42', .06, .13, .05, .4), ball(.035, '#8a6a42', -.09, .13, -.05, .4), ball(.03, '#8a6a42', -.02, .13, .13, .4)); if (c[2] === '1') g.add(ball(.05, '#8fe3ff', .18, .17, .1), ball(.04, '#8fe3ff', -.16, .19, .06), ball(.045, '#8fe3ff', .02, .2, -.14)); if (c[2] === '2') g.scale.y = 1.35; return g; }
    if (k === 'F') return G([...c.slice(1)].map((q, i) => at(garment(q, 1), 0, i * .16, 0)));
    if (k === 'g') return goods(v);
    if (k === 'K') return G(box(.52, .06, .42, '#c98f52'), box(.52, .27, .04, '#d9a262', 0, 0, .19, .01), box(.52, .27, .04, '#d9a262', 0, 0, -.19, .01), box(.04, .27, .42, '#c98f52', .24, 0, 0, .01), box(.04, .27, .42, '#c98f52', -.24, 0, 0, .01), rot(box(.5, .02, .16, '#e6b577', 0, .24, .27, .01), .5), [...c.slice(1)].map((q, i, a) => at(goods(q), a.length > 1 ? i * .22 - .11 : 0, .07, 0, .85)));
    if (k === 'J' || k === 'Z') {
      const abc = c.replace(/[^a-d]/g, ''), g = G(box(.52, .32, .42, '#d9a262'), box(.53, .325, .1, '#f7ead0', 0, 0, 0, .01), [...abc].map((q, i, a) => at(goods(q), a.length > 1 ? i * .24 - .12 : 0, .33, 0, .55)));
      if (k === 'Z') g.add(box(.3, .2, .02, DOCK[c.slice(-1)], 0, .06, .215, .01), box(.3, .02, .2, DOCK[c.slice(-1)], .12, .325, .08, .01)); return g;
    }
    if (k === 's') return G(box(.28, .34, .07, '#fff', 0, 0, 0, .02), box(.285, .1, .075, FLOW[v], 0, .25, 0, .02), at(flower(v), 0, .02, .05, .5));
    if (k === 'c') return G(cyl(.17, .19, .27, '#3aa7d8', 0, 0, 0), rot(cyl(.03, .04, .3, '#3aa7d8', .14, .07, 0, 8), 0, 0, -.9), rot(cyl(.08, .04, .05, '#2b86b0', .36, .24, 0, 10), 0, 0, -.9), rot(ring(.13, .022, '#2b86b0', -.12, .22, 0), 0, 0, 0), cyl(.15, .15, .01, +v ? '#a5ecff' : '#20506a', 0, .27, 0), [0, 1, 2].map(i => ball(.028, i < +v ? glow('#d8f8ff') : M('#20506a'), -.07 + i * .07, .13, .175)));
    if (k === 'f' || k === 'w') { const a = [...c.slice(1)], g = G(a.map((q, i) => rot(at(flower(q), a.length > 1 ? (i - (a.length - 1) / 2) * .13 : 0, k === 'w' ? .12 : 0, i % 2 * .07, 1.15), 0, 0, -(i - (a.length - 1) / 2) * .3))); if (k === 'w') g.add(cyl(.23, .06, .3, '#fff0f5', 0, 0, .02, 12), ball(.06, '#ff4d8d', -.07, .13, .2, .7), ball(.06, '#ff4d8d', .07, .13, .2, .7), ball(.035, '#c2255c', 0, .13, .22)); return g; }
    if (k === 'x') return G(rot(cyl(.02, .02, .3, '#7a6338', 0, .05, 0, 6), 0, 0, 1.1), ball(.08, '#8a744a', .24, .18, 0, .7));
    if (k === 't') { const s = v === '1' ? 1 : .55, g = G(rot(ring(.17, .085, '#2b2f36', 0, 0, 0), Math.PI / 2), cyl(.11, .11, .06, '#dfe5ea', 0, -.03, 0), cyl(.04, .04, .08, '#8b98a5', 0, -.03, 0)); g.children.forEach(o => o.position.y += .09); g.scale.y = s; return G(g); }
    if (k === 'e') return v === '1' ? G(box(.34, .2, .26, '#aebac6'), [-.1, 0, .1].map(x => cyl(.04, .04, .1, '#ff8412', x, .19, 0, 10)), rot(cyl(.05, .05, .1, '#4b5763', .16, .1, 0, 10), 0, 0, -1.57), box(.2, .06, .02, '#ffc913', 0, .07, .13, .01)) : G(rot(box(.34, .06, .14, '#8d99a6', 0, 0, .05), 0, .4), rot(box(.3, .06, .12, '#73808d', .03, .06, -.04), 0, -.6), cyl(.05, .05, .1, '#b0552c', -.1, .06, .08, 6));
    if (k === 'p') return G(cyl(.16, .15, .25, '#e9eef2', 0, 0, 0), cyl(.162, .157, .13, PAINT[v], 0, .06, 0), cyl(.14, .14, .02, PAINT[v], 0, .245, 0), rot(ring(.15, .012, '#8b98a5', 0, .25, 0), 0, 0, 0));
    return G(ball(.15, '#f0f', 0, .15, 0));
  }

  // --- characters: odd-shaped heads on small workers ------------------------
  const LOOKS = [['ก้อนเต้าหู้', 'tofu'], ['กรวยส้ม', 'cone'], ['หนามน้อย', 'cactus'], ['ปิ้งปัง', 'toast'], ['เมฆครึ้ม', 'cloud'], ['ทุเรียนหมอนทอง', 'duri']];
  const COLORS = ['#e8443a', '#2f7de0', '#29a85a', '#ffb81c', '#8a4fd8', '#f0609a'];
  function head(n) {
    const k = LOOKS[n % 6][1];
    if (k === 'tofu') return G(box(.52, .46, .46, '#fffaf0', 0, 0, 0, .1), box(.44, .03, .36, '#8a5a2b', 0, .455, 0, .02), ball(.035, '#4caf50', .1, .49, .06), ball(.035, '#4caf50', -.08, .49, -.06), ball(.03, '#4caf50', -.02, .49, .1));
    if (k === 'cone') return G(box(.6, .07, .6, '#ff6a1f', 0, 0, 0, .04), cone(.27, .72, '#ff6a1f', 0, .05, 0), cyl(.128, .19, .15, '#fff', 0, .27, 0), cyl(.075, .09, .06, '#fff', 0, .52, 0));
    if (k === 'cactus') return G(ball(.27, '#3fae5a', 0, .29, 0, 1.12), ball(.1, '#3fae5a', .3, .3, 0, 1.3), ball(.09, '#3fae5a', -.29, .22, 0, 1.3), [0, 1, 2, 3, 4].map(i => ball(.05, '#ff7ba5', Math.cos(i * 1.257) * .07, .61, Math.sin(i * 1.257) * .07)), ball(.045, '#ffd84d', 0, .63, 0), [[-.14, .45], [.15, .42], [-.18, .15], [.19, .14]].map(a => cone(.014, .07, '#eaffd8', a[0], a[1], .2, 5)));
    if (k === 'toast') return G(box(.56, .4, .38, '#cfd8df', 0, 0, 0, .12), box(.57, .06, .39, '#ff5a5f', 0, .04, 0, .03), box(.36, .24, .07, '#c98f52', 0, .32, -.07, .05), box(.36, .22, .07, '#e0ac6b', 0, .32, .07, .05), box(.06, .08, .08, '#2b2f36', .3, .2, 0, .02));
    if (k === 'cloud') return G(ball(.25, '#e8f1fb', 0, .25, 0), ball(.18, '#d4e2f2', -.23, .2, 0), ball(.19, '#d4e2f2', .23, .2, 0), ball(.18, '#f6faff', -.11, .4, -.02), ball(.16, '#f6faff', .12, .39, 0), rot(box(.07, .16, .04, glow('#ffc913'), .3, .36, .06, .01), 0, 0, -.5));
    const g = G(ball(.27, '#9db83a', 0, .28, 0, 1.1), cyl(.03, .04, .12, '#7a5a2c', 0, .55, 0, 8));
    for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 17, r = Math.sqrt(1 - y * y), a = i * 2.4, n = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); if (n.z > .55 && Math.abs(n.y) < .5) continue; const c = cone(.055, .1, '#7f9a26', n.x * .25, .28 + n.y * .28, n.z * .25, 5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); g.add(c); }
    return g;
  }
  function worker(look, color) {
    const c = COLORS[color % 6], g = new T.Group(), body = new T.Group();
    const f1 = box(.17, .1, .25, '#33363f', -.11, 0, .02, .04), f2 = box(.17, .1, .25, '#33363f', .11, 0, .02, .04);
    body.add(cyl(.2, .25, .34, c, 0, .1, 0), box(.3, .24, .05, '#fff', 0, .12, .215, .04), box(.11, .06, .02, '#33363f', .05, .27, .245, .01));
    const h = head(look); h.position.y = .43; body.add(h);
    const z = [.235, .2, .265, .195, .235, .265][look % 6], y = [.66, .6, .72, .6, .68, .72][look % 6];
    const eyes = G(ball(.042, '#1d2129', -.1, y, z, 1.35), ball(.042, '#1d2129', .1, y, z, 1.35), ball(.014, '#fff', -.088, y + .025, z + .036), ball(.014, '#fff', .112, y + .025, z + .036), ball(.035, '#ff9aa2', -.18, y - .07, z - .03, .6), ball(.035, '#ff9aa2', .18, y - .07, z - .03, .6), box(.07, .02, .02, '#1d2129', 0, y - .09, z + .015, .008));
    const h1 = ball(.075, c, -.28, .3, .05), h2 = ball(.075, c, .28, .3, .05); body.add(eyes, h1, h2);
    g.add(f1, f2, body); g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.userData = { f1, f2, body, h1, h2, ph: 0, blink: Math.random() * 4, eyes }; return g;
  }

  // --- vehicles, birds and other moving props -------------------------------
  function vehicle(id, col) {
    const v = id % 3, c = col || '#c4ccd3', w = (x, z, r = .24) => { const o = rot(cyl(r, r, .16, '#2b2f36', x, r, z), 1.57); o.position.z = z - .08; const p = rot(cyl(r * .5, r * .5, .18, '#e9eef2', x, r, z), 1.57); p.position.z = z - .09; return [o, p]; };
    if (v === 0) return G(box(1.6, .42, .95, c, 0, .2, 0, .14), box(.85, .4, .82, '#bfe6f5', -.08, .56, 0, .12), box(.9, .07, .86, c, -.08, .93, 0, .05), ball(.08, glow('#fff3b0'), .79, .42, .3), ball(.08, glow('#fff3b0'), .79, .42, -.3), w(-.5, .46), w(.5, .46), w(-.5, -.46), w(.5, -.46));
    if (v === 1) return G(box(.75, .72, .95, c, .45, .22, 0, .14), box(.3, .3, .8, '#bfe6f5', .7, .58, 0, .05), box(1, .12, .95, '#6b7681', -.4, .28, 0, .04), box(1, .3, .06, c, -.4, .38, .45, .02), box(1, .3, .06, c, -.4, .38, -.45, .02), ball(.08, glow('#fff3b0'), .83, .4, .3), ball(.08, glow('#fff3b0'), .83, .4, -.3), w(-.55, .46), w(.5, .46), w(-.55, -.46), w(.5, -.46));
    return G(box(1.1, .5, .8, c, -.2, .25, 0, .12), box(1.25, .07, .95, '#ffc913', -.12, 1.08, 0, .05), [[-.65, .36], [-.65, -.36], [.4, .3], [.4, -.3]].map(a => cyl(.025, .025, .5, '#6b7681', a[0], .62, a[1], 6)), box(.5, .36, .5, c, .55, .24, 0, .14), box(.4, .24, .66, '#7a4a2a', -.35, .7, 0, .06), ball(.08, glow('#fff3b0'), .83, .44, 0), w(-.45, .4, .22), w(-.45, -.4, .22), w(.62, 0, .22));
  }
  function prop(c) {
    if (c[0] === 'V') return vehicle(+c.slice(2), c[1] === '-' ? null : PAINT[c[1]]);
    if (c === 'raft') return G([0, 1, 2, 3].map(i => rot(cyl(.23, .23, 1.96, i % 2 ? '#c98f52' : '#b57a3e', 0, 0, -.74 + i * .49, 10), 0, 0, 1.57)).map(o => { o.position.x = .98; o.position.y = -.24; return o; }), box(.12, .06, 1.96, '#8a5a2b', -.6, -.03, 0, .02), box(.12, .06, 1.96, '#8a5a2b', .6, -.03, 0, .02));
    if (c === 'crow') return G(ball(.17, '#2f3142', 0, .18, 0, .9), ball(.12, '#2f3142', 0, .36, .1), rot(cone(.05, .14, '#ffb81c', 0, .35, .2, 6), 1.57), ball(.03, '#fff', -.06, .4, .19), ball(.03, '#fff', .06, .4, .19), rot(box(.3, .03, .16, '#454860', -.24, .22, 0, .02), 0, 0, .3), rot(box(.3, .03, .16, '#454860', .24, .22, 0, .02), 0, 0, -.3), ring(.09, .02, '#e8443a', 0, .28, .06));
    if (c === 'P1') return G(ball(.07, '#6b4526', 0, 0, 0, .8), ball(.05, '#6b4526', .1, 0, .05, .8));
    if (c === 'P4') return at(item('xx'), 0, 0, 0, 1.3);
    if (c[0] === 'Q') return G(cyl(.03, .04, .22, '#5cbd57', 0, 0, 0, 6), rot(box(.2, .03, .1, '#5cbd57', .1, .16, 0, .02), 0, 0, .5), rot(box(.2, .03, .1, '#4aa845', -.1, .12, 0, .02), 0, 0, -.5), ball(.05, FLOW[c[1]], 0, .25, 0));
    if (c[0] === 'R') return flower(c[1], 1.7);
    if (c[0] === 'D') return c[1] === '1' ? G(cyl(.05, .05, .3, '#2b2f36', .4, .66, .4, 8), ball(.13, glow('#3dff7f'), .4, 1.02, .4)) : G([0, 1, 2, 3].map(i => box(.8, .05, .16, i % 2 ? '#aab4bd' : '#d5dce2', 0, .67, -.28 + i * .165, .02)), cyl(.05, .05, .3, '#2b2f36', .4, .66, .4, 8), ball(.13, glow('#ff3535'), .4, 1.02, .4));
    return item(c);
  }

  // --- fixed stations -------------------------------------------------------
  function station(s, job, tint) {
    const W = '#f4f6f8', top = { wash: '#e6fbff', ware: '#d8b48a', bloom: '#f6dcc0', fix: '#9aa7b3' }[job], leg = { wash: '#57c3cf', ware: '#9a6a3c', bloom: '#c98a5b', fix: '#5b6672' }[job];
    const base = c => box(.94, .6, .94, c || leg, 0, 0, 0, .06), cap = c => box(1, .1, 1, c || top, 0, .58, 0, .05);
    const k = s.k;
    if (k === 'table') return s.a ? G(base('#7fb8a4'), cap('#c9efe0')) : G(base(), cap());
    if (k === 'bin') return G(cyl(.4, .34, .62, '#5a6672', 0, 0, 0), cyl(.44, .44, .1, '#7c8a97', 0, .6, 0), cyl(.33, .33, .02, '#23282e', 0, .7, 0), box(.3, .2, .02, '#ffc913', 0, .22, .385, .02));
    if (k === 'out') return G(base('#ffc913'), cap('#fff'), [-1, 1].map(i => cyl(.04, .04, .95, '#fff', i * .43, .66, -.35, 8)), [0, 1, 2, 3].map(i => rot(box(.27, .05, .62, i % 2 ? '#fff' : tint, -.39 + i * .26, 1.52, -.12, .02), .32)), rot(cone(.17, .02, tint, 0, .67, .1, 3), 0, Math.PI));
    if (k === 'src') {
      if (job === 'wash') { const g = G(cyl(.46, .38, .62, '#f2c48a', 0, 0, 0), rot(ring(.44, .05, '#d99a55', 0, .62, 0), 1.57)); [[-.12, .1], [.14, -.08], [.02, .12]].forEach((a, i) => g.add(rot(at(item(s.a), a[0], .58 + i * .07, a[1], .95), 0, i * 1.3))); return g; }
      if (s.a === 'K') return G(base('#8a6238'), cap('#b98a55'), [0, 1, 2].map(i => box(.8 - i * .06, .1, .7, i % 2 ? '#c98f52' : '#d9a262', 0, .68 + i * .1, 0, .02)));
      if (job === 'ware') return G(box(.96, .1, .9, '#3f6fb0', 0, .02, 0, .03), box(.96, .06, .9, '#3f6fb0', 0, .6, 0, .02), box(.96, 1.25, .07, '#335c94', 0, 0, -.42, .02), at(goods(s.a[1]), -.22, .12, .1, .9), at(goods(s.a[1]), .22, .12, .1, .9), at(goods(s.a[1]), -.2, .66, .05, 1.1), at(goods(s.a[1]), .22, .66, .12, 1.1));
      if (job === 'bloom') return G(base('#a86b3c'), box(.96, .14, .96, '#8a5530', 0, .56, 0, .04), [[-.24, -.15], [.24, -.15], [0, .2]].map(a => at(item(s.a), a[0], .64, a[1], 1.15)));
      if (s.a === 't0') return G(base('#495460'), cap('#6b7681'), [0, 1, 2].map(i => at(item('t0'), i === 2 ? 0 : -.22 + i * .44, .68 + (i === 2 ? .1 : 0), i === 2 ? .1 : 0, 1.15)));
      if (s.a === 'e0') return G(base('#6b4a3a'), cap('#8a6250'), [0, 1, 2].map(i => rot(at(item('e0'), -.2 + i * .2, .68 + i % 2 * .07, i % 2 * .2 - .1, 1), 0, i)));
      return G(base('#495460'), cap(PAINT[s.a[1]]), at(item(s.a), -.2, .68, -.1, 1.1), at(item(s.a), .2, .68, .1, 1.1));
    }
    if (k === 'washer' || k === 'dryer') { const c = k === 'washer' ? '#fff' : '#ffb35c', d = rot(ring(.27, .05, k === 'washer' ? '#19a7b8' : '#e8443a', 0, .42, .45), 0); return G(box(.94, .95, .9, c, 0, 0, 0, .09), d, rot(cyl(.25, .25, .03, k === 'washer' ? '#8fdcf0' : '#5a3a2c', 0, .42, .44), 1.57), box(.5, .1, .03, '#2b3a44', -.12, .77, .44, .01), ball(.045, glow('#ffc913'), .3, .82, .45), k === 'dryer' ? cyl(.12, .16, .14, '#c98a4a', .2, .93, -.15) : box(.3, .05, .3, '#19a7b8', .2, .93, -.15, .02)); }
    if (k === 'work') {
      if (job === 'wash') return G(base('#e2558d'), box(1, .1, 1, '#ffe0ec', 0, .58, 0, .05), box(.78, .02, .6, '#fff', 0, .67, 0, .02), rot(box(.2, .12, .14, '#e2558d', .33, .67, -.33, .05), 0, .5));
      if (job === 'ware') return G(base('#4b5763'), cap('#ffc913'), rot(cyl(.16, .16, .1, '#f7ead0', -.05, .84, -.4), 1.57), box(.5, .34, .08, '#e8443a', 0, .66, -.42, .03), rot(ring(.12, .035, '#c98f52', 0, .95, -.35), 0));
      return G(base('#8a4fd8'), cap('#f3e8ff'), [-.3, 0, .3].map((x, i) => rot(cyl(.11, .11, .16, ['#ff4d8d', '#ffc913', '#4dabf7'][i], x + .08, .8, -.36), 0, 0, 1.57)));
    }
    if (k === 'stamp') return G(base('#e9eef2'), cap(DOCK[s.a]), box(.6, .03, .5, '#fff', 0, .67, .1, .02), box(.1, .6, .1, '#4b5763', -.38, .66, -.36, .02), box(.5, .1, .1, '#4b5763', -.18, 1.2, -.36, .02), cyl(.13, .13, .16, DOCK[s.a], 0, 1.05, -.3));
    if (k === 'dock') return G(box(1, .66, 1, DOCK[s.a], 0, 0, 0, .07), box(.78, .03, .66, '#23282e', 0, .65, -.04, .02), box(.3, .12, .04, '#ffffff', -.28, .3, .5, .03), box(.3, .12, .04, '#ffffff', .28, .3, .5, .03), box(1, .1, .1, '#2b2f36', 0, .06, .5, .03));
    if (k === 'plot') return G(box(.96, .4, .96, '#c2703d', 0, 0, 0, .07), box(.8, .06, .8, '#5c3a22', 0, .37, 0, .03));
    if (k === 'tap') return G(base('#5f7fa0'), box(1, .12, 1, '#8fb0cf', 0, .52, 0, .05), cyl(.36, .36, .02, glow('#5fd0f5'), 0, .64, 0), cyl(.045, .045, .5, '#dfe5ea', 0, .62, -.38, 8), rot(cyl(.04, .04, .3, '#dfe5ea', 0, 1.1, -.38, 8), 1.57), ball(.07, '#e8443a', 0, 1.2, -.38));
    if (k === 'pump') return G(base('#2f6fe4'), cap('#cfe0ff'), cyl(.13, .13, .4, '#e8443a', -.3, .67, -.28), cyl(.15, .15, .04, '#fff', -.3, 1.05, -.28), cyl(.04, .04, .16, '#2b2f36', -.3, 1.08, -.28), rot(ring(.17, .03, '#2b2f36', .22, .84, -.36), 0));
    if (k === 'weld') return G(base('#4b5763'), cap('#39424c'), box(.2, .42, .2, '#ff8412', -.32, .66, -.3, .04), rot(cyl(.03, .03, .36, '#dfe5ea', -.2, 1.02, -.26, 6), 0, 0, -1.2), ball(.05, glow('#8fe9ff'), .15, 1.13, -.26));
    if (k === 'bay') return G(box(s.w - .04, .1, s.h - .04, '#39424c', 0, 0, 0, .03), box(s.w - .3, .04, .14, '#ffc913', 0, .09, .62, .02), box(s.w - .3, .04, .14, '#ffc913', 0, .09, -.62, .02));
    return G(base());
  }

  // Merge a static group into one mesh per material: keeps phones smooth.
  function bake(root) {
    root.updateMatrixWorld(true); const by = new Map(), out = new T.Group();
    root.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
    by.forEach((gs, m) => {
      const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let i = 0;
      gs.forEach(g => { P.set(g.attributes.position.array, i); N.set(g.attributes.normal.array, i); i += g.attributes.position.array.length; g.dispose(); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
      const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; out.add(o);
    });
    return out;
  }

  // --- scene ----------------------------------------------------------------
  let ren, scene, cam, sun, hemi, canvas, L, world, live = new Map(), anim = [], fx = [], people = [], lamps = [], base = {}, ratio = 1;
  const PAL = {
    wash: { bg: '#ffd1df', f: ['#fdf3f6', '#d3f1f4'], wall: '#19a7b8' }, ware: { bg: '#ffc48f', f: ['#e9dccb', '#ddccb6'], wall: '#f07a24' },
    bloom: { bg: '#bfe8c8', f: ['#f7e3cd', '#efd3b6'], wall: '#e2558d' }, fix: { bg: '#ffb4a3', f: ['#d9dee3', '#c8cfd6'], wall: '#d8402f' }
  };
  const SKY = { sea: '#2a9fd0', night: '#141a38', river: '#39b0a4', roof: '#8fd3f4', space: '#1b1440' };
  function init(cv) {
    canvas = cv; ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ratio = Math.min(devicePixelRatio || 1, 2); ren.setPixelRatio(ratio);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, .5, 200);
    hemi = new T.HemisphereLight('#ffffff', '#b9a9c9', 1.7); sun = new T.DirectionalLight('#fff4dc', 2.3);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
    const c = sun.shadow.camera; c.left = c.bottom = -12; c.right = c.top = 12; c.far = 50; scene.add(hemi, sun, sun.target);
  }
  function load(j, m) {
    if (world) { scene.remove(world); world.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); }
    live.forEach(o => scene.remove(o.g)); live.clear(); people.forEach(p => p && scene.remove(p.g)); people = []; fx.forEach(f => scene.remove(f.o)); fx = []; anim = []; lamps.forEach(l => scene.remove(l)); lamps = [];
    L = Sim.level(j, m); const job = L.job.id, P = PAL[job], sc = L.src.scene, root = new T.Group(), w = world = new T.Group();
    const bg = SKY[sc] || P.bg; scene.background = new T.Color(bg); scene.fog = new T.Fog(bg, 34, 70);
    const dark = !!L.src.dark; hemi.intensity = dark ? .32 : sc === 'space' ? 1.35 : 1.7; sun.intensity = dark ? .22 : 1.95; base = { h: hemi.intensity, dark };
    const colors = sc === 'river' ? ['#d9a262', '#cf9553'] : sc === 'sea' ? ['#e6b577', '#d9a262'] : sc === 'space' ? ['#aab3d6', '#98a2c9'] : P.f;
    L.tiles.forEach((t, i) => {
      const x = i % L.W, y = i / L.W | 0; if (t.k === 'void') return;
      const n = L.at[i];
      root.add(at(mesh(geo('fl', () => new T.BoxGeometry(1, .3, 1)), t.k === 'slip' ? '#9fe6f5' : t.k === 'belt' ? '#4b5763' : colors[(x + y) % 2]), x + .5, -.15, y + .5));
      if (t.k === 'solid' && n < 0) root.add(at(G(box(1, .72, 1, sc === 'space' ? '#6f7bc2' : P.wall, 0, 0, 0, .06), box(1, .08, 1, '#' + new T.Color(sc === 'space' ? '#6f7bc2' : P.wall).lerp(new T.Color('#ffffff'), .28).getHexString(), 0, .7, 0, .04)), x + .5, 0, y + .5));
      if (t.k === 'slip') { [[.25, .3], [.7, .6], [.45, .8]].forEach((a, q) => root.add(ball(.05 + q * .03, '#ffffff', x + a[0], .01, y + a[1], .5))); }
      if (t.k === 'belt') { const a = G(rot(box(.09, .02, .34, '#ffc913', -.1, .01, 0, .01), 0, .8), rot(box(.09, .02, .34, '#ffc913', .1, .01, 0, .01), 0, -.8)); a.position.set(x + .5, 0, y + .5); a.rotation.y = Math.atan2(t.b[0], t.b[1]); w.add(a); anim.push(T0 => { const k = (T0 * 1.9) % 1 - .5; a.position.x = x + .5 + t.b[0] * k * .55; a.position.z = y + .5 + t.b[1] * k * .55; }); }
      if (t.k === 'pad') { root.add(cyl(.46, .5, .06, '#5de3ff', x + .5, 0, y + .5)); const r = rot(ring(.36, .04, glow('#ff7bf0'), x + .5, .2, y + .5), 1.57); w.add(r); anim.push(T0 => { r.position.y = .1 + (T0 % 1) * .7; r.scale.setScalar(1 - (T0 % 1) * .4); }); }
    });
    L.st.forEach(s => {
      const g = station(s, job, P.wall); g.position.set(s.x + s.w / 2, 0, s.y + s.h / 2);
      if (s.k !== 'bay') { const f = [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]].find(d => { const t = L.tiles[(s.y + d[1]) * L.W + s.x + d[0]]; return s.x + d[0] >= 0 && s.x + d[0] < L.W && s.y + d[1] >= 0 && t && t.k !== 'solid' && t.k !== 'void'; }); g.rotation.y = s.y === L.H - 1 ? 0 : f ? f[2] : 0; }
      s.ry = g.rotation.y; root.add(g);
    });
    scenery(sc, job, root, w);
    const b = bake(root); b.children.forEach(o => o.userData.own = 1); w.add(b); scene.add(w);
    sun.position.set(L.W / 2 - 6, 16, L.H / 2 + 7); sun.target.position.set(L.W / 2, 0, L.H / 2);
  }
  function scenery(sc, job, root, w) {
    const cx = L.W / 2, cz = L.H / 2, R = (i, n = 1) => { const v = Math.sin(i * 91.7 + n * 13.1) * 9999; return v - Math.floor(v); };
    if (sc === 'space') {
      const g = new T.BufferGeometry(), a = []; for (let i = 0; i < 500; i++) a.push((R(i) - .5) * 80, -8 - R(i, 2) * 14, (R(i, 3) - .5) * 70); g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
      w.add(new T.Points(g, new T.PointsMaterial({ color: '#fff', size: .16, fog: false }))); const p = ball(4, '#ff8f5c', cx + 13, -9, -7), r = rot(ring(6, .25, '#ffd9a0', cx + 13, -9, -7), 1.2, .3); w.add(p, r, ball(1.6, '#6fe0cf', -7, -6, 10));
      [[-1.6, 3], [L.W + 1.6, 3]].forEach(a => { for (let i = 0; i < 3; i++) root.add(box(2, .08, .9, '#3457c9', a[0] + (a[0] < 0 ? -.4 : .4), -.2, a[1] + i, .02)); }); return;
    }
    const water = sc === 'sea' || sc === 'river';
    const gr = mesh(geo('gr', () => new T.PlaneGeometry(120, 120).rotateX(-Math.PI / 2)), M(water ? (sc === 'sea' ? '#2a9fd0' : '#39b0a4') : sc === 'night' ? '#1d2550' : sc === 'roof' ? '#8fd3f4' : PAL[job].bg), cx, water ? -.55 : sc === 'roof' ? -9 : -.32, cz); gr.receiveShadow = true; w.add(gr);
    if (water) for (let i = 0; i < 34; i++) { const o = box(.9 + R(i) * .8, .03, .1, sc === 'sea' ? '#8fdcf5' : '#90e0d2', 0, -.54, 0, .02), x = -9 + R(i, 2) * 33, z = -6 + R(i, 3) * 22; w.add(o); anim.push(t => { o.position.set(x + Math.sin(t * .6 + i) * .6, -.54, z); }); }
    if (sc === 'sea') { root.add(box(L.W + 1.2, .5, L.H + 1.2, '#fff', cx, -.62, cz, .3), box(L.W + 1.6, .3, L.H + 1.6, '#e8443a', cx, -.66, cz, .3)); [[-2.2, 1], [L.W + 2.2, 7]].forEach(a => { root.add(rot(ring(.5, .17, '#ff6a1f', a[0], -.3, a[1]), 1.57)); }); [2, 5, 8, 11].forEach((x, i) => { root.add(cyl(.03, .03, 1.7, '#fff', x, .7, -.3, 6)); }); }
    if (sc === 'river') {
      [[-2.4, 1.5, '#e8443a'], [L.W + 2.6, 5.5, '#ffb81c'], [7.4, -1.8, '#8a4fd8'], [6.6, L.H + 1.6, '#f0609a']].forEach((b, n) => { const g = G(box(2.4, .4, .9, '#8a5a2b', 0, 0, 0, .2), box(2, .1, .6, '#6b4221', 0, .33, 0, .05), cyl(.03, .03, 1, '#fff', 0, .3, 0, 6), cone(.8, .4, b[2], 0, 1.2, 0, 8), [-.6, -.25, .55, .85].map((x, i) => ball(.16, ['#ff8412', '#ffd84d', '#5cbd57', '#ff5a5f'][i], x, .5, 0))); w.add(g); anim.push(t => g.position.set(b[0] + Math.sin(t * .4 + n) * .3, -.62 + Math.sin(t * 1.3 + n) * .05, b[1])); });
      for (let i = 0; i < 10; i++) { const x = R(i) * 5 + 5, z = i < 5 ? -1 - R(i, 2) * 4 : L.H + .8 + R(i, 2) * 3; root.add(cyl(.3, .3, .03, '#4fbf6b', x, -.54, z), ball(.1, '#ff9ac1', x + .1, -.45, z)); }
    }
    const blocks = [];
    if (!water) for (let i = 0; i < 26; i++) { const back = i < 13, x = back ? -11 + i * 3.1 : i % 2 ? -4.2 - R(i) * 7 : L.W + 4.2 + R(i) * 7, z = back ? -4.4 - R(i, 2) * 4 : -3 + (i - 13) * 1.35; blocks.push([x, z, i]); }
    const hues = { wash: ['#ff9db9', '#7fd3dc', '#fff0a8', '#ffffff'], ware: ['#ff9d5c', '#5f8fd0', '#ffe0a8', '#e2784a'], fix: ['#ff8a75', '#7fc4c9', '#ffd98a', '#ffffff'], bloom: ['#ffd0a6', '#f0a3bd', '#fff3d6', '#a6c9e8'] }[job];
    blocks.forEach(([x, z, i]) => {
      const night = sc === 'night', h = (sc === 'roof' ? 5 + R(i, 4) * 6 : 1.4 + R(i, 4) * 2.2), y = sc === 'roof' ? -9 : -.32, c = night ? ['#2c3672', '#38428a', '#252c60', '#41307a'][i % 4] : hues[i % 4];
      root.add(box(2.3, h, 2.2, c, x, y, z, .1), box(2.5, .16, 2.4, night ? '#4b579f' : '#fff', x, y + h, z, .06));
      for (let q = 0; q < 4; q++) root.add(box(.42, .5, .05, night ? (R(i, q + 9) > .4 ? glow('#ffd35c') : '#1a2048') : '#4f7f9b', x - .5 + (q % 2) * 1, y + h - .85 - (q >> 1) * .8, z + 1.1, .03));
    });
    if (sc === 'roof') { root.add(box(L.W + .6, 9, L.H + .6, '#e9b48a', cx, -9.3, cz, .1)); for (let i = 0; i < 7; i++) { const g = G(ball(1, '#fff', 0, 0, 0, .6), ball(.8, '#fff', 1, -.1, 0, .6), ball(.7, '#fff', -1, -.1, 0, .6)); w.add(g); anim.push(t => g.position.set((R(i) * 50 + t * .5) % 50 - 18, -5 - R(i, 2) * 2, R(i, 3) * 24 - 6)); } }
    if (!water && sc !== 'roof') for (let i = 0; i < 8; i++) { const x = i < 4 ? -2.4 : L.W + 2.4, z = 1 + (i % 4) * 2.5; root.add(cyl(.09, .12, .7, '#9a6a3c', x, -.32, z, 8), ball(.55, sc === 'night' ? '#2b6a5c' : '#5cbd57', x, .75, z), ball(.35, sc === 'night' ? '#357a68' : '#79d06b', x + .25, 1.1, z + .1)); }
  }

  // Keep a pool of live objects keyed by where they are; rebuild only on change.
  let stamp = 0;
  function put(key, code, x, y, z, s = 1, ry = 0) {
    let e = live.get(key);
    if (!e || e.code !== code) { if (e) scene.remove(e.g); e = { code, g: prop(code), born: performance.now(), n: !e || e.code[0] !== code[0] }; e.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(e.g); live.set(key, e); }
    e.at = stamp; const k = Math.min(1, (performance.now() - e.born) / 170), pop = 1 + Math.sin(k * Math.PI) * .22;
    e.g.position.set(x, y, z); e.g.scale.setScalar(s * pop); e.g.rotation.y = ry; return e;
  }
  function burst(x, y, z, colors, n = 10, v = 2.6) {
    for (let i = 0; i < n && fx.length < 140; i++) { const o = ball(.06 + Math.random() * .05, glow(colors[i % colors.length]), x, y, z), a = Math.random() * 6.3; o.userData = { vx: Math.cos(a) * v * Math.random(), vy: 1.5 + Math.random() * v, vz: Math.sin(a) * v * Math.random() }; scene.add(o); fx.push({ o, t: .7 }); }
  }

  // who: [{x,y,dx,dy,look,color,h,z,moving,working}]   st: snapshot   t: game clock
  function draw(st, who, t, dt, now, rect) {
    stamp++; const fixJob = L.job.id === 'fix';
    anim.forEach(f => f(now));
    (L.src.movers || []).forEach((m, i) => { const [x, y] = Sim.mover(m, t); put('m' + i, 'raft', x + m.w / 2, -.03 + Math.sin(now * 2 + i) * .02, y + m.h / 2); });
    const S = {}; st.s.forEach(q => S[q[0]] = q);
    L.st.forEach(s => {
      const q = S[s.n], x = s.x + s.w / 2, z = s.y + s.h / 2, k = 's' + s.n;
      if (s.k === 'dock') put(k, 'D' + +Sim.dockOpen(+s.a, t), x, 0, z, 1, s.ry);
      if (!q) return; const it = q[3] ? q[3].split(',') : [];
      if (Sim.HOLD[s.k]) it.forEach((c, i) => put(k, c, x, .68, z, 1.12));
      if (s.k === 'washer' || s.k === 'dryer') it.forEach((c, i) => { const r = q[1] === 1 ? now * 7 : 0; const e = put(k + i, c, x + Math.sin(s.ry) * .3 + (i ? .14 : -.14) * Math.cos(s.ry), q[1] === 1 ? .3 : .98, z + Math.cos(s.ry) * .3, .75); if (q[1] === 1) { e.g.visible = false; } else { e.g.visible = true; e.g.position.set(x + (i ? .2 : -.2), .97, z); } if (r && Math.random() < dt * 4) burst(x, 1, z, s.k === 'washer' ? ['#ffffff', '#bff2ff'] : ['#ffd9a8', '#ffffff'], 1, 1); });
      if (s.k === 'plot') { const c = it[0]; if (q[1] === 1) put(k, 'P1', x, .43, z); if (q[1] === 2) put(k, 'Q' + c, x, .42, z, .6 + q[2] * 1.1, Math.sin(now * 2 + s.n) * .15); if (q[1] === 3) put(k, 'R' + c, x, .42, z, 1 - Math.max(0, q[2] - .6) * .5, Math.sin(now * 2 + s.n) * .3); if (q[1] === 4) put(k, 'P4', x, .43, z); }
      if (s.k === 'bay') { const o = st.o.find(o => o[4] === +s.a); if (o) { const p = it.find(c => /^!p/.test(c)), e = put(k, 'V' + (p ? p[2] : '-') + o[0], x, .1, z); const a = Math.min(1, (performance.now() - (L.car ||= {})[s.n + ':' + o[0]] || ((L.car[s.n + ':' + o[0]] = performance.now()), 0)) / 420); e.g.position.y = .1 + (1 - a) * (1 - a) * 5; e.g.rotation.z = q[2] > 0 ? Math.sin(now * 40) * .02 : 0; } }
    });
    st.f.forEach(f => put('f' + f[0], f[3], f[1], f[4] >= 0 ? .75 + Math.sin(Math.min(1, f[4] / 6.5) * Math.PI) * .8 : .03, f[2], 1, f[4] >= 0 ? now * 9 : f[0]));
    if (st.c) { const s = L.st[st.c[0]], k = Math.min(1, st.c[1] / .8); put('crow', 'crow', s.x + .5 - (1 - k) * 6, .5 + (1 - k) * 4 + Math.abs(Math.sin(now * 9)) * .06, s.y + .95, 1.35, Math.PI * .9 + Math.sin(now * 5) * .2); }
    for (let i = who.length; i < people.length; i++) if (people[i]) { scene.remove(people[i].g); people[i] = null; }
    who.forEach((p, i) => {
      if (!p) { if (people[i]) { scene.remove(people[i].g); people[i] = null; } return; }
      const key = p.look + '/' + p.color; let e = people[i];
      if (!e || e.key !== key) { if (e) scene.remove(e.g); e = people[i] = { key, g: worker(p.look, p.color), r: 0 }; scene.add(e.g); }
      const g = e.g, u = g.userData, tr = Math.atan2(p.dx, p.dy); let d = tr - e.r; d = Math.atan2(Math.sin(d), Math.cos(d)); e.r += d * Math.min(1, dt * 16);
      g.position.set(p.x, L.src.glide ? .08 + Math.sin(now * 2 + i) * .05 : 0, p.y); g.rotation.set(0, e.r, 0); g.scale.setScalar(1.12); g.visible = true;
      if (p.z > 0) { const k = 1.5 - p.z; g.position.y = -k * 5; g.rotation.z = k * 4; g.visible = k < .5; }
      u.ph += dt * (p.moving ? 15 : 3); const w = p.moving ? 1 : 0, s = Math.sin(u.ph);
      u.f1.position.z = .02 + s * .13 * w; u.f2.position.z = .02 - s * .13 * w; u.f1.position.y = Math.max(0, s) * .08 * w; u.f2.position.y = Math.max(0, -s) * .08 * w;
      u.body.position.y = w ? Math.abs(s) * .05 : s * .008; u.body.rotation.x = w * .1; u.body.rotation.z = w * s * .05;
      const wk = p.working ? Math.sin(now * 24) * .1 : 0;
      if (p.h || p.working) { u.h1.position.set(-.2, .33 + wk, .3); u.h2.position.set(.2, .33 - wk, .3); } else { u.h1.position.set(-.28, .3, .05 - s * .13 * w); u.h2.position.set(.28, .3, .05 + s * .13 * w); }
      u.blink -= dt; if (u.blink < 0) u.blink = 2 + Math.random() * 3; u.eyes.scale.y = 1; u.eyes.visible = u.blink > .1;
      if (p.h && !(p.z > 0)) put('h' + i, p.h, p.x + Math.sin(e.r) * .47, .36 + u.body.position.y, p.y + Math.cos(e.r) * .47, .95, e.r);
      if (base.dark) { if (!lamps[i]) { lamps[i] = new T.PointLight('#ffdf9e', 8, 5.2, 1.5); scene.add(lamps[i]); } lamps[i].position.set(p.x, 1.9, p.y + .2); }
    });
    if (base.dark) hemi.intensity = base.h * (Math.sin(now * .9) > .93 ? 4 : 1);
    live.forEach((e, k) => { if (e.at !== stamp) { scene.remove(e.g); live.delete(k); } });
    for (const f of [...fx]) { f.t -= dt; const u = f.o.userData; u.vy -= 7 * dt; f.o.position.x += u.vx * dt; f.o.position.y += u.vy * dt; f.o.position.z += u.vz * dt; f.o.scale.setScalar(Math.max(.01, f.t / .7)); if (f.t <= 0) { scene.remove(f.o); fx.splice(fx.indexOf(f), 1); } }
    fit(rect, who.find(p => p && p.me)); if (L.src.tilt) cam.rotateZ(Math.sin(t * .8) * .022);
    ren.render(scene, cam);
  }
  // Frame the whole map inside rect (space left by the interface); tall phones follow the player.
  const v3 = new T.Vector3(); let W = 0, H = 0, follow = null;
  function fit(r, me) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; ren.setSize(w, h, false); }
    const rw = w - r.l - r.r, rh = h - r.t - r.b, narrow = rw / rh < 1.05 && me, span = narrow ? Math.max(7.5, L.H * rw / rh * .9) : L.W; let cx = L.W / 2;
    if (narrow) { const lim = Math.max(0, (L.W - span) / 2); cx = Math.max(L.W / 2 - lim, Math.min(L.W / 2 + lim, me.x)); follow = follow === null ? cx : follow + (cx - follow) * .08; cx = follow; }
    cam.aspect = w / h; cam.setViewOffset(w, h, -(r.l - r.r) / 2, -(r.t - r.b) / 2, w, h);
    const aim = dd => { cam.position.set(cx, dd * .82, L.H / 2 + dd * .57); cam.lookAt(cx, 0, L.H / 2 + .15); cam.updateMatrixWorld(); };
    let lo = 6, hi = 90; const kx = rw / w, ky = rh / h; cam.clearViewOffset(); cam.updateProjectionMatrix();
    for (let i = 0; i < 14; i++) { const d = (lo + hi) / 2; aim(d); let ok = true; for (const [x, y, z] of [[-1, 0, L.H], [1, 0, L.H], [-1, 1, 0], [1, 1, 0]]) { v3.set(cx + x * span / 2, y, z).project(cam); if (Math.abs(v3.x) > kx || Math.abs(v3.y) > ky) ok = false; } if (ok) hi = d; else lo = d; }
    scene.fog.near = hi * 1.25; scene.fog.far = hi * 2.6;
    aim(hi); cam.setViewOffset(w, h, -(r.l - r.r) / 2, -(r.t - r.b) / 2, w, h);
  }
  const project = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };

  // Small pictures of items and characters for the interface.
  let ir, is, ic; const icons = {};
  function icon(code, look) {
    const k = code + '|' + (look ?? ''); if (icons[k]) return icons[k];
    if (!ir) { ir = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); ir.setSize(112, 112); is = new T.Scene(); is.add(new T.HemisphereLight('#fff', '#cbb', 2.4)); const d = new T.DirectionalLight('#fff', 2.4); d.position.set(-2, 4, 3); is.add(d); ic = new T.PerspectiveCamera(24, 1, .1, 20); }
    const o = code === 'who' ? worker(look >> 3, look & 7) : prop(code); if (code !== 'who') o.rotation.y = -.45; else o.rotation.y = -.25; is.add(o);
    const b = new T.Box3().setFromObject(o), s = b.getBoundingSphere(new T.Sphere()), d = s.radius / Math.sin(.21) * .92; ic.position.set(s.center.x, s.center.y + d * (code === 'who' ? .2 : .55), s.center.z + d * .85); ic.lookAt(s.center); ir.render(is, ic); is.remove(o);
    return icons[k] = ir.domElement.toDataURL();
  }
  return { init, load, draw, project, burst, icon, LOOKS, COLORS, DOCK, get L() { return L; } };
})();
