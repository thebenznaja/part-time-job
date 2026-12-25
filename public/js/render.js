// The clay look. Everything in 3D is hand-shaped here from code: no model or image files.
const View = (() => {
  const T = THREE, mats = {}, geos = {};
  // Mute any colour towards warm modelling clay.
  const clay = c => { const k = new T.Color(c), h = {}; k.getHSL(h, T.SRGBColorSpace); k.setHSL(h.h, h.s * .9, .2 + h.l * .775, T.SRGBColorSpace); const n = parseInt(k.getHexString(), 16), w = [255, 226, 214], m = .06; return '#' + [16, 8, 0].map((q, i) => Math.round((n >> q & 255) * (1 - m) + w[i] * m).toString(16).padStart(2, '0')).join(''); };
  let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const bump = (() => {                                        // dents and fingerprints
    const k = document.createElement('canvas'); k.width = k.height = 256; const q = k.getContext('2d'); q.fillStyle = '#808080'; q.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { const v = R() > .5 ? 255 : 0; q.fillStyle = `rgba(${v},${v},${v},.07)`; q.beginPath(); q.ellipse(R() * 256, R() * 256, 6 + R() * 22, 4 + R() * 12, R() * 3, 0, 7); q.fill(); }
    for (let p = 0; p < 7; p++) { const x = R() * 256, y = R() * 256; for (let i = 2; i < 9; i++) { q.strokeStyle = 'rgba(0,0,0,.14)'; q.lineWidth = 1.2; q.beginPath(); q.ellipse(x, y, i * 3, i * 4.4, p, 0, 7); q.stroke(); } }
    const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  })();
  const M = (c, o) => mats[c + (o ? JSON.stringify(o) : '')] ||= new T.MeshStandardMaterial({ color: clay(c), roughness: .74, bumpMap: bump, bumpScale: 1.3, ...o });
  const glow = c => M(c, { emissive: c, emissiveIntensity: .75 });
  const geo = (k, f) => geos[k] ||= f();
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'object' ? m : M(m)); o.position.set(x, y, z); return o; };
  // Push points about a little, then share normals across seams so the surface stays soft.
  function press(g, a) {
    const p = g.attributes.position, o = R() * 90, N = {}, K = []; let i;
    for (i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 5 + o) * Math.cos(y * 6 + o) + Math.sin(z * 6 + y * 3 + o), l = Math.hypot(x, y, z) || 1; K.push([x, y, z].map(v => Math.round(v * 500)).join()); p.setXYZ(i, x + x / l * n * a, y + y / l * n * a, z + z / l * n * a); }
    g.computeVertexNormals(); const q = g.attributes.normal; for (i = 0; i < p.count; i++) { const e = N[K[i]] ||= [0, 0, 0]; e[0] += q.getX(i); e[1] += q.getY(i); e[2] += q.getZ(i); }
    for (i = 0; i < p.count; i++) { const e = N[K[i]], l = Math.hypot(...e) || 1; q.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); } return g;
  }
  function rbox(w, h, d, r) {
    if (r <= .03) return geo('p' + [w, h, d], () => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0));   // crisp and cheap: far scenery, trims
    return geo('b' + [w, h, d, r], () => {
      const S = [w, h, d], big = Math.max(w, h, d), tiny = big < .3; r = Math.min(Math.max(r, Math.min(.11, Math.min(w, h, d) * .34)), w / 2, h / 2, d / 2);
      const n = S.map(v => tiny ? 3 : 5 + Math.min(9, Math.floor(v * 1.2))), g = new T.BoxGeometry(1, 1, 1, ...n), p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3();
      const line = (u, i) => { const k = Math.round((u + .5) * n[i]), m = n[i], e = tiny ? 1 : 2, H = S[i] / 2, near = q => q >= e ? r : q * r * .32; return k < e ? -H + near(k) : m - k < e ? H - near(m - k) : -H + r + (S[i] - 2 * r) * (k - e) / (m - 2 * e); };
      for (let i = 0; i < p.count; i++) { v.set(line(p.getX(i), 0), line(p.getY(i), 1), line(p.getZ(i), 2)); c.set(...['x', 'y', 'z'].map((e, j) => Math.max(r - S[j] / 2, Math.min(S[j] / 2 - r, v[e])))); v.sub(c); if (v.lengthSq() > 1e-9) v.normalize().multiplyScalar(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
      return press(g, Math.min(.016, big * .016)).translate(0, h / 2, 0);
    });
  }
  const box = (w, h, d, c, x, y, z, r = .05) => mesh(rbox(w, h, d, r), c, x, y, z);
  const cyl = (a, b, h, c, x, y, z, n = 18) => mesh(geo('c' + [a, b, h, n], () => press(new T.CylinderGeometry(a, b, h, n, 2), Math.min(.012, b * .05)).translate(0, h / 2, 0)), c, x, y, z);
  const ball = (r, c, x, y, z, sy = 1, sx = 1, sz = 1) => { const m = mesh(geo('s' + r, () => press(new T.SphereGeometry(r, r < .1 ? 10 : 20, r < .1 ? 7 : 14), r * .035)), c, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const cone = (r, h, c, x, y, z, n = 14) => cyl(.02, r, h, c, x, y, z, n);
  const ring = (R, r, c, x, y, z) => mesh(geo('t' + [R, r], () => press(new T.TorusGeometry(R, r, 9, 24), .006)), c, x, y, z);
  const rope = (key, pts, r, c) => mesh(geo('r' + key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 14, r, 8)), c);
  // Groups accept nested lists and gaps, so props can be written as plain expressions.
  T.Group.prototype.add = function (...a) { a = a.flat(9).filter(Boolean); return a.length ? T.Object3D.prototype.add.apply(this, a) : this; };
  const G = (...a) => { const g = new T.Group(); a.flat(9).forEach(o => o && g.add(o)); return g; };
  const rot = (o, x, y, z) => { o.rotation.set(x || 0, y || 0, z || 0); return o; };
  const at = (o, x, y, z, s) => { o.position.set(x, y, z); if (s) o.scale.setScalar(s); return o; };

  const CLOTH = { a: '#ffffff', b: '#ff7ba5', c: '#3f8cf0', x: '#8d8468' };
  const FLOW = { a: '#ff5a5f', b: '#ffb81c', c: '#9a6bf0' };
  const PAINT = { r: '#e8352e', y: '#ffc913', b: '#2f6fe4', o: '#ff8412', v: '#8a3fd1', g: '#2fae4e', k: '#6b5a48' };
  const DOCK = { 1: '#e8443a', 2: '#2f7de0', 3: '#29a85a' };

  const DARK = '#3a2440';
  function face(x, y, z, s = 1, mouth = 1) {
    return G([-1, 1].map(d => [ball(.05, DARK, x + d * .15 * s, y, z, 1.3 * s, s, .45), ball(.018, glow('#ffffff'), x + d * .15 * s + .014 * s, y + .028 * s, z + .022, s, s, .5), ball(.05, '#ff8fa8', x + d * .25 * s, y - .065 * s, z - .006, .6 * s, s, .3)]).flat(), mouth ? rot(at(mesh(geo('mouth', () => new T.TorusGeometry(.04, .012, 6, 10, Math.PI)), DARK), x, y - .03 * s, z + .004, s), 0, 0, Math.PI) : null);
  }
  const heart = (s, c, x, y, z) => G(ball(.05, c, x - .032 * s, y + .02 * s, z, s, s, .6), ball(.05, c, x + .032 * s, y + .02 * s, z, s, s, .6), rot(box(.078 * s, .078 * s, .05, c, x, y - .05 * s, z, .01), 0, 0, .785));
  const bloomy = (c, x, y, z, s = 1) => G([0, 1, 2, 3, 4].map(i => ball(.07, c, x + Math.cos(i * 1.257) * .085 * s, y, z + Math.sin(i * 1.257) * .085 * s, .6 * s, s, s)), ball(.055, '#ffd84d', x, y + .02 * s, z, s, s, s));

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
  const ribbon = c => G([-1, 1].map(d => [rot(cone(.135, .27, c, d * .27, .14, 0), 0, 0, d * 1.5), rot(box(.08, .18, .03, c, d * .07, -.04, 0, .01), 0, 0, d * .35)]), ball(.07, new T.Color(c).multiplyScalar(.8).getStyle(), 0, .14, .02));
  // Pets: a corgi, a tabby and a lop rabbit. q: 0 muddy, 1 soapy, 2 fluffy, 3 trimmed. bow: colour or null.
  function pet(k, q, bow) {
    const [f, l] = { a: ['#e8a45c', '#fff6e6'], b: ['#a9adb8', '#f4f1ec'], c: ['#f6e4d8', '#ffffff'] }[k], F = q ? f : new T.Color(f).lerp(new T.Color('#7a5a3c'), .5).getStyle(), S = q ? l : new T.Color(l).lerp(new T.Color('#7a5a3c'), .42).getStyle(), w = q === 2 ? 1.2 : 1;
    const g = G(ball(.17, F, 0, .17, -.06, .9, w, 1.25 * w), ball(.13, S, 0, .15, .08, .9, .95 * w, .8), [[-.09, .1], [.09, .1], [-.09, -.18], [.09, -.18]].map(a => ball(.048, S, a[0], .04, a[1], .9)), ball(.17, F, 0, .39, .12, .95, 1.08 * w, .95), ball(.085, S, 0, .34, .235, .8, 1.15, .75), ball(.026, DARK, 0, .37, .3, .8, 1.3, .7),
      [-1, 1].map(d => [ball(.028, DARK, d * .075, .425, .262, 1.15, 1, .6), ball(.01, glow('#ffffff'), d * .075 + .008, .437, .28), ball(.03, '#ff9fb0', d * .125, .36, .225, .6, 1.1, .5)]));
    if (k === 'a') g.add([-1, 1].map(d => [rot(cone(.075, .17, F, d * .11, .5, .1), 0, 0, -d * .22), rot(cone(.04, .1, '#ffb9b0', d * .112, .505, .135), 0, 0, -d * .22)]), ball(.06, S, 0, .48, .24, 1.3, .6, .4), ball(.07, S, 0, .24, -.27));
    if (k === 'b') g.add([-1, 1].map(d => rot(cone(.07, .13, F, d * .1, .51, .12), 0, 0, -d * .2)), [-.05, 0, .05].map(x => box(.02, .07, .03, '#6e7380', x, .5, .235, .008)), rope('cattail', [[0, .2, -.24], [.05, .3, -.36], [.02, .46, -.36], [-.04, .52, -.32]], .032, F));
    if (k === 'c') g.add([-1, 1].map(d => [rot(ball(.058, F, d * .085, .65, .08, 2.7, 1, .65), -.12, 0, -d * .16), rot(ball(.034, '#ffb3bd', d * .087, .65, .112, 3.2, 1, .5), -.12, 0, -d * .16)]), ball(.075, '#ffffff', 0, .2, -.27));
    if (q === 0) g.add(ball(.05, '#6b4a2e', .1, .22, .05, .6), ball(.045, '#6b4a2e', -.12, .2, -.1, .6), ball(.035, '#6b4a2e', .06, .5, .15, .6), ball(.05, '#6b4a2e', .03, .31, -.12, .5));
    if (q === 1) g.add([[0, .55, .1, .075], [.08, .52, .07, .055], [-.08, .53, .11, .05], [.1, .3, -.12, .07], [-.1, .29, -.06, .06], [0, .34, -.16, .06]].map(a => ball(a[3], '#ffffff', a[0], a[1], a[2])));
    if (q === 2) g.add([[.14, .2, 0], [-.14, .2, 0], [.12, .24, -.18], [-.12, .24, -.18], [0, .33, -.1], [.12, .5, .1], [-.12, .5, .1], [0, .56, .1]].map(a => ball(.075, F, ...a)));
    if (bow) { const b = ribbon(bow); b.scale.setScalar(.62); b.position.set(k === 'c' ? .13 : 0, k === 'c' ? .5 : .5, k === 'c' ? .2 : .2); b.rotation.x = -.5; g.add(b); }
    return g;
  }
  // Pizza: raw base 'y', baked 'z', burnt 'zx', with up to three toppings.
  const topping = (c, x, y, z, s = 1) => at(c === 'a' ? G(cyl(.062, .062, .025, '#d8382e', 0, 0, 0, 12), ball(.014, '#ffd0c0', .02, .026, .02), ball(.014, '#ffd0c0', -.025, .026, -.01)) : c === 'b' ? G(cyl(.022, .026, .05, '#fff6e6', 0, 0, .035, 8), ball(.055, '#c98d5a', 0, .025, -.015, .6, 1.15)) : G(box(.1, .035, .075, '#ffd21f', 0, 0, 0, .02), box(.1, .038, .02, '#f0a81c', 0, 0, .03, .008)), x, y, z, s);
  function pie(t, q) {                                          // q: 0 raw, 1 baked, 2 burnt
    const g = G(cyl(.29, .27, .06, ['#ffe9c0', '#e8a552', '#4a3a34'][q], 0, 0, 0, 24), rot(ring(.26, .045, ['#fff0d0', '#d98c3a', '#3b2e2a'][q], 0, .06, 0), Math.PI / 2), cyl(.235, .235, .02, ['#e8503a', '#ffcf4a', '#5a4238'][q], 0, .055, 0, 24));
    if (q < 2) g.add([[.08, .1], [-.12, .03], [.03, -.13]].map(a => ball(.07, q ? '#ffe28a' : '#fff6dc', a[0], .07, a[1], .3, 1.3, 1.1)));
    [...t].forEach((c, k) => [0, 1, 2].forEach(i => { const a = i * 2.094 + k * .75 + .3, r = .15 - k % 2 * .03; g.add(rot(topping(c, Math.cos(a) * r, .08 + k * .006, Math.sin(a) * r, 1.15), 0, a)); })); if (q === 2) g.add(ball(.05, '#8d8480', .05, .16, 0), ball(.035, '#a59c98', .1, .24, .02)); return at(g, 0, .02, 0, 1.15);
  }
  // Bubble tea: 'C' empty cup, 'C{tea}{0 plain, 1 pearls, 2 jelly}', 'E..' sealed with a straw.
  const TEAC = { a: '#ff9a4a', b: '#8fcf6a', c: '#b48fe8' };
  function cup(t, top, shut) {
    const g = G(cyl(.17, .125, .4, t ? TEAC[t] : '#e8f6fb', 0, 0, 0, 18), cyl(.176, .172, .05, '#ffffff', 0, .37, 0, 18), t ? cyl(.155, .155, .02, new T.Color(TEAC[t]).lerp(new T.Color('#ffffff'), .35).getStyle(), 0, .405, 0, 18) : cyl(.15, .15, .02, '#a9cfe0', 0, .405, 0, 18));
    if (top === '1') g.add([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ball(.032, '#3a2430', Math.cos(i * .63) * (.127 + (i % 2) * .008), .045 + (i % 2) * .06, Math.sin(i * .63) * (.127 + (i % 2) * .008))), shut ? null : [[-.05, .04], [.06, .03], [0, -.06]].map(a => ball(.034, '#3a2430', a[0], .425, a[1])));
    if (top === '2') g.add([0, 1, 2, 3, 4, 5].map(i => rot(at(box(.075, .07, .05, '#2fc48a', 0, 0, 0, .012), Math.sin(i * 1.047) * .13, .03 + (i % 2) * .05, Math.cos(i * 1.047) * .13), 0, i * 1.047)), shut ? null : [[-.05, .04], [.06, -.02]].map(a => box(.07, .05, .07, '#2fc48a', a[0], .41, a[1], .012)));
    if (shut) g.add(cyl(.185, .185, .035, '#ff7fa8', 0, .41, 0, 18), rot(cyl(.03, .03, .34, '#ffffff', .03, .4, 0, 10), 0, 0, -.16)); if (t || shut) g.add(face(0, .24, .152, .55)); return g;
  }
  // Noodles: 'N{a|b|c}{0 dry, 1 boiled}', bowls 'U0' dirty, 'U1' clean, 'U{noodle}{0 plain, 1-3 topping}', 'S..' with soup.
  const NOOD = { a: '#fff8e2', b: '#ffcf33', c: '#7fce6a' };
  const nest = (c, w = 0) => G([0, 1, 2, 3].map(i => rot(ring(.12 - i * .022, .035, i % 2 && !w ? new T.Color(c).multiplyScalar(.93).getStyle() : c, (i % 2) * .02, .04 + i * .03, 0), Math.PI / 2 + (i - 1.5) * .13, 0)));
  const bit = k => k === '1' ? G([[-.07, .02], [.06, .05], [0, -.07]].map(a => ball(.062, '#e0b48c', a[0], .05, a[1]))) : k === '2' ? G([-.08, 0, .08].map((x, i) => rot(box(.075, .03, .2, '#c9383a', x, .03 + i * .012, 0, .012), 0, .2), 0), [-.08, 0, .08].map((x, i) => rot(box(.05, .032, .17, '#ffb0a0', x, .032 + i * .012, 0, .01), 0, .2))) : G([-1, 1].map(d => [rot(ball(.09, '#ffffff', d * .085, .045, 0, .5, .9, 1.15), 0, d * .3), ball(.05, '#ffa81f', d * .085, .075, .01, .5)]));
  function bowl(n, top, q) {                                    // q: 0 dirty, 1 clean, 2 dry noodles, 3 with soup
    const g = G(cyl(.28, .15, .2, '#ffffff', 0, .03, 0, 22), cyl(.15, .15, .04, '#ffffff', 0, 0, 0, 16), cyl(.272, .235, .06, '#e8443a', 0, .125, 0, 22), rot(ring(.275, .018, '#2f7de0', 0, .23, 0), Math.PI / 2), cyl(.255, .255, .012, q === 3 ? '#c9702f' : q ? '#eaf4f7' : '#d8b48a', 0, .222, 0, 22));
    if (q === 0) g.add([[.1, .06, .05], [-.09, .02, .06], [.01, -.11, .045]].map(a => ball(a[2], '#9a6a3a', a[0], .235, a[1], .3)), ball(.05, '#8a5a30', .2, .13, .17, .8, .6, .5), rot(cyl(.012, .012, .42, '#c98f52', -.18, .25, .06, 6), 0, 0, -1.35)); else if (!n) g.add(face(0, .1, .222, .6));
    if (n) g.add(at(nest(NOOD[n], 1), 0, .2, -.02, 1.25)); if (top && top !== '0') g.add(at(bit(top), .03, .3, .05, 1.05)); if (q === 3) g.add(ball(.022, '#4fb850', -.14, .26, .1, .5), ball(.022, '#4fb850', .15, .26, -.06, .5), ball(.022, '#4fb850', -.05, .26, .19, .5)); return g;
  }
  // Farm: 'v..' produce, 'j..' seeds, 'h0' feed, 'H..' crate, 'L..' washed crate tied with a kitchen ribbon.
  const VEG = { a: '#f0402f', b: '#ff8a1f', c: '#ffcf2a', e: '#fff3dc', f: '#4fa8e8', m: '#ffffff' };
  const leafy = (x, y, z, s = 1) => G([0, 1, 2, 3].map(i => rot(at(box(.045, .02, .16, '#3fae4a', 0, 0, .07, .008), x, y, z, s), -.35, i * 1.57 + .4)));
  function crop(c) {
    if (c === 'a') return G(ball(.18, VEG.a, 0, .15, 0, .86), leafy(0, .3, 0), cyl(.016, .02, .07, '#2f8a3a', 0, .3, 0, 6), face(0, .16, .165, .62));
    if (c === 'b') return G(cyl(.12, .025, .42, VEG.b, 0, 0, 0, 14), [.13, .22, .31].map((y, i) => rot(ring(.05 + i * .026, .008, '#e06a10', 0, y, 0), 1.57)), [-.3, 0, .3].map(a => rot(box(.05, .24, .04, '#4fbf4a', 0, .4, 0, .015), a * .4, 0, a)), face(0, .3, .085, .5));
    if (c === 'c') return G(cyl(.075, .11, .36, VEG.c, 0, .04, 0, 14), ball(.076, VEG.c, 0, .4, 0, .8), [0, 1, 2, 3, 4].map(k => [0, 1, 2, 3, 4, 5, 6].map(i => ball(.024, k % 2 ? '#ffe06a' : '#f7b81c', Math.cos(i * .9 + k * .45) * (.112 - k * .006), .13 + k * .062, Math.sin(i * .9 + k * .45) * (.112 - k * .006)))), [-1, 1].map(d => rot(box(.05, .3, .15, '#5cc04a', d * .11, 0, 0, .02), 0, 0, d * -.28)));
    if (c === 'e') return G([[-.09, 0, .03], [.1, 0, .05], [.01, 0, -.1]].map((a, i) => ball(.095, i === 1 ? '#ffd9b0' : VEG.e, a[0], .11, a[2], 1.22)), rot(ring(.17, .045, '#e0b050', 0, .035, 0), 1.57), rot(ring(.12, .04, '#f0c86a', 0, .02, 0), 1.57));
    if (c === 'm') return G(cyl(.13, .14, .27, VEG.m, 0, 0, 0, 16), cyl(.065, .12, .09, VEG.m, 0, .27, 0, 14), cyl(.075, .075, .05, '#2f8ce8', 0, .36, 0, 14), cyl(.143, .145, .09, '#8fd0ff', 0, .03, 0, 16), face(0, .2, .125, .55));
    return G(ball(.17, VEG.f, 0, .15, 0, .72, 1.35, .62), ball(.1, '#d5f0ff', .02, .1, .02, .55, 1.4, .95), rot(box(.05, .24, .06, '#2f7fd0', -.27, .03, 0, .02), 0, 0, 0), rot(box(.13, .1, .04, '#2f7fd0', -.02, .24, 0, .02), 0, 0, -.2), [-1, 1].map(d => G(ball(.035, '#ffffff', .15, .19, d * .075), ball(.02, DARK, .165, .195, d * .1))));
  }
  function crate(list, done) {
    const w = '#d99a52', d = '#b9783a', g = G(box(.6, .05, .46, d, 0, 0, 0, .01), [-1, 1].map(s => [.03, .16].map(y => [box(.62, .1, .035, w, 0, y, s * .225, .01), box(.035, .1, .46, w, s * .3, y, 0, .01)])), [-1, 1].map(x => [-1, 1].map(z => box(.05, .27, .05, d, x * .285, 0, z * .21, .01))));
    [...list].forEach((c, i, a) => g.add(rot(at(crop(c), (i - (a.length - 1) / 2) * .19, .1, i % 2 * .05 - .02, a.length > 1 ? .82 : 1), 0, i * .5 - .3))); if (done) g.add(box(.64, .075, .5, '#ff5f6f', 0, .12, 0, .01), G([-1, 1].map(s => ball(.06, '#ff5f6f', s * .06, .16, .26, .7)), ball(.03, '#ffffff', 0, .16, .29)), [[-.22, .3, .2], [.24, .34, .12], [.1, .4, -.15]].map(a => ball(.028, glow('#bff0ff'), ...a))); return g;
  }
  function hen(eat) { return G(ball(.2, '#fff6e6', 0, .2, 0, .9, .95, 1.2), ball(.13, '#fff6e6', 0, .42 - eat * .16, .16 + eat * .05), rot(cone(.045, .1, '#ffa81f', 0, .41 - eat * .17, .28 + eat * .04, 8), 1.57 + eat * .5), [0, 1, 2].map(i => ball(.035, '#f0402f', 0, .55 - Math.abs(i - 1) * .02 - eat * .16, .1 + i * .05 + eat * .05)), [-1, 1].map(d => [ball(.022, DARK, d * .075, .44 - eat * .16, .255 + eat * .05), rot(ball(.1, '#ffd9a0', d * .17, .22, -.02, .75, .4, 1.1), 0, 0, d * .15)]), rot(ball(.09, '#ffe3b8', 0, .34, -.24, 1.3, .6, .6), -.5)); }
  function cow(eat) { const y = eat * -.16; return G(ball(.33, '#ffffff', 0, .42, -.08, .84, .92, 1.25), [[.17, .52, -.2, .15], [-.2, .42, .04, .13], [.1, .64, .1, .1]].map(a => ball(a[3], '#5a4a55', a[0], a[1], a[2], .9)), [[-.17, .16], [.17, .16], [-.17, -.32], [.17, -.32]].map(a => cyl(.065, .07, .22, '#ffffff', a[0], 0, a[1], 10)), ball(.21, '#ffffff', 0, .66 + y, .32, .95), ball(.13, '#ffb3c4', 0, .57 + y, .47, .72, 1.15, .7), [-1, 1].map(d => [ball(.018, '#c96a80', d * .05, .58 + y, .565), ball(.035, DARK, d * .1, .71 + y, .5, 1.2), rot(ball(.08, '#5a4a55', d * .23, .76 + y, .28, .5, 1.2), 0, 0, d * -.3), cone(.035, .1, '#ffe0a0', d * .1, .83 + y, .28, 8)]), ball(.05, '#ffd23f', 0, .43 + y * .6, .42)); }
  // one planted bed: seedlings growing up, then ripe plants with 1 or 2 pickings left
  const stalk = (h, s = 1, a = '#6fd05a', b = '#4fbf4a') => G(cyl(.022, .03, h, b, 0, 0, 0, 6), [.35, .6, .85].map((k, i) => rot(at(box(.2 * s, .025, .09 * s, i % 2 ? a : b, .09 * s, 0, 0, .012), 0, h * k, 0), 0, i * 2.2, .45)));
  function patch(c, n) {
    const put2 = f => G(at(f(), -.18, 0, .06), n > 1 ? at(f(), .19, 0, -.08) : null);
    if (!n) return G([[-.2, .16], [.2, .16], [-.2, -.18], [.2, -.18]].map(a => at(stalk(.2, .8), a[0], 0, a[1])));
    if (c === 'b') return put2(() => G(ball(.12, VEG.b, 0, .03, 0, .8), [0, 1, 2, 3, 4].map(i => rot(box(.055, .34, .035, i % 2 ? '#6fd05a' : '#3fae4a', 0, .08, 0, .015), Math.cos(i * 1.26) * .45, 0, Math.sin(i * 1.26) * .45))));
    if (c === 'a') return put2(() => G(stalk(.5, 1.25), [[.1, .2, .08], [-.1, .32, .06], [.03, .44, -.08]].map(a => ball(.088, VEG.a, ...a))));
    return put2(() => G(stalk(.62, 1.5), [[.08, .28, .05], [-.08, .4, .02]].map((a, i) => rot(at(G(cyl(.035, .06, .2, VEG.c, 0, 0, 0, 10), ball(.036, '#ffe06a', 0, .2, 0), box(.09, .1, .1, '#6fd05a', 0, -.02, 0, .02)), ...a), 0, 0, i ? .5 : -.5))));
  }
  const RIB = { 1: '#e8443a', 2: '#2f7de0', 3: '#29a85a' };
  function item(c) {
    if (c[0] === 'm') return pet(c[1], +c[2]);
    if (c[0] === 'n') return pet(c[1], 3, RIB[c[2]]);
    if (c[0] === 'r' && c.length === 2) return ribbon(RIB[c[1]]);
    const k = c[0], v = c[1];
    if (k === 'v') return crop(v); if (k === 'H' || k === 'L') return crate(c.slice(1), k === 'L');
    if (k === 'j') return G(box(.3, .34, .16, '#f0dcb0', 0, 0, 0, .05), box(.31, .07, .17, VEG[v], 0, .27, 0, .02), cyl(.1, .1, .01, '#ffffff', 0, 0, 0, 14), at(crop(v), 0, .02, .1, .55));
    if (k === 'h') return G(cyl(.2, .15, .26, '#4fa8e8', 0, 0, 0, 18), rot(ring(.2, .02, '#ffffff', 0, .26, 0), 1.57), cyl(.18, .18, .02, '#f0c04a', 0, .245, 0, 16), [[0, 0], [.08, .05], [-.07, .06], [.03, -.09], [-.08, -.05]].map(a => ball(.045, '#ffd76a', a[0], .275, a[1], .7)), face(0, .15, .175, .6));
    if (k === 'd') return G(ball(.2, '#ffe9c0', 0, .14, 0, .72), ball(.05, '#fff6e0', .07, .25, .07, .5), face(0, .16, .175, .7));
    if (k === 'y' || k === 'z') return v === 'x' ? pie('', 2) : pie(c.slice(1), k === 'z' ? 1 : 0);
    if (k === 'q') return G([[-.12, 0, .06], [.12, 0, .05], [0, .01, -.12], [0, .07, .02]].map((a, i) => rot(topping(v, ...a, 2.1), i === 3 ? .3 : 0, i * .8)));
    if (k === 'C') return cup(v, c[2]); if (k === 'E') return cup(v, c[2], 1);
    if (k === 'o') { if (v === '2') return G([[-.09, 0, .06], [.1, 0, .03], [0, 0, -.11], [0, .13, 0]].map((a, i) => rot(box(.17, .14, .17, i % 2 ? '#5fe0ae' : '#2fc48a', ...a, .03), 0, i * .5))); return G(cyl(.21, .14, .14, '#ffd59a', 0, 0, 0, 18), v === 'x' ? ball(.17, '#4a3a34', 0, .14, 0, .5) : [[0, 0], [.1, .02], [-.09, .05], [.03, .11], [-.02, -.11], [.09, -.08], [-.1, -.05]].map((a, i) => ball(.055, v === '0' ? '#d9a86c' : '#3a2430', a[0], .15 + (i ? 0 : .04), a[1]))); }
    if (k === 'N') return v === 'x' ? at(nest('#8a745a', 1), 0, 0, 0, 1.3) : c[2] === '1' ? G(cyl(.2, .13, .12, '#c9d3da', 0, 0, 0, 16), rot(cyl(.018, .018, .3, '#8a5a2b', .18, .09, 0, 8), 0, 0, -1.2), at(nest(NOOD[v], 1), 0, .08, 0, 1.15)) : G(at(nest(NOOD[v]), 0, 0, 0, 1.6), box(.1, .05, .3, '#e8443a', 0, .17, 0, .015));
    if (k === 'G') return at(bit(v), 0, 0, 0, 1.9);
    if (k === 'U') return c.length < 3 ? bowl(null, null, +v) : bowl(v, c[2], 2); if (k === 'S') return bowl(v, c[2], 3);
    if (k === 'l') { const g = garment(v); if (c[2] === '0') g.add(ball(.05, '#8a6a42', .06, .13, .05, .4), ball(.035, '#8a6a42', -.09, .13, -.05, .4), ball(.03, '#8a6a42', -.02, .13, .13, .4)); if (c[2] === '1') g.add(ball(.05, '#8fe3ff', .18, .17, .1), ball(.04, '#8fe3ff', -.16, .19, .06), ball(.045, '#8fe3ff', .02, .2, -.14)); if (c[2] === '2') g.scale.y = 1.35; return g; }
    if (k === 'F') return G([...c.slice(1)].map((q, i) => at(garment(q, 1), 0, i * .16, 0)));
    if (k === 'g') return goods(v);
    if (k === 'K') return G(box(.52, .06, .42, '#c98f52'), box(.52, .27, .04, '#d9a262', 0, 0, .19, .01), box(.52, .27, .04, '#d9a262', 0, 0, -.19, .01), box(.04, .27, .42, '#c98f52', .24, 0, 0, .01), box(.04, .27, .42, '#c98f52', -.24, 0, 0, .01), rot(box(.5, .02, .16, '#e6b577', 0, .24, .27, .01), .5), [...c.slice(1)].map((q, i, a) => at(goods(q), a.length > 1 ? i * .22 - .11 : 0, .07, 0, .85)));
    if (k === 'J' || k === 'Z') {
      const abc = c.replace(/[^a-d]/g, ''), g = G(box(.52, .32, .42, '#d9a262'), box(.53, .325, .1, '#f7ead0', 0, 0, 0, .01), [...abc].map((q, i, a) => at(goods(q), a.length > 1 ? i * .24 - .12 : 0, .33, 0, .55)));
      if (k === 'Z') g.add(box(.3, .2, .02, DOCK[c.slice(-1)], 0, .06, .215, .01), box(.3, .02, .2, DOCK[c.slice(-1)], .12, .325, .08, .01)); return g;
    }
    if (k === 's') return G(box(.28, .34, .07, '#fff', 0, 0, 0, .02), box(.285, .1, .075, FLOW[v], 0, .25, 0, .02), at(flower(v), 0, .02, .05, .5));
    if (k === 'c') return G(face(0, .17, .19, .62), cyl(.17, .19, .27, '#3aa7d8', 0, 0, 0), rot(cyl(.03, .04, .3, '#3aa7d8', .14, .07, 0, 8), 0, 0, -.9), rot(cyl(.08, .04, .05, '#2b86b0', .36, .24, 0, 10), 0, 0, -.9), rot(ring(.13, .022, '#2b86b0', -.12, .22, 0), 0, 0, 0), cyl(.15, .15, .01, +v ? '#a5ecff' : '#20506a', 0, .27, 0), [0, 1, 2].map(i => ball(.03, i < +v ? glow('#8fe6ff') : M('#8a93b8'), -.08 + i * .08, .3, .1)));
    if (k === 'f' || k === 'w') { const a = [...c.slice(1)], g = G(a.map((q, i) => rot(at(flower(q), a.length > 1 ? (i - (a.length - 1) / 2) * .13 : 0, k === 'w' ? .12 : 0, i % 2 * .07, 1.15), 0, 0, -(i - (a.length - 1) / 2) * .3))); if (k === 'w') g.add(cyl(.23, .06, .3, '#fff0f5', 0, 0, .02, 12), ball(.06, '#ff4d8d', -.07, .13, .2, .7), ball(.06, '#ff4d8d', .07, .13, .2, .7), ball(.035, '#c2255c', 0, .13, .22)); return g; }
    if (k === 'x') return G(rot(cyl(.02, .02, .3, '#7a6338', 0, .05, 0, 6), 0, 0, 1.1), ball(.08, '#8a744a', .24, .18, 0, .7));
    if (k === 't') { const s = v === '1' ? 1 : .55, g = G(rot(ring(.17, .085, '#2b2f36', 0, 0, 0), Math.PI / 2), cyl(.11, .11, .06, '#dfe5ea', 0, -.03, 0), cyl(.04, .04, .08, '#8b98a5', 0, -.03, 0)); g.children.forEach(o => o.position.y += .09); g.scale.y = s; return G(g); }
    if (k === 'e') return v === '1' ? G(box(.34, .2, .26, '#aebac6'), [-.1, 0, .1].map(x => cyl(.04, .04, .1, '#ff8412', x, .19, 0, 10)), rot(cyl(.05, .05, .1, '#4b5763', .16, .1, 0, 10), 0, 0, -1.57), box(.2, .06, .02, '#ffc913', 0, .07, .13, .01)) : G(rot(box(.34, .06, .14, '#8d99a6', 0, 0, .05), 0, .4), rot(box(.3, .06, .12, '#73808d', .03, .06, -.04), 0, -.6), cyl(.05, .05, .1, '#b0552c', -.1, .06, .08, 6));
    if (k === 'p') return G(face(0, .13, .165, .6), cyl(.16, .15, .25, '#e9eef2', 0, 0, 0), cyl(.162, .157, .13, PAINT[v], 0, .06, 0), cyl(.14, .14, .02, PAINT[v], 0, .245, 0), rot(ring(.15, .012, '#8b98a5', 0, .25, 0), 0, 0, 0));
    return G(ball(.15, '#f0f', 0, .15, 0));
  }

  // --- characters: six clay part-timers --------------------------------------
  const LOOKS = [['พี่มวย', '#ffd9bb', '#7a4636'], ['โต้ง', '#d99a70', '#5a3a34'], ['ป้าโรล', '#ffcaa8', '#8f62b0'], ['เจ๊ดัง', '#ffe0c6', '#d0436c'], ['ลุงผ้าขาวม้า', '#e6ab80', '#8d8580'], ['น้องเปีย', '#ffd2ae', '#b5562a']];
  const COLORS = ['#e8443a', '#2f7de0', '#29a85a', '#ffb81c', '#8a4fd8', '#f0609a'];
  const SKIN = c => mats['skin' + c] ||= new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .24, roughness: .7, bumpMap: bump, bumpScale: .6 });
  function head(n) {
    const [, sk, hc] = LOOKS[n], S = SKIN(sk), CR = '#fff4dc', cap = (y, z) => ball(.49, hc, 0, y, z, .93, 1.02, .9);
    const g = G(ball(.46, S, 0, 0, 0, .97, 1.1, .97), ball(.05, SKIN('#' + new T.Color(sk).multiplyScalar(.8).getHexString()), 0, -.045, .455), ball(.1, S, -.47, -.03, 0), ball(.1, S, .47, -.03, 0), ball(.092, '#ff7f92', -.33, -.11, .325, .62, 1, .4), ball(.092, '#ff7f92', .33, -.11, .325, .62, 1, .4));
    if (n !== 4) g.add(rope('smile', [[-.1, -.17, .425], [0, -.22, .43], [.1, -.17, .425]], .02, '#6e1f1c'));
    if (n === 0) g.add(cap(.13, -.12), ball(.24, hc, 0, .56, -.12), ball(.17, hc, -.27, .31, .27, .7, 1.3, .7), ball(.17, hc, .23, .33, .27, .7, 1.4, .7), ring(.16, .02, '#8a4a5a', -.2, .035, .45), ring(.16, .02, '#8a4a5a', .2, .035, .45));
    if (n === 1) g.add(cap(.02, -.1), ball(.5, '#e8532e', 0, .19, -.05, .75, 1.02, .98), box(.62, .08, .38, '#e8532e', 0, .2, -.62, .03), ball(.07, CR, 0, .58, -.05), rope('band', [[-.36, .17, .34], [0, .15, .47], [.36, .17, .34]], .05, CR));
    if (n === 2) { g.add(cap(.1, -.09)); [[-.4, .18, .12], [-.32, .42, 0], [0, .52, .02], [.32, .42, 0], [.4, .18, .12], [-.18, .39, .28], [.18, .39, .28], [-.25, .35, -.33], [.25, .35, -.33]].forEach(p => { const m = cyl(.1, .1, .27, '#ff9aa8', p[0] + .13, p[1], p[2], 12); m.rotation.z = 1.57; g.add(m, ball(.15, hc, p[0], p[1], p[2], .95, .8, .95)); }); }
    if (n === 3) { g.add(cap(.12, -.1)); [[-.28, .36, .16, .4], [0, .46, .18, 0], [.28, .36, .16, -.4], [-.2, .42, -.14, .3], [.2, .42, -.14, -.3]].forEach(p => g.add(rot(cone(.18, .4, hc, p[0], p[1] - .1, p[2]), 0, 0, p[3]))); g.add(rope('phones', [[-.52, 0, 0], [-.4, .5, -.02], [0, .68, -.03], [.4, .5, -.02], [.52, 0, 0]], .05, '#ffc21a'), ball(.17, '#ffc21a', -.52, -.02, 0, 1, .6), ball(.17, '#ffc21a', .52, -.02, 0, 1, .6)); }
    if (n === 4) { g.add(ball(.47, hc, 0, 0, -.1, .8, 1.03, .85), ball(.13, hc, -.09, -.17, .42, .6, 1.2, .6), ball(.13, hc, .09, -.17, .42, .6, 1.2, .6)); const b = rot(ring(.45, .075, '#d8403a', 0, .2, -.01), 1.45); b.scale.set(1.02, .98, 1.3); g.add(b, ball(.1, '#d8403a', .42, .22, -.2), rot(box(.13, .28, .07, CR, .5, -.05, -.22, .03), 0, 0, .3), rot(box(.13, .24, .07, '#d8403a', .42, -.06, -.28, .03), 0, 0, -.1)); }
    if (n === 5) { g.add(cap(.12, -.1), ball(.2, hc, -.2, .32, .26, .65, 1.4, .7), ball(.17, hc, .22, .33, .25, .65, 1.2, .7)); [-1, 1].forEach(d => { [0, 1, 2].forEach(i => g.add(ball(.13 - i * .015, hc, d * (.52 + i * .03), -.12 - i * .17, -.04))); g.add(ball(.07, '#38b0a0', d * .58, -.56, -.04), ball(.09, hc, d * .59, -.66, -.04)); }); g.add(ball(.07, '#ffc21a', -.33, .38, .3), ball(.07, '#ffc21a', -.2, .45, .33)); }
    return g;
  }
  // --- hats, worn on top of the hair ---
  function hat(k) {
    const Y = '#ffc53d', P = '#ff8fb8';
    if (k === 1) return G(cone(.24, .52, '#7fd0e8', 0, 0, 0), [.08, .22, .34].map((y, i) => { const o = rot(ring(.215 - i * .055, .025, i % 2 ? '#fff4dc' : P, 0, y, 0), Math.PI / 2); return o; }), ball(.08, Y, 0, .54, 0));
    if (k === 2) return G(ball(.47, Y, 0, -.2, 0, .82, 1.02, 1.05), box(.74, .05, .3, Y, 0, -.1, .4, .025), box(.12, .09, .8, '#ffe08a', 0, .12, 0, .04), box(.2, .14, .04, '#fff4dc', 0, .02, .46, .02));
    if (k === 3) return G([-1, 1].map(d => [rot(cone(.15, .3, '#4a3b4f', d * .27, -.08, 0), 0, 0, -d * .28), rot(cone(.085, .2, P, d * .275, -.06, .075), 0, 0, -d * .28)]), rope('catband', [[-.47, -.45, 0], [-.36, -.1, 0], [0, .05, 0], [.36, -.1, 0], [.47, -.45, 0]], .035, '#4a3b4f'));
    if (k === 4) return G(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.283, x = Math.cos(a) * .43, z = Math.sin(a) * .41; return [ball(.105, ['#ff8fb8', '#ffd257', '#fff4dc', '#b58cf0'][i % 4], x, -.08, z), ball(.045, Y, x * 1.2, -.05, z * 1.2), ball(.07, '#6fae63', x * .95, -.16, z * .95)]; }));
    if (k === 5) return G(cone(.78, .42, '#e2bf7f', 0, -.16, 0), [.62, .4, .2].map((q, i) => rot(ring(q, .014, '#b98a4a', 0, -.15 + (.78 - q) * .54, 0), Math.PI / 2)), ball(.05, '#b98a4a', 0, .27, 0));
    if (k === 6) return G(ball(.25, '#ffd84d', 0, .08, -.03, .8, 1, 1.15), ball(.17, '#ffd84d', 0, .34, .12), rot(cone(.07, .16, '#ff9a3d', 0, .32, .27), 1.57), ball(.03, DARK, -.075, .39, .26), ball(.03, DARK, .075, .39, .26), ball(.1, '#ffc21a', -.24, .1, -.05, .7, .5, 1.2), ball(.1, '#ffc21a', .24, .1, -.05, .7, .5, 1.2));
    if (k === 7) return G(ball(.46, '#e8532e', 0, -.2, 0, .78, 1.02, 1.02), ball(.462, '#2f7de0', .02, -.2, 0, .775, .55, 1.03), box(.6, .05, .28, '#ffc53d', 0, -.12, .42, .025), cyl(.02, .02, .2, '#59616b', 0, .14, 0, 8), [0, 1].map(i => rot(box(.3, .03, .09, ['#29a85a', '#ffc53d'][i], 0, .33, 0, .01), 0, i * 1.57, .1)));
    if (k === 8) return G(rot(ring(.3, .055, '#ffc21a', 0, 0, 0), Math.PI / 2), Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.283; return [cone(.085, .26, '#ffc21a', Math.sin(a) * .3, .02, Math.cos(a) * .3), ball(.045, ['#ff5b7f', '#5de3ff'][i % 2], Math.sin(a) * .3, .28, Math.cos(a) * .3)]; }), ball(.06, '#ff5b7f', 0, .03, .35));
    if (k === 9) return G(ball(.4, '#3b3440', 0, 0, 0, .85, 1.02, 1.02), cyl(.6, .6, .05, '#3b3440', 0, -.05, 0, 28), cyl(.41, .43, .1, '#c9402f', 0, 0, 0, 24));
    return new T.Group();
  }
  // Super-deformed build: the head is about two thirds of the height, on a short round body.
  const SHY = .64;                                             // shoulder height
  function worker(look, color, wear = 0) {
    const n = look % 6, c = COLORS[color % 6], S = SKIN(LOOKS[n][1]), g = new T.Group(), inn = new T.Group(), body = new T.Group(), hd = new T.Group();
    const foot = () => bake(G(ball(.17, '#fffaf0', 0, 0, .05, .7, .9, 1.2), cyl(.11, .12, .2, '#5d6f8c', 0, .04, 0, 12))), f1 = foot(), f2 = foot(), arm = () => cyl(.09, .1, 1, c, 0, 0, 0, 10), a1 = arm(), a2 = arm(), h1 = ball(.13, S, 0, 0, 0), h2 = ball(.13, S, 0, 0, 0);
const eyes = G([-1, 1].map(d => [ball(.085, DARK, d * .185, .05, .405, 1.35, 1, .5), ball(.034, glow('#ffffff'), d * .185 + .03, .1, .445, 1, 1, .5), ball(.018, glow('#ffffff'), d * .185 - .028, .01, .447, 1, 1, .5)]).flat()); eyes.scale.set(1.1, 1.18, 1); eyes.position.y = -.03; hd.scale.set(1.38, 1.33, 1.34); hd.position.y = 1.19; hd.add(bake(head(n)), eyes); const top = wear ? bake(hat(wear)) : null; if (top) { top.position.set(0, [.7, .6, .62, .56, .5, .58][n], [.08, -.02, 0, 0, 0, -.02][n]); if (wear === 9) { top.position.y -= .1; top.position.z -= .1; top.rotation.x = -.28; top.scale.setScalar(.84); } if (wear === 5) top.scale.setScalar(.84); if (wear === 3 || wear === 4 || wear === 2 || wear === 7) top.position.y -= .06; hd.add(top); }
    const band = n === 3 || n === 1 ? '#fff4dc' : '#f7dca6'; body.add(bake(G(ball(.36, c, 0, .49, 0, .86, 1.04, .88), box(.44, .36, .12, band, 0, .28, .27, .06), heart(1.4, '#ff6f91', 0, .46, .345))), hd, a1, a2, h1, h2);
    inn.add(f1, f2, body); inn.scale.setScalar(.62); g.add(inn); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    g.userData = { inn, top, f1, f2, body, hd, h1, h2, a1, a2, ph: 0, blink: Math.random() * 4, eyes }; reach(g.userData, -.54, .36, .16, .54, .36, .16); f1.position.set(-.17, .11, 0); f2.position.set(.17, .11, 0); return g;
  }
  // Place both hands and stretch the arms to them.
  const sh = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function reach(u, x1, y1, z1, x2, y2, z2) { [[u.a1, u.h1, -.27, x1, y1, z1], [u.a2, u.h2, .27, x2, y2, z2]].forEach(([a, h, s, x, y, z]) => { h.position.set(x, y, z); sh.set(x - s, y - SHY, z); a.position.set(s, SHY, 0); a.scale.set(1, sh.length(), 1); a.quaternion.setFromUnitVectors(UP, sh.normalize()); }); }

  // Delivery scooter, facing +z, in the same units as the worker so the rider can sit on it.
  // Wheels spin, the front end steers, and `load` marks where the parcel rides.
  const SKINS = [null, ['#33343a', '#d9a52f', '#33343a'], ['#ffb3cb', '#ff7fa6', '#fff4f7'], ['#8fd8c4', '#5fb8a2', '#fff8e6'], ['#fbf6ee', '#3a3436', '#fbf6ee'], ['#2f5fd0', '#ffd22e', '#2f5fd0']];
  function moto(shirt, skin = 0) {
    const [c, lid, bx] = SKINS[skin] || [shirt, shirt, '#fff4dc'];
    const dk = '#33363b', st = '#aab2ba', g = new T.Group(), front = new T.Group(), load = new T.Object3D();
    const strut = (r, col, a, b) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = cyl(r, r, 1, col, ...a, 8); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
    const wheel = z => { const w = new T.Group(); w.add(bake(G(rot(ring(.21, .075, dk, 0, 0, 0), 0, Math.PI / 2), [0, 1, 2].map(i => rot(at(box(.05, .36, .05, st, 0, -.18, 0, .02), 0, 0, 0), i * Math.PI / 3)), rot(at(cyl(.07, .07, .16, st, 0, -.08, 0, 10), 0, 0, 0), 0, 0, Math.PI / 2)))); w.position.set(0, .285, z); return w; };
    const w1 = wheel(0), w2 = wheel(-.6);
    front.position.set(0, 0, .62); front.add(w1, bake(G([-.12, .12].map(x => strut(.03, st, [x, .285, 0], [x, .9, -.2])), rot(box(.2, .07, .5, c, 0, .53, .02, .03), .12), box(.34, .28, .2, c, 0, .84, -.14, .08), ball(.105, glow('#fff3b0'), 0, .97, -.02, 1, 1, .5), strut(.028, dk, [-.42, 1.08, -.26], [.42, 1.08, -.26]), [-1, 1].map(d => [strut(.045, dk, [d * .3, 1.08, -.26], [d * .46, 1.08, -.27]), strut(.014, st, [d * .32, 1.1, -.24], [d * .4, 1.32, -.22]), ball(.07, st, d * .42, 1.35, -.22, 1, 1, .45), ball(.04, glow('#ffb35c'), d * .22, .9, -.06)]))));
    g.add(front, w2, bake(G(rot(box(.46, .56, .08, c, 0, .32, .36, .04), -.3), box(.36, .1, .56, dk, 0, .25, .06, .04), box(.34, .34, .62, c, 0, .28, -.34, .12), box(.3, .13, .66, dk, 0, .6, -.22, .06), rot(box(.2, .06, .42, c, 0, .54, -.68, .03), -.12), box(.16, .08, .05, glow('#ff5b4d'), 0, .5, -.87, .02), rot(at(cyl(.055, .07, .5, st, 0, 0, 0, 10), .23, .26, -.4), -1.45), [-1, 1].map(d => box(.18, .04, .12, dk, d * .24, .27, .2, .02)),
      box(.5, .05, .46, dk, 0, .7, -.7, .02), box(.6, .36, .5, bx, 0, .74, -.72, .05), box(.63, .1, .53, lid, 0, 1.03, -.72, .03), skin === 4 ? [[.305, .9, -.62], [.305, .8, -.85], [-.305, .92, -.8], [-.305, .82, -.6]].map((p, i) => ball(.1 - i * .012, '#3a3436', ...p, .8, .12, 1.1)) : null, skin === 5 ? [-1, 1].map(d => [rot(box(.03, .24, .07, lid, d * .305, .82, -.68, .01), .5), rot(box(.03, .24, .07, lid, d * .305, .76, -.78, .01), .5)]) : null, skin === 1 ? box(.48, .05, .04, lid, 0, .8, .23, .01) : null, heart(1.5, '#ff6f91', 0, .92, -.985))));
    load.position.set(0, 1.12, -.72); g.add(load); return { g, front, w1, w2, load };
  }
  const helmet = c => { const h = mesh(geo('helm', () => press(new T.SphereGeometry(.57, 24, 12, 0, 6.2832, 0, 1.7), .008)), c, 0, .06, -.05); return bake(G(h, at(rot(mesh(geo('band', () => new T.TorusGeometry(.565, .045, 6, 28, 2.5)), '#fff4dc', 0, 0, 0), 0, Math.PI / 2, .3), 0, .06, -.05), rot(box(.6, .05, .2, c, 0, .3, .5, .025), .12))); };

  // --- vehicles, birds and other moving props -------------------------------
  function vehicle(id, col) {
    const v = id % 3, c = col || '#f1ecf5', w = (x, z, r = .24) => { const o = rot(cyl(r, r, .16, '#2b2f36', x, r, z), 1.57); o.position.z = z - .08; const p = rot(cyl(r * .5, r * .5, .18, '#e9eef2', x, r, z), 1.57); p.position.z = z - .09; return [o, p]; };
    const smile = [face(.12, .42, .5, 1.3), face(.5, .5, .5, 1), face(-.15, .5, .43, 1.2)][v];
    if (v === 0) return G(smile, box(1.6, .42, .95, c, 0, .2, 0, .14), box(.85, .4, .82, '#bfe6f5', -.08, .56, 0, .12), box(.9, .07, .86, c, -.08, .93, 0, .05), ball(.08, glow('#fff3b0'), .79, .42, .3), ball(.08, glow('#fff3b0'), .79, .42, -.3), w(-.5, .46), w(.5, .46), w(-.5, -.46), w(.5, -.46));
    if (v === 1) return G(smile, box(.75, .72, .95, c, .45, .22, 0, .14), box(.3, .3, .8, '#bfe6f5', .7, .58, 0, .05), box(1, .12, .95, '#6b7681', -.4, .28, 0, .04), box(1, .3, .06, c, -.4, .38, .45, .02), box(1, .3, .06, c, -.4, .38, -.45, .02), ball(.08, glow('#fff3b0'), .83, .4, .3), ball(.08, glow('#fff3b0'), .83, .4, -.3), w(-.55, .46), w(.5, .46), w(-.55, -.46), w(.5, -.46));
    return G(smile, box(1.1, .5, .8, c, -.2, .25, 0, .12), box(1.25, .07, .95, '#ffc913', -.12, 1.08, 0, .05), [[-.65, .36], [-.65, -.36], [.4, .3], [.4, -.3]].map(a => cyl(.025, .025, .5, '#6b7681', a[0], .62, a[1], 6)), box(.5, .36, .5, c, .55, .24, 0, .14), box(.4, .24, .66, '#7a4a2a', -.35, .7, 0, .06), ball(.08, glow('#fff3b0'), .83, .44, 0), w(-.45, .4, .22), w(-.45, -.4, .22), w(.62, 0, .22));
  }
  // A short commuter train along x; the front is at +x.
  function train() {
    const g = G(); [2.45, 0, -2.45].forEach((x, i) => { g.add(box(2.3, 1.05, 1.15, i ? '#ffcf4a' : '#e8443a', x, .3, 0, .1), box(2.32, .16, 1.17, '#fff6e0', x, .62, 0, .03), box(2.2, .12, 1.05, i ? '#e8443a' : '#fff6e0', x, 1.34, 0, .05), [-.7, 0, .7].map(d => [-1, 1].map(z => box(.46, .34, .04, '#8fd8f0', x + d, .88, z * .575, .02))), [-.7, .7].map(d => [-1, 1].map(z => rot(at(cyl(.2, .2, .1, '#3a3d42', 0, -.05, 0, 14), x + d, .2, z * .5), 1.57)))); });
    return G(g, box(.05, .36, .8, '#8fd8f0', 3.6, .86, 0, .02), rot(at(face(0, 0, 0, 1.6), 3.62, .55, 0), 0, 1.57), ball(.09, glow('#fff3b0'), 3.62, .42, .42), ball(.09, glow('#fff3b0'), 3.62, .42, -.42));
  }
  // Skill badges (k), items (i) and gear (u); B is the gift box on the floor.
  // Banana skin; on the floor it sits on a dot in its team's colour.
  const peel = team => G([0, 1, 2, 3].map(i => { const a = i * 1.571 + .4; return rot(ball(.09, '#ffd84d', Math.sin(a) * .2, .06, Math.cos(a) * .2, .8, .5, 2.1), 0, a); }), rot(cyl(.05, .1, .26, '#ffd84d', 0, .06, 0, 8), 0, 0, .12), ball(.045, '#6b4a2e', -.03, .33, 0), team === undefined ? null : cyl(.42, .42, .02, ['#e8443a', '#2f7de0'][team], 0, 0, 0, 20));
  function badge(c) {
    const t = c[0], n = +c[1], Y = '#ffd84d';
    if (t === 'B') return G(box(.52, .4, .52, '#ff8fb8', 0, 0, 0, .1), box(.6, .14, .6, '#ffb3cf', 0, .36, 0, .06), box(.13, .52, .62, Y, 0, 0, 0, .04), box(.62, .52, .13, Y, 0, 0, 0, .04), ball(.11, Y, -.12, .57, 0, .7, 1.2), ball(.11, Y, .12, .57, 0, .7, 1.2), face(0, .2, .32, .9));
    if (t === 'i') return [
      () => G(rot(cyl(.3, .3, .14, '#ff8fa8', 0, .34, -.07), 1.57), rot(cyl(.24, .24, .16, '#ffffff', 0, .34, -.06), 1.57), box(.04, .17, .04, DARK, 0, .34, .12, .01), rot(box(.04, .13, .04, DARK, .05, .33, .12, .01), 0, 0, -1.5), ball(.09, Y, -.2, .64, 0), ball(.09, Y, .2, .64, 0)),
      () => G(cyl(.2, .15, .42, '#e8b080', 0, 0, 0), cyl(.21, .2, .12, '#fff6e6', 0, .4, 0), cyl(.22, .22, .04, '#ff8fb8', 0, .52, 0), rot(cyl(.025, .025, .4, '#ff6f9c', .05, .5, 0, 8), 0, 0, -.2), [[-.08, .06], [.03, .04], [.1, .09], [-.02, .12]].map(a => ball(.035, DARK, a[0], a[1], .155)), face(0, .27, .185, .7)),
      () => G(cyl(.24, .24, .07, '#b58cf0', 0, 0, 0), cyl(.24, .24, .07, '#b58cf0', 0, .57, 0), cone(.19, .28, '#dff4ff', 0, .05, 0), rot(cone(.19, .28, '#8fdcff', 0, .6, 0), Math.PI), ball(.05, '#8fdcff', 0, .32, 0)),
      () => G(rot(cyl(.23, .23, .09, '#ffb52e', -.1, .3, -.1), 1.57), rot(cyl(.23, .23, .09, Y, .1, .24, .04), 1.57), heart(1.6, '#ffffff', .1, .24, .14)),
      () => G(rot(G(box(.62, .34, .07, '#6fd6c2', 0, .1, 0, .05), box(.1, .34, .08, '#ffffff', .14, .1, 0, .02), heart(1.6, '#ff6f91', -.12, .28, .05)), 0, 0, .2)),
      () => peel(),
      () => G([0, 1, 2, 3].map(i => rot(ring(.1, .03, '#9aa5b1', 0, .06 + i * .08, 0), Math.PI / 2)), ball(.24, '#e8443a', 0, .58, 0, 1, .95), ball(.1, '#e8443a', .23, .54, .06, 1, 1.2), box(.3, .1, .3, '#ffffff', 0, .33, 0, .04), face(0, .6, .22, .9)),
      () => G(rot(ring(.2, .085, '#e8443a', 0, .3, 0), 0), box(.42, .26, .26, '#e8443a', 0, .02, 0, .04), box(.13, .12, .28, '#f4f1ec', -.17, 0, 0, .02), box(.13, .12, .28, '#f4f1ec', .17, 0, 0, .02), box(.14, .32, .3, '#fff4dc', 0, -.02, 0, .02)),
      () => G(cyl(.2, .22, .36, '#f7f1e2', 0, 0, 0), cone(.2, .2, '#ff9a3d', 0, .36, 0), ball(.05, '#ff9a3d', 0, .56, 0), ball(.13, '#c9f08a', .2, .03, .16, 1.3, .5), ball(.08, '#c9f08a', -.2, .02, .18, 1.2, .5), face(0, .2, .2, .8))][n]();
    if (t === 'k') return [
      () => G(rot(ring(.19, .08, '#8f9bff', 0, .3, 0), 0), [0, 1, 2, 3, 4, 5].map(i => ball(.075, '#8f9bff', Math.cos(i * 1.047) * .28, .3 + Math.sin(i * 1.047) * .28, 0)), ball(.09, Y, 0, .3, 0)),
      () => G(box(.5, .12, .22, '#ffffff', .03, 0, 0, .05), box(.24, .28, .22, '#ff6f61', -.1, .1, 0, .08), box(.3, .16, .22, '#ff6f61', .1, .1, 0, .08), [0, 1, 2].map(i => ball(.075 - i * .015, '#ffb52e', -.32 - i * .1, .12 + i * .09, 0))),
      () => G(rot(cyl(.26, .09, .4, '#ffb52e', -.12, .3, 0), 0, 0, -1.4), box(.12, .22, .1, '#ff6f91', -.16, .06, 0, .04), ball(.1, '#ffffff', .28, .37, 0), [-.3, 0, .3].map(a => rot(box(.14, .05, .05, '#ff6f91', .5, .35 + a * .7, 0, .02), 0, 0, a))),
      () => G(ball(.12, '#ff6fa8', -.14, .1, 0, .8, 1.2), ball(.12, '#ff6fa8', .2, .16, 0, .8, 1.2), box(.05, .45, .05, '#ff6fa8', -.03, .1, 0, .02), box(.05, .45, .05, '#ff6fa8', .31, .16, 0, .02), rot(box(.4, .11, .06, '#ff6fa8', .14, .52, 0, .03), 0, 0, .17)),
      () => G(rot(cyl(.035, .035, .45, '#e6ab80', -.1, 0, 0, 10), 0, 0, -.5), at(G([0, 1, 2, 3, 4].map(i => rot(cone(.1, .22, Y, Math.sin(i * 1.257) * .1, Math.cos(i * 1.257) * .1, 0, 8), 0, 0, -i * 1.257)), ball(.12, Y, 0, 0, 0), face(0, .01, .1, .45, 0)), .15, .5, 0)),
      () => G(rot(cyl(.025, .025, .3, '#4fbf6b', .06, 0, 0, 8), 0, 0, .2), [[-.13, .44], [.13, .44], [-.13, .2], [.13, .2]].map(a => ball(.14, '#6fd98a', a[0], a[1], 0, 1, 1, .5)), face(0, .33, .08, .6))][n]();
    return [
      () => G(box(.5, .1, .24, '#ffffff', .02, 0, 0, .04), box(.24, .32, .24, '#6fa0ff', -.1, .08, 0, .08), box(.3, .17, .24, '#6fa0ff', .1, .08, 0, .08), heart(1, '#ffffff', -.1, .26, .13)),
      () => G(box(.3, .3, .16, '#ffb52e', 0, .14, 0, .1), [-.11, -.037, .037, .11].map((x, i) => ball(.05, '#ffb52e', x, .47 + [0, .04, .04, 0][i], 0, 1.9)), rot(ball(.06, '#ffb52e', .2, .3, 0, 1.8), 0, 0, -.8), box(.32, .1, .18, '#ffffff', 0, .06, 0, .04)),
      () => G(box(.14, .66, .06, '#ff8fb8', 0, 0, -.02, .03), rot(cyl(.2, .2, .12, '#b58cf0', 0, .33, -.03), 1.57), rot(cyl(.155, .155, .13, '#ffffff', 0, .33, -.02), 1.57), box(.03, .11, .03, DARK, 0, .33, .12, .01), box(.09, .03, .03, DARK, .03, .32, .12, .01)),
      () => G(ball(.27, '#ff9fc0', 0, .28, 0, .9, 1.1), [[-.13, .1], [.13, .1], [-.13, -.1], [.13, -.1]].map(a => cyl(.05, .05, .1, '#ff9fc0', a[0], 0, a[1], 8)), cone(.07, .12, '#ff7fa8', -.14, .48, .05, 6), cone(.07, .12, '#ff7fa8', .14, .48, .05, 6), ball(.085, '#ff7fa8', 0, .27, .26, .8, 1, .5), face(0, .36, .24, .85, 0), box(.16, .02, .05, DARK, 0, .52, 0, .01)),
      () => G(box(.5, .42, .26, '#6fcdbf', 0, 0, 0, .12), box(.4, .2, .1, '#a6e8dc', 0, .04, .13, .06), rot(ring(.13, .03, '#ffffff', 0, .44, 0), 0), face(0, .33, .14, .8))][n]();
  }
  function prop(c) {
    if (c.slice(0, 4) === 'peel') return peel(+c[4]);
    if ('ikuB'.includes(c[0])) return badge(c);
    if (c[0] === 'V') return vehicle(+c.slice(2), c[1] === '-' ? null : PAINT[c[1]]);
    if (c.slice(0, 3) === 'car' && c.length === 4) return vehicle(+c[3], ['#4f9fe0', '#ffa53d'][+c[3]]);
    if (c === 'train') return train(); if (c === 'siren') return G(ball(.13, glow('#ff3535'), 0, 0, 0), ball(.2, M('#ff8d85', { transparent: true, opacity: .4 }), 0, 0, 0));
    if (c.slice(0, 3) === 'hat') return +c[3] ? hat(+c[3]) : ball(.3, '#e9dff0', 0, .3, 0, .06);
    if (c.slice(0, 4) === 'ride') { const m = moto(COLORS[+c[5] || 0], +c[4]).g; m.rotation.y = 1.9; return G(m); }
    if (c.slice(0, 5) === 'arrow') { const q = glow(COLORS[+c[5]]); const shape = (k, d) => { const h = new T.Shape(); [[0, 0], [.42, .4], [.19, .4], [.19, .82], [-.19, .82], [-.19, .4], [-.42, .4]].forEach((a, n) => h[n ? 'lineTo' : 'moveTo'](a[0], a[1])); h.closePath(); return new T.ExtrudeGeometry(h, { depth: d, bevelThickness: .05, bevelSize: k, bevelSegments: 3, steps: 1 }); };
      return G(rot(G(mesh(geo('ar1', () => shape(.05, .14)), q), mesh(geo('ar2', () => shape(.12, .04)), glow('#ffffff'), 0, 0, -.06), face(0, .46, .2, .75)), -.5)); }
    if (c.slice(0, 4) === 'step') { const q = glow(COLORS[+c[4]]); return G(rot(box(.1, .05, .3, q, -.085, 0, 0, .02), 0, .75), rot(box(.1, .05, .3, q, .085, 0, 0, .02), 0, -.75)); }
    if (c === 'raft') return G([0, 1, 2, 3].map(i => rot(cyl(.23, .23, 1.96, i % 2 ? '#c98f52' : '#b57a3e', 0, 0, -.74 + i * .49, 10), 0, 0, 1.57)).map(o => { o.position.x = .98; o.position.y = -.24; return o; }), box(.12, .06, 1.96, '#8a5a2b', -.6, -.03, 0, .02), box(.12, .06, 1.96, '#8a5a2b', .6, -.03, 0, .02));
    if (c === 'crow') return G(ball(.17, '#2f3142', 0, .18, 0, .9), ball(.12, '#2f3142', 0, .36, .1), rot(cone(.05, .14, '#ffb81c', 0, .35, .2, 6), 1.57), ball(.03, '#fff', -.06, .4, .19), ball(.03, '#fff', .06, .4, .19), rot(box(.3, .03, .16, '#454860', -.24, .22, 0, .02), 0, 0, .3), rot(box(.3, .03, .16, '#454860', .24, .22, 0, .02), 0, 0, -.3), ring(.09, .02, '#e8443a', 0, .28, .06));
    if (c === 'P1') return G(ball(.07, '#6b4526', 0, 0, 0, .8), ball(.05, '#6b4526', .1, 0, .05, .8));
    if (c === 'drop') return G(ball(.2, '#4fc0f5', 0, .2, 0), cone(.17, .3, '#4fc0f5', 0, .28, 0, 14), ball(.045, glow('#ffffff'), -.08, .25, .15));
    if (c === 'hen0' || c === 'hen1') return hen(+c[3]); if (c === 'cow0' || c === 'cow1') return cow(+c[3]);
    if (c === 'P2') return G([-.26, 0, .26].map(z => box(.72, .07, .13, '#7a4526', 0, 0, z, .04)));                    // dug
    if (c === 'P3') return G([-.26, 0, .26].map(z => [box(.72, .07, .13, '#7a4526', 0, 0, z, .04), [-.22, 0, .22].map(x => ball(.04, '#ffe0a0', x, .075, z, .7))]));   // planted, dry
    if (c === 'P6') return G([[-.24, .2], [.2, .24], [.02, 0], [-.22, -.2], [.25, -.16]].map((a, i) => [-.5, 0, .5].map(d => rot(box(.045, .15 + i % 2 * .05, .03, i % 2 ? '#8fd860' : '#5cc04a', a[0], 0, a[1], .01), 0, i, d))), ball(.05, '#c9b8a0', -.02, .02, .26, .6), ball(.04, '#c9b8a0', .05, .02, -.28, .6));   // weeds: dig first
    if (c === 'P5') return G([[-.2, .15], [.2, .1], [0, -.2]].map((a, i) => G(rot(at(stalk(.3, 1, '#b08a4a', '#8a6a3a'), a[0], 0, a[1]), 0, 0, .9 - i * .7)), 0), [[-.1, .1], [.2, -.1]].map(a => ball(.08, '#6b5230', a[0], .04, a[1], .5)));
    if (c[0] === 'Y') return patch(c[1], +c[2]); if (c[0] === 'A') return patch(c[1], 0);
    if (c === 'P4') return at(item('xx'), 0, 0, 0, 1.3);
    if (c[0] === 'Q') return G(cyl(.03, .04, .22, '#5cbd57', 0, 0, 0, 6), rot(box(.2, .03, .1, '#5cbd57', .1, .16, 0, .02), 0, 0, .5), rot(box(.2, .03, .1, '#4aa845', -.1, .12, 0, .02), 0, 0, -.5), ball(.05, FLOW[c[1]], 0, .25, 0));
    if (c[0] === 'R') return flower(c[1], 1.7);
    if (c[0] === 'D') return c[1] === '1' ? G(cyl(.05, .05, .3, '#2b2f36', .4, .66, .4, 8), ball(.13, glow('#3dff7f'), .4, 1.02, .4)) : G([0, 1, 2, 3].map(i => box(.8, .05, .16, i % 2 ? '#aab4bd' : '#d5dce2', 0, .67, -.28 + i * .165, .02)), cyl(.05, .05, .3, '#2b2f36', .4, .66, .4, 8), ball(.13, glow('#ff3535'), .4, 1.02, .4));
    return item(c);
  }

  // --- fixed stations -------------------------------------------------------
  function station(s, job, tint) {
    const W = '#f4f6f8', top = { wash: '#ffe27a', ware: '#b5f0d2', bloom: '#fff0a0', fix: '#ffe07a', pet: '#ffdf9a', pizza: '#fff0b0', boba: '#ffd6e4', noodle: '#ffe27a', farm: '#c5efff' }[job], leg = { wash: '#ff7fae', ware: '#2fb890', bloom: '#4fc06a', fix: '#ff9f2e', pet: '#ff8a4f', pizza: '#35a870', boba: '#f0609a', noodle: '#e8583f', farm: '#3f9fe0' }[job];
    const base = c => box(.94, .6, .94, c || leg, 0, 0, 0, .14), cap = c => box(1.02, .13, 1.02, c || top, 0, .56, 0, .06);
    const k = s.k;
    if (k === 'table') return s.a ? G(base('#2fa8e8'), cap('#9fe0ff')) : G(base(), cap(), heart(1.3, '#ffffff', 0, .3, .47));
    if (k === 'bin') return G(cyl(.4, .34, .62, job === 'pet' ? '#14a89a' : '#7a62e0', 0, 0, 0), cyl(.44, .44, .1, job === 'pet' ? '#5fdccb' : '#a994ff', 0, .6, 0), cyl(.33, .33, .02, '#6b5a86', 0, .7, 0), face(0, .4, .39, 1.05));
    if (k === 'out' && s.a) { const c = Sim.PLACES[s.a].c, l = new T.Color(c).lerp(new T.Color('#ffffff'), .7).getStyle(); return G(base(c), cap(l), face(0, .34, .47, 1.15), [-1, 1].map(i => cyl(.04, .04, 1, '#fff', i * .43, .66, -.35, 8)), [0, 1, 2, 3].map(i => rot(box(.27, .07, .66, i % 2 ? '#fff' : c, -.39 + i * .26, 1.55, -.12, .03), .32)), ball(.17, c, 0, 1.95, -.1), heart(1.6, '#ffffff', 0, 1.95, .06)); }
    if (k === 'oven') return G(base('#c9553a'), box(1.02, .1, 1.02, '#ffd9a0', 0, .56, 0, .04), ball(.5, '#f08a5a', 0, .64, -.04, 1.1, .98, .95), cyl(.1, .12, .34, '#c9553a', .2, 1.08, -.2, 12), rot(cyl(.27, .27, .1, '#8a3a2a', 0, .84, .34), 1.57), rot(cyl(.22, .22, .11, '#3a2430', 0, .84, .35), 1.57), ball(.09, glow('#ff8a2f'), -.07, .72, .42, 1.2), ball(.07, glow('#ffd23f'), .06, .71, .43, 1.2), face(0, .3, .47, 1));
    if (k === 'pot') return G(base('#59667a'), box(1.02, .1, 1.02, '#a9b6c8', 0, .56, 0, .04), face(0, .3, .47, 1), cyl(.4, .37, .36, job === 'boba' ? '#ff9a4a' : '#dfe5ea', 0, .66, 0, 24), rot(ring(.4, .035, '#ffffff', 0, 1.02, 0), 1.57), cyl(.36, .36, .02, job === 'boba' ? '#8a5a48' : '#bfe8f5', 0, .985, 0, 24), [-1, 1].map(d => box(.12, .06, .16, '#3a2440', d * .46, .88, 0, .02)), [-.2, 0, .2].map(x => ball(.05, glow('#ffa53d'), x, .67, .38, 1.4)));
    if (k === 'tea') { const c = TEAC[s.a]; return G(base('#ffffff'), box(1.02, .1, 1.02, c, 0, .56, 0, .04), face(0, .3, .47, 1), cyl(.36, .36, .62, c, 0, .78, -.1, 22), cyl(.38, .38, .1, '#ffffff', 0, 1.38, -.1, 22), ball(.08, '#ffffff', 0, 1.52, -.1), box(.12, .1, .2, '#c9d3da', 0, .86, .3, .02), ball(.05, '#e8443a', 0, 1, .34), box(.34, .22, .03, '#ffffff', 0, 1.06, .26, .02), ball(.07, c, 0, 1.17, .28, 1, 1, .4)); }
    if (k === 'rack') return G(base('#3f9fc9'), cap('#bfe8f5'), face(0, .3, .47, 1), [[-.45, -.44], [.45, -.44]].map(a => cyl(.035, .035, .6, '#ffffff', a[0], .66, a[1], 8)), box(.96, .07, .08, '#ffffff', 0, 1.22, -.44, .02), box(.96, .07, .08, '#ffffff', 0, .86, -.44, .02));
    if (k === 'ret') return G(base('#a9826a'), cap('#e0c2a4'), face(0, .3, .47, 1), box(.86, .08, .8, '#8a6a58', 0, .68, 0, .03), box(.92, .16, .05, '#c9a586', 0, .66, .42, .02), box(.92, .16, .05, '#c9a586', 0, .66, -.42, .02));
    if (k === 'sink') return G(base('#3fb8e8'), face(0, .3, .47, 1), box(1.02, .16, 1.02, '#dfe9ee', 0, .54, 0, .05), cyl(.36, .36, .02, '#6fd0f2', 0, .7, .04, 22), [[-.2, .2], [.16, .24], [.22, -.06]].map((a, i) => ball(.07 + i % 2 * .03, '#ffffff', a[0], .72, a[1], .7)), cyl(.04, .04, .46, '#b8c4cc', 0, .66, -.42, 8), rot(cyl(.035, .035, .28, '#b8c4cc', 0, 1.12, -.42, 8), 1.57), ball(.05, '#e8443a', .16, .86, -.42), ball(.05, '#2f7de0', -.16, .86, -.42));
    if (k === 'out') return G(base('#ffc62e'), cap('#fff0b0'), face(0, .34, .47, 1.15), [-1, 1].map(i => cyl(.04, .04, .95, '#fff', i * .43, .66, -.35, 8)), [0, 1, 2, 3].map(i => rot(box(.27, .07, .62, i % 2 ? '#fff' : '#ff7f9f', -.39 + i * .26, 1.5, -.12, .03), .32)), heart(2, '#ff7f9f', 0, 1.3, .3));
    if (k === 'tub') return G(base('#3fb8e8'), face(0, .3, .47, 1), box(1, .18, .96, '#e0f7ff', 0, .54, 0, .08), box(.8, .03, .74, '#7fdcf7', 0, .71, 0, .02), [[-.34, .28], [.3, .3], [.36, -.2], [-.3, -.3], [.1, .34]].map((a, i) => ball(.07 + i % 2 * .03, '#ffffff', a[0], .73, a[1], .7)), cyl(.03, .03, .42, '#c9d3da', -.4, .7, -.38, 8), rot(cyl(.1, .06, .07, '#c9d3da', -.36, 1.1, -.3, 12), .5));
    if (k === 'blow') return G(base('#ff70a8'), face(0, .3, .47, 1), cap('#ffc0da'), box(.07, .62, .8, '#ff9cc4', -.46, .67, -.04, .03), box(.07, .62, .8, '#ff9cc4', .46, .67, -.04, .03), box(.96, .62, .07, '#ffb8d6', 0, .67, -.44, .03), box(1, .14, .9, '#ff70a8', 0, 1.27, -.02, .06), rot(cyl(.13, .13, .05, '#ffffff', 0, 1.38, .28), .2), ball(.05, glow('#ffb35c'), .32, 1.36, .43));
    if (k === 'src' && job === 'pet') {
      if (s.a[0] === 'm') return G(cyl(.47, .4, .4, '#d9a86c', 0, 0, 0), rot(ring(.45, .07, '#c08d52', 0, .4, 0), 1.57), cyl(.38, .38, .06, '#fff0dd', 0, .34, 0), at(pet(s.a[1], 0), 0, .36, -.02, 1.25), rot(box(.3, .16, .04, '#fffaf0', 0, .14, .45, .02), -.12), heart(1.2, '#ff8fb0', 0, .24, .48));
      return G(base(), cap(RIB[s.a[1]]), rot(cyl(.2, .2, .2, '#fff0dd', -.12, .86, -.12), 1.57), rot(cyl(.16, .16, .24, RIB[s.a[1]], -.12, .86, -.12), 1.57), rot(at(item(s.a), .16, .74, .2, 1.05), -.7), face(0, .3, .47, 1));
    }
    if (k === 'src' && job === 'pizza') return s.a === 'd0' ? G(base('#e0a565'), cap('#ffe9c0'), face(0, .3, .47, 1), [[-.24, -.14], [.24, -.14], [0, .16]].map(a => at(ball(.2, '#fff0d0', 0, .14, 0, .75), a[0], .66, a[1])), at(ball(.17, '#fff0d0', 0, .1, 0, .75), 0, .9, -.02)) : G(base({ a: '#e8443a', b: '#a9744a', c: '#f0a81c' }[s.a[1]]), cap('#fff6e0'), face(0, .3, .47, 1), box(.86, .16, .76, { a: '#ffb0a0', b: '#e0c0a0', c: '#ffe28a' }[s.a[1]], 0, .67, 0, .05), at(item(s.a), -.14, .82, -.08, 1.15), rot(at(item(s.a), .16, .84, .1, 1.05), 0, 1));
    if (k === 'src' && job === 'farm') {
      if (s.a === 'H') return G(base('#c98544'), cap('#ffdf9a'), face(0, .3, .47, 1), at(crate(''), 0, .68, .02, 1.15), rot(at(crate(''), .02, .92, -.02, 1.1), 0, .18));
      if (s.a === 'h0') return G(base('#e0a03a'), cap('#ffe9a8'), face(0, .3, .47, 1), at(G(cyl(.24, .27, .42, '#f5e2b8', 0, 0, 0, 16), cyl(.21, .21, .03, '#f0c04a', 0, .41, 0, 16), box(.2, .16, .02, '#e8563f', 0, .12, .25, .01)), -.18, .67, -.14), at(item('h0'), .22, .68, .16, 1.05));
      return G(base('#4fb05a'), cap('#fff0c0'), face(0, .3, .47, 1), box(.86, .12, .76, '#b9783a', 0, .67, 0, .03), at(crop(s.a[1]), 0, .72, -.14, 1.45), at(item(s.a), -.24, .76, .16, .85), at(item(s.a), .24, .76, .16, .85));
    }
    if (k === 'bed') return G(box(.98, .34, .98, '#b9783a', 0, 0, 0, .06), box(.98, .07, .1, '#e0a565', 0, .33, .44, .02), box(.98, .07, .1, '#e0a565', 0, .33, -.44, .02), box(.1, .07, .98, '#e0a565', .44, .33, 0, .02), box(.1, .07, .98, '#e0a565', -.44, .33, 0, .02), box(.8, .06, .8, '#96582f', 0, .31, 0, .02));
    if (k === 'well') return G(cyl(.47, .5, .34, '#a9b6c8', 0, 0, 0, 22), rot(ring(.42, .07, '#d5dde8', 0, .36, 0), 1.57), cyl(.38, .38, .02, glow('#5fd0f5'), 0, .33, 0, 20), cyl(.11, .14, .8, '#e8443a', -.05, .3, -.14, 14), ball(.12, '#e8443a', -.05, 1.1, -.14, .7), rot(cyl(.05, .05, .3, '#e8443a', 0, .84, -.12, 10), 1.45), rot(cyl(.028, .028, .62, '#5b6778', .02, 1.02, -.14, 8), 0, 0, -1.15), ball(.055, '#ffd23f', .6, 1.29, -.14), face(0, .19, .47, .9));
    if (k === 'nest') return G(base('#e8704a'), box(1, .08, 1, '#ffe0a0', 0, .56, 0, .03), [-1, 1].map(d => box(.08, .26, .9, '#ffb070', d * .45, .62, -.03, .02)), box(.96, .4, .07, '#ff9a5a', 0, .62, -.45, .02), box(1.02, .08, .14, '#e8443a', 0, 1.02, -.45, .02), rot(ring(.27, .07, '#f0c04a', 0, .68, .08), 1.57), cyl(.25, .25, .04, '#ffdc7a', 0, .64, .08, 16), face(0, .3, .47, 1));
    if (k === 'cow') return G(box(.98, .24, .98, '#c98544', 0, 0, 0, .05), box(.88, .05, .88, '#ffdc7a', 0, .22, 0, .02), [-1, 1].map(d => [cyl(.045, .05, .74, '#ffffff', d * .45, .2, -.43, 8), box(.05, .07, .8, '#ffffff', d * .46, .55, -.05, .01)]), box(.92, .08, .06, '#ffffff', 0, .62, -.45, .01), box(.7, .16, .2, '#8a5a30', 0, .22, .4, .03), box(.6, .02, .12, '#a5e07a', 0, .37, .4, .01));
    if (k === 'pond') return G(cyl(.5, .52, .3, '#c9b48a', 0, 0, 0, 20), rot(ring(.44, .08, '#e8d5aa', 0, .32, 0), 1.57), cyl(.4, .4, .02, '#4fc0f0', 0, .31, 0, 20), rot(cyl(.018, .026, 1.15, '#a9703a', -.36, .3, -.3, 8), .35, 0, -.35), rope('fline', [[.03, 1.32, .06], [.08, .9, .1], [.1, .34, .12]], .008, '#ffffff'), ball(.05, '#f0402f', .1, .36, .12), [[-.2, .18], [.25, -.2]].map(a => G(cyl(.1, .1, .015, '#5cc06a', a[0], .33, a[1], 12))), bloomy('#ff9fc4', -.2, .37, .18, .5));
    if (k === 'src' && job === 'boba') return s.a === 'C' ? G(base('#5fc8d8'), cap('#d8f4f8'), face(0, .3, .47, 1), [[-.26, -.1], [.02, -.22], [.27, .02], [-.06, .2]].map((a, i) => at(cup(), a[0], .69, a[1], .9 + i % 2 * .1))) : G(base(s.a === 'o0' ? '#c98a5a' : '#2fa878'), cap(s.a === 'o0' ? '#ffe0b8' : '#b5f0d2'), face(0, .3, .47, 1), at(item(s.a), -.2, .69, -.1, 1.25), at(item(s.a), .22, .69, .12, 1.15));
    if (k === 'src' && job === 'noodle') return s.a[0] === 'N' ? G(cyl(.47, .4, .5, '#d9a86c', 0, 0, 0), rot(ring(.45, .06, '#b98548', 0, .5, 0), 1.57), cyl(.4, .4, .04, '#fff6dc', 0, .46, 0), face(0, .28, .44, 1), [[-.17, .08], [.18, .02], [0, -.18]].map(a => at(nest(NOOD[s.a[1]]), a[0], .5, a[1], 1.25)), at(nest(NOOD[s.a[1]]), .02, .64, .03, 1.2)) : G(base({ 1: '#c9885a', 2: '#e8443a', 3: '#f0a81c' }[s.a[1]]), cap('#fff6e0'), face(0, .3, .47, 1), cyl(.38, .32, .12, '#ffffff', 0, .69, 0, 22), at(bit(s.a[1]), -.1, .8, -.04, 1.5), at(bit(s.a[1]), .1, .84, .08, 1.3));
    if (k === 'src') {
      if (job === 'wash') { const g = G(cyl(.46, .38, .62, '#ffd59a', 0, 0, 0), face(0, .36, .43, 1), rot(ring(.44, .05, '#d99a55', 0, .62, 0), 1.57)); [[-.12, .1], [.14, -.08], [.02, .12]].forEach((a, i) => g.add(rot(at(item(s.a), a[0], .58 + i * .07, a[1], .95), 0, i * 1.3))); return g; }
      if (s.a === 'K') return G(base('#e0a565'), cap('#ffdca3'), [0, 1, 2].map(i => box(.8 - i * .06, .1, .7, i % 2 ? '#c98f52' : '#d9a262', 0, .68 + i * .1, 0, .02)));
      if (job === 'ware') return G(box(.96, .1, .9, '#3f8ff0', 0, .02, 0, .03), box(.96, .06, .9, '#3f8ff0', 0, .6, 0, .02), box(.96, 1.25, .07, '#7fbcff', 0, 0, -.42, .02), at(goods(s.a[1]), -.22, .12, .1, .9), at(goods(s.a[1]), .22, .12, .1, .9), at(goods(s.a[1]), -.2, .66, .05, 1.1), at(goods(s.a[1]), .22, .66, .12, 1.1));
      if (job === 'bloom') return G(base('#4fc06a'), box(.96, .14, .96, '#fff0a0', 0, .56, 0, .04), [[-.24, -.15], [.24, -.15], [0, .2]].map(a => at(item(s.a), a[0], .64, a[1], 1.15)));
      if (s.a === 't0') return G(base('#7a6ae8'), cap('#c2b8ff'), [0, 1, 2].map(i => at(item('t0'), i === 2 ? 0 : -.22 + i * .44, .68 + (i === 2 ? .1 : 0), i === 2 ? .1 : 0, 1.15)));
      if (s.a === 'e0') return G(base('#f07a4a'), cap('#ffc098'), [0, 1, 2].map(i => rot(at(item('e0'), -.2 + i * .2, .68 + i % 2 * .07, i % 2 * .2 - .1, 1), 0, i)));
      return G(base('#7a6ae8'), cap(PAINT[s.a[1]]), at(item(s.a), -.2, .68, -.1, 1.1), at(item(s.a), .2, .68, .1, 1.1));
    }
    if (k === 'washer' || k === 'dryer') { const c = k === 'washer' ? '#7fd4ff' : '#ffa53d', d = ring(.24, .055, k === 'washer' ? '#ff8fb8' : '#ff6f61', 0, .31, .45); return G(box(.94, .95, .9, c, 0, 0, 0, .09), d, rot(cyl(.22, .22, .03, k === 'washer' ? '#8fe0ff' : '#ff9d6b', 0, .31, .44), 1.57), ball(.05, '#ffffff', -.08, .39, .49, 1, .7, .4), face(0, .73, .46, 1.05, 0), k === 'dryer' ? heart(1.5, '#ff6f61', .25, 1, -.1) : bloomy('#ff8fb8', .25, .97, -.1, 1.1)); }
    if (k === 'work') {
      if (job === 'pizza') return G(base('#f0a03a'), face(0, .32, .47, 1), cap('#ffe9c0'), box(.8, .04, .68, '#d9a86c', 0, .67, .04, .02), rot(G(rot(cyl(.075, .075, .5, '#c98548', 0, -.25, 0, 14), 0, 0, 0), cyl(.035, .035, .76, '#8a5a30', 0, -.38, 0, 10)).translateY(.78).translateZ(-.38), 0, 0, 1.57));
      if (job === 'boba') return G(base('#9a60f0'), face(0, .32, .47, 1), cap('#dcc2ff'), [-1, 1].map(d => box(.09, .72, .16, '#ffffff', d * .36, .66, -.34, .03)), box(.84, .2, .5, '#ff7fa8', 0, 1.32, -.22, .06), cyl(.2, .2, .1, '#ffffff', 0, 1.24, -.06, 18), ball(.045, glow('#7dff9a'), .28, 1.44, .04));
      if (job === 'farm') return G(base('#2fb0a0'), face(0, .32, .47, 1), box(1.02, .16, 1.02, '#dff4f0', 0, .54, 0, .05), cyl(.38, .38, .02, '#7fdcf7', 0, .7, .04, 22), [[-.26, .26], [.28, .22], [.3, -.1]].map((a, i) => ball(.06 + i % 2 * .02, '#ffffff', a[0], .72, a[1], .7)), cyl(.04, .04, .5, '#b8c4cc', 0, .66, -.42, 8), rot(cyl(.035, .035, .28, '#b8c4cc', 0, 1.16, -.42, 8), 1.57), ball(.05, '#2f8ce8', .16, .86, -.42), at(crop('a'), -.36, .7, -.34, .6));
      if (job === 'noodle') return G(base('#e8583f'), face(0, .32, .47, 1), cap('#ffd2a8'), cyl(.3, .26, .3, '#c9d3da', -.18, .66, -.26, 20), cyl(.27, .27, .02, '#c9702f', -.18, .95, -.26, 20), rot(cyl(.02, .02, .5, '#8a5a2b', -.1, .9, -.24, 8), 0, 0, -.5), box(.4, .02, .4, '#fff6e0', .22, .67, .2, .02));
      if (job === 'wash') return G(base('#b070f0'), face(0, .32, .47, 1), box(1.02, .13, 1.02, '#dcbcff', 0, .56, 0, .06), box(.78, .02, .6, '#fff', 0, .67, 0, .02), rot(box(.2, .12, .14, '#e2558d', .33, .67, -.33, .05), 0, .5));
      if (job === 'pet') return G(base('#35b878'), face(0, .32, .47, 1), cap('#b5f0c4'), box(.74, .03, .66, '#7fdc9c', 0, .67, .05, .02), rot(G(box(.05, .03, .3, '#c9d3da', -.03, 0, 0, .01), box(.05, .03, .3, '#c9d3da', .03, 0, 0, .01), ring(.05, .018, '#e8443a', -.06, .015, -.18), ring(.05, .018, '#e8443a', .06, .015, -.18)), 0, .6).translateX(.0), cyl(.03, .03, .5, '#c9d3da', -.4, .67, -.38, 8), box(.3, .05, .06, '#c9d3da', -.28, 1.14, -.38, .02));
      if (job === 'ware') return G(base('#f0609a'), face(0, .32, .47, 1), cap('#ffd84d'), rot(cyl(.16, .16, .1, '#f7ead0', -.05, .84, -.4), 1.57), box(.5, .34, .08, '#e8443a', 0, .66, -.42, .03), rot(ring(.12, .035, '#c98f52', 0, .95, -.35), 0));
      return G(base('#9a60f0'), face(0, .32, .47, 1), cap('#dcc2ff'), [-.3, 0, .3].map((x, i) => rot(cyl(.11, .11, .16, ['#ff4d8d', '#ffc913', '#4dabf7'][i], x + .08, .8, -.36), 0, 0, 1.57)));
    }
    if (k === 'stamp') return G(base('#ffffff'), face(0, .32, .47, 1), cap(DOCK[s.a]), box(.6, .03, .5, '#fff', 0, .67, .1, .02), box(.1, .6, .1, '#4b5763', -.38, .66, -.36, .02), box(.5, .1, .1, '#4b5763', -.18, 1.2, -.36, .02), cyl(.13, .13, .16, DOCK[s.a], 0, 1.05, -.3));
    if (k === 'dock') return G(box(1, .66, 1, DOCK[s.a], 0, 0, 0, .07), box(.78, .03, .66, '#6b5a86', 0, .65, -.04, .02), face(0, .38, .51, 1.25), box(1, .1, .1, '#2b2f36', 0, .06, .5, .03));
    if (k === 'plot') return G(box(.96, .4, .96, '#ff9248', 0, 0, 0, .12), face(0, .24, .485, .85), box(.78, .06, .78, '#96582f', 0, .37, 0, .03));
    if (k === 'tap') return G(base('#2f9cf0'), face(0, .3, .47, 1), box(1, .12, 1, '#a5dcff', 0, .52, 0, .05), cyl(.36, .36, .02, glow('#5fd0f5'), 0, .64, 0), cyl(.045, .045, .5, '#dfe5ea', 0, .62, -.38, 8), rot(cyl(.04, .04, .3, '#dfe5ea', 0, 1.1, -.38, 8), 1.57), ball(.07, '#e8443a', 0, 1.2, -.38));
    if (k === 'pump') return G(base('#22b0a8'), face(0, .32, .47, 1), cap('#a0f0e0'), cyl(.13, .13, .4, '#e8443a', -.3, .67, -.28), cyl(.15, .15, .04, '#fff', -.3, 1.05, -.28), cyl(.04, .04, .16, '#2b2f36', -.3, 1.08, -.28), rot(ring(.17, .03, '#2b2f36', .22, .84, -.36), 0));
    if (k === 'weld') return G(base('#8a5ce8'), face(0, .32, .47, 1), cap('#b99aff'), box(.2, .42, .2, '#ff8412', -.32, .66, -.3, .04), rot(cyl(.03, .03, .36, '#dfe5ea', -.2, 1.02, -.26, 6), 0, 0, -1.2), ball(.05, glow('#8fe9ff'), .15, 1.13, -.26));
    if (k === 'bay') return G(box(s.w - .04, .1, s.h - .04, '#7f9cf5', 0, 0, 0, .05), box(s.w - .3, .04, .14, '#ffc913', 0, .09, .62, .02), box(s.w - .3, .04, .14, '#ffc913', 0, .09, -.62, .02));
    return G(base());
  }

  // Merge a static group into one mesh per material: keeps phones smooth.
  function bake(root) {
    root.updateMatrixWorld(true); const by = new Map(), out = new T.Group();
    root.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
    by.forEach((gs, m) => {
      const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let i = 0;
      gs.forEach(g => { P.set(g.attributes.position.array, i); N.set(g.attributes.normal.array, i); U.set(g.attributes.uv.array, i / 3 * 2); i += g.attributes.position.array.length; g.dispose(); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2));
      const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; out.add(o);
    });
    return out;
  }

  // --- scene ----------------------------------------------------------------
  let ren, scene, cam, sun, rim, hemi, canvas, L, world, tick = -1, slow = 0, live = new Map(), anim = [], fx = [], people = [], lamps = [], base = {}, ratio = 1;
  // bg = sky/haze, gr = ground outside, f = floor tiles, wall = counters, room = back wall
  // Each job owns a colour family. Counters, tables and floor differ in hue so a table is easy to spot.
  // slab = kerb under the shop, trim = wall trim, top = counter tops
  const PAL = {
    wash: { bg: '#a9e4f5', gr: '#a5d97f', slab: '#f2c58f', f: ['#fffaf0', '#9fe6dc'], wall: '#2fbfb8', top: '#a5ece0', room: '#ffdf8f', trim: '#ff8a70' },
    ware: { bg: '#b5dcf7', gr: '#a9c4e0', slab: '#8f9fd0', f: ['#d5e8fb', '#b5d4f5'], wall: '#ff8a3d', top: '#ffb870', room: '#7fd0c0', trim: '#ff8a3d' },
    bloom: { bg: '#b0e5f7', gr: '#9ed97a', slab: '#f0b98a', f: ['#fff8dc', '#c2ecac'], wall: '#ff85a8', top: '#ffbfd0', room: '#ffd0e0', trim: '#5fbf6a' },
    pet: { bg: '#b5e6f7', gr: '#a9da80', slab: '#f0bd96', f: ['#fff4dc', '#ffc9b0'], wall: '#9a78e8', top: '#d2bcff', room: '#a5ead0', trim: '#ff8f5a' },
    pizza: { bg: '#b0e2f7', gr: '#a5d97f', slab: '#e8b080', f: ['#fff6e0', '#ffd9a0'], wall: '#e8563f', top: '#ffb59a', room: '#9fe0c8', trim: '#e8563f' },
    boba: { bg: '#b8e4f7', gr: '#a9da80', slab: '#f0bd96', f: ['#fff6ee', '#ffd0dc'], wall: '#c9885a', top: '#ffd9b0', room: '#bfe8f0', trim: '#f0709a' },
    noodle: { bg: '#b0e2f2', gr: '#a5d97f', slab: '#e8b080', f: ['#fff8e0', '#ffd3b8'], wall: '#3fa866', top: '#b5ecb0', room: '#ffd27a', trim: '#e8453a' },
    farm: { bg: '#aee4f7', gr: '#a0dc70', slab: '#c98f52', f: ['#f7dfa8', '#edcd8a'], wall: '#d98a3a', top: '#ffdc8a', room: '#ffd9a0', trim: '#e8563f' },
    fix: { bg: '#b0def5', gr: '#a9cf8a', slab: '#8f9cc8', f: ['#fff0cf', '#ffd898'], wall: '#2f86e0', top: '#8cc6ff', room: '#a8e2ea', trim: '#f0584a' }
  };
  const SKY = { farm: '#aee4f7', terrace: '#b5e8f0', sea: '#45bfe8', night: '#232a58', river: '#6fcfb0', roof: '#a5dcf7', park: '#b5e8f5', port: '#5fc0e0', market: '#7a6ad8' };
  function init(cv) {
    canvas = cv; ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    ren.shadowMap.enabled = true; ren.shadowMap.autoUpdate = false; ren.shadowMap.type = T.PCFSoftShadowMap; ratio = Math.min(devicePixelRatio || 1, 2); ren.setPixelRatio(ratio);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, .5, 200);
    hemi = new T.HemisphereLight('#ffffff', '#efbfd2', 1.75); sun = new T.DirectionalLight('#fff0d4', 1.75); rim = new T.DirectionalLight('#ffd0ea', .5); scene.add(rim); rim.position.set(10, 6, -8);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 5;
    const c = sun.shadow.camera; c.left = -17; c.right = 17; c.bottom = -12; c.top = 12; c.far = 50; scene.add(hemi, sun, sun.target);
  }
  function load(j, m, sg, vs) {
    if (world) { scene.remove(world); world.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); }
    live.forEach(o => scene.remove(o.g)); live.clear(); people.forEach(p => p && scene.remove(p.g)); people = []; fx.forEach(f => scene.remove(f.o)); fx = []; anim = []; lamps.forEach(l => scene.remove(l)); lamps = [];
    zone = null; follow = followZ = null; L = Sim.level(j, m, sg, vs); const job = L.job.id, P = PAL[job], sc = L.src.scene, root = new T.Group(), w = world = new T.Group();
    const bg = SKY[sc] || P.bg; scene.background = new T.Color(clay(bg)); scene.fog = new T.Fog(clay(bg), 34, 70);
    const dark = !!L.src.dark; hemi.intensity = dark ? .55 : 1.75; sun.intensity = dark ? .3 : 1.75; rim.intensity = .5; tick = -1; base = { h: hemi.intensity, dark };
    const colors = sc === 'park' ? ['#b5e582', '#9ad96c'] : sc === 'river' ? ['#f7d08a', '#ecb96a'] : sc === 'sea' ? ['#ffd896', '#f7c276'] : sc === 'port' ? ['#ffe9c0', '#f7d49a'] : P.f;
    L.tiles.forEach((t, i) => {
      const x = i % L.W, y = i / L.W | 0, e = t.up ? 1.15 : 0; if (t.k === 'void' || t.hid) return;
      if (t.k === 'stair') { for (let q = 0; q < 3; q++) { const h = Sim.height(L, x + .5, y + (q + .5) / 3); root.add(box(1, h + .3, 1 / 3, q % 2 ? '#ffb35c' : '#ffd27a', x + .5, -.3, y + (q + .5) / 3, .02)); } return; }
      if (e && y === L.src.up - 1) { root.add(box(1.01, 1.12, .12, P.room, x + .5, -.28, y + .95, .02)); if (t.k !== 'solid' && L.tiles[i + L.W].k !== 'stair') root.add(box(1, .06, .06, '#f0705a', x + .5, e + .5, y + .93, .02), box(.05, .5, .05, '#f0705a', x + .5, e, y + .93, .02)); }
      const n = L.at[i];
      const seed = (x * 7 + y * 13) % 5; root.add(rot(at(box(.985, .3, .985, t.k === 'road' ? ROAD : L.src.bike && x > 11 ? '#ffe0ae' : t.k === 'slip' ? sc === 'park' ? '#8f6038' : '#4fb8f0' : t.k === 'belt' ? '#8a68d8' : colors[(x + y) % 2], 0, 0, 0, t.k === 'road' ? .02 : .05), x + .5, e - .3 - (t.k === 'floor' ? seed * .004 : t.k === 'road' ? .05 : 0), y + .5), 0, (seed - 2) * .006));
      if (t.k === 'solid' && n < 0) {
        const X = x + .5, Y = y + .5, q = (x * 5 + y * 11) % 7, c = sc === 'sea' ? '#3f8fe0' : sc === 'river' ? '#c9703a' : P.wall, top = sc === 'sea' ? '#a5d6ff' : sc === 'river' ? '#f7b070' : P.top;
        root.add(at(G(box(1, .64, 1, c, 0, 0, 0, .05), box(1.02, .1, 1.02, top, 0, .61, 0, .04), box(.8, .4, .03, new T.Color(c).multiplyScalar(.9).getStyle(), 0, .1, .5, .02)), X, e, Y)); if (y < L.H - 1 || q % 2) root.add(at(counterProp(job, q), X, .7 + e, Y));
      }
      if (t.k === 'slip') { [[.25, .3], [.7, .6], [.45, .8]].forEach((a, q) => root.add(ball(.05 + q * .03, sc === 'park' ? '#a5805a' : '#ffffff', x + a[0], .01, y + a[1], sc === 'park' ? .25 : .5))); }
      if (t.k === 'belt') { const a = G(rot(box(.09, .02, .34, '#ffc913', -.1, .01, 0, .01), 0, .8), rot(box(.09, .02, .34, '#ffc913', .1, .01, 0, .01), 0, -.8)); a.position.set(x + .5, 0, y + .5); a.rotation.y = Math.atan2(t.b[0], t.b[1]); w.add(a); anim.push(T0 => { const k = (T0 * 1.9) % 1 - .5; a.position.x = x + .5 + t.b[0] * k * .55; a.position.z = y + .5 + t.b[1] * k * .55; }); }
      if (t.k === 'pad' && L.src.doors) {                        // a doorway to the other place
        const c = '()'.includes(L.pads.find(q => q[0] === x + .5 && q[1] === y + .5)[2]) ? '#e0762c' : '#3f6fa0', d = x % 19 ? 1 : -1; root.add(box(.8, .04, .8, c, x + .5, 0, y + .5, .02), [-.52, .52].map(z => box(.3, 2, .12, c, x + .5 + d * .3, 0, y + .5 + z, .02)), box(.3, .2, 1.16, c, x + .5 + d * .3, 2, y + .5, .02), box(.1, 1.95, .95, '#5a4636', x + .5 + d * .45, 0, y + .5, .02));
        const a = G(rot(box(.4, .1, .1, glow('#ffffff'), 0, 0, .1, .02), 0, .7), rot(box(.4, .1, .1, glow('#ffffff'), 0, 0, -.1, .02), 0, -.7)); if (d < 0) a.rotation.y = Math.PI; w.add(a); anim.push(T0 => a.position.set(x + .5 + d * ((T0 % 1) * .3 - .15), 2.5, y + .5));
      } else if (t.k === 'pad') { root.add(cyl(.46, .5, .06, '#59616b', x + .5, 0, y + .5), cyl(.36, .36, .07, '#2f353d', x + .5, 0, y + .5)); const r = rot(ring(.36, .04, glow('#ffc93d'), x + .5, .2, y + .5), 1.57); w.add(r); anim.push(T0 => { r.position.y = .1 + (T0 % 1) * .7; r.scale.setScalar(1 - (T0 % 1) * .4); }); }
    });
    L.st.forEach(s => {
      const g = station(s, job, P.wall); g.position.set(s.x + s.w / 2, Sim.height(L, s.x + .5, s.y + .5), s.y + s.h / 2);
      if (s.k !== 'bay') { const f = [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]].find(d => { const t = L.tiles[(s.y + d[1]) * L.W + s.x + d[0]]; return s.x + d[0] >= 0 && s.x + d[0] < L.W && s.y + d[1] >= 0 && t && t.k !== 'solid' && t.k !== 'void'; }); g.rotation.y = s.y === L.H - 1 || s.y === L.src.base ? 0 : f ? f[2] : 0; }
      s.ry = g.rotation.y; root.add(g);
    });
    scenery(sc, job, root, w);
    const b = bake(root); b.children.forEach(o => o.userData.own = 1); w.add(b); scene.add(w);
    sun.position.set(L.W / 2 - 6, 16, L.H / 2 + 7); sun.target.position.set(L.W / 2, 0, L.H / 2);
  }
  // --- places. Everything here is something you would really find around that job.
  const bottle = (c, x, z, h = .3) => G(cyl(.075, .085, h, c, x, 0, z, 10), cyl(.035, .035, .08, '#ffffff', x, h, z, 8), box(.1, h * .4, .02, '#ffffff', x, h * .25, z + .08, .01));
  const TAPE = ['#ff8fb8', '#5fd6c2', '#ffe06a', '#b08cf5'], ROAD = '#7f8cb8';
  const carton = (x, y, z, s = 1, ry = 0) => rot(at(G(box(.5, .38, .42, '#e8a860', 0, 0, 0, .03), box(.1, .385, .425, TAPE[Math.abs(Math.round(x * 7 + y * 5 + z * 3)) % 4], 0, 0, 0, .02)), x, y, z, s), 0, ry);
  const plant = (x, y, z, s = 1, c = '#4fc05a') => at(G(cyl(.17, .12, .24, '#ff8a55', 0, 0, 0, 12), [0, 1, 2, 3, 4].map(i => rot(ball(.12, c, Math.cos(i * 1.257) * .1, .36 + (i % 2) * .1, Math.sin(i * 1.257) * .1, 1.5, .7, .7), 0, 0, Math.cos(i * 1.257) * -.5))), x, y, z, s);
  const tyre = (x, y, z) => G(rot(ring(.27, .11, '#3a3d42', x, y + .1, z), 1.57));
  const hay = (x, y, z, s = 1, ry = 0) => rot(at(G(box(1, .6, .7, '#f5c84a', 0, 0, 0, .06), [-.25, .25].map(d => box(.05, .62, .72, '#d9862f', d, 0, 0, .01)), [[-.4, .5, .2], [.1, .55, -.2], [.4, .5, .1]].map(a => rot(box(.2, .03, .03, '#ffe08a', ...a, .01), 0, a[0] * 3, .3))), x, y, z, s), 0, ry);
  function counterProp(job, q) {
    if (job === 'wash') return [() => G(bottle('#4f8fd0', -.2, 0), bottle('#e58a4a', .02, .08, .24), bottle('#6bb58a', .24, -.04, .34)), () => G(['#8fb8dc', '#ffffff', '#e8a9b4'].map((c, i) => box(.56, .1, .4, c, 0, i * .1, 0, .04))), () => plant(0, 0, 0, .9), () => G(box(.5, .3, .36, '#f4f0e6', 0, 0, 0, .04), box(.4, .12, .02, '#4f8fd0', 0, .1, .19, .01))][q] ?.() || G();
    if (job === 'ware') return [() => carton(0, 0, 0, 1.1, .2), () => G(rot(ring(.13, .05, '#c9a15f', -.15, .05, 0), 1.57), rot(ring(.13, .05, '#d9b27a', .18, .05, .1), 1.57)), () => G(box(.44, .03, .56, '#8a6a48', 0, 0, 0, .01), box(.36, .02, .46, '#ffffff', 0, .03, .02, .01), box(.14, .04, .05, '#9aa3ab', 0, .04, -.22, .01)), () => G(carton(-.14, 0, 0, .8), carton(-.1, .31, 0, .6, .3))][q] ?.() || G();
    if (job === 'bloom') return [() => plant(0, 0, 0, 1.1), () => G(plant(-.2, 0, 0, .8, '#7dbb6a'), plant(.2, 0, .1, .7, '#5f9e5a')), () => G(box(.5, .34, .3, '#9a7b5a', 0, 0, 0, .1), box(.3, .16, .02, '#e8dcc2', 0, .1, .16, .01)), () => G([0, 1, 2].map(i => cyl(.14, .1, .16, '#c9774f', 0, i * .09, 0, 12)))][q] ?.() || G();
    if (job === 'pet') return [() => G(bottle('#8fd3ea', -.2, 0), bottle('#f29ac0', .02, .08, .24), bottle('#9bd08a', .24, -.04, .34)), () => G(cyl(.2, .16, .12, '#e8443a', 0, 0, 0, 16), cyl(.16, .16, .03, '#a8703f', 0, .1, 0, 16)), () => plant(0, 0, 0, .9), () => G(box(.34, .42, .2, '#f0c55a', 0, 0, 0, .03), box(.24, .16, .02, '#fffaf0', 0, .14, .1, .01)), () => G(ball(.12, '#e8443a', -.15, .1, .05), ball(.09, '#5aa7d8', .14, .08, -.05))][q] ?.() || G();
    if (job === 'pizza') return [() => G(bottle('#e8443a', -.2, 0), bottle('#5fa84a', .02, .08, .34), bottle('#ffc93d', .24, -.04, .24)), () => G([0, 1, 2].map(i => box(.56, .07, .5, i % 2 ? '#ffffff' : '#ffd9a0', 0, i * .07, 0, .02))), () => plant(0, 0, 0, .9), () => G([[-.14, 0], [.12, .06], [0, -.14]].map(a => G(ball(.12, '#f0483a', a[0], .11, a[1]), ball(.04, '#4fae4f', a[0], .22, a[1], .5))))][q] ?.() || G();
    if (job === 'boba') return [() => G(['a', 'b', 'c'].map((t, i) => at(cup(t, '1', 1), i * .27 - .27, 0, (i % 2) * .08, .8))), () => plant(0, 0, 0, .9), () => G(cyl(.17, .17, .3, '#dff4f8', 0, 0, 0, 16), cyl(.175, .175, .06, '#f0709a', 0, .3, 0, 16), ball(.1, '#3a2430', 0, .1, .1, .8)), () => G(box(.4, .34, .3, '#ffd257', 0, 0, 0, .04), box(.26, .14, .02, '#ffffff', 0, .1, .15, .01))][q] ?.() || G();
    if (job === 'noodle') return [() => G(bottle('#8a3a2a', -.2, 0), bottle('#f0a81c', .02, .08, .24), bottle('#e8443a', .24, -.04, .28)), () => G([0, 1, 2].map(i => cyl(.24, .15, .12, i % 2 ? '#e8443a' : '#ffffff', 0, i * .07, 0, 18))), () => G(cyl(.12, .1, .24, '#3f9fc9', 0, 0, 0, 14), [-.05, 0, .05].map((x, i) => rot(cyl(.012, .012, .4, '#c98f52', x, .1, 0, 6), 0, 0, (1 - i) * .15))), () => plant(0, 0, 0, .9)][q] ?.() || G();
    if (job === 'farm') return [() => at(crate('ab'), 0, 0, 0, .95), () => plant(0, 0, 0, .9), () => hay(0, 0, 0, .5), () => G(cyl(.16, .2, .34, '#c98544', 0, 0, 0, 14), [[0, 0], [.08, .06], [-.08, .04]].map((a, i) => ball(.09, ['#ff8a1f', '#7fd05a', '#f0402f'][i], a[0], .38, a[1])))][q] ?.() || G();
    return [() => G(box(.6, .24, .3, '#c9402f', 0, 0, 0, .04), box(.62, .05, .32, '#a93427', 0, .22, 0, .02), rot(ring(.09, .02, '#59616b', 0, .3, 0), 0)), () => G(cyl(.14, .14, .34, '#d8a52f', -.15, 0, 0, 14), cyl(.12, .12, .28, '#3f6fa0', .18, 0, .06, 14)), () => G(rot(box(.5, .04, .08, '#aab2ba', 0, .02, 0, .02), 0, .4), rot(box(.44, .05, .05, '#8b949c', .02, .02, .18, .02), 0, -.3)), () => tyre(0, 0, 0)][q] ?.() || G();
  }
  // Three-storey Thai shophouse with a shutter, sign and air-conditioner.
  function shophouse(x, z, i, floors = 3, y0 = -.62) {
    const c = ['#ffd06a', '#ff9f8a', '#7fdcc8', '#ffa8c8', '#9cc4ff'][i % 5], roof = ['#f0785a', '#3fa8a0', '#f0a03a', '#7a78d8', '#e8608a'][i % 5], g = G(box(3, floors * 1.7 + .3, 2.6, c, 0, 0, 0, .04), box(3.1, .16, 2.8, '#fff3d8', 0, 1.62, 0, .03), box(3.1, .22, 2.75, roof, 0, floors * 1.7 + .2, 0, .03)), sign = ['#f0483a', '#2f86e0', '#2fa860', '#ff9a1f', '#9458d8'][(i * 3) % 5];
    for (let k = 0; k < 6; k++) g.add(box(2.5, .2, .05, k % 2 ? '#8fb8d8' : '#b0d4ec', 0, .05 + k * .21, 1.3, .01)); g.add(box(2.7, .36, .1, sign, 0, 1.75, 1.36, .02), box(1.5, .1, .02, '#fffaf0', 0, 1.88, 1.42, .01), [0, 1, 2, 3, 4, 5].map(k => rot(box(.46, .05, .7, k % 2 ? '#fffaf0' : sign, -1.15 + k * .46, 1.5, 1.62, .02), .4)));
    for (let f = 1; f < floors; f++) for (const d of [-.72, .72]) g.add(box(.9, .95, .05, '#f7f3ea', d, f * 1.7 + .42, 1.3, .02), box(.38, .82, .04, '#4fb0dc', d - .2, f * 1.7 + .48, 1.32, .01), box(.38, .82, .04, '#4fb0dc', d + .2, f * 1.7 + .48, 1.32, .01));
    if (i % 2) g.add(box(.5, .36, .3, '#eceff0', .95, 2.05, 1.45, .03), rot(cyl(.12, .12, .03, '#9aa3a9', .95, 2.23, 1.6, 12), 1.57)); return at(g, x, y0, z);
  }
  // Green trees with the odd pink trumpet tree and golden shower, both common along Thai streets.
  const LEAF = [['#55c25a', '#7fd860', '#3fae55'], ['#ff94bf', '#ffb5d2', '#f77aac'], ['#6fcf55', '#98e068', '#4fb850'], ['#ffd23f', '#ffe06a', '#f7bc2a']];
  const tree = (x, z, s = 1, y = -.62, c = LEAF[Math.abs(Math.round(x * 3 + z * 5)) % 4]) => at(G(cyl(.1, .15, 1.1, '#8a6547', 0, 0, 0, 10), ball(.62, c[0], 0, 1.35, 0, .9), ball(.45, c[1], .35, 1.65, .15, .9), ball(.42, c[2], -.38, 1.55, -.05, .9)), x, y, z, s);
  const palm = (x, z, s = 1, y = -.62) => at(G(rot(cyl(.08, .14, 2.4, '#9a7b57', 0, 0, 0, 10), 0, 0, .06), [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * .9; return rot(at(rot(box(1.2, .05, .3, i % 2 ? '#3fae55' : '#6fcf55', .55, 0, 0, .03), 0, 0, -.45), -.14, 2.42, 0), 0, a); })), x, y, z, s);
  const cone2 = (x, z, y = -.62) => at(G(box(.36, .05, .36, '#e0672c', 0, 0, 0, .02), cone(.14, .5, '#e0672c', 0, .04, 0, 12), cyl(.085, .1, .1, '#ffffff', 0, .22, 0, 12)), x, y, z);
  const drum = (c, x, z, y = -.62) => at(G(cyl(.3, .3, .85, c, 0, 0, 0, 18), [.25, .55].map(h => rot(ring(.3, .02, '#8b949c', 0, h, 0), 1.57)), cyl(.27, .27, .03, '#59616b', 0, .85, 0, 18)), x, y, z);
  function truck(c, x, z, ry = 0, y = -.62) {                     // delivery truck, cargo door facing -z
    return rot(at(G(box(1.36, 1.25, 2.1, '#fff6e0', 0, .4, .2, .05), [-.45, .45].map(d => box(.2, .03, 2.1, c, d, 1.64, .2, .01)), box(1.38, .24, 2.12, c, 0, .6, .2, .03), box(1.2, 1.05, .04, '#c8cdd1', 0, .48, -.86, .02), box(.03, 1.05, .05, '#8b949c', 0, .48, -.87, .01), box(1.3, .95, .85, c, 0, .32, 1.75, .12), box(1.1, .4, .04, '#7fa3b3', 0, .78, 2.17, .02), [[-.62, -.35], [.62, -.35], [-.62, 1.7], [.62, 1.7]].map(a => rot(at(cyl(.28, .28, .2, '#33363b', 0, -.1, 0, 16), a[0], .28, a[1]), 0, 0, 1.57)), box(.3, .13, .04, '#ffe9a8', -.42, .42, 2.18, .02), box(.3, .13, .04, '#ffe9a8', .42, .42, 2.18, .02)), x, y, z), 0, ry);
  }
  const bike = (c, x, z, ry = 0) => { const m = moto(c).g; m.rotation.y = ry + Math.PI / 2; return at(m, x, -.62, z, .86); };
  function pole(x, z, w) { const wires = [0, 1, 2].map(i => rope('w' + [x, z, i, w], [[-w, 3.35 - i * .22, 0], [-w / 2, 3 - i * .22, 0], [0, 3.35 - i * .22, 0], [w / 2, 3 - i * .22, 0], [w, 3.35 - i * .22, 0]], .02, '#4b4f55')); return at(G(box(.2, 4, .2, '#b9b6ae', 0, 0, 0, .03), box(1, .1, .1, '#a5a29a', 0, 3.3, 0, .02), cyl(.18, .18, .45, '#9aa3a9', .3, 2.5, 0, 12), wires), x, -.62, z); }
  function rack(x, z, n, ry = 0, H = 3) {                         // pallet racking full of cartons
    const g = G(); for (let i = 0; i <= n; i++) g.add(box(.08, H, .08, '#2f7cf0', i * 1.5 - n * .75, 0, .35, .02), box(.08, H, .08, '#2f7cf0', i * 1.5 - n * .75, 0, -.35, .02));
    for (let f = 0; f < Math.floor(H / 1); f++) { g.add(box(n * 1.5, .1, .1, '#ff7a1f', 0, f + .25, .38, .02), box(n * 1.5, .05, .75, '#b98a5a', 0, f + .33, 0, .01)); for (let i = 0; i < n; i++) if ((i * 7 + f * 5 + Math.round(x)) % 6) g.add(carton(i * 1.5 - n * .75 + .45, f + .38, 0, 1.05), (i + f) % 2 ? carton(i * 1.5 - n * .75 + 1.03, f + .38, 0, .95) : null, (i + f) % 3 ? null : carton(i * 1.5 - n * .75 + .5, f + .78, 0, .7, .2)); } return rot(at(g, x, -.3, z), 0, ry);
  }
  const pallet = (x, z, n = 4, y = -.62) => at(G(box(1.1, .12, 1, '#b98a5a', 0, 0, 0, .02), Array.from({ length: n }, (_, i) => carton((i % 2) * .52 - .26, .12 + (i >> 2) * .4, ((i >> 1) % 2) * .44 - .22, 1))), x, y, z);
  const forklift = (x, z, ry) => rot(at(G(box(.8, .5, 1, '#e8a92c', 0, .2, 0, .08), box(.7, .4, .4, '#59616b', 0, .6, -.3, .06), [[-.33, .1], [.33, .1], [-.33, -.6], [.33, -.6]].map(a => box(.05, .95, .05, '#33363b', a[0], .6, a[1] + .25, .01)), box(.8, .06, .8, '#33363b', 0, 1.52, 0, .02), box(.08, 1.7, .08, '#59616b', -.25, .05, .6, .01), box(.08, 1.7, .08, '#59616b', .25, .05, .6, .01), box(.1, .04, .8, '#8b949c', -.2, .1, 1, .01), box(.1, .04, .8, '#8b949c', .2, .1, 1, .01), [[-.4, .3], [.4, .3], [-.4, -.35], [.4, -.35]].map(a => rot(at(cyl(.2, .2, .14, '#33363b', 0, -.07, 0, 14), a[0], .2, a[1]), 0, 0, 1.57))), x, -.62, z), 0, ry);
  const container = (c, x, y, z, ry = 0) => rot(at(G(box(4.4, 1.6, 1.7, c, 0, 0, 0, .03), Array.from({ length: 11 }, (_, i) => box(.12, 1.4, 1.76, new T.Color(c).multiplyScalar(.88).getStyle(), i * .4 - 2, .1, 0, .01))), x, y, z), 0, ry);
  function stilt(x, z, i) { const c = ['#ff9a6a', '#5fc8b8', '#ffc850'][i % 3], g = G([[-1.1, .8], [1.1, .8], [-1.1, -.8], [1.1, -.8]].map(a => cyl(.08, .08, .9, '#6f4d33', a[0], -.6, a[1], 8)), box(3, .12, 2.6, '#b98556', 0, .2, .2, .02), box(2.4, 1.3, 1.6, c, 0, .3, -.2, .02), [0, 1, 2, 3].map(k => box(2.42, .03, 1.62, '#7a5236', 0, .55 + k * .28, -.2, .01)), box(.5, .9, .05, '#5a3d29', -.6, .32, .62, .01), box(.6, .5, .05, '#e9dcc3', .5, .75, .62, .01), [-1, 1].map(d => rot(box(3, .1, 1.5, i % 2 ? '#e8583f' : '#3f8fd0', 0, 1.95, d * .55 - .2, .02), d * .62)), plant(1.2, .32, 1.1, 1)); return at(g, x, 0, z); }
  // Back wall and half side walls, like a cut-away room.
  function room(c, trim, h = 2.6, x0 = 0, W = L.src.zones ? 11 : L.src.city ? 12 : L.W) { const D = (L.src.city ? 9 : L.H) * .42, pale = '#' + new T.Color(c).lerp(new T.Color('#ffffff'), .5).getHexString(); return at(G(box(W + 1, h, .3, c, W / 2, -.3, -.32, .03), box(W + 1.06, .14, .4, trim, W / 2, h - .32, -.32, .02), box(W + 1, .3, .34, trim, W / 2, .66, -.31, .01), Array.from({ length: Math.floor(W) }, (_, i) => box(.42, h - 1.3, .02, pale, i + .5, .96, -.165, .01)), [-.3, W + .3].map(x => G(box(.3, h, D, c, x, -.3, D / 2 - .4, .03), box(.4, .14, D + .06, trim, x, h - .32, D / 2 - .4, .02)))), x0, 0, 0); }
  const clock = (x, y) => G(rot(cyl(.28, .28, .06, '#ffffff', x, y, -.17, 24), 1.57), ring(.28, .03, '#59616b', x, y, -.12), box(.03, .17, .02, '#33363b', x, y, -.1, .005), rot(box(.03, .13, .02, '#33363b', x + .05, y - .01, -.1, .005), 0, 0, -1.4));

  const umbrella = (c, x, z) => at(G(cyl(.035, .035, 1.7, '#ffffff', 0, 0, 0, 8), cone(.95, .42, c, 0, 1.55, 0, 12), ball(.06, '#ffffff', 0, 1.98, 0)), x, -.62, z);
  const lantern = (x, z) => at(G(cyl(.05, .07, 1.9, '#6b5a86', 0, 0, 0, 8), ball(.24, glow('#ff9a5a'), 0, 2.1, 0, 1.15), cyl(.1, .1, .06, '#ffd257', 0, 2.34, 0, 10)), x, -.62, z);
  const plane = (c, w) => { const g = mesh(geo('gr', () => { const g = new T.PlaneGeometry(110, 110, 70, 70).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 22, u.getY(i) * 22); return g; }), M(c), L.W / 2, -.62, L.H / 2); g.receiveShadow = true; w.add(g); };
  const sign = (c, x, w = 3, ic) => G(box(w, .7, .08, c, x, 1.45, -.1, .02), box(w * .6, .13, .02, '#fffaf0', x + .15, 1.82, -.05, .01), box(w * .4, .09, .02, '#fffaf0', x + .15, 1.6, -.05, .01), ic);
  const shelf = (x, n, items) => G(box(n * .55 + .3, .06, .4, '#b98a5a', x, 1.2, 0, .02), Array.from({ length: n }, (_, i) => at(items(i), x - (n - 1) * .275 + i * .55, 1.26, 0)));
  const SIGN = { wash: '#2f9ce0', ware: '#8a5ce8', bloom: '#f0508a', pet: '#22b098', pizza: '#2fa860', boba: '#9a60f0', noodle: '#e8453a', farm: '#3f9a4a' };
  const decor = (job, x) => job === 'farm' ? shelf(x, 6, i => at(crop('abcemf'[i]), 0, 0, 0, .95)) : job === 'pizza' ? shelf(x, 6, i => i % 2 ? rot(at(pie(['a', 'bc', 'ab'][i >> 1], 1), 0, .28, -.05, .85), 1.3) : bottle(['#e8443a', '#5fa84a', '#ffc93d'][i >> 1], 0, 0, .32)) : job === 'boba' ? shelf(x, 6, i => at(cup('abc'[i % 3], i % 2 ? '1' : '2', 1), 0, 0, 0, .9)) : job === 'noodle' ? shelf(x, 6, i => i % 2 ? bottle('#8a3a2a', 0, 0, .3) : at(bowl('abc'[i >> 1], '' + (1 + (i >> 1)), 3), 0, 0, 0, .85)) : job === 'pet' ? shelf(x, 6, i => bottle(['#8fd3ea', '#f29ac0', '#9bd08a', '#f0c55a'][i % 4], 0, 0, .28)) : job === 'wash' ? shelf(x, 6, i => bottle(['#4f8fd0', '#e58a4a', '#6bb58a', '#c96a86'][i % 4], 0, 0, .28)) : job === 'ware' ? shelf(x, 6, i => carton(0, 0, 0, .8, i * .1)) : job === 'bloom' ? shelf(x, 6, i => plant(0, 0, 0, .9, i % 2 ? '#6fae63' : '#86bf74')) : shelf(x, 6, i => i % 2 ? bottle('#d8a52f', 0, 0, .3) : at(rot(ring(.2, .08, '#3a3d42', 0, .28, 0), 0), 0, 0, 0));
  // --- the city. The shop is on the west side; three streets cross an avenue with cars and a railway line.
  // Low buildings stand at the front edge of each block so they never hide a street.
  const roof = (w, d, h, c, x, y, z) => G([-1, 1].map(k => rot(box(w, .1, d * .62, c, x, y + h * .42, z + k * d * .26, .02), k * Math.atan2(h, d * .5))), box(w * .96, h * .55, d * .5, '#fff3d8', x, y - .02, z, .02), box(w + .04, .1, .16, new T.Color(c).multiplyScalar(.88).getStyle(), x, y + h * .86, z, .02));
  const pane = (x, y, z, w = .42, h = .46) => G(box(w + .1, h + .1, .04, '#ffffff', x, y - .05, z, .01), box(w, h, .05, '#5fbce8', x, y, z + .01, .01));
  function house(x, z, c, rc, w = 2.4) { return at(G(box(w, .95, 1, c, 0, 0, 0, .03), box(.4, .68, .05, '#8a5a3c', -w * .28, 0, .5, .02), ball(.03, '#ffd23f', -w * .28 + .12, .34, .54), pane(w * .2, .34, .5), roof(w + .3, 1.3, .55, rc, 0, .95, 0), box(.2, .4, .2, '#c9705a', w * .3, 1.2, -.2, .02)), x, 0, z); }
  const bush = (x, z, c = '#5fc85a') => G(ball(.24, c, x, .1, z, .8, 1.2), ball(.18, new T.Color(c).lerp(new T.Color('#ffffff'), .2).getStyle(), x + .22, .12, z + .06, .8));
  const lamp = (x, z) => at(G(cyl(.035, .05, 1.5, '#59667a', 0, 0, 0, 8), box(.4, .05, .08, '#59667a', .16, 1.46, 0, .02), ball(.08, glow('#fff0b0'), .32, 1.43, 0)), x, 0, z);
  const bench = (x, z) => at(G(box(1.1, .07, .34, '#c98f52', 0, .26, 0, .02), box(1.1, .28, .05, '#c98f52', 0, .4, -.16, .02), [-.42, .42].map(a => box(.06, .26, .3, '#59616b', a, 0, 0, .01))), x, 0, z);
  const HOME = [null, [17, 0], [26, 5], [17, 13], [36, 9], [36, 0], [27, 13]];   // where the six addresses stand
  const LAND = [null,
    (x, z) => G(at(house(0, 0, '#fff0dc', '#e8443a', 3.4), x, -.05, z - 1.4, 1.35), [-2.3, 2.3].map(d => tree(x + d, z - .9, .75, 0, LEAF[2])), [-1.9, -1.5, -1.1, 1.1, 1.5, 1.9].map(d => box(.1, .4, .08, '#ffffff', x + d, 0, z + .2, .02)), [-1.5, 1.5].map(d => box(1, .07, .05, '#ffffff', x + d, .24, z + .2, .01))),
    (x, z) => G(box(2.9, 1.1, 1.05, '#8fc4ff', x + 2.05, 0, z - .1, .03), box(3.06, .14, 1.2, '#2f7de0', x + 2.05, 1.1, z - .1, .03), box(1, .4, .9, '#fff6e0', x + 2.05, 1.2, z - .1, .03), rot(cyl(.16, .16, .05, '#ffffff', x + 2.05, 1.42, z + .34, 16), 1.57), box(.03, .1, .02, DARK, x + 2.05, 1.42, z + .4, .005), [1, 1.55, 2.55, 3.1].map(d => pane(x + d, .42, z + .43, .32, .4)), box(.42, .72, .05, '#2f5fb0', x + 2.05, 0, z + .43, .02), cyl(.03, .03, 1.9, '#ffffff', x - 1.2, 0, z, 8), [['#e8443a', 0], ['#ffffff', .1], ['#2f5fd0', .2], ['#ffffff', .3], ['#e8443a', .4]].map(([c, d]) => box(.72, .1, .03, c, x - .82, 1.36 + d, z, .005)), bush(x - 1.6, z + .2)),
    (x, z) => G(box(3.8, 1.15, 1.4, '#f4fff6', x, 0, z + 1.9, .04), box(4, .16, 1.6, '#29a85a', x, 1.15, z + 1.9, .03), rot(cyl(.36, .36, .06, '#ffffff', x, 1.75, z + 2.3, 20), 1.57), box(.44, .14, .06, '#29a85a', x, 1.69, z + 2.37, .02), box(.14, .44, .06, '#29a85a', x, 1.54, z + 2.37, .02), [-1.3, -.7, .7, 1.3].map(d => pane(x + d, .44, z + 2.6, .4, .44)), box(.6, .8, .05, '#8fdcb0', x, 0, z + 2.6, .02), at(vehicle(0, '#ffffff'), x + 3.1, 0, z + 1.8)),
    (x, z) => G([[-1.45, '#ffc93d'], [1.5, '#ff8a4a']].map(([d, c], n) => G(box(1.7, .5, .72, '#e0a565', x + d, 0, z - .05, .03), [-1, 1].map(k => cyl(.035, .035, 1.15, '#ffffff', x + d + k * .8, 0, z - .36, 8)), [0, 1, 2, 3, 4].map(k => rot(box(.36, .05, .95, k % 2 ? '#ffffff' : c, x + d - .72 + k * .36, 1.14, z - .05, .02), .26)), [-.6, -.3, 0, .3, .6].map((q, k) => ball(.13, [['#ff5a4a', '#ff8a3d', '#ffd23f', '#7fd860', '#ff5a4a'], ['#9a6bf0', '#7fd860', '#ff8fb8', '#ffd23f', '#ff8a3d']][n][k], x + d + q, .6, z + .1))))),
    (x, z) => G(box(3.4, 4.4, 2, '#c9a8ff', x, 0, z - 1.5, .04), box(3.6, .18, 2.2, '#8a4fd8', x, 4.4, z - 1.5, .03), [0, 1, 2, 3].map(f => [-1.1, 0, 1.1].map(d => [pane(x + d, .75 + f * .95, z - .5, .5, .5), box(.8, .1, .28, '#fff3ff', x + d, .56 + f * .95, z - .4, .02)])), box(1.2, .5, .1, '#8a4fd8', x, 3.9, z - .42, .02), [-2.3, 2.3].map(d => palm(x + d, z - .8, .8, 0))),
    (x, z) => G(box(3.4, 1.05, 1.3, '#ffd0e0', x, 0, z + 1.8, .05), box(3.6, .14, 1.5, '#e8508c', x, 1.05, z + 1.8, .03), at(cup('a', '1', 1), x, 1.16, z + 1.8, 2.1), [-1.1, 1.1].map(d => pane(x + d, .36, z + 2.45, .7, .46)), box(.5, .78, .05, '#a8386a', x, 0, z + 2.45, .02), umbrella('#ff8fb8', x - 2.7, z + 1.8), umbrella('#ffffff', x + 2.7, z + 1.8))
  ];
  function city(job, root, w) {
    const P = PAL[job], H = L.H, g0 = -.3, lawn = '#8fdc6a', pave = '#ffe0ae', far = '#a5d97f'; plane(far, w);
    root.add(at(G(box(12.6, .5, 9.7, P.slab, 6, -.8, 4.5, .03), job === 'farm' ? [fence(0, -.45, 12, 0, -.3), sign(SIGN.farm, 3), [-1.3, 1.3].map(d => box(.1, 1.6, .1, '#8a5a3c', 3 + d, -.3, -.2, .02)), barn(9.6, -2.6, .72, -.3), hay(6.2, -.3, -1.3, .8, .2), hay(5.4, -.3, -1.9, .8, -.2), scare(.6, -1.4, -.3)] : [room(P.room, P.trim), sign(SIGN[job], 3.6), decor(job, 8.6), clock(6, 1.7)]), 0, 0, 3));
    // ground: pavements along the outside, then the six blocks between the streets
    root.add([[12, 9], [23, 8], [33, 9]].map(([x, n]) => [box(n, .3, 1.02, pave, x + n / 2, g0, .5, .02), box(n, .3, 1.02, pave, x + n / 2, g0, 13.5, .02), box(n, .3, 3.6, lawn, x + n / 2, g0 - .02, -1.6, .02), box(n, .3, 4.4, lawn, x + n / 2, g0 - .02, 16, .02)]), box(12.7, .3, 2.6, pave, 5.7, g0 - .05, 13.3, .02), box(12.7, .3, 5, lawn, 5.7, g0 - .06, 0, .02));
    [[14, 4, pave], [14, 8, lawn], [24, 4, lawn], [24, 8, pave], [34, 4, pave], [34, 8, pave]].forEach(([x, z, c]) => root.add(box(6, .34, 2, c, x + 3, g0, z + 1, .03)));
    // avenue and railway run through the whole city
    root.add(box(2, .1, 64, ROAD, 22, -.17, H / 2, .01), box(2.3, .1, 64, '#cbb79a', 32, -.2, H / 2, .01)); for (let i = 0; i < 32; i++) root.add(box(.07, .02, .9, '#f7f3e4', 22, -.075, -17 + i * 1.6, .01)); for (let i = 0; i < 74; i++) { const z = -16 + i * .65; if (![2, 6, 10].some(q => z > q - .1 && z < q + 2.1)) root.add(box(1.7, .07, .24, '#9a6b48', 32, -.12, z, .01)); }
    root.add([-.5, .5].map(d => box(.08, .07, 64, '#8b96a5', 32 + d, -.09, H / 2, .01)));
    for (const z of [2, 6, 10]) { for (let i = 0; i < 4; i++) root.add(box(1.7, .02, .26, '#ffffff', 22, -.05, z + .26 + i * .5, .01)); root.add(box(.06, .02, 1.9, '#ffffff', 20.9, -.045, z + 1, .01), box(.06, .02, 1.9, '#ffffff', 23.1, -.045, z + 1, .01), box(.1, .02, 1.9, '#ffd23f', 30.85, -.045, z + 1, .01), box(.1, .02, 1.9, '#ffd23f', 33.15, -.045, z + 1, .01));
      for (let x = 12.5; x < 42; x += 1.5) if ((x < 20.6 || x > 23.4) && (x < 30.4 || x > 33.6)) root.add(box(.6, .02, .07, '#f7f3e4', x, -.048, z + 1, .01));
      for (const q of [z - .25, z + 2.25]) for (const d of [-1.32, 1.32]) root.add(cyl(.05, .05, 1.2, '#ffffff', 32 + d, -.1, q, 8), [0, 1].map(k => cyl(.055, .055, .2, '#e8443a', 32 + d, .2 + k * .42, q, 8)), rot(box(.6, .1, .04, '#ffffff', 32 + d, .92, q + .06, .01), 0, 0, .7), rot(box(.6, .1, .04, '#ffffff', 32 + d, .92, q + .07, .01), 0, 0, -.7)); }
    // guard rails keep riders off the avenue between the crossings
    for (const [a, b] of [[0, 2], [4, 6], [8, 10], [12, 14]]) for (const x of [21.02, 22.98]) root.add(box(.06, .08, b - a - .2, '#ffffff', x, .22, (a + b) / 2, .02), [a + .2, b - .2].map(z => box(.09, .36, .09, '#ff8a4a', x, -.1, z, .02)));
    HOME.forEach((p, n) => p && root.add(LAND[n](p[0] + .5, p[1] + .5)));
    // blocks: two houses, a park with a pond, the school yard, a fountain square, a petrol station, the market
    root.add(house(15.4, 5.35, '#ffe08a', '#3fa8a0'), house(18.5, 5.35, '#ffb8a8', '#7a78d8'), [14.5, 16.9, 19.5].map(x => bush(x, 4.4)), lamp(17, 5.8));
    root.add(cyl(1, 1, .03, '#5fd0f0', 16, .035, 9, 28), rot(ring(1, .09, '#fff0d0', 16, .06, 9), 1.57), at(G(ball(.13, '#ffffff', 0, .1, 0, .7, 1, 1.3), ball(.08, '#ffffff', 0, .24, .12), cone(.03, .08, '#ff9a3d', 0, .2, .18, 6)), 15.7, .05, 9), bench(18.3, 9.5), tree(19.4, 8.6, .62, 0), tree(14.4, 8.5, .55, 0, LEAF[1]), [[17.6, 8.5, '#ff8fb8'], [18.1, 8.4, '#ffd257'], [14.6, 9.7, '#ffffff'], [17.4, 9.7, '#ff8fb8']].map(a => bloomy(a[2], a[0], .1, a[1], .9)));
    root.add([24.4, 27.4, 29.5].map(x => bush(x, 4.4, '#4fb850')));
    root.add(cyl(.85, .9, .22, '#fff0d0', 27, .02, 9, 28), cyl(.75, .75, .02, '#6fd8f5', 27, .23, 9, 28), cyl(.12, .2, .6, '#fff0d0', 27, .2, 9, 14), cyl(.36, .2, .1, '#fff0d0', 27, .72, 9, 18), bench(24.9, 9.4), bench(29.1, 9.4), [24.4, 29.6].map(x => at(plant(0, 0, 0, 1.2), x, .02, 8.5))); const jet = [0, 1, 2, 3, 4, 5].map(() => { const o = ball(.06, glow('#dff6ff'), 0, 0, 0); w.add(o); return o; }); anim.push(t => jet.forEach((o, i) => { const k = (t * .9 + i / 6) % 1, a = i * 1.047 + .4; o.position.set(27 + Math.cos(a) * k * .55, .85 + Math.sin(k * Math.PI) * .35 - k * .5, 9 + Math.sin(a) * k * .55); }));
    root.add(box(3.4, .14, 1.5, '#e8443a', 36, 1.35, 5, .03), box(3.42, .06, 1.52, '#ffffff', 36, 1.4, 5, .02), [-1.4, 1.4].map(d => cyl(.07, .07, 1.35, '#ffffff', 36 + d, 0, 5, 10)), [-.55, .55].map(d => G(box(.34, .7, .3, '#ffd23f', 36 + d, .03, 5.1, .04), box(.22, .18, .03, '#ffffff', 36 + d, .46, 5.26, .01))), box(1.4, .9, 1.1, '#fff3d8', 39, .02, 5.2, .03), box(1.5, .1, 1.2, '#2fa860', 39, .92, 5.2, .02), pane(39, .3, 5.76, .8, .36));
    // the rest of the neighbourhood
    [[13.4, 0], [24.7, 1], [27.8, 2], [40.4, 3]].forEach(([x, i]) => root.add(shophouse(x, -.95, i, 2 + i % 2, g0))); [1.6, 4.7, 7.8, 10.9].forEach((x, i) => root.add(shophouse(x, .1, i + 2, 2, g0))); [-7, -10.2, 24.6, 27.7].forEach((x, i) => root.add(shophouse(x, i < 2 ? 1 + i : -5.6, i + 1, 3))); for (const [x, z] of [[14, -5.4], [17.2, -5.6], [38.6, -5.4], [41.8, -5.2], [35.4, -5.5]]) root.add(shophouse(x, z, Math.round(x), 3));
    root.add([[-2.4, 4.6], [-2.6, 8.4], [-3.4, 12], [1.5, 16.6], [5.4, 17], [9.6, 16.6], [13, 17.4], [20, 17.2], [23.8, 16.4], [30.3, 16.6], [34.6, 16.4], [38, 16.8], [41, 16.2], [43.6, 1], [43.8, 5], [43.6, 9.4], [43.8, 13]].map(([x, z], i) => tree(x, z, .95 + (i % 3) * .12)), house(35.4, 15.4, '#b8e8ff', '#ff9a4a'), house(39.4, 15.4, '#fff0b8', '#e8608a'), at(vehicle(1, '#6fb0e0'), 24.4, -.05, 15.6), [2.2, 3.4, 4.6].map((x, i) => at(rot(bike(['#e8443a', '#2f9ce0', '#f0a81c'][i], 0, 0, 1.57), 0, 3.4), x, -.1, 13.2, .86)), [[12.4, 1.75], [19.8, 1.75], [24, 1.75], [40.6, 1.75], [12.4, 12.4], [24, 12.4], [40.6, 12.4]].map(a => lamp(...a)), pole(23.4, -.2, 7), pole(30.6, -.2, 7));
    // crews that deliver by dock (parcels) get an awning in the colour of the address
    L.st.filter(q => q.k === 'dock').forEach(q => { const c = DOCK[q.a]; root.add([-1, 1].map(i => cyl(.04, .04, 1.55, '#fff', q.x + .5 + i * .43, 0, q.y + .15, 8)), [0, 1, 2, 3].map(i => rot(box(.27, .07, .66, i % 2 ? '#fff' : c, q.x + .11 + i * .26, 1.55, q.y + .38, .03), .32))); });
  }
  // --- farm scenery
  const fence = (x, z, n, ry = 0, y = -.62) => rot(at(G(Array.from({ length: n + 1 }, (_, i) => box(.12, .72, .1, '#ffffff', i, 0, 0, .02)), [.22, .5].map(h => box(n, .09, .05, '#fff6e8', n / 2, h, 0, .01))), x, y, z), 0, ry);
  const barn = (x, z, s = 1, y = -.62) => at(G(box(3.6, 2.1, 2.6, '#e8503f', 0, 0, 0, .04), [-1, 1].map(d => [rot(box(1.5, .14, 2.9, '#8a4f5a', d * 1.32, 2.28, 0, .03), 0, 0, d * -1), rot(box(1.25, .14, 2.9, '#a5606a', d * .5, 2.97, 0, .03), 0, 0, d * -.38)]), box(2.5, .9, 2.55, '#e8503f', 0, 2, 0, .04), box(1.3, 1.45, .06, '#fff6e8', 0, 0, 1.31, .02), box(1.14, 1.32, .06, '#c93f34', 0, 0, 1.33, .02), [-1, 1].map(d => rot(box(.1, 1.62, .04, '#fff6e8', d * .42, .03, 1.37, .01), 0, 0, d * .7)), box(.7, .6, .06, '#fff6e8', 0, 2.05, 1.29, .02), box(.54, .46, .06, '#5a3a4a', 0, 2.12, 1.31, .02)), x, y, z, s);
  const kitchen = (x, z, s = 1, y = -.62) => at(G(box(3.2, 1.6, 2, '#fff0d0', 0, 0, 0, .04), roof(3.6, 2.5, 1.1, '#f08a3a', 0, 1.6, 0), box(.42, 1.1, .42, '#c9705a', .95, 1.9, -.3, .03), pane(-.9, .7, 1.02, .6, .5), pane(.95, .7, 1.02, .6, .5), box(.62, 1.1, .06, '#3f9a8a', 0, 0, 1, .02), [0, 1, 2, 3, 4, 5, 6].map(k => rot(box(.44, .05, .6, k % 2 ? '#ffffff' : '#f0503f', -1.32 + k * .44, 1.42, 1.22, .02), .4)), at(G(cyl(.3, .26, .2, '#ffffff', 0, 0, 0, 16), [[-.16, 0], [.16, 0], [0, .1], [0, -.1]].map(a => ball(.2, '#ffffff', a[0], .3, a[1]))), -.4, 2.62, .4, 1.1)), x, y, z, s);
  const silo = (x, z, y = -.62) => at(G(cyl(.75, .75, 3, '#cfd9e6', 0, 0, 0, 20), [.7, 1.5, 2.3].map(h => rot(ring(.755, .035, '#8fa3bf', 0, h, 0), 1.57)), ball(.77, '#f08a3a', 0, 3, 0, .7)), x, y, z);
  const scare = (x, z, y = -.62) => at(G(cyl(.04, .05, 1.5, '#9a6a3a', 0, 0, 0, 8), rot(cyl(.035, .035, 1.3, '#9a6a3a', .65, 1.02, 0, 8), 0, 0, 1.57), box(.5, .52, .24, '#3f8ce8', 0, .72, 0, .06), [-1, 1].map(d => ball(.09, '#ffd76a', d * .66, 1.02, 0)), ball(.23, '#ffe0a0', 0, 1.46, 0), face(0, 1.48, .21, .8), cyl(.36, .36, .04, '#e0a03a', 0, 1.62, 0, 16), cyl(.14, .22, .22, '#e0a03a', 0, 1.65, 0, 14)), x, y, z);
  const tractor = (x, z, ry = 0, y = -.62) => rot(at(G(box(.8, .5, 1.3, '#3fae5a', 0, .45, .45, .1), box(.9, .3, .9, '#3fae5a', 0, .45, -.5, .08), box(.62, .08, .3, '#2a3a4a', 0, .85, -.45, .03), [-1, 1].map(d => [rot(at(cyl(.48, .48, .26, '#3a3f4a', 0, -.13, 0, 20), d * .56, .48, -.5), 0, 0, 1.57), rot(at(cyl(.22, .22, .28, '#ffd23f', 0, -.14, 0, 16), d * .56, .48, -.5), 0, 0, 1.57), rot(at(cyl(.27, .27, .2, '#3a3f4a', 0, -.1, 0, 16), d * .46, .27, .85), 0, 0, 1.57), cyl(.03, .03, 1, '#ffffff', d * .38, .8, -.8, 6), cyl(.03, .03, 1, '#ffffff', d * .38, .8, -.12, 6), ball(.08, glow('#fff0b0'), d * .25, .75, 1.1)]), box(1, .08, 1, '#ffd23f', 0, 1.78, -.46, .03), cyl(.05, .05, .5, '#5b6778', .22, .92, .75, 8)), x, y, z), 0, ry);
  const furrows = (x, z, n, m, c, y = -.6) => G(box(n + .4, .06, m * .9 + .3, '#a9683a', x, y, z, .02), Array.from({ length: m }, (_, r) => Array.from({ length: Math.floor(n / .8) }, (_, i) => { const X = x - n / 2 + .4 + i * .8, Z = z - (m - 1) * .45 + r * .9, k = c[r % c.length]; return k === 'c' ? G(cyl(.03, .04, .8, '#5cc04a', X, y, Z, 6), ball(.16, '#6fd05a', X, y + .55, Z, 1.3, .8), ball(.07, VEG.c, X + .08, y + .6, Z + .12, 1.7)) : G(ball(.2, r % 2 ? '#5cc04a' : '#7fd860', X, y + .16, Z, .8), k === 'x' ? ball(.13, '#b5ec8a', X, y + .24, Z, .8) : [[-.1, .12], [.1, .1]].map(a => ball(.07, VEG[k], X + a[0], y + .2, Z + a[1]))); })));
  function windmill(x, z, w, root, y = -.62) { root.add(at(G(cyl(.42, .72, 3.2, '#fff6e8', 0, 0, 0, 16), cyl(.02, .56, .7, '#e8563f', 0, 3.2, 0, 16), box(.44, .8, .06, '#8a5a3c', 0, 0, .7, .02), pane(0, 1.7, .55, .3, .34)), x, y, z)); const s = new T.Group(); s.add(bake(G([0, 1, 2, 3].map(i => rot(G(box(.08, 1.7, .06, '#8a5a3c', 0, .05, 0, .01), box(.42, 1.35, .03, i % 2 ? '#ffd76a' : '#ffffff', .2, .35, 0, .01)), 0, 0, i * 1.5708)), ball(.13, '#e8563f', 0, 0, .06)))); s.position.set(x, y + 2.95, z + .72); w.add(s); anim.push(t => { s.rotation.z = -t * .7; }); }
  const clouds = (w, cx, z) => [0, 1, 2].forEach(i => { const c = bake(G(ball(.7, '#ffffff', 0, 0, 0, .6, 1.4), ball(.5, '#ffffff', .8, -.05, 0, .6, 1.2), ball(.5, '#ffffff', -.8, -.08, .1, .55, 1.2))); w.add(c); anim.push(t => c.position.set(cx - 15 + (t * .25 + i * 11) % 32, 3.6 + i % 2 * .9, z - i)); });
  // Two separate places joined by doors; the camera shows only the one you are in.
  function twoShops(job, root, w) {
    const P = PAL[job], H = L.H, [A, B] = L.src.zones; plane(P.gr, w); [A, B].forEach(z => root.add(box(11.7, .5, H + .7, P.slab, z[0] + 5.5, -.8, H / 2, .03)));
    for (let i = 0; i < 16; i++) root.add(shophouse(-8 + i * 3.1, -5.8, i, 2 + (i * 5) % 3 % 2)); root.add(box(90, .04, 4.6, ROAD, 15, -.63, H + 5, .01)); for (let i = 0; i < 20; i++) root.add(box(1.1, .02, .12, '#f7f3e4', -14 + i * 3.2, -.59, H + 5, .01));
    if (job === 'bloom') {                                         // glasshouse, then the flower shop
      const f = '#dfe9e2'; for (let i = 0; i <= 11; i += 2.2) root.add(box(.1, 2.9, .1, f, i, -.3, -.4, .02)); [.8, 1.7, 2.55].forEach(y => root.add(box(11.3, .1, .1, f, 5.5, y, -.4, .02))); for (const x of [-.3, 11.3]) root.add([0, 1.8, 3.6].map(z => box(.1, 2.9, .1, f, x, -.3, z - .3, .02)), [.8, 2.55].map(y => box(.1, .1, 3.8, f, x, y, 1.5, .02)));
      root.add(box(11.2, 2.6, .04, '#b9dccb', 5.5, -.2, -.5, .01), [1.5, 4, 6.8, 9.5].map(x => G(rope('hang' + x, [[x, 2.6, -.2], [x, 2.2, -.2], [x, 1.95, -.2]], .015, '#59616b'), at(plant(0, 0, 0, .9), x, 1.65, -.2))), tree(-3, 2), tree(-3.4, 6, 1.1), [0, 1, 2, 3].map(i => plant(-1.4, -.62, 1.5 + i * 1.6, 1.5)));
      root.add(room(P.room, P.trim, 2.6, B[0]), at(sign('#c96a86', 0, 3.2), B[0] + 3, 0, 0), at(decor(job, 0), B[0] + 7.9, 0, 0), at(clock(0, 1.75), B[0] + 5.5, 0, 0), [0, 1, 2].map(i => plant(B[0] + 12.3, -.62, 2 + i * 1.8, 1.6)), bike('#c96a86', B[0] + 12.8, 7.4, 1.2));
    } else if (job !== 'fix') {
      root.add(room(P.room, P.trim), sign(SIGN[job], 3.2), decor(job, 7.9), clock(5.5, 1.75), room('#ffd27a', '#35a8a0', 2.6, B[0]), at(sign('#f0709a', 0, 3.2), B[0] + 3, 0, 0), at(decor(job, 0), B[0] + 7.9, 0, 0), [0, 1, 2].map(i => [plant(-1.4, -.62, 1.5 + i * 2, 1.5), plant(B[0] + 12.3, -.62, 2 + i * 1.8, 1.6)]), tree(-3.4, 5, 1), bike('#f0709a', B[0] + 12.8, 7.4, 1.2));
    } else {
      root.add(room(P.room, P.trim, 2.8), sign('#c9402f', 7.6), box(3.2, 1, .06, '#8a6a48', 2.8, 1.15, -.1, .02), [0, 1, 2, 3, 4].map(i => rot(box(.08, .55, .05, '#aab2ba', 1.6 + i * .55, 1.35, -.04, .02), 0, 0, (i - 2) * .06)), [0, 1, 2].map(i => tyre(-1.4, -.62 + i * .22, 2)), drum('#3f6fa0', -1.4, 3.4), drum('#d8a52f', -1.6, 4.3), at(vehicle(1, '#6f94b8'), -3.4, -.62, 6.5));
      root.add(room('#ffe08a', '#2fa860', 2.8, B[0]), at(sign('#3f8a5a', 0, 3.4), B[0] + 3, 0, 0), at(decor(job, 0), B[0] + 7.9, 0, 0), [0, 1, 2, 3].map(i => tyre(B[0] + 12.4, -.62 + i * .22, 2)), pallet(B[0] + 12.6, 4.4), at(truck('#3f8a5a', 0, 0, .3), B[0] + 14, -.62, 7.2));
    }
  }
  function scenery(sc, job, root, w) {
    if (sc === 'city') return city(job, root, w); if (sc === 'shop2') return twoShops(job, root, w); const hi = new T.Group(); hi.position.y = L.src.up ? 1.15 : 0; root.add(hi); if (sc === 'loft') { sc = ''; root.add(box(L.W + .7, 1.12, L.src.up + .35, PAL[job].room, L.W / 2, -.3, L.src.up / 2 - .2, .03)); }
    const cx = L.W / 2, cz = L.H / 2, W = L.W, H = L.H, R = (i, n = 1) => { const v = Math.sin(i * 91.7 + n * 13.1) * 9999; return v - Math.floor(v); }, P = PAL[job];
    const water = sc === 'sea' || sc === 'river' || sc === 'port', wc = { sea: '#2fb4e8', river: '#52c4a4', port: '#3fb4dc' }[sc];
    const gr = mesh(geo(water ? 'gw' : 'gr', () => { const g = new T.PlaneGeometry(110, 110, 70, 70).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { if (water) p.setY(i, Math.sin(p.getX(i) * 1.1 + Math.sin(p.getZ(i))) * .07 - .06); u.setXY(i, u.getX(i) * 22, u.getY(i) * 22); } g.computeVertexNormals(); return g; }), M(water ? wc : P.gr), cx, water ? -.55 : sc === 'roof' ? -9 : -.62, cz); gr.receiveShadow = true; w.add(gr);
    if (water) for (let i = 0; i < 30; i++) { const o = box(.9 + R(i) * .8, .03, .08, new T.Color(wc).lerp(new T.Color('#ffffff'), .3).getStyle(), 0, -.54, 0, .02), x = -9 + R(i, 2) * 33, z = -6 + R(i, 3) * 22; w.add(o); anim.push(t => { o.position.set(x + Math.sin(t * .6 + i) * .6, -.54, z); }); }
    const slab = (c, pad = .7) => root.add(box(W + pad, .5, H + pad, c, cx, -.8, cz, .04));
    const road = z => { root.add(box(70, .04, 4.6, ROAD, cx, -.63, z, .01), box(70, .1, .3, '#e4e0d6', cx, -.62, z - 2.45, .02), box(70, .1, .3, '#e4e0d6', cx, -.62, z + 2.45, .02)); for (let i = 0; i < 16; i++) root.add(box(1.1, .02, .12, '#f7f3e4', cx - 24 + i * 3.2, -.59, z, .01)); };

    if (job === 'wash' && !sc) {                                   // coin laundry on a small street
      slab(P.slab); hi.add(room(P.room, P.trim), clock(W * .5, 1.55), box(2.6, .62, .06, '#2f9ce0', W * .5 - 3, 1.25, -.14, .03), [0, 1, 2].map(i => ball(.13, '#ffffff', W * .5 - 3.7 + i * .7, 1.56, -.1, 1, 1, .3)), box(3.4, .06, .4, '#b98a5a', W - 3, 1.2, 0, .02), [0, 1, 2, 3, 4, 5].map(i => at(bottle(['#4f8fd0', '#e58a4a', '#6bb58a', '#c96a86'][i % 4], 0, 0, .26 + (i % 3) * .05), W - 4.4 + i * .55, 1.26, 0)));
      hi.add(rope('line', [[.2, 1.95, .02], [1.8, 1.8, .02], [3.4, 1.95, .02]], .015, '#59616b'), ['#ffffff', '#8fb8dc', '#e8a9b4', '#f0d58a'].map((c, i) => G(box(.44, .5, .05, c, .7 + i * .62, 1.32, .03, .03), i % 2 ? null : box(.66, .16, .05, c, .7 + i * .62, 1.64, .03, .03))));
      for (let i = 0; i < 9; i++) root.add(shophouse(cx - 12.4 + i * 3.1, -5.6, i, 2 + (i * 5) % 3 % 2)); for (const d of [-1, 1]) for (let i = 0; i < 2; i++) root.add(rot(shophouse(cx + d * (W / 2 + 6), 1.2 + i * 3.1, i + 2 + d, 2), 0, -d * Math.PI / 2));
      road(H + 5); root.add(pole(-2.2, -2.6, 8), pole(W + 2.4, -2.6, 8), tree(-2, H - 2), tree(W + 2.2, H - .4, .9), bike('#c9402f', -2.2, 4.4, 1.2), bike('#3f6fa0', W + 2.3, 3.8, 1.9), bike('#59616b', W + 2.4, 5, 1.8), plant(-1.3, -.62, H - .6, 1.5), plant(W + 1.2, -.62, 1, 1.4), truck('#e8a92c', cx - 5, H + 5.6, 1.57), [0, 1, 2].map(i => box(.5, .02, 2.2, '#f7f3e4', cx + 5 + i * .9, -.58, H + 5, .01)));
    }
    if (job === 'pet' && !sc) {                                    // neighbourhood pet salon
      slab(P.slab); hi.add(room(P.room, P.trim), sign('#22b098', W * .5 - 3), clock(W * .5, 1.55), decor('pet', W - 3)); for (const [x, c] of [[1, '#f0c55a'], [2, '#8fd3ea'], [3, '#f29ac0']]) hi.add(G(ball(.12, c, x, 1.5, -.1, .85, 1, .3), [-.13, -.045, .045, .13].map((d, i) => ball(.05, c, x + d, 1.68 + (i % 3 ? .04 : 0), -.1, 1, 1, .4))));
      for (let i = 0; i < 9; i++) root.add(shophouse(cx - 12.4 + i * 3.1, -5.6, i + 3, 2 + (i * 3) % 2)); for (const d of [-1, 1]) for (let i = 0; i < 2; i++) root.add(rot(shophouse(cx + d * (W / 2 + 6), 1.2 + i * 3.1, i + 3 + d, 2), 0, -d * Math.PI / 2));
      road(H + 5); root.add(pole(-2.2, -2.6, 8), pole(W + 2.4, -2.6, 8), tree(-2, H - 2), tree(W + 2.2, H - .4, .9), bike('#3f8a5a', -2.2, 4.4, 1.2), plant(-1.3, -.62, H - .6, 1.5), plant(W + 1.2, -.62, 1, 1.4), truck('#4f9a86', cx - 5, H + 5.6, 1.57));
    }
    if (['pizza', 'boba', 'noodle'].includes(job) && !sc) {          // food shop on a small street
      slab(P.slab); hi.add(room(P.room, P.trim), sign(SIGN[job], W * .5 - 3), clock(W * .5, 1.55), decor(job, W - 3)); hi.add([0, 1, 2].map(i => at(item({ pizza: ['zab', 'zc', 'zabc'], boba: ['Ea1', 'Eb2', 'Ec1'], noodle: ['Sa1', 'Sb2', 'Sc3'] }[job][i]), W * .5 - 3.2 + i * .75, 1.5, 0, .7)));
      for (let i = 0; i < 9; i++) root.add(shophouse(cx - 12.4 + i * 3.1, -5.6, i + 1, 2 + (i * 3) % 2)); for (const d of [-1, 1]) for (let i = 0; i < 2; i++) root.add(rot(shophouse(cx + d * (W / 2 + 6), 1.2 + i * 3.1, i + 1 + d, 2), 0, -d * Math.PI / 2));
      const seat = (x, z) => at(G(cyl(.5, .5, .06, '#ff8fa8', 0, .55, 0, 18), cyl(.05, .05, .55, '#8b949c', 0, 0, 0, 8), [[-.75, 0], [.75, 0]].map(a => cyl(.2, .17, .34, '#4fb0dc', a[0], 0, a[1], 12))), x, -.62, z); root.add(seat(-2.4, 2.6), seat(-2.4, 6), seat(W + 2.4, 5.4), umbrella('#ffc93d', -2.4, 2.6), umbrella('#ff8fb8', -2.4, 6), umbrella('#5fd6c2', W + 2.4, 5.4));
      road(H + 5); root.add(pole(-3.4, -2.6, 8), pole(W + 3.4, -2.6, 8), tree(W + 2.2, H + .4, .9), bike(SIGN[job], W + 2.2, 2.4, 1.2), plant(-1.3, -.62, H - .6, 1.5), plant(W + 1.2, -.62, 1, 1.4), truck(SIGN[job], cx - 5, H + 5.6, 1.57));
    }
    if (sc === 'market') {                                         // evening market: stalls, light strings and a turning wheel
      root.add(box(W + 26, .1, H + 16, '#b79ae0', cx, -.66, cz, .02)); slab('#8f74d0'); const C = ['#ff6f8f', '#ffc93d', '#4fc8b8', '#ff9a4a', '#6fa8ff'];
      const stall = (x, z, i, ry = 0) => rot(at(G(box(2, .7, .9, C[i % 5], 0, 0, 0, .04), box(2.1, .08, 1, '#fff3d8', 0, .7, 0, .02), [-1, 1].map(d => cyl(.04, .04, 1.9, '#ffffff', d * .95, 0, .4, 8)), [0, 1, 2, 3, 4, 5].map(k => rot(box(.36, .06, 1.2, k % 2 ? '#ffffff' : C[i % 5], -.9 + k * .36, 1.85, .05, .02), .22)), [-.6, -.2, .2, .6].map((d, k) => i % 3 === 0 ? ball(.13, ['#ff8a3d', '#ffd23f', '#7fd860', '#f0483a'][k], d, .88, .05) : i % 3 === 1 ? at(cup('abc'[k % 3], '1', 1), d, .78, .1, .8) : bloomy(C[(k + i) % 5], d, .86, .1, 1.2)), ball(.09, glow('#fff0b0'), 0, 1.68, .3)), x, -.62, z), 0, ry);
      for (let i = 0; i < 9; i++) root.add(stall(cx - 10.4 + i * 2.6, -2.7, i)); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) root.add(stall(cx + d * (W / 2 + 2.6), 1.2 + i * 2.8, i + 2 + d, -d * 1.2)); for (let i = 0; i < 9; i++) root.add(shophouse(cx - 12.4 + i * 3.1, -8.4, i + 2, 2));
      const col = ['#ffd257', '#ff8fb8', '#8fe0ff', '#b5f08a']; for (let k = 0; k < 4; k++) { const a = cx - 11 + k * 5.5, b = a + 5.5, h = [2.7, 3.1][k % 2], h2 = [3.1, 2.7][k % 2]; root.add(cyl(.05, .05, h + .6, '#6b5a86', a, -.6, -1.3, 8), k === 3 ? cyl(.05, .05, h2 + .6, '#6b5a86', b, -.6, -1.3, 8) : null, rope('mk' + k, [[a, h, -1.3], [(a + b) / 2, (h + h2) / 2 - .6, -1.3], [b, h2, -1.3]], .015, '#4b4055')); for (let i = 1; i < 9; i++) { const u = i / 9; root.add(ball(.085, glow(col[(i + k) % 4]), a + (b - a) * u, h + (h2 - h) * u - Math.sin(u * Math.PI) * .6 - .08, -1.3)); } }
      const wheel = new T.Group(), cars = []; wheel.add(bake(G(ring(2.5, .09, '#ff8fb8', 0, 0, 0), ring(1.7, .05, '#ffd257', 0, 0, 0), [0, 1, 2, 3].map(i => rot(box(5, .08, .08, '#ffffff', 0, -.04, 0, .02), 0, 0, i * Math.PI / 4)), ball(.24, '#ffd257', 0, 0, .1)))); wheel.position.set(cx + 7.4, 3.4, -5.9); w.add(wheel); root.add([-1, 1].map(d => rot(box(.14, 4.3, .14, '#8f74d0', cx + 7.4 + d * .9, -.7, -6.2, .03), 0, 0, d * .22)));
      for (let i = 0; i < 8; i++) { const c = bake(G(box(.62, .42, .5, C[i % 5], 0, -.5, 0, .1), box(.72, .08, .6, '#ffffff', 0, .06, 0, .03), [-1, 1].map(d => box(.04, .4, .04, '#ffffff', d * .28, -.2, 0, .01)))); cars.push(c); w.add(c); } anim.push(t => { wheel.rotation.z = t * .25; cars.forEach((c, i) => { const a = t * .25 + i * Math.PI / 4; c.position.set(cx + 7.4 + Math.cos(a) * 2.5, 3.4 + Math.sin(a) * 2.5, -5.8); }); });
      root.add(tree(-5.2, H + 1.5), tree(W + 5, H + 1.6), lantern(-1.5, .4), lantern(W + 1.5, .4), lantern(-1.5, H - .6), lantern(W + 1.5, H - .6));
    }
    if (sc === 'farm') {                                           // vegetable farm with the kitchen house behind it
      root.add(box(W + 1.1, .5, H + 1.1, '#c98f52', cx, -.8, cz, .06), barn(cx - 6.4, -3.6), silo(cx - 9.3, -4), kitchen(cx + 5.6, -3.2, 1.05), at(sign(SIGN.farm, 0, 3.4), cx - .6, -.62, -1.6), [-1.5, 1.5].map(d => box(.1, 1.2, .1, '#8a5a3c', cx - .6 + d, -.62, -1.75, .02)), fence(-3, -1.1, 4), fence(cx + 1.8, -1.1, 2), fence(W, -1.1, 4), scare(-3.2, 2.2), scare(W + 3, 5), tractor(W + 3.2, 1.7, -.7), hay(-2.2, -.62, 6.4, .95, .4), hay(-3.3, -.62, 6.9, .95, -.2), hay(-2.7, -.05, 6.6, .9, .2));
      root.add(furrows(-5.8, 3.8, 3.2, 6, ['c', 'a', 'x']), furrows(W + 6.6, 4.6, 4, 6, ['x', 'b', 'c']), furrows(cx - 5, H + 2.6, 7.2, 3, ['a', 'x', 'b']), furrows(cx + 5, H + 2.6, 7.2, 3, ['x', 'c', 'x']), [0, 1, 2, 3, 4, 5, 6].map(i => tree(cx - 15 + i * 5, -8.2 - i % 3, 1.3 + R(i) * .4, -.62, LEAF[i % 2 * 2])), [[cx - 1.6, -5.4], [cx + 9, -4.2], [cx + 1.6, -6]].map(a => tree(a[0], a[1], 1.05, -.62, LEAF[0]))); windmill(cx + .9, -4.7, w, root); clouds(w, cx, -9);
    }
    if (sc === 'terrace') {                                        // hillside: beds on the upper step, animals and kitchen below
      root.add(box(W + .9, 1.12, L.src.up + .5, '#c9824a', cx, -.3, L.src.up / 2 - .25, .04), box(W + 1.1, .5, H + 1.1, '#c98f52', cx, -.8, cz, .06)); for (let i = 0; i < 4; i++) root.add(box(60 - i * 3, 1.5 + i * .85, 2.7, ['#8fd860', '#7fcc58', '#a5e070', '#8fd860'][i], cx, -.62, -2.1 - i * 2.6, .08), Array.from({ length: 21 }, (_, k) => { const x = cx - 15 + k * 1.5, y = .88 + i * .85, z = -1.7 - i * 2.6; return i % 2 ? G(ball(.24, '#4fb84a', x, y + .1, z, .8), ball(.08, VEG.a, x + .1, y + .16, z + .2)) : G(cyl(.03, .04, .5, '#5cc04a', x, y, z, 6), ball(.17, '#c5ec6a', x, y + .38, z, 1.2)); }));
      hi.add(fence(0, -.55, 5, 0, 0), fence(10, -.55, 5, 0, 0)); root.add(kitchen(W + 3.4, 5.6, .95), barn(-4, 4.2, .95), silo(-6.8, 3.2), hay(-2, -.62, 8.6, .95, .3), hay(-3, -.62, 9.2, .95, -.3), tractor(W + 2.6, 9.2, -2), scare(W + 2.2, 1.6, .2), fence(-6, H + 1.2, 9), fence(cx + 3, H + 1.2, 9), furrows(cx - 5, H + 3.2, 7.2, 3, ['x', 'c', 'x']), furrows(cx + 5, H + 3.2, 7.2, 3, ['b', 'x', 'a']), [[-9, 6], [-8, 9.5], [W + 8, 4], [W + 7.4, 8.6]].map(a => tree(a[0], a[1], 1.2, -.62, LEAF[0]))); root.add([0, 1, 2, 3].map(i => tree(cx - 13 + i * 8.6, -9.8, 1.4, 2.5, LEAF[i % 2 * 2]))); windmill(cx + 4.4, -7.3, w, root, 2.4); clouds(w, cx, -12);
    }
    if (sc === 'park') {                                           // grooming day in the neighbourhood park
      root.add(box(W + 26, .1, H + 14, '#9ade6a', cx, -.66, cz, .02), box(W + .7, .5, H + .7, '#7fcc58', cx, -.8, cz, .04), box(60, .06, 2.2, '#ffd99a', cx, -.6, H + 2.4, .02));
      for (let i = 0; i < 13; i++) root.add(tree(cx - 15 + i * 2.5, -3.4 - (i % 3) * 1.1, 1 + R(i) * .35)); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) root.add(tree(cx + d * (W / 2 + 2.4 + R(i + d) * 2), 1 + i * 3, .9 + R(i) * .3));
      const bench = (x, z) => at(G(box(1.8, .08, .5, '#b98a5c', 0, .42, 0, .02), box(1.8, .4, .07, '#b98a5c', 0, .58, -.25, .02), [-.7, .7].map(a => box(.08, .42, .45, '#59616b', a, 0, 0, .02))), x, -.6, z); root.add(bench(cx - 5, H + 1.5), bench(cx + 4.5, H + 1.5), bench(cx, -1.7));
      for (let i = 0; i < 22; i++) root.add(bloomy(['#ffffff', '#ffd257', '#f7a8c0'][i % 3], (i % 2 ? -1 : 1) * (W / 2 + 1 + R(i) * 1.6) + cx, -.52, R(i, 3) * H, .8)); for (let i = 0; i < 15; i++) root.add(box(.08, .6, .08, '#f4efe2', cx - 7 + i, -.6, -1.05, .02)); root.add(box(14.2, .07, .05, '#f4efe2', cx, -.18, -1.02, .01), box(14.2, .07, .05, '#f4efe2', cx, -.4, -1.02, .01));
      for (let i = 0; i < 8; i++) root.add(shophouse(cx - 11 + i * 3.1, -9.6, i, 2)); root.add([-1, 1].map(d => G(cyl(.05, .05, 2.6, '#f4efe2', cx + d * 7.2, -.6, -.5, 8), cone(1.5, .7, d < 0 ? '#e87a6a' : '#5fae9e', cx + d * 7.2, 1.9, -.5, 10))));
    }
    if (job === 'ware') {                                          // distribution warehouse, trucks at the doors
      const n = sc === 'night'; slab(P.slab); root.add(box(W + 12, .06, H + 5, '#b8c4e8', cx, -.64, cz - 2, .02), box(W + 13, 4.6, .3, P.room, cx, -.62, -4.4, .02)); for (let i = 0; i < 27; i++) root.add(box(.1, 4.5, .06, '#5fbcae', cx - 13 + i, -.6, -4.22, .02));
      root.add(rack(cx - 6.2, -2.2, 4), rack(cx + 6.2, -2.2, 4), rack(cx, -2.2, 3), rack(-3.6, 3.4, 3, Math.PI / 2), rack(W + 3.6, 3.4, 3, -Math.PI / 2), pallet(-1.8, 6.6), pallet(W + 1.9, 7, 6), pallet(-1.8, .4, 6), forklift(W + 1.9, 4.6, -.6), cone2(-1.3, H - .4), cone2(W + 1.2, H - .2));
      for (const d of [-1, 1]) root.add(box(.12, .02, H + 2, '#e8b62c', cx + d * (W / 2 + .75), -.58, cz, .01)); for (let i = 0; i < 5; i++) { const x = cx - 8 + i * 4; root.add(box(1.5, .1, .4, n ? '#6b7280' : glow('#fffbe8'), x, 3.2, -3.9, .02), box(1.4, .7, .05, n ? glow('#9fb4dc') : '#cfe2ea', x + 2, 2.9, -4.2, .02)); }
      root.add(box(70, .04, 9, ROAD, cx, -.63, H + 5.6, .01)); L.st.filter(q => q.k === 'dock').forEach(q => { const c = DOCK[q.a], out = q.y === H - 1; if (out) root.add(truck(c, q.x + .5, H + 1.35), box(.08, .02, 4, '#f7f3e4', q.x - .5, -.59, H + 2.6, .01), box(.08, .02, 4, '#f7f3e4', q.x + 1.5, -.59, H + 2.6, .01)); });
      if (n) root.add(box(.9, .3, .06, glow('#3fae6a'), 1.2, 2.2, -4.1, .02));
    }
    if (sc === 'roof') {                                           // rooftop garden between ordinary city buildings
      root.add(box(W + 1.8, 9, H + 1.8, '#ffb890', cx, -9.32, cz, .04), box(W + 2, .2, H + 2, '#f0785a', cx, -.5, cz, .03));
      for (let f = 0; f < 5; f++) for (let i = 0; i < 6; i++) root.add(box(1.3, .9, .06, '#7fa3b3', cx - 6.2 + i * 2.5, -2.2 - f * 1.6, H + .92, .02));
      root.add(box(W + 1.8, .55, .2, '#ffe9b8', cx, -.3, -.75, .03), [-.75, W + .75].map(x => box(.2, .55, H + 1.6, '#ffe9b8', x, -.3, cz, .03)));
      const bulbs = []; [1, W / 2, W - 1].forEach(x => root.add(cyl(.04, .04, 2.3, '#6f4d33', x, 0, -.6, 8))); for (let k = 0; k < 2; k++) { const a = k ? W / 2 : 1, b = k ? W - 1 : W / 2; root.add(rope('bulb' + k, [[a, 2.25, -.6], [(a + b) / 2, 1.8, -.6], [b, 2.25, -.6]], .015, '#4b4f55')); for (let i = 1; i < 7; i++) { const u = i / 7; bulbs.push(ball(.07, glow('#ffe2a0'), a + (b - a) * u, 2.2 - Math.sin(u * Math.PI) * .42, -.6)); } } root.add(bulbs);
      for (let i = 0; i < 22; i++) {
        const back = i < 12, x = back ? cx - 20 + i * 3.7 : (i % 2 ? -5.4 - R(i) * 6 : W + 5.4 + R(i) * 6), z = back ? -6 - R(i, 2) * 6 : -1 + (i - 12) * 1.6, h = 5 + R(i, 4) * 5.5, c = ['#ffc97a', '#8fc8f5', '#ffa898', '#90dcc0'][i % 4], g = G(box(3, h, 3, c, 0, 0, 0, .03), box(3.1, .2, 3.1, '#fff0d0', 0, h - .05, 0, .02));
        for (let f = 0; f < 5; f++) for (const d of [-.9, 0, .9]) g.add(box(.6, .7, .05, '#4f9cd0', d, h - 1.2 - f * 1.2, 1.51, .02)); if (i % 3 === 0) g.add(cyl(.5, .5, .8, '#b8c2c8', -.6, h + .4, 0, 16), [[-.9, .3], [-.3, .3], [-.6, -.35]].map(a => box(.06, .4, .06, '#59616b', a[0], h + .1, a[1], .01))); else g.add(box(.8, .5, .5, '#dfe3e5', .5, h + .12, .3, .03), rot(cyl(.17, .17, .03, '#9aa3a9', .5, h + .37, .56, 12), 1.57)); root.add(at(g, x, -9, z));
      }
    }
    if (job === 'fix' && !sc) {                                    // neighbourhood garage
      slab(P.slab); hi.add(room(P.room, P.trim, 2.8)); for (let i = 0; i < W * 2; i++) hi.add(box(.06, 1.35, .05, '#7fccd8', .3 + i * .5, 1, -.16, .01));
      hi.add(box(3.2, 1, .06, '#8a6a48', W * .5 - 3.4, 1.15, -.1, .02), [0, 1, 2, 3, 4].map(i => G(rot(box(.08, .5 + (i % 2) * .15, .05, '#aab2ba', W * .5 - 4.6 + i * .55, 1.35, -.04, .02), 0, 0, (i - 2) * .06), ring(.08, .03, '#aab2ba', W * .5 - 4.6 + i * .55, 1.3, -.04))), box(3, .7, .08, '#c9402f', W * .5 + 1.2, 1.4, -.1, .03), box(2, .14, .02, '#fffaf0', W * .5 + 1.2, 1.75, -.05, .01), box(1.3, .1, .02, '#fffaf0', W * .5 + 1.2, 1.53, -.05, .01), clock(W - 2.4, 1.75), [0, 1, 2].map(i => ring(.28, .11, '#3a3d42', W - 1.6 + i * .2, 1.3, -.02)));
      [0, 1, 2, 3].forEach(i => root.add(tyre(-1.6, -.62 + i * .22, 1.2), i < 3 ? tyre(-1.6, -.62 + i * .22, 2.1) : null)); root.add(drum('#3f6fa0', W + 1.4, 1), drum('#c9402f', W + 2.1, 1.3), drum('#d8a52f', W + 1.5, 1.9), cone2(-1.4, H), cone2(W + 1.3, H), cone2(-1.5, 5), at(vehicle(1, '#6f94b8'), W + 3.4, -.62, 5.6), at(vehicle(0, '#d9c08a'), -3.6, -.62, 5));
      for (let i = 0; i < 9; i++) root.add(shophouse(cx - 12.4 + i * 3.1, -5.8, i + 1, 2)); road(H + 5); root.add(pole(-3, -2.8, 8.5), pole(W + 3, -2.8, 8.5), tree(-5.6, 1.4), tree(W + 5.6, 1.8), bike('#3f8a5a', -2.5, H - 1.2, .4), truck('#3f8a5a', cx + 6, H + 5.6, -1.57));
    }
    if (sc === 'sea') {                                            // laundry deck of a passenger ferry
      root.add(box(W + 1.2, .5, H + 1.2, '#f4f2ec', cx, -.8, cz, .1), box(W + 1.7, .34, H + 1.7, '#2f70d0', cx, -.95, cz, .12), box(W + 1.76, .1, H + 1.76, '#c9402f', cx, -.99, cz, .05));
      for (let i = 0; i <= 10; i++) root.add(cyl(.03, .03, .95, '#f4f2ec', i * W / 10, -.3, -.42, 6)); [.2, .6].forEach(y => root.add(box(W + .5, .05, .05, '#f4f2ec', cx, y, -.42, .02)));
      root.add(box(6.4, 2.2, 2.2, '#f7f5ef', cx, -.6, -2, .06), box(7, .16, 2.6, '#dfe3e5', cx, 1.6, -2, .03), [0, 1, 2, 3, 4].map(i => box(.8, .55, .05, '#3f9cd8', cx - 2.3 + i * 1.15, .75, -.88, .03)), cyl(.55, .65, 1.5, '#2f70d0', cx + 1.6, 1.7, -2.4, 18), cyl(.56, .56, .3, '#f4f2ec', cx + 1.6, 2.4, -2.4, 18), cyl(.04, .05, 1.8, '#f4f2ec', cx - 1.8, 1.7, -2.2, 8));
      [[-.62, 2.2], [W + .62, 5.8]].forEach(a => root.add(rot(ring(.34, .1, '#e0672c', a[0], .1, a[1]), 0, 1.57))); root.add([[-12, -13, 5], [15, -17, 7], [27, -12, 4]].map(a => G(ball(a[2], '#6fd070', a[0], -1.2, a[1], .35, 1.3), ball(a[2] * .6, '#92e080', a[0] + a[2] * .7, -1, a[1] + .5, .4)))); const sail = G(box(2.2, .5, .8, '#f4f2ec', 0, 0, 0, .15), box(1, .45, .6, '#dfe3e5', -.2, .45, 0, .05), cyl(.03, .03, 1, '#59616b', .4, .5, 0, 6)); w.add(sail); anim.push(t => sail.position.set((t * .35) % 40 - 14, -.6, -9));
    }
    if (sc === 'river') {                                          // floating market on a canal
      for (let i = 0; i < 9; i++) root.add(stilt(cx - 14 + i * 3.6, -5.2 - (i % 2) * .6, i)); root.add(box(70, .6, 6, '#8fd45f', cx, -.75, -9.6, .1), [-13, -7, -1.5, 5, 11, 17, 24].map((x, i) => i % 2 ? tree(x, -8.4, 1.3, -.2) : palm(x, -8, 1.3, -.2)));
      [[-3, 1.8, '#c9774f'], [W + 3, 5.6, '#d8a52f'], [7.4, -1.9, '#8a9a5a'], [6.4, H + 1.7, '#b86a4a']].forEach((b, n) => { const g = G(box(2.6, .34, .85, '#8a5f3c', 0, 0, 0, .16), box(2.2, .1, .58, '#6b4730', 0, .28, 0, .05), [-1.45, 1.45].map(d => rot(box(.5, .14, .4, '#8a5f3c', d, .24, 0, .06), 0, 0, d > 0 ? .45 : -.45)), cyl(.03, .03, 1.1, '#d9c9a8', 0, .3, 0, 6), cone(.75, .3, b[2], 0, 1.3, 0, 10), [-.75, -.45, .5, .8].map((x, i) => G(cyl(.17, .13, .12, '#c9a15f', x, .33, 0, 12), [0, 1, 2].map(k => ball(.075, ['#e58a2c', '#d8c04a', '#6fa860', '#c9402f'][i], x + Math.cos(k * 2.1) * .08, .48, Math.sin(k * 2.1) * .08))))); w.add(g); anim.push(t => g.position.set(b[0] + Math.sin(t * .4 + n) * .25, -.62 + Math.sin(t * 1.3 + n) * .04, b[1])); });
      for (let i = 0; i < 9; i++) { const x = R(i) * 4.4 + 5.2, z = i < 4 ? -1 - R(i, 2) * 2 : H + .8 + R(i, 2) * 3; root.add(cyl(.26, .26, .03, '#6f9a60', x, -.54, z), i % 3 ? null : bloomy('#f0b6c6', x, -.47, z, .9)); } for (let x = 0; x <= W; x += 2.5) if (x < 5 || x > 10) root.add(cyl(.09, .09, .8, '#6f4d33', x, -1, H + .2, 8));
    }
    if (sc === 'port') {                                           // repair pier in a container harbour
      const y = -.9; root.add(box(80, .9, 7, '#f0c890', cx, -1.05, -5.4, .03), box(80, .16, .3, '#e8b62c', cx, -.2, -2, .02)); const C = ['#f0583f', '#2f86e8', '#35b070', '#ffa52e', '#9a68e0'];
      for (let i = 0; i < 7; i++) for (let k = 0; k < 1 + (i * 5) % 3; k++) root.add(container(C[(i * 2 + k) % 5], cx - 14.4 + i * 4.8, -.15 + k * 1.62, -6.4));
      const crane = x => at(G([[-1.2, 0], [1.2, 0], [-1.2, -2], [1.2, -2]].map(a => box(.22, 5, .22, '#ff8a1f', a[0], 0, a[1], .03)), box(2.8, .3, 2.4, '#ff8a1f', 0, 4.9, -1, .04), box(.35, .3, 8, '#ff8a1f', 0, 5.3, .4, .04), box(.8, .6, .8, '#f2f2ee', 0, 4.4, 1.4, .05), cyl(.02, .02, 2, '#4b4f55', 0, 3.3, 3, 6)), x, -.15, -4); root.add(crane(-3.4), crane(W + 3.4)); for (let i = 0; i < 9; i++) root.add(cyl(.14, .14, 1.4, '#59616b', i * W / 8, -1.5, H + .1, 10));
      const ship = G(box(9, 1.3, 2.4, '#2f5fb8', 0, 0, 0, .2), box(9.1, .25, 2.5, '#a5452f', 0, 0, 0, .1), box(1.5, 1.9, 1.8, '#f2f2ee', -3.2, 1.3, 0, .05), [0, 1, 2].map(i => box(1.6, .8, 1.8, C[i], -1 + i * 1.75, 1.3, 0, .03))); w.add(ship); anim.push(t => ship.position.set(cx + 2, -1 + Math.sin(t * .9) * .05, H + 5.4)); root.add(drum('#3f6fa0', -1.2, -2.7, -.2), drum('#d8a52f', -.5, -3, -.2), cone2(W + 1, -2.6, -.2), pallet(W * .5, -3, 6, -.2), [[-1.6, 4], [W + 1.6, 6.5]].map(a => rot(ring(.36, .12, '#e0672c', a[0], -.5, a[1]), 1.57)));
    }
  }

  // Keep a pool of live objects keyed by where they are; rebuild only on change.
  let stamp = 0, zone = null;
  function put(key, code, x, y, z, s = 1, ry = 0) {
    let e = live.get(key);
    if (!e || e.code !== code) { if (e) scene.remove(e.g); e = { code, g: prop(code), born: performance.now(), n: !e || e.code[0] !== code[0] }; e.g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(e.g); live.set(key, e); }
    e.at = stamp; const k = Math.min(1, (performance.now() - e.born) / 170), pop = 1 + Math.sin(k * Math.PI) * .22;
    e.g.position.set(x, y + Sim.height(L, x, z), z); e.g.scale.setScalar(s * pop); e.g.rotation.y = ry; return e;
  }
  function burst(x, y, z, colors, n = 10, v = 2.6) {
    for (let i = 0; i < n && fx.length < 140; i++) { const o = ball(.06 + Math.random() * .05, glow(colors[i % colors.length]), x, y + Sim.height(L, x, z), z), a = Math.random() * 6.3; o.userData = { vx: Math.cos(a) * v * Math.random(), vy: 1.5 + Math.random() * v, vz: Math.sin(a) * v * Math.random() }; scene.add(o); fx.push({ o, t: .7 }); }
  }

  // who: [{x,y,dx,dy,look,color,h,z,moving,working}]   st: snapshot   t: game clock
  // Seat a worker on their scooter: lean into turns, squat when pulling away, dip when braking, foot down when stopped.
  const lp = new T.Vector3(), hv = new T.Vector3(), mi = new T.Matrix4();
  function saddle(e, u, ride, p, dr, dt, now) {
    const inn = u.inn;
    if (!ride) { if (e.on) { e.on = 0; e.moto.g.visible = e.helm.visible = false; if (u.top) u.top.visible = true; e.legs.forEach(l => l.visible = false); inn.rotation.set(0, 0, 0); inn.position.y = 0; u.body.position.set(0, 0, 0); u.hd.rotation.y = 0; u.f1.rotation.set(0, 0, 0); u.f2.rotation.set(0, 0, 0); e.r0 = 1; } e.px = p.x; e.py = p.y; return; }
    if (!e.moto) { const c = COLORS[p.color % 6]; e.moto = moto(c, p.ride || 0); e.helm = helmet(c); e.legs = [0, 1].map(() => cyl(.105, .115, 1, '#5d6f8c', 0, 0, 0, 10)); inn.add(e.moto.g, ...e.legs); u.hd.add(e.helm); e.g.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); }
    if (!e.on) { e.on = 1; e.hop = 1; e.v = 0; e.lean = e.pitch = e.steer = 0; e.stop = 1; e.moto.g.visible = e.helm.visible = true; if (u.top) u.top.visible = false; e.legs.forEach(l => l.visible = true); }
    const D = Math.max(dt, .001), ds = Math.min(.5, Math.hypot(p.x - (e.px ?? p.x), p.y - (e.py ?? p.y))), k = q => 1 - Math.exp(-q * dt); e.px = p.x; e.py = p.y;
    const v0 = e.v; e.v += (Math.min(9, ds / D) - e.v) * k(12); const acc = (e.v - v0) / D, yaw = dr / D, go = Math.min(1, e.v / 5);
    e.lean += (Math.max(-.5, Math.min(.5, -yaw * .075 * (.35 + go))) - e.lean) * k(9); e.steer += (Math.max(-.55, Math.min(.55, yaw * .11)) - e.steer) * k(12); e.pitch += (Math.max(-.2, Math.min(.16, -acc * .008)) - e.pitch) * k(9); e.stop += ((e.v < .5 ? 1 : 0) - e.stop) * k(10); e.hop = Math.max(0, e.hop - dt * 3.6);
    e.moto.w1.rotation.x += ds * 3.8; e.moto.w2.rotation.x += ds * 3.8; e.moto.front.rotation.y = e.steer;
    const hum = Math.sin(now * 46) * .006 * (1 - go) + Math.sin(now * 19) * .014 * go, sit = .4 + Math.sin(e.hop * Math.PI) * .45;
    inn.rotation.set(e.pitch, 0, e.lean + e.stop * .07); inn.position.y = hum;
    u.body.position.set(0, sit + hum * 1.5, -.16); u.body.rotation.set(.1 + go * .13 + e.pitch * .6, 0, -e.lean * .35); u.hd.rotation.set(-.24 - go * .06, e.steer * .5, -e.lean * .5 - e.stop * .05);
    // feet on the pegs; the left one goes to the ground at a stop
    [[u.f1, -1, 0], [u.f2, 1, e.stop]].forEach(([f, d, s], i) => { const x = d * (.27 + s * .16), y = .36 - s * .25, z = .24 - s * .1; f.position.set(x, y, z); f.rotation.set(-.12 * (1 - s), d * .12, 0); const l = e.legs[i], hx = d * .17, hy = .24 + sit, hz = -.12; hv.set(x - hx, y + .24 - hy, z - hz); l.position.set(hx, hy, hz); l.scale.set(1, hv.length(), 1); l.quaternion.setFromUnitVectors(UP, hv.normalize()); });
    // hands stay on the grips through steering and leaning
    u.body.updateMatrix(); mi.copy(u.body.matrix).invert(); const grip = d => { const c = Math.cos(e.steer), s = Math.sin(e.steer), x = d * .38, z = -.27; hv.set(x * c + z * s, 1.12, .62 - x * s + z * c).applyMatrix4(mi); return [hv.x, hv.y, hv.z]; }; reach(u, ...grip(-1), ...grip(1)); u.eyes.visible = u.blink > .1;
    if (Math.random() < dt * (2 + go * 6)) { const b = -.85, sx = .22; burst(p.x + Math.sin(e.r) * b + Math.cos(e.r) * sx, .28, p.y + Math.cos(e.r) * b - Math.sin(e.r) * sx, ['#d6d1c8', '#c4beb4'], 1, .3); }
  }
  function draw(st, who, t, dt, now, rect, marks) {
    stamp++; const k12 = Math.floor(now * 12), fresh = k12 !== tick; tick = k12; if (fresh) ren.shadowMap.needsUpdate = true;
    // Drop resolution in steps when a device cannot keep up.
    slow = slow * .97 + (dt > .03 ? .03 : 0); if (slow > .75 && ratio > .8) { ratio = Math.max(.8, ratio * .8); slow = 0; ren.setPixelRatio(ratio); W = 0; }
    anim.forEach(f => f(now));
    (L.src.movers || []).forEach((m, i) => { const [x, y] = Sim.mover(m, t); put('m' + i, 'raft', x + m.w / 2, -.03 + Math.sin(now * 2 + i) * .02, y + m.h / 2); });
    (L.src.cars || []).forEach((c, i) => { const [x, y] = Sim.car(c, t); put('car' + i, c.train ? 'train' : 'car' + i, x, -.02, y, c.train ? 1 : 1.35, c.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (c.train && Sim.trainNear(c, t) && now * 3 % 1 < .55) [1.75, 4.25, 5.75, 8.25, 9.75, 12.25].forEach((z, k) => [-1.32, 1.32].forEach((d, n) => put('sg' + k + n, 'siren', c.x + d, 1.2, z))); });
    const S = {}; st.s.forEach(q => S[q[0]] = q);
    L.st.forEach(s => {
      const q = S[s.n], x = s.x + s.w / 2, z = s.y + s.h / 2, k = 's' + s.n;
      if (s.k === 'nest' || s.k === 'cow') {                       // the animals live here: heads down while they eat
        const nest = s.k === 'nest', run = q && q[1] === 1, sx = Math.sin(s.ry), cz = Math.cos(s.ry), n = q && q[1] === 2 ? q[3].split(',').length : 0; put(k, (nest ? 'hen' : 'cow') + +(!!run && now * 2.2 % 1 < .6), x - sx * (nest ? .08 : .1), nest ? .68 : .25, z - cz * (nest ? .08 : .1), nest ? 1.15 : .95, s.ry + Math.sin(now * 1.3 + s.n) * .12);
        for (let i = 0; i < n; i++) { const d = i ? .24 : -.24; put(k + 'g' + i, nest ? 've' : 'vm', x + sx * .3 + cz * d, nest ? .66 : .26, z + cz * .3 - sx * d, .85); } return;
      }
      if (s.k === 'bed' && !(q && q[1])) { put(k, 'P6', x, .36, z); return; }
      if (s.k === 'dock') put(k, 'D' + +Sim.dockOpen(+s.a, t, L), x, 0, z, 1, s.ry);
      if (!q) return; const it = q[3] ? q[3].split(',') : [];
      if (Sim.HOLD[s.k]) it.forEach((c, i) => put(k, c, x, s.k === 'tub' ? .6 : .68, z, 1.12, 'mn'.includes(c[0]) ? s.ry + Math.sin(now * 2 + s.n) * .25 : 0));
      if (s.k === 'blow') it.forEach(c => { put(k, c, x, .68, z, 1.02, s.ry + (q[1] === 1 ? Math.sin(now * 14) * .25 : Math.sin(now * 3) * .4)); if (q[1] === 1 && Math.random() < dt * 8) burst(x, 1.1, z, ['#ffffff', '#ffe3ef'], 1, 1.4); });
      if (s.k === 'oven') it.forEach(c => { put(k, c, x + Math.sin(s.ry) * (q[1] === 1 ? .2 : .42), .72, z + Math.cos(s.ry) * (q[1] === 1 ? .2 : .42), q[1] === 1 ? .5 : .95); if (Math.random() < dt * (q[1] === 1 ? 7 : 3)) burst(x + .2, 1.45, z - .2, c === 'zx' ? ['#5a5058', '#7a7078'] : ['#ffffff', '#ffe3c8'], 1, 1); });
      if (s.k === 'pot') { it.slice(0, 3).forEach((c, i, a) => put(k + i, c, x + (a.length > 1 ? Math.sin(i * 2.1) * .14 : 0), (q[1] === 1 ? .88 : .98) + (q[1] === 1 ? Math.sin(now * 9 + i) * .03 : 0), z + (a.length > 1 ? Math.cos(i * 2.1) * .14 : 0), a.length > 1 ? .75 : .95)); if (q[1] && Math.random() < dt * (q[1] === 1 ? 8 : 3)) burst(x, 1.2, z, ['#ffffff', '#dff4fa'], 1, 1); }
      if (s.k === 'rack' || s.k === 'ret') it.slice(0, 6).forEach((c, i) => put(k + i, c, x + (i % 2 ? .2 : -.2) * Math.cos(s.ry), .7 + (i >> 1) * .13, z + (i % 2 ? .2 : -.2) * -Math.sin(s.ry), .95));
      if (s.k === 'washer' || s.k === 'dryer') it.forEach((c, i) => { const r = q[1] === 1 ? now * 7 : 0; const e = put(k + i, c, x + Math.sin(s.ry) * .3 + (i ? .14 : -.14) * Math.cos(s.ry), q[1] === 1 ? .3 : .98, z + Math.cos(s.ry) * .3, .75); if (q[1] === 1) { e.g.visible = false; } else { e.g.visible = true; e.g.position.set(x + (i ? .2 : -.2), .97 + Sim.height(L, x, z), z); } if (r && Math.random() < dt * 4) burst(x, 1, z, s.k === 'washer' ? ['#ffffff', '#bff2ff'] : ['#ffd9a8', '#ffffff'], 1, 1); });
      if (s.k === 'plot') { const c = it[0]; if (q[1] === 1) put(k, 'P1', x, .43, z); if (q[1] === 2) put(k, 'Q' + c, x, .42, z, .6 + q[2] * 1.1, Math.sin(now * 2 + s.n) * .15); if (q[1] === 3) put(k, 'R' + c, x, .42, z, 1 - Math.max(0, q[2] - .6) * .5, Math.sin(now * 2 + s.n) * .3); if (q[1] === 4) put(k, 'P4', x, .43, z); }
      if (s.k === 'bed') { const sway = Math.sin(now * 2 + s.n) * .08; if (q[1] === 1) put(k, 'P2', x, .35, z); if (q[1] === 2) put(k, 'P3', x, .35, z); if (q[1] === 3) put(k, 'A' + it[0], x, .35, z, .55 + q[2] * .8, sway); if (q[1] === 4 && it.length) put(k, 'Y' + it[0][1] + it.length, x, .35, z, 1.15, sway); if (q[1] === 5) put(k, 'P5', x, .35, z, 1.1); }
      if (s.k === 'pond' && it.length) put(k, it[0], x, .42 + Math.abs(Math.sin(now * 5)) * .16, z, 1.15, now * 1.5);
      if (s.k === 'bay') { const o = st.o.find(o => o[4] === +s.a); if (o) { const p = it.find(c => /^!p/.test(c)), e = put(k, 'V' + (p ? p[2] : '-') + o[0], x, .1, z); const a = Math.min(1, (performance.now() - (L.car ||= {})[s.n + ':' + o[0]] || ((L.car[s.n + ':' + o[0]] = performance.now()), 0)) / 420); e.g.position.y = .1 + (1 - a) * (1 - a) * 5; e.g.rotation.z = q[2] > 0 ? Math.sin(now * 40) * .02 : 0; } }
    });
    st.f.forEach(f => f[3][0] === 'm' && f[4] < 0 ? put('f' + f[0], f[3], f[1], .03 + Math.abs(Math.sin(now * 9 + f[0])) * .07, f[2], 1.05, f[5] || 0) : put('f' + f[0], f[3], f[1], f[4] >= 0 ? .75 + Math.sin(Math.min(1, f[4] / 6.5) * Math.PI) * .8 : .03, f[2], 1, f[4] >= 0 ? now * 9 : f[0]));
    (st.i || []).forEach(g => { put('gift' + g[0], 'B0', g[1], .06 + Math.abs(Math.sin(now * 3 + g[0])) * .14, g[2], 1.05, Math.sin(now * 2 + g[0]) * .4); if (Math.random() < dt * 3) burst(g[1], .6, g[2], ['#ffd84d', '#ffffff'], 1, 1); });
    (st.tr || []).forEach(b => put('peel' + b[0], 'peel' + (b[3] ? 1 : 0), b[1], .02, b[2], 1.15, b[0]));
    if (st.c) { const s = L.st[st.c[0]], k = Math.min(1, st.c[1] / .8); put('crow', 'crow', s.x + .5 - (1 - k) * 6, .5 + (1 - k) * 4 + Math.abs(Math.sin(now * 9)) * .06, s.y + .95, 1.35, Math.PI * .9 + Math.sin(now * 5) * .2); }
    for (let i = who.length; i < people.length; i++) if (people[i]) { scene.remove(people[i].g); people[i] = null; }
    who.forEach((p, i) => {
      if (!p) { if (people[i]) { scene.remove(people[i].g); people[i] = null; } return; }
      const key = [p.look, p.color, p.hat || 0, p.ride || 0].join('/'); let e = people[i];
      if (!e || e.key !== key) { if (e) scene.remove(e.g); e = people[i] = { key, g: worker(p.look, p.color, p.hat || 0), r: 0, r0: 1 }; scene.add(e.g); }
      const g = e.g, u = g.userData, tr = Math.atan2(p.dx, p.dy); let d = tr - e.r; d = Math.atan2(Math.sin(d), Math.cos(d));
      const base0 = Sim.height(L, p.x, p.y), ride = Sim.riding(L, p), dr = d * Math.min(1, dt * (ride ? 9 : 16)); e.r += dr; g.position.set(p.x, base0, p.y); g.rotation.set(0, e.r, 0); g.scale.setScalar(p.big ? 1.95 : 1.52); g.visible = true;
      if (p.z > 0) { const k = 1.5 - p.z; g.position.y = L.src.cars ? base0 + Math.sin(k * 6.3) * 1.6 : -k * 5; g.rotation.z = k * 4; g.visible = k < .5; }
      if (p.fly > 0 && !(p.z > 0)) { const k = 1 - p.fly / Sim.STUN; g.position.y += Math.sin(k * Math.PI) * .75; g.rotation.z = Math.sin(k * Math.PI) * .9; g.rotation.y += k * 6.283; }
      saddle(e, u, ride, p, dr, dt, now);
      u.ph += dt * (p.moving ? 15 : 3); u.blink -= dt; if (u.blink < 0) u.blink = 2 + Math.random() * 3;
      if (!ride && (fresh || e.r0)) { e.r0 = 0;
        const w = p.moving ? 1 : 0, s = Math.sin(u.ph), wk = p.working ? Math.sin(now * 24) * .12 : 0;
        u.f1.position.set(-.17, .11 + Math.max(0, s) * .15 * w, s * .22 * w); u.f2.position.set(.17, .11 + Math.max(0, -s) * .15 * w, -s * .22 * w); u.f1.rotation.x = -s * .35 * w; u.f2.rotation.x = s * .35 * w;
        u.body.position.y = w ? Math.abs(s) * .08 : s * .012; u.body.rotation.set(w * .12, 0, w ? s * .06 : Math.sin(now * 2 + i) * .02); u.hd.rotation.x = -.3; u.hd.rotation.z = Math.sin(now * 2.4 + i) * .06 + Math.sin(now * 97 + i) * .008;
        if (p.h || p.working) reach(u, -.27, .5 + wk, .62, .27, .5 - wk, .62); else reach(u, -.54, .36, .14 - s * .25 * w, .54, .36, .14 + s * .25 * w); u.eyes.visible = u.blink > .1;
      }
      if (p.h && !(p.z > 0)) if (ride) { g.updateMatrixWorld(true); e.moto.load.getWorldPosition(lp); put('h' + i, p.h, lp.x, lp.y - Sim.height(L, lp.x, lp.z), lp.z, .92, e.r); } else put('h' + i, p.h, p.x + Math.sin(e.r) * .7, .42 + u.body.position.y * .9, p.y + Math.cos(e.r) * .7, 1.05, e.r);
      if (p.aura && Math.random() < dt * 14) burst(p.x, .15, p.y, p.aura, 1, .9);
      if (base.dark) { if (!lamps[i]) { lamps[i] = new T.PointLight('#ffc877', 11, 5.2, 1.5); scene.add(lamps[i]); } lamps[i].position.set(p.x, 1.9 + base0, p.y + .2); }
    });
    if (base.dark) hemi.intensity = base.h * (Math.sin(now * .9) > .93 ? 4 : 1);
    live.forEach((e, k) => { if (e.at !== stamp) { scene.remove(e.g); live.delete(k); } });
    for (const f of [...fx]) { f.t -= dt; const u = f.o.userData; u.vy -= 7 * dt; f.o.position.x += u.vx * dt; f.o.position.y += u.vy * dt; f.o.position.z += u.vz * dt; f.o.scale.setScalar(Math.max(.01, f.t / .7)); if (f.t <= 0) { scene.remove(f.o); fx.splice(fx.indexOf(f), 1); } }
    (marks || []).forEach((m, n) => {
      put('arr' + n, 'arrow' + m.color, m.x, m.h + Math.abs(Math.sin(now * 4.5)) * .3, m.y, 1.05, Math.sin(now * 2) * .25);
      const P = m.pts; if (P.length > 1) { let len = 0; const seg = P.slice(1).map((q, i) => { const d = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); len += d; return d; }); let c = 0; for (let d = .75 + now * 1.6 % .8; d < len - .15 && c < 9; d += .8, c++) { let i = 0, a = d; while (i < seg.length - 1 && a > seg[i]) a -= seg[i++]; const k = Math.min(1, a / (seg[i] || 1)), dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1]; if (Math.hypot(dx, dy) < 1.6) put('st' + n + '_' + c, 'step' + m.color, P[i][0] + dx * k, .05, P[i][1] + dy * k, 1, Math.atan2(dx, dy)); } }
    });
    fit(rect, who.filter(p => p && p.loc), dt); if (L.src.tilt) cam.rotateZ(Math.sin(t * .8) * .022);
    ren.render(scene, cam);
  }
  // Frame the whole map inside rect (space left by the interface); tall phones follow the player.
  const v3 = new T.Vector3(); let W = 0, H = 0, follow = null, followZ = null;
  function fit(r, me, dt) {
    const ease = 1 - Math.exp(-7 * dt);
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; ren.setSize(w, h, false); }
    const rw = w - r.l - r.r, rh = h - r.t - r.b, zs = L.src.zones, zi = zs ? me.length ? me.map(p => zs.findIndex(q => p.x < q[1] + 1)) : [0] : [], one = zs && zi.every(v => v === zi[0]) ? zs[zi[0]] : [0, L.W], full = one[1] - one[0], mid = (one[0] + one[1]) / 2;
    const zz = me.map(p => p.y), sh = L.src.spanH && zz.length ? Math.min(L.H, Math.max(L.src.spanH, Math.max(...zz) - Math.min(...zz) + 6)) : L.H; let cz = L.H / 2;
    if (sh < L.H) { const lim = (L.H - sh) / 2, inn = me.every(p => p.x < 12); cz = Math.max(cz - lim, Math.min(cz + lim, inn ? 7.6 : (Math.max(...zz) + Math.min(...zz)) / 2)); followZ = followZ === null ? cz : followZ + (cz - followZ) * ease; cz = followZ; } else followZ = null;
    const xs = me.map(p => p.x), wide = xs.length ? Math.max(...xs) - Math.min(...xs) : 0, tall = rw / rh < 1.05 && xs.length; let span = L.src.span && xs.length ? Math.min(full, Math.max(L.src.span, wide + 7)) : full, cx = mid; if (tall) span = Math.min(span, Math.max(7.5, wide + 5, sh * rw / rh * .9));
    if (zs && zone !== null && zone !== one[0] + ',' + one[1]) { follow = null; canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 260); } zone = one[0] + ',' + one[1];
    if (span < full && xs.length) { const lim = (full - span) / 2; cx = Math.max(mid - lim, Math.min(mid + lim, (Math.max(...xs) + Math.min(...xs)) / 2)); follow = follow === null ? cx : follow + (cx - follow) * ease; cx = follow; } else follow = null;
    cam.aspect = w / h; cam.setViewOffset(w, h, -(r.l - r.r) / 2, -(r.t - r.b) / 2, w, h);
    const aim = dd => { cam.position.set(cx, dd * .76, cz + dd * .65); cam.lookAt(cx, 0, cz + .15); cam.updateMatrixWorld(); };
    const top = L.src.up ? 1.15 : 0; let lo = 6, hi = 90; const kx = rw / w, ky = rh / h; cam.clearViewOffset(); cam.updateProjectionMatrix();
    for (let i = 0; i < 14; i++) { const d = (lo + hi) / 2; aim(d); let ok = true; for (const [x, y, z] of [[-1, 0, cz + sh / 2], [1, 0, cz + sh / 2], [-1, 1 + top, cz - sh / 2], [1, 1 + top, cz - sh / 2]]) { v3.set(cx + x * span / 2, y, z).project(cam); if (Math.abs(v3.x) > kx || Math.abs(v3.y) > ky) ok = false; } if (ok) hi = d; else lo = d; }
    if (L.src.city) { const a = Math.round(cx), b = Math.round(cz); sun.position.set(a - 6, 16, b + 7); sun.target.position.set(a, 0, b); }
    scene.fog.near = hi * 1.3; scene.fog.far = hi * 3;
    aim(hi); cam.setViewOffset(w, h, -(r.l - r.r) / 2, -(r.t - r.b) / 2, w, h);
  }
  const project = (x, y, z, h) => { v3.set(x, y + (h ?? Sim.height(L, x, z)), z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };

  // Small pictures of items and characters for the interface.
  let ir, is, ic; const icons = {};
  function icon(code, look) {
    const k = code + '|' + (look ?? ''); if (icons[k]) return icons[k];
    if (!ir) { ir = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); ir.setSize(144, 144); is = new T.Scene(); is.add(new T.HemisphereLight('#ffffff', '#f0c4d4', 2)); const d = new T.DirectionalLight('#fff0d8', 1.7); d.position.set(-2, 4, 3); is.add(d); ic = new T.PerspectiveCamera(24, 1, .1, 20); }
    const o = code === 'who' ? worker(look >> 3 & 7, look & 7, look >> 6) : prop(code); if (code !== 'who') o.rotation.y = -.45; else o.rotation.y = -.25; is.add(o);
    const b = new T.Box3().setFromObject(o), s = b.getBoundingSphere(new T.Sphere()), d = s.radius / Math.sin(.21) * .92; ic.position.set(s.center.x, s.center.y + d * (code === 'who' ? .2 : .55), s.center.z + d * .85); ic.lookAt(s.center); ir.render(is, ic); is.remove(o);
    return icons[k] = ir.domElement.toDataURL();
  }
  return { get world() { return world; }, init, load, draw, project, burst, icon, LOOKS, COLORS: COLORS.map(clay), DOCK, get L() { return L; }, get wall() { return PAL[L.job.id].wall; }, get info() { return ren.info.render; } };
})();
