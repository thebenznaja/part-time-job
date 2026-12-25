// Sample 1: ink cartoon. Flat 2D, heavy wobbling outlines, screen-tone dots, five colours.
window.STYLE_INK = cv => {
  const c = cv.getContext('2d'), W = 1280, H = 800, K = '#15121c', R = '#ff4634', B = '#2b49e0', Y = '#ffd51e', C = '#8fe0ea', N = '#ffffff', P = '#ff9ec4';
  cv.width = W; cv.height = H; let seed = 1; const rn = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5, j = (v, a = 2.4) => v + rn() * a;
  const dot = document.createElement('canvas'); dot.width = dot.height = 12; const dc = dot.getContext('2d'); dc.fillStyle = K; dc.beginPath(); dc.arc(6, 6, 2.6, 0, 7); dc.fill(); const tone = c.createPattern(dot, 'repeat');
  const ink = (w = 6) => { c.strokeStyle = K; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
  const poly = (p, f, w = 6) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](j(q[0]), j(q[1]))); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (w) ink(w); };
  const blob = (p, f, w = 6) => { const q = p.map(a => [j(a[0]), j(a[1])]), n = q.length, m = i => [(q[i % n][0] + q[(i + 1) % n][0]) / 2, (q[i % n][1] + q[(i + 1) % n][1]) / 2]; c.beginPath(); c.moveTo(...m(0)); for (let i = 1; i <= n; i++) c.quadraticCurveTo(...q[i % n], ...m(i)); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (w) ink(w); };
  const oval = (x, y, a, b, f, w = 6, r = 0) => { c.beginPath(); c.ellipse(j(x, 1.5), j(y, 1.5), a, b, r, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (w) ink(w); };
  const line = (p, col, w, out = 5) => { const q = p.map(a => [j(a[0], 1.5), j(a[1], 1.5)]), go = () => { c.beginPath(); c.moveTo(...q[0]); q.length === 3 ? c.quadraticCurveTo(...q[1], ...q[2]) : q.slice(1).forEach(a => c.lineTo(...a)); c.lineCap = c.lineJoin = 'round'; c.stroke(); }; if (out) { c.strokeStyle = K; c.lineWidth = w + out * 2; go(); } c.strokeStyle = col; c.lineWidth = w; go(); };
  const shade = (path, a = .3) => { c.save(); c.globalAlpha = a; c.beginPath(); path(); c.fillStyle = tone; c.fill(); c.restore(); };
  const rect = (x, y, w, h, f, o) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, o);
  const text = (s, x, y, z, f, r = 0, o = 12) => { c.save(); c.translate(x, y); c.rotate(r); c.font = `600 ${z}px Mitr`; c.textAlign = 'center'; c.lineJoin = 'round'; if (o) { c.strokeStyle = K; c.lineWidth = o; c.strokeText(s, 0, 0); } c.fillStyle = f; c.fillText(s, 0, 0); c.restore(); };
  function washer(x, y, col, t, on) {
    const s = on ? Math.sin(t * 40) * 3 : 0; x += s; poly([[x, y - 130], [x + 18, y - 158], [x + 122, y - 158], [x + 110, y - 130]], N); rect(x, y - 130, 110, 130, col); poly([[x + 110, y - 130], [x + 122, y - 158], [x + 122, y - 18], [x + 110, y]], K);
    rect(x + 12, y - 120, 44, 16, N, 4); oval(x + 74, y - 112, 6, 6, Y, 4); oval(x + 95, y - 112, 6, 6, R, 4); oval(x + 55, y - 52, 40, 40, N); oval(x + 55, y - 52, 28, 28, C, 5);
    if (on) { const a = t * 9; c.save(); c.beginPath(); c.arc(x + 55, y - 52, 26, 0, 7); c.clip(); blob([[0, 0], [1.3, .8], [2.4, 0], [3.7, .7]].map(q => [x + 55 + Math.cos(q[0] + a) * 20, y - 52 + Math.sin(q[0] + a) * 20]), R, 4); c.restore(); } line([[x + 38, y - 68], [x + 46, y - 74]], N, 6, 0);
  }
  function shirt(x, y, s, f) { blob([[-30, -26], [-12, -30], [0, -22], [12, -30], [30, -26], [46, -4], [30, 6], [27, 30], [-27, 30], [-30, 6], [-46, -4]].flatMap(q => [[x + q[0] * s, y + q[1] * s], [x + q[0] * s, y + q[1] * s]]), f, 5); }
  // One worker. Big head, noodle limbs, whole-body lean when running.
  function guy(x, y, o, t) {
    const d = o.dir, p = t * 11 + o.ph, run = o.run ? 1 : 0, s = Math.sin(p), bob = run ? Math.abs(Math.cos(p)) * 12 : Math.sin(t * 3 + o.ph) * 3; c.save(); c.globalAlpha = .9; c.beginPath(); c.ellipse(x, y + 4, 48, 13, 0, 0, 7); c.fillStyle = tone; c.fill(); c.restore();
    c.save(); c.translate(x, y); c.scale(d * o.z, o.z); const by = -bob, foot = (k, q) => { const fx = run ? k * 30 + 4 : q * 15, fy = run ? -Math.max(0, k * q) * 22 : 0; line([[q * 9, by - 46], [fx * .4 + 14 * +run, by - 24], [fx, fy - 9]], o.pant, 13); blob([[fx - 13, fy - 15], [fx + 6, fy - 16], [fx + 25, fy - 5], [fx + 22, fy + 5], [fx - 13, fy + 4]], o.shoe, 5); };
    foot(s, -1); foot(-s, 1); c.translate(0, by); c.rotate(run ? .13 : 0);
    line([[-22, -88], [-44, -70 + s * 8], [o.hold ? 6 : -40, o.hold ? -66 : -46]], o.skin, 12);
    blob([[-26, -104], [24, -104], [30, -72], [31, -38], [0, -32], [-31, -38], [-30, -72]], o.shirt); poly([[-13, -92], [22, -92], [27, -44], [-15, -42]], o.apron, 5); rect(0, -66, 16, 12, N, 3);
    const hx = 4, hy = -146; if (o.hair === 'bun') { oval(hx - 28, hy - 48, 24, 22, o.hc); blob([[hx - 58, hy - 20], [hx - 30, hy - 58], [hx + 24, hy - 56], [hx + 52, hy - 10], [hx + 20, hy + 20], [hx - 40, hy + 40], [hx - 62, hy + 16]], o.hc); }
    if (o.hair === 'curl') [[-48, 2], [-44, -28], [-20, -48], [12, -50], [38, -34]].forEach(q => { oval(hx + q[0], hy + q[1], 21, 18, o.hc); line([[hx + q[0] - 9, hy + q[1] - 4], [hx + q[0] + 9, hy + q[1] - 4]], P, 9, 3); });
    oval(hx - 40, hy + 8, 12, 14, o.skin); blob([[hx - 40, hy - 34], [hx + 8, hy - 48], [hx + 50, hy - 26], [hx + 52, hy + 16], [hx + 18, hy + 42], [hx - 28, hy + 36], [hx - 46, hy + 2]], o.skin);
    if (o.hair === 'bun') { blob([[hx - 46, hy - 6], [hx - 40, hy - 46], [hx + 10, hy - 56], [hx + 48, hy - 34], [hx + 40, hy - 18], [hx + 4, hy - 26], [hx - 22, hy - 14]], o.hc); }
    if (o.hair === 'cap') { blob([[hx - 48, hy + 10], [hx - 46, hy - 10], [hx - 30, hy - 14], [hx - 34, hy + 16]], o.hc, 5); blob([[hx - 50, hy - 10], [hx - 44, hy - 52], [hx + 14, hy - 64], [hx + 50, hy - 30], [hx + 48, hy - 16], [hx, hy - 20]], R); line([[hx - 46, hy - 14], [hx - 62, hy - 12], [hx - 82, hy - 2]], R, 14); oval(hx + 6, hy - 42, 10, 9, N, 4); }
    if (o.hair === 'phones') { poly([[hx - 46, hy + 2], [hx - 52, hy - 34], [hx - 34, hy - 38], [hx - 34, hy - 66], [hx - 8, hy - 48], [hx + 8, hy - 76], [hx + 24, hy - 48], [hx + 52, hy - 60], [hx + 50, hy - 16], [hx + 28, hy - 26], [hx + 14, hy - 12], [hx - 4, hy - 26], [hx - 22, hy - 8]], o.hc); line([[hx - 40, hy], [hx - 48, hy - 74], [hx + 16, hy - 66]], Y, 8, 5); oval(hx - 40, hy + 8, 16, 21, Y); oval(hx - 40, hy + 8, 7, 11, K, 0); }
    if (o.hair === 'curl') blob([[hx - 42, hy - 8], [hx - 36, hy - 42], [hx + 14, hy - 48], [hx + 48, hy - 26], [hx + 14, hy - 28], [hx - 18, hy - 22]], o.hc, 5);
    const bl = (t * .7 + o.ph) % 3 < .12, e = (q, r) => bl ? line([[q - 7, hy + 2], [q + 7, hy + 2]], K, 5, 0) : (oval(q, hy, 10, 13, N, 4), oval(q + 3, hy + 2, 5, 7, K, 0)); e(hx + 8); e(hx + 36); if (o.glass) { oval(hx + 6, hy + 1, 17, 17, null, 5); oval(hx + 40, hy + 1, 15, 17, null, 5); }
    line([[hx - 4, hy - 20 + o.mad * 2], [hx + 14, hy - 20 + o.mad * 8]], K, 6, 0); line([[hx + 30, hy - 20 + o.mad * 8], [hx + 46, hy - 20]], K, 6, 0); oval(hx + 25, hy + 11, 6, 5, o.skin, 4);
    c.save(); c.beginPath(); if (o.mad) c.ellipse(hx + 22, hy + 27, 14, 9, 0, 0, 7); else c.arc(hx + 20, hy + 19, 15, .1, 2.9); c.closePath(); c.fillStyle = '#7d1424'; c.fill(); ink(5); c.restore(); oval(hx - 12, hy + 18, 8, 5, P, 0);
    if (o.hold) { o.hold(34, -80); } line([[22, -92], [48, -74 - s * 6], [o.hold ? 38 : 46, o.hold ? -62 : -50 + s * 10]], o.skin, 12);
    c.restore(); if (run) { for (let i = 0; i < 3; i++) line([[x - d * (62 + i * 6), y - 120 + i * 44], [x - d * (104 + i * 12), y - 120 + i * 44]], K, 5, 0); oval(x - d * 70, y - 6, 12 + 4 * s, 9, N, 4); oval(x - d * 92, y - 14, 7, 6, N, 4); }
    if (o.sweat) [[-34, -176], [-50, -156]].forEach((q, i) => blob([[x + q[0] * d, y + q[1] - 14], [x + q[0] * d + 9, y + q[1] + 5], [x + q[0] * d, y + q[1] + 10], [x + q[0] * d - 9, y + q[1] + 5]], C, 4));
  }
  const stack = (x, y, a) => a.forEach((f, i) => { blob([[x - 32, y - i * 17], [x, y - i * 17 - 5], [x + 32, y - i * 17], [x + 34, y - i * 17 + 15], [x, y - i * 17 + 17], [x - 34, y - i * 17 + 15]], f, 5); });
  const counter = (x, y, w, f) => { rect(x, y - 78, w, 40, N); rect(x, y - 38, w, 62, f); shade(() => c.rect(x + w * .55, y - 36, w * .45 - 3, 58), .5); };
  return T => {
    const t = T / 1000; seed = 1 + Math.floor(t * 7) % 4 * 991; c.clearRect(0, 0, W, H);
    // floor and wall
    c.fillStyle = N; c.fillRect(0, 0, W, H); for (let y = 0; y < 7; y++) for (let x = -1; x < 14; x++) if ((x + y) % 2) { c.fillStyle = '#c9f1f5'; c.beginPath(); const a = 262 + y * 78, k = (q, r) => q * 98 - (r - 262) * .12; c.moveTo(k(x, a), a); c.lineTo(k(x + 1, a), a); c.lineTo(k(x + 1, a + 78), a + 78); c.lineTo(k(x, a + 78), a + 78); c.fill(); }
    c.fillStyle = Y; c.fillRect(0, 0, W, 250); shade(() => c.rect(0, 170, W, 80), .16); rect(-10, 238, W + 20, 24, R);
    // window onto the street
    rect(730, 60, 330, 138, B); c.fillStyle = N; [[760, 110, 60], [840, 90, 50], [910, 130, 80], [1000, 100, 40]].forEach(q => { c.fillRect(q[0], q[1], q[2], 198 - q[1]); }); shade(() => c.rect(733, 63, 324, 132), .3); rect(730, 60, 330, 138, null, 8); line([[895, 62], [895, 196]], N, 6, 4);
    poly([[322, 66], [696, 52], [702, 150], [326, 160]], R, 8); text('ซัก อบ พับ ด่วน', 512, 126, 50, N, -.035, 12);
    line([[738, 74], [895, 100], [1052, 74]], K, 5, 0); [[800, 112, P], [890, 124, N], [980, 112, C]].forEach((q, i) => { c.save(); c.translate(q[0], 84); c.rotate(Math.sin(t * 2 + i) * .1); shirt(0, 34, .85, q[2]); c.restore(); });
    [[60, N, 1], [196, C, 0], [332, N, 1]].forEach(q => washer(q[0], 372, q[1], t, q[2])); [[850, R, 0], [986, R, 1]].forEach(q => washer(q[0], 372, q[1], t, q[2])); counter(500, 348, 300, B); stack(570, 262, [C, P, N]); stack(690, 262, [Y, N]);
    // soap puddle
    blob([[380, 610], [470, 560], [620, 566], [760, 590], [800, 640], [700, 690], [540, 700], [410, 672]], C); [[450, 640, 20], [520, 600, 13], [690, 630, 24], [610, 668, 15], [740, 612, 11]].forEach((q, i) => { oval(q[0], q[1] + Math.sin(t * 2 + i) * 4, q[2], q[2], N, 5); });
    text('ฟู่!', 212, 206 + Math.sin(t * 20) * 2, 52, Y, -.18, 14);
    const u = (t * .16) % 2, rx = u < 1 ? 340 + u * 430 : 770 - (u - 1) * 430, dir = u < 1 ? 1 : -1;
    const A = [[1010, 560, { dir: -1, ph: 1, z: 1, hair: 'curl', hc: '#8b5cf0', skin: '#f3b98c', shirt: P, apron: B, pant: K, shoe: R, mad: 1, hold: (x, y) => { poly([[x + 12, y - 8], [x + 62, y - 34], [x + 66, y + 22]], Y, 5); rect(x - 4, y - 14, 18, 18, R, 5); } }], [250, 560, { dir: 1, ph: 0, z: 1, hair: 'bun', hc: '#33203a', skin: '#ffd2a8', shirt: N, apron: R, pant: B, shoe: Y, mad: 0, glass: 1, hold: (x, y) => stack(x, y + 4, [N, P, C, Y]) }], [rx, 640, { dir, ph: 2, z: 1.04, run: 1, hair: 'cap', hc: K, skin: '#d98d5a', shirt: Y, apron: N, pant: B, shoe: R, mad: 1, sweat: 1, hold: (x, y) => { blob([[x - 34, y - 22], [x + 34, y - 22], [x + 26, y + 26], [x - 26, y + 26]], Y); [[-16, -34, R], [10, -40, C], [24, -28, P]].forEach(q => blob([[x + q[0] - 18, y + q[1]], [x + q[0], y + q[1] - 16], [x + q[0] + 18, y + q[1]], [x + q[0], y + q[1] + 16]], q[2], 5)); } }], [950, 752, { dir: -1, ph: 4, z: 1, hair: 'phones', hc: '#ff5fa0', skin: '#ffdcb8', shirt: B, apron: Y, pant: K, shoe: N, mad: 0 }]];
    A.sort((a, b) => a[1] - b[1]).forEach(a => guy(...a, t));
    counter(60, 762, 250, R); stack(130, 676, [P, P]); rect(210, 640, 70, 42, Y); counter(1040, 740, 260, R); poly([[1020, 610], [1290, 610], [1290, 662], [1020, 662]], N); for (let i = 0; i < 5; i++) if (i % 2 === 0) rect(1020 + i * 54, 610, 54, 52, B); text('ส่งผ้า', 1160, 734, 34, N, 0, 9);
    // interface in the same hand
    [[24, R, [N, P], .7], [178, Y, [C], .35]].forEach((q, i) => { const w = 60 + q[2].length * 42; c.save(); c.translate(q[0], 14 + i * 0); poly([[0, 0], [w, 4], [w - 4, 88], [4, 92]], N, 6); q[2].forEach((f, n) => shirt(48 + n * 52, 38, .55, f)); rect(12, 68, w - 26, 12, N, 4); c.fillStyle = i ? R : '#18a558'; c.fillRect(14, 70, (w - 30) * q[3], 8); c.restore(); });
    poly([[1076, 16], [1262, 10], [1258, 92], [1080, 88]], K, 4); text('1:47', 1168, 68, 52, Y, -.03, 0);
  };
};
