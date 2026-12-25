// The quest helper: looks at the shared snapshot and tells one player the single best next step.
// Pure logic (no DOM). test/guide.test.js lets a bot obey it to prove every map can be finished.
const Guide = (() => {
  const S0 = typeof Sim !== 'undefined' ? Sim : require('./sim.js');
  const CL = { a: 'เสื้อขาว', b: 'ถุงเท้าชมพู', c: 'ผ้าขนหนูฟ้า' }, FL = { a: 'ทิวลิปแดง', b: 'ทานตะวัน', c: 'ลาเวนเดอร์' }, GD = { a: 'โคมไฟ', b: 'หุ่นยนต์', c: 'หนังสือ', d: 'แก้ว' }, PT = { r: 'สีแดง', y: 'สีเหลือง', b: 'สีน้ำเงิน', o: 'สีส้ม', v: 'สีม่วง', g: 'สีเขียว' }, TR = { 1: 'แดง', 2: 'ฟ้า', 3: 'เขียว' };
  const PN = { a: 'น้องหมา', b: 'น้องแมว', c: 'น้องต่าย' };
  const PZ = { a: 'ไส้กรอก', b: 'เห็ด', c: 'สับปะรด' }, TEA = { a: 'ชาไทย', b: 'ชาเขียว', c: 'ชาเผือก' }, ND = { a: 'เส้นเล็ก', b: 'บะหมี่', c: 'บะหมี่หยก' }, NT = { 1: 'ลูกชิ้น', 2: 'หมูแดง', 3: 'ไข่ต้ม' };
  const VG = { a: 'มะเขือเทศ', b: 'แครอท', c: 'ข้าวโพด', e: 'ไข่', f: 'ปลา', m: 'นม' };
  const MIX = { o: 'ry', v: 'rb', g: 'yb' };
  const STEPS = { wash: ['หยิบผ้า', 'ซัก', 'อบ', 'พับ', 'ส่ง'], ware: ['ใส่กล่อง', 'ปิดเทป', 'ตีตรา', 'ขึ้นรถ'], bloom: ['ปลูก', 'รดน้ำ', 'เก็บ', 'ห่อ', 'ส่ง'], pet: ['รับน้อง', 'อาบ', 'เป่า', 'ตัดขน', 'ผูกโบว์', 'ส่ง'], pizza: ['นวดแป้ง', 'ใส่หน้า', 'อบ', 'ส่ง'], boba: ['ต้มไข่มุก', 'กดชา', 'ใส่ท็อปปิ้ง', 'ซีลฝา', 'ส่ง'], noodle: ['ลวกเส้น', 'ใส่เครื่อง', 'ตักซุป', 'เสิร์ฟ', 'ล้างชาม'], farm: ['พรวนดิน', 'ปลูก', 'รดน้ำ', 'เก็บใส่ลัง', 'ล้าง', 'ส่งครัว'], fix: ['หาของ', 'แปรรูป', 'ใส่รถ', 'ขันน็อต'] };
  const without = (a, b) => { a = [...a]; for (const c of b) { const i = a.indexOf(c); if (i < 0) return null; a.splice(i, 1); } return a.join(''); };   // a minus b, or null if b is not inside a

  function field(L, x, y) {
    const n = L.W * L.H, D = new Float32Array(n).fill(Infinity), P = new Int32Array(n).fill(-1), ok = i => { const k = L.tiles[i].k; return k !== 'solid' && k !== 'void'; }, pad = L.pads.map(q => Math.floor(q[1]) * L.W + Math.floor(q[0]));
    let s = Math.max(0, Math.min(L.H - 1, Math.floor(y))) * L.W + Math.max(0, Math.min(L.W - 1, Math.floor(x))); D[s] = 0; const Q = [s];
    for (let h = 0; h < Q.length; h++) { const i = Q[h], a = i % L.W, b = i / L.W | 0; const go = (j, w) => { if (ok(j) && (w || S0.conn(L, i, j)) && D[j] === Infinity) { D[j] = D[i] + 1; P[j] = i; Q.push(j); } }; if (a) go(i - 1); if (a < L.W - 1) go(i + 1); if (b) go(i - L.W); if (b < L.H - 1) go(i + L.W); const k = pad.indexOf(i); if (k >= 0) go(pad[L.to[k]], 1); }
    return { D, P };
  }
  function spot(L, F, s) {                                       // best tile to stand on for a station
    let b = -1, bd = Infinity; for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, c = y + j; if (a < 0 || c < 0 || a >= L.W || c >= L.H) continue; const n = c * L.W + a; if (F.D[n] < bd && S0.conn(L, n, y * L.W + x)) { bd = F.D[n]; b = n; } } return [b, bd];
  }

  function next(L, st, p, h, t, slot = 0) {
    const job = L.job.id, F = field(L, p.x, p.y), Q = L.st.map(s => ({ s, ph: 0, p: 0, i: [] })); st.s.forEach(q => { Q[q[0]] = { s: L.st[q[0]], ph: q[1], p: q[2], i: q[3] ? q[3].split(',') : [] }; });
    const far = q => { const d = spot(L, F, q.s)[1]; return d === Infinity ? 60 + Math.hypot(q.s.x - p.x, q.s.y - p.y) : d; };
    const near = f => Q.filter(f).map(q => [far(q), q]).sort((a, b) => a[0] - b[0])[0]?.[1], src = c => near(q => q.s.k === 'src' && q.s.a === c), kind = (k, f) => near(q => q.s.k === k && (!f || f(q)));
    const surf = q => S0.HOLD[q.s.k], hurry = o => o[2] - (o[5] ? 40 : 0), orders = [...st.o].sort((a, b) => hurry(a) - hurry(b)); if (orders.length > 1 && slot) orders.push(...orders.splice(0, slot % orders.length));
    const go = (q, txt, step, ic, act = 'g', o) => q && { s: q.s.n, x: q.s.x + q.s.w / 2, y: q.s.y + q.s.h / 2, txt, step, ic, act, o: o ? o[0] : 0 };
    const pick = (f, txt, step, o) => {                          // something lying on a table or the floor
      const q = near(q => q.s.k === 'table' && q.i[0] && f(q.i[0])), fl = st.f.filter(a => a[4] < 0 && f(a[3])).map(a => { const i = Math.floor(a[2]) * L.W + Math.floor(a[1]); return [F.D[i] === Infinity ? 60 : F.D[i], a]; }).sort((a, b) => a[0] - b[0])[0];
      if (fl && (!q || fl[0] < far(q))) return { s: -1, x: fl[1][1], y: fl[1][2], txt, step, ic: fl[1][3], act: 'g', o: o ? o[0] : 0 }; return go(q, txt, step, q && q.i[0], 'g', o);
    };
    const park = (txt = 'วางพักบนโต๊ะว่าง', step) => { const q = kind('table', q => !q.i.length); return q && far(q) < 60 ? go(q, txt, step, h) : { s: -1, x: p.x, y: p.y, txt: 'วางลงพื้นก่อน', step, ic: h, act: 'g', drop: 1, o: 0 }; };
    const trash = (txt = 'ทิ้งลงถังขยะ') => go(kind('bin'), txt, 0, h), wait = (txt, step, q, ic) => ({ s: q ? q.s.n : -1, x: q ? q.s.x + q.s.w / 2 : p.x, y: q ? q.s.y + q.s.h / 2 : p.y, txt, step, ic, act: '', o: orders[0] ? orders[0][0] : 0 });
    // where an order goes: any counter in a shop, one address in the city
    const at = o => S0.PLACES[o[4]] && L.src.city ? S0.PLACES[o[4]].name : '', give = (o, txt, step) => go(kind('out', q => !q.s.a || +q.s.a === o[4]), at(o) ? 'ขี่ไปส่งที่' + at(o) : txt, step, h, 'g', o);
    const all = [...Q.flatMap(q => q.i), ...st.f.map(f => f[3]), ...st.h].filter(Boolean), busy = kind('work', q => q.i.length && S0.process(L.job, q.s, q.i[0]));

    if (job === 'wash') {
      const needs = orders.map(o => [o, o[1].slice(1)]);
      if (h) {
        if (h[0] === 'F') {
          const mine = h.slice(1), full = needs.find(n => n[1] === mine); if (full) return give(full[0], 'ส่งผ้าให้ลูกค้า', 4);
          for (const [o, n] of needs) { const rest = without(n, mine); if (rest === null) continue; const q = near(q => surf(q) && q.i[0]?.[0] === 'F' && without(rest, q.i[0].slice(1)) !== null); if (q) return go(q, 'วางรวมกับผ้าที่พับแล้ว', 3, q.i[0], 'g', o); }
          return park('วางผ้าพับพักไว้บนโต๊ะ', 3);
        }
        if (h === 'lx') return trash('ผ้าเสียแล้ว ทิ้งลงถัง');
        if (h[2] === '2') return go(kind('work', q => !q.i.length), 'วางผ้าบนโต๊ะพับ', 3, h) || park();
        if (h[2] === '1') return go(kind('dryer', q => !q.ph && q.i.length < 2), 'เอาผ้าเปียกใส่เครื่องอบ', 2, h) || park('เครื่องอบเต็ม วางพักก่อน', 2);
        return go(kind('washer', q => !q.ph && q.i.length < 2 && (!q.i.length || q.i[0][1] === h[1])), 'ใส่' + CL[h[1]] + 'ในเครื่องซัก', 1, h) || park('เครื่องซักเต็ม วางพักก่อน', 1);
      }
      if (busy) return go(busy, 'กดทำงานค้างไว้เพื่อพับผ้า', 3, busy.i[0], 'w');
      const folded = kind('work', q => q.i[0]?.[0] === 'F'); if (folded) return go(folded, 'หยิบผ้าที่พับเสร็จ', 3, folded.i[0]);
      const F1 = [...Q.filter(surf).flatMap(q => q.i), ...st.f.map(f => f[3])].filter(c => c[0] === 'F').map(c => c.slice(1));
      for (const [o, n] of needs) { const r = pick(c => c[0] === 'F' && (c.slice(1) === n || without(n, c.slice(1)) !== null && F1.some((e, i) => i !== F1.indexOf(c.slice(1)) && without(without(n, c.slice(1)), e) !== null)), 'หยิบผ้าพับที่พักไว้', 4, o); if (r) return r; }
      let q = kind('dryer', q => q.ph === 2 && q.i.length); if (q) return go(q, q.i[0] === 'lx' ? 'เอาผ้าไหม้ออกจากเครื่อง' : 'รีบหยิบผ้าแห้งก่อนไหม้', 2, q.i[0]);
      q = kind('washer', q => q.ph === 2 && q.i.length); if (q && (q.i[0] === 'lx' || kind('dryer', d => !d.ph && d.i.length < 2))) return go(q, 'หยิบผ้าที่ซักเสร็จ', 1, q.i[0]);
      q = kind('dryer', q => !q.ph && q.i.length); if (q) return go(q, 'กดทำงานเพื่อเปิดเครื่องอบ', 2, q.i[0], 'w');
      q = kind('washer', q => !q.ph && q.i.length); if (q) return go(q, 'กดทำงานเพื่อเปิดเครื่องซัก', 1, q.i[0], 'w');
      q = pick(c => c[0] === 'l' && (c[2] !== '1' || kind('dryer', d => !d.ph)) && (c[2] !== '0' || kind('washer', d => !d.ph)), 'หยิบผ้าที่วางพักไว้', 1); if (q) return q;
      const have = all.filter(c => c[0] === 'l' && c !== 'lx' || c[0] === 'F').flatMap(c => c[0] === 'l' ? [c[1]] : [...c.slice(1)]);
      for (const [o, n] of needs) for (const c of n) { const i = have.indexOf(c); if (i >= 0) have.splice(i, 1); else if (kind('washer', w => !w.ph)) return go(src('l' + c + '0'), 'หยิบ' + CL[c] + 'จากตะกร้า', 0, 'l' + c + '0', 'g', o); }
      return wait(orders.length ? 'รอเครื่องทำงานให้เสร็จ' : 'รอลูกค้าคนต่อไป', 2, near(q => q.ph === 1), null);
    }
    if (job === 'ware') {
      const needs = orders.map(o => [o, o[1].slice(1, -1), o[1].slice(-1)]), zs = all.filter(c => c[0] === 'Z'), open = needs.filter(n => { const i = zs.indexOf(n[0][1]); if (i >= 0) { zs.splice(i, 1); return false; } return true; });
      const dest = c => open.find(n => n[1] === c.slice(1));
      if (h) {
        if (h[0] === 'Z') { const o = needs.find(n => n[0][1] === h); if (!o) return trash('ไม่มีใครสั่งกล่องนี้แล้ว ทิ้งได้'); const up = S0.dockOpen(+o[2], t, L); return { ...go(kind('dock', q => q.s.a === o[2]), L.src.homes ? 'ขี่ไปส่งที่' + S0.PLACES[o[2]].name : up ? 'ส่งขึ้นรถสี' + TR[o[2]] : 'รอประตูรถสี' + TR[o[2]] + 'เปิด', 3, h, 'g', o[0]), hold: !up }; }
        if (h[0] === 'J') { const o = dest(h); if (!o) return trash('ไม่มีใครสั่งกล่องนี้แล้ว ทิ้งได้'); return go(kind('stamp', q => q.s.a === o[2] && !q.i.length), 'วางกล่องที่แท่นตราสี' + TR[o[2]], 2, h, 'g', o[0]) || park(); }
        if (h[0] === 'K') { const c = h.slice(1), o = open.find(n => without(n[1], c) !== null); if (!o) return needs.length ? trash('ของในกล่องไม่ตรงใบสั่ง ทิ้งได้') : park('วางกล่องพักไว้', 0); const r = without(o[1], c); return r ? go(src('g' + r[0]), 'ใส่' + GD[r[0]] + 'ลงกล่อง', 0, 'g' + r[0], 'g', o[0]) : go(kind('work', q => !q.i.length), 'วางกล่องที่เครื่องปิดเทป', 1, h, 'g', o[0]) || park(); }
        return trash('หยิบกล่องก่อน แล้วค่อยใส่ของ');
      }
      let q = kind('stamp', q => q.i[0]?.[0] === 'J'); if (q) { const o = open.find(n => n[1] === q.i[0].slice(1) && n[2] === q.s.a); return o ? go(q, 'กดทำงานเพื่อตีตราสี' + TR[o[2]], 2, q.i[0], 'w', o[0]) : go(q, 'หยิบกล่องไปแท่นตราที่ถูกสี', 2, q.i[0]); }
      if (busy) return go(busy, 'กดทำงานค้างไว้เพื่อปิดเทป', 1, busy.i[0], 'w');
      q = near(q => (q.s.k === 'stamp' || q.s.k === 'work') && q.i.length); if (q) return go(q, 'หยิบกล่องที่เสร็จแล้ว', q.s.k === 'work' ? 1 : 2, q.i[0]);
      q = pick(c => c[0] === 'Z' && needs.some(n => n[0][1] === c) || c[0] === 'J' && dest(c) || c[0] === 'K' && open.some(n => without(n[1], c.slice(1)) !== null), 'หยิบกล่องที่วางพักไว้', 0); if (q) return q;
      const boxes = all.filter(c => c[0] === 'K' || c[0] === 'J').length; if (open.length > boxes) return go(src('K'), 'หยิบกล่องเปล่า', 0, 'K', 'g', open[boxes][0]);
      return wait(orders.length ? 'ช่วยเพื่อนดูแลกล่องที่เหลือ' : 'รอใบสั่งงานใหม่', 0);
    }
    if (job === 'bloom') {
      if (st.c && st.c[1] > .5 && !(h && h[0] === 'w')) { const q = Q[st.c[0]]; return go(q, 'นกมาแล้ว วิ่งเข้าไปไล่', 2, 'crow', ''); }
      const needs = orders.map(o => [o, o[1].slice(1)]), plot = f => kind('plot', f), can = c => c[0] === 'c' && /\d/.test(c), dry = plot(q => q.ph === 1), ripe = c => plot(q => q.ph === 3 && q.i[0] === c);
      const loose = [...Q.filter(q => q.s.k === 'table').flatMap(q => q.i), ...st.f.map(f => f[3])].filter(c => c[0] === 'f').map(c => c.slice(1));
      if (h) {
        if (h[0] === 'w') { const o = needs.find(n => n[1] === h.slice(1)); return o ? give(o[0], 'ส่งช่อดอกไม้', 4) : trash('ไม่มีใครสั่งช่อนี้แล้ว ทิ้งได้'); }
        if (h === 'xx') return trash('ทิ้งดอกที่เหี่ยว');
        if (h[0] === 's') return go(plot(q => !q.ph), 'ปลูก' + FL[h[1]] + 'ลงแปลง', 0, h) || go(src(h), 'แปลงเต็ม เก็บเมล็ดคืน', 0, h);
        if (can(h)) { if (!dry) return park('วางบัวรดน้ำพักไว้', 1); return h === 'c0' ? go(kind('tap'), 'เติมน้ำที่ก๊อก', 1, 'c3') : go(dry, 'กดทำงานค้างไว้เพื่อรดน้ำ', 1, h, 'w'); }
        const mine = h.slice(1), full = needs.find(n => n[1] === mine); if (full) return go(kind('work', q => !q.i.length), 'วางดอกไม้ที่โต๊ะริบบิ้น', 3, h, 'g', full[0]) || park();
        for (const [o, n] of needs) { const r = without(n, mine); if (r === null) continue; for (const c of r) { const q = ripe(c); if (q) return go(q, 'เก็บ' + FL[c] + 'เพิ่มเข้าช่อ', 2, 'f' + c, 'g', o); } const q = kind('table', q => q.i[0]?.[0] === 'f' && without(r, q.i[0].slice(1)) !== null); if (q) return go(q, 'รวมกับดอกไม้บนโต๊ะ', 2, q.i[0], 'g', o); }
        return needs.length && !needs.some(n => without(n[1], mine) !== null) ? trash('ไม่มีใครสั่งดอกนี้แล้ว ทิ้งได้') : park('วางดอกไม้พักไว้', 2);
      }
      if (busy) return go(busy, 'กดทำงานค้างไว้เพื่อห่อช่อ', 3, busy.i[0], 'w');
      let q = kind('work', q => q.i[0]?.[0] === 'w'); if (q) return go(q, 'หยิบช่อที่ห่อเสร็จ', 3, q.i[0]);
      q = pick(c => c[0] === 'w' && needs.some(n => n[1] === c.slice(1)), 'หยิบช่อที่วางพักไว้', 4); if (q) return q;
      for (const [o, n] of needs) {                              // start picking once everything for one bunch is ready
        const lie = loose.filter(c => without(n, c) !== null)[0], rest = lie ? without(n, lie) : n;
        if ([...rest].every((c, i) => Q.filter(q => q.ph === 3 && q.i[0] === c).length > [...rest].slice(0, i).filter(a => a === c).length)) { if (lie) { const r = pick(c => c === 'f' + lie, 'หยิบดอกไม้ที่พักไว้', 2, o); if (r) return r; } else return go(ripe(rest[0]), 'เก็บ' + FL[rest[0]], 2, 'f' + rest[0], 'g', o); }
      }
      for (const [o, n] of needs) { const c = [...n].find(c => plot(q => q.ph === 3 && q.p > .55 && q.i[0] === c)); if (c && kind('table', q => !q.i.length && far(q) < 60)) return go(ripe(c), 'รีบเก็บ' + FL[c] + 'ก่อนเหี่ยว', 2, 'f' + c, 'g', o); }
      const grown = [...Q.filter(q => q.s.k === 'plot' && q.ph > 0 && q.ph < 4).map(q => q.i[0]), ...all.filter(c => /^[fs]/.test(c)).flatMap(c => [...c.slice(1)])], free = plot(q => !q.ph); let miss = null;
      for (const [o, n] of needs) for (const c of n) { const i = grown.indexOf(c); if (i >= 0) grown.splice(i, 1); else miss ||= [o, c]; }
      const dryN = Q.filter(q => q.s.k === 'plot' && q.ph === 1).length;
      if (miss && free && dryN < 2) return go(src('s' + miss[1]), 'หยิบเมล็ด' + FL[miss[1]], 0, 's' + miss[1], 'g', miss[0]);
      if (dry) { q = pick(c => can(c), 'หยิบบัวรดน้ำ', 1); if (q) return q; }
      if (miss) { q = plot(q => q.ph === 4); if (q && !free) return go(q, 'ถอนต้นที่เหี่ยวออก', 0, 'xx'); if (free) return go(src('s' + miss[1]), 'หยิบเมล็ด' + FL[miss[1]], 0, 's' + miss[1], 'g', miss[0]); }
      return wait(orders.length ? 'รอดอกไม้บาน' : 'รอลูกค้าคนต่อไป', 2, plot(q => q.ph === 2));
    }
    if (job === 'pet') {
      const want = c => orders.find(o => o[1][1] === c[1]), bow = c => orders.find(o => o[1][1] === c[1] && o[1][2] !== '0'), name = c => PN[c[1]], tub = kind('tub', q => !q.i.length), air = kind('blow', q => !q.ph && !q.i.length), cut = kind('work', q => !q.i.length);
      if (h) {
        if (h[0] === 'n') { const o = orders.find(o => o[1] === h); if (o) return give(o, 'ส่ง' + name(h) + 'คืนเจ้าของ', 5); return want(h) ? go(kind('bin'), 'โบว์ไม่ตรงใบสั่ง ถอดออกที่ถัง', 4, h) : park('วางน้องพักบนโต๊ะ', 5); }
        if (h[0] === 'r') { const o = orders.find(o => o[1][2] === h[1] && kind('table', q => q.i[0] === 'm' + o[1][1] + '3')); return o ? go(kind('table', q => q.i[0] === 'm' + o[1][1] + '3'), 'ผูกโบว์ให้' + PN[o[1][1]], 4, h, 'g', o) : go(src(h), 'เก็บโบว์คืนที่เดิม', 4, h); }
        const o = want(h); if (!o) return h[2] === '0' ? go(src(h), 'ส่ง' + name(h) + 'กลับตะกร้า', 0, h) : park('วางน้องพักบนโต๊ะ', +h[2]);
        if (h[2] === '0') return go(tub, 'วาง' + name(h) + 'ในอ่างอาบน้ำ', 1, h, 'g', o) || park('อ่างเต็ม วางบนโต๊ะก่อน', 1);
        if (h[2] === '1') return go(air, 'พา' + name(h) + 'เข้าตู้เป่าขน', 2, h, 'g', o) || park('ตู้เป่าเต็ม วางบนโต๊ะก่อน', 2);
        if (h[2] === '2') return go(cut, 'วาง' + name(h) + 'บนโต๊ะตัดขน', 3, h, 'g', o) || park('โต๊ะตัดขนเต็ม วางพักก่อน', 3);
        return o[1][2] === '0' ? give(o, 'ส่ง' + name(h) + 'คืนเจ้าของ', 5) : go(src('r' + o[1][2]), 'ผูกโบว์สี' + TR[o[1][2]] + 'ให้' + name(h), 4, 'r' + o[1][2], 'g', o);
      }
      const rub = near(q => (q.s.k === 'tub' || q.s.k === 'work') && S0.process(L.job, q.s, q.i[0])); if (rub) return go(rub, rub.s.k === 'tub' ? 'กดทำงานค้างไว้เพื่อฟอกตัว' : 'กดทำงานค้างไว้เพื่อตัดขน', rub.s.k === 'tub' ? 1 : 3, rub.i[0], 'w', want(rub.i[0]));
      let q = kind('blow', q => q.ph === 2 && (cut || q.p > .4)); if (q) return go(q, 'อุ้ม' + name(q.i[0]) + 'ออกก่อนกระโดดหนี', 2, q.i[0], 'g', want(q.i[0]));
      q = pick(c => c[0] === 'n' && orders.some(o => o[1] === c), 'อุ้มน้องที่แต่งตัวเสร็จแล้ว', 5); if (q) return q;
      q = kind('work', q => q.i[0]?.[2] === '3'); if (q && (want(q.i[0]) || kind('table', q => !q.i.length))) return go(q, 'อุ้ม' + name(q.i[0]) + 'ไปผูกโบว์', 4, q.i[0], 'g', want(q.i[0]));
      q = kind('tub', q => q.i[0]?.[2] === '1'); if (q && air) return go(q, 'อุ้ม' + name(q.i[0]) + 'ไปเป่าขน', 2, q.i[0], 'g', want(q.i[0]));
      q = pick(c => c[0] === 'm' && want(c) && [tub, air, cut, 1][+c[2]], 'ตามไปอุ้มน้องที่รออยู่', 0); if (q) return q;
      q = pick(c => c[0] === 'n' && bow(c) && !orders.some(o => o[1] === c), 'น้องได้โบว์ผิดสี ไปแก้โบว์', 4); if (q) return q;
      const pets = all.filter(c => c[0] === 'm' || c[0] === 'n').map(c => c[1]);
      for (const o of orders) { const i = pets.indexOf(o[1][1]); if (i >= 0) { pets.splice(i, 1); continue; } if (tub) return go(src('m' + o[1][1] + '0'), 'อุ้ม' + PN[o[1][1]] + 'จากตะกร้า', 0, 'm' + o[1][1] + '0', 'g', o); }
      return wait(orders.length ? 'รอน้องอาบน้ำเป่าขน' : 'รอเจ้าของพาน้องมา', 2, near(q => q.ph === 1));
    }
    // Orders nobody has started: take away one order for every item that already fits it. fits(item, need) -> bool
    const unmet = (list, fits) => { const a = [...orders]; for (const c of list) { const i = a.findIndex(o => fits(c, o[1])); if (i >= 0) a.splice(i, 1); } return a; };
    const others = () => { const a = [...all], i = a.indexOf(h); if (h && i >= 0) a.splice(i, 1); return a; };
    if (job === 'pizza') {
      const fits = (c, n) => c[0] === 'z' ? c === n : without(n.slice(1), c.slice(1)) !== null, pies = others().filter(c => (c[0] === 'y' || c[0] === 'z') && c !== 'zx').sort((a, b) => b.length - a.length), open = unmet(pies, fits), oven = kind('oven', q => !q.ph && !q.i.length), bench = kind('work', q => !q.i.length);
      const plan = c => { const o = open.find(o => fits(c, o[1])) || orders.find(o => fits(c, o[1])); return o && [o, without(o[1].slice(1), c.slice(1))]; };
      if (h) {
        if (h === 'zx') return trash('พิซซ่าไหม้แล้ว ทิ้งลงถัง');
        if (h[0] === 'z') { const o = orders.find(o => o[1] === h); return o ? give(o, 'เสิร์ฟพิซซ่า', 3) : trash('ไม่มีใครสั่งถาดนี้แล้ว ทิ้งได้'); }
        if (h === 'd0') return go(bench, 'วางแป้งบนโต๊ะนวด', 0, h) || park('โต๊ะนวดเต็ม วางพักก่อน', 0);
        if (h[0] === 'q') { const q = kind('table', q => q.i[0]?.[0] === 'y' && orders.some(o => fits(q.i[0] + h[1], o[1]))); return go(q, 'โรย' + PZ[h[1]] + 'บนแป้ง', 1, h) || go(src(h), 'เก็บ' + PZ[h[1]] + 'คืนที่เดิม', 1, h); }
        const p = plan(h); if (!p) return orders.length ? trash('หน้าไม่ตรงใบสั่ง ทิ้งได้') : park('วางแป้งพักไว้', 1);
        return p[1] ? go(src('q' + p[1][0]), 'ใส่' + PZ[p[1][0]] + 'บนแป้ง', 1, 'q' + p[1][0], 'g', p[0]) : go(oven, 'ใส่เตาอบ', 2, h, 'g', p[0]) || park('เตาเต็ม วางพักก่อน', 2);
      }
      if (busy) return go(busy, 'กดทำงานค้างไว้เพื่อนวดแป้ง', 0, busy.i[0], 'w');
      let q = kind('oven', q => q.ph === 2 && q.i[0] !== 'zx'); if (q) return go(q, 'รีบหยิบพิซซ่าก่อนไหม้', 2, q.i[0]);
      q = pick(c => c[0] === 'z' && orders.some(o => o[1] === c), 'หยิบพิซซ่าที่อบเสร็จ', 3); if (q) return q;
      q = kind('work', q => q.i[0]?.[0] === 'y'); if (q && orders.length) return go(q, 'หยิบแป้งที่แผ่แล้ว', 1, q.i[0]);
      q = kind('oven', q => q.ph === 2); if (q) return go(q, 'เอาพิซซ่าไหม้ออกจากเตา', 2, q.i[0]);
      q = pick(c => c === 'd0' && bench || c[0] === 'y' && (p => p && (p[1] || oven))(plan(c)), 'หยิบแป้งที่วางพักไว้', 1); if (q) return q;
      const raw = all.filter(c => c === 'd0').length; if (open.length > raw && bench) return go(src('d0'), 'หยิบก้อนแป้ง', 0, 'd0', 'g', open[raw]);
      return wait(orders.length ? 'รอพิซซ่าในเตา' : 'รอลูกค้าคนต่อไป', 2, near(q => q.ph === 1));
    }
    if (job === 'boba') {
      const fits = (c, n) => c === 'C' || n[1] === c[1] && (c[0] === 'E' ? n === c : c[2] === '0' || c[2] === n[2]), cups = others().filter(c => c[0] === 'C' || c[0] === 'E').sort((a, b) => b.length - a.length || (b[0] > a[0] ? 1 : -1)), open = unmet(cups, fits), seal = kind('work', q => !q.i.length);
      const pot = kind('pot', q => q.ph === 2 && q.i[0] === 'o1'), free = kind('pot', q => !q.ph && !q.i.length), boil = kind('pot', q => q.ph === 1), plan = c => open.find(o => fits(c, o[1])) || orders.find(o => fits(c, o[1]));
      if (h) {
        if (h[0] === 'E') { const o = orders.find(o => o[1] === h); return o ? give(o, 'ส่งชานมให้ลูกค้า', 4) : trash('ไม่มีใครสั่งแก้วนี้แล้ว ทิ้งได้'); }
        if (h === 'C') { const o = open[0]; return o ? go(kind('tea', q => q.s.a === o[1][1]), 'กด' + TEA[o[1][1]] + 'ใส่แก้ว', 1, 'C' + o[1][1] + '0', 'g', o) : go(src('C'), 'เก็บแก้วคืนที่เดิม', 1, h); }
        if (h === 'o0') return go(free, 'ใส่ไข่มุกดิบลงหม้อต้ม', 0, h) || go(src(h), 'หม้อเต็ม เก็บไข่มุกคืน', 0, h);
        if (h === 'o1' || h === 'o2') { const q = kind('table', q => /^C.0$/.test(q.i[0] || '') && orders.some(o => fits(q.i[0].slice(0, 2) + h[1], o[1]))); return go(q, 'ใส่ท็อปปิ้งลงแก้ว', 2, h) || (h === 'o2' ? go(src(h), 'เก็บเยลลี่คืนที่เดิม', 2, h) : trash()); }
        if (h[0] === 'o') return trash('ไข่มุกเละแล้ว ทิ้งลงถัง');
        const o = plan(h); if (!o) return orders.length ? trash('ไม่มีใครสั่งแก้วนี้แล้ว ทิ้งได้') : park('วางแก้วพักไว้', 2);
        if (h[2] === o[1][2]) return go(seal, 'วางที่เครื่องซีลฝา', 3, h, 'g', o) || park('เครื่องซีลไม่ว่าง วางพักก่อน', 3);
        return o[1][2] === '2' ? go(src('o2'), 'ใส่เยลลี่', 2, 'o2', 'g', o) : go(pot, 'ตักไข่มุกจากหม้อ', 2, 'o1', 'g', o) || park(boil ? 'ไข่มุกยังไม่สุก วางแก้วพักไว้' : 'ไปต้มไข่มุกก่อน วางแก้วพักไว้', 2);
      }
      if (busy) return go(busy, 'กดทำงานค้างไว้เพื่อซีลฝา', 3, busy.i[0], 'w');
      let q = kind('work', q => q.i[0]?.[0] === 'E'); if (q) return go(q, 'หยิบแก้วที่ซีลเสร็จ', 3, q.i[0]);
      q = pick(c => c[0] === 'E' && orders.some(o => o[1] === c), 'หยิบแก้วที่พักไว้', 4); if (q) return q;
      q = kind('pot', q => q.ph === 2 && q.i[0] === 'ox'); if (q) return go(q, 'เอาไข่มุกเละออกจากหม้อ', 0, 'ox');
      q = pick(c => c[0] === 'C' && (o => o && (c === 'C' ? open.length : c[2] === o[1][2] || o[1][2] === '2' || pot))(plan(c)), 'หยิบแก้วที่วางพักไว้', 2); if (q) return q;
      if (!pot && !boil && free && !all.includes('o0') && orders.some(o => o[1][2] === '1' && !all.includes(o[1]))) return go(src('o0'), 'หยิบไข่มุกดิบไปต้ม', 0, 'o0'); q = pick(c => c === 'o0' && free, 'หยิบไข่มุกดิบ', 0); if (q) return q;
      if (open.length) return go(src('C'), 'หยิบแก้วเปล่า', 1, 'C', 'g', open[0]);
      return wait(orders.length ? 'รอไข่มุกสุก' : 'รอลูกค้าคนต่อไป', 0, boil);
    }
    if (job === 'noodle') {
      const fits = (c, n) => n[1] === c[1] && (c[0] === 'N' || (c[0] === 'S' ? n === c : c[2] === '0' || c[2] === n[2])), made = others().filter(c => /^(S..|U..|N.\d)$/.test(c)).sort((a, b) => 'SUN'.indexOf(a[0]) - 'SUN'.indexOf(b[0])), open = unmet(made, fits), plan = c => open.find(o => fits(c, o[1])) || orders.find(o => fits(c, o[1]));
      const soup = kind('work', q => !q.i.length), rack = kind('rack', q => q.i.length), free = kind('pot', q => !q.ph && !q.i.length), done = kind('pot', q => q.ph === 2 && /^N.1$/.test(q.i[0]) && plan(q.i[0])), sink = kind('sink', q => !q.i.length);
      if (h) {
        if (h[0] === 'S') { const o = orders.find(o => o[1] === h); return o ? give(o, 'เสิร์ฟก๋วยเตี๋ยว', 3) : go(kind('bin'), 'ไม่มีใครสั่งชามนี้แล้ว เททิ้ง เก็บชามไว้', 3, h); }
        if (h === 'U0') return go(sink, 'เอาชามไปวางในอ่างล้าง', 4, h) || go(kind('ret'), 'อ่างเต็ม วางชามคืนก่อน', 4, h);
        if (h === 'U1') { const q = done || kind('table', q => /^N.1$/.test(q.i[0] || '') && plan(q.i[0])); return go(q, 'ตัก' + (q ? ND[q.i[0][1]] : '') + 'ใส่ชาม', 0, q && q.i[0]) || go(kind('rack'), 'เก็บชามสะอาดเข้าชั้น', 4, h); }
        if (h === 'Nx') return trash('เส้นอืดแล้ว ทิ้งลงถัง');
        if (h[0] === 'N') { if (h[2] === '1') return plan(h) ? go(rack, 'ใส่เส้นลงชามที่ชั้น', 0, 'U1') || park('ไม่มีชามสะอาด วางเส้นพักไว้', 0) : trash('ไม่มีใครสั่งเส้นนี้แล้ว ทิ้งได้'); return go(plan(h) && free, 'ใส่' + ND[h[1]] + 'ลงหม้อลวก', 0, h) || go(src(h), 'เก็บเส้นคืนที่เดิม', 0, h); }
        if (h[0] === 'G') { const q = kind('table', q => /^U.0$/.test(q.i[0] || '') && orders.some(o => fits(q.i[0].slice(0, 2) + h[1], o[1]))); return go(q, 'ใส่' + NT[h[1]] + 'ลงชาม', 1, h) || go(src(h), 'เก็บ' + NT[h[1]] + 'คืนที่เดิม', 1, h); }
        const o = plan(h); if (!o) return orders.length ? go(kind('bin'), 'ไม่มีใครสั่งชามนี้แล้ว เททิ้ง เก็บชามไว้', 1, h) : park('วางชามพักไว้', 1);
        return h[2] === '0' ? go(src('G' + o[1][2]), 'ใส่' + NT[o[1][2]], 1, 'G' + o[1][2], 'g', o) : go(soup, 'วางชามที่หม้อซุป', 2, h, 'g', o) || park('หม้อซุปไม่ว่าง วางพักก่อน', 2);
      }
      if (busy) return go(busy, 'กดทำงานค้างไว้เพื่อตักซุป', 2, busy.i[0], 'w');
      let q = kind('work', q => q.i[0]?.[0] === 'S'); if (q) return go(q, 'ยกชามที่เสร็จแล้ว', 3, q.i[0]);
      q = pick(c => c[0] === 'S' && orders.some(o => o[1] === c), 'ยกชามที่พักไว้', 3); if (q) return q;
      q = kind('sink', q => q.i[0] === 'U0'); if (q && (!rack || !done)) return go(q, 'กดทำงานค้างไว้เพื่อล้างชาม', 4, 'U0', 'w');
      if (done && rack) return go(rack, 'หยิบชามสะอาด', 0, 'U1', 'g', plan(done.i[0]));
      q = pick(c => /^U../.test(c) && plan(c) && (c[2] === '0' || soup) || /^N.1$/.test(c) && rack && plan(c), 'หยิบชามที่วางพักไว้', 1); if (q) return q;
      q = kind('sink', q => q.i[0] === 'U1'); if (q) return go(q, 'หยิบชามที่ล้างแล้ว', 4, 'U1');
      q = kind('pot', q => q.ph === 2 && !(done && q === done)); if (q && (q.i[0] === 'Nx' || !plan(q.i[0]))) return go(q, 'เอาเส้นที่ไม่ใช้ออกจากหม้อ', 0, q.i[0]);
      const clean = Q.filter(q => q.s.k === 'rack').reduce((n, q) => n + q.i.length, 0), dirty = kind('ret', q => q.i.length); if (dirty && sink && (!clean || !open.length || !free)) return go(dirty, 'เอาชามเปื้อนไปล้าง', 4, 'U0');
      q = pick(c => /^N.0$/.test(c) && free && plan(c), 'หยิบเส้นที่วางพักไว้', 0) || pick(c => c === 'U0' && sink || c === 'U1' && c, 'เก็บชามที่วางอยู่', 4); if (q) return q;
      if (open.length && free) return go(src('N' + open[0][1][1] + '0'), 'หยิบ' + ND[open[0][1][1]], 0, 'N' + open[0][1][1] + '0', 'g', open[0]);
      return wait(orders.length ? 'รอเส้นสุก' : 'รอลูกค้าคนต่อไป', 0, near(q => q.ph === 1));
    }
    if (job === 'farm') {
      if (st.c && st.c[1] > .5 && !(h && h[0] === 'L')) return go(Q[st.c[0]], 'นกมาแล้ว วิ่งเข้าไปไล่', 3, 'crow', '');
      const fits = (c, n) => c[0] === 'L' ? c === n : without(n.slice(1), c.slice(1)) !== null, crates = others().filter(c => c[0] === 'H' || c[0] === 'L').sort((a, b) => b.length - a.length || (b[0] > a[0] ? 1 : -1)), open = unmet(crates, fits);
      // the order a crate is for, worked out the same way whether it is in our hands or parked on a table
      const plan = c => { const rest = [...crates], i = h ? -1 : rest.indexOf(c); if (i >= 0) rest.splice(i, 1); return unmet(rest, fits).find(o => fits(c, o[1])) || orders.find(o => fits(c, o[1])); }, lack = (c, o) => without(o[1].slice(1), c.slice(1)), dish = o => S0.DISH[o[1].slice(1)] || '';
      const bed = f => kind('bed', f), dry = Q.filter(q => q.s.k === 'bed' && q.ph === 2).length, sink = kind('work', q => !q.i.length), table = kind('table', q => !q.i.length && far(q) < 60);
      const got = c => near(q => q.i[0] === 'v' + c), home = { e: 'nest', m: 'cow' };     // produce that can go straight into a crate
      // go picking once everything for one dish is ready, or before something rots
      const full = open.find(o => [...o[1].slice(1)].every(got)), old = open.find(o => [...o[1].slice(1)].some(c => bed(q => q.ph === 4 && q.p > .5 && q.i[0] === 'v' + c)));
      if (h) {
        if (h[0] === 'L') { const o = orders.find(o => o[1] === h); return o ? give(o, 'ส่งเข้าครัว ทำ' + dish(o), 5) : trash('ไม่มีใครสั่งลังนี้แล้ว ทิ้งได้'); }
        if (h[0] === 'j') return go(bed(q => q.ph === 1), 'หยอดเมล็ด' + VG[h[1]] + 'ลงแปลง', 1, h) || go(src(h), 'ไม่มีแปลงว่าง เก็บเมล็ดคืน', 1, h);
        if (h === 'h0') return go(near(q => (q.s.k === 'nest' || q.s.k === 'cow') && !q.ph && !q.i.length), 'ให้อาหารสัตว์', 1, h) || go(src(h), 'สัตว์อิ่มแล้ว เก็บอาหารคืน', 1, h);
        if (h[0] === 'v') { const q = kind('table', q => q.i[0]?.[0] === 'H' && orders.some(o => fits(q.i[0] + h[1], o[1]))); return go(q, 'ใส่' + VG[h[1]] + 'ลงลัง', 3, h) || (table || !orders.length ? park('วาง' + VG[h[1]] + 'พักไว้', 3) : trash()); }
        if (h[0] !== 'H') return trash();
        const o = h === 'H' ? full || old || plan(h) : plan(h); if (!o) return orders.length ? trash('ของในลังไม่ตรงเมนู ทิ้งได้') : park('วางลังพักไว้', 3);
        const r = lack(h, o); if (!r) return go(sink, 'วางลังที่อ่างล้างผัก', 4, h, 'g', o) || park('อ่างไม่ว่าง วางพักก่อน', 4);
        const q = near(q => [...r].some(c => q.i[0] === 'v' + c)); return q ? go(q, 'เก็บ' + VG[q.i[0][1]] + 'ใส่ลัง', 3, q.i[0], 'g', o) : h === 'H' ? go(src('H'), 'ของยังไม่พร้อม เก็บลังคืน', 3, h) : park('ของยังไม่ครบ วางลังพักไว้', 3);
      }
      if (busy) return go(busy, 'กดทำงานค้างไว้เพื่อล้างผัก', 4, busy.i[0], 'w');
      let q = kind('work', q => q.i[0]?.[0] === 'L'); if (q) return go(q, 'ยกลังที่ล้างเสร็จ', 4, q.i[0]);
      q = pick(c => c[0] === 'L' && orders.some(o => o[1] === c), 'ยกลังที่พักไว้', 5); if (q) return q;
      q = pick(c => c[0] === 'H' && (o => o && (r => r ? [...r].some(got) : sink)(lack(c, o)))(plan(c)), 'ยกลังที่พักไว้', 3); if (q) return q;
      if (full || old && table) return go(src('H'), 'หยิบลังเปล่าไปเก็บของ', 3, 'H', 'g', full || old);
      if (table) { q = st.f.find(f => f[4] < 0 && f[3][0] === 'v' && F.D[Math.floor(f[2]) * L.W + Math.floor(f[1])] < 60 && orders.some(o => o[1].includes(f[3][1]))); if (q) return { s: -1, x: q[1], y: q[2], txt: 'เก็บ' + VG[q[3][1]] + 'ที่ตกอยู่', step: 3, ic: q[3], act: 'g', o: 0 }; }
      else { q = pick(c => /^[HL]./.test(c) && orders.length && !plan(c), 'เคลียร์ลังที่ไม่มีใครสั่ง', 3); if (q) return q; }
      // what still has to be grown: every dish minus its crate, minus what is ripe or on its way
      const stock = [...Q.flatMap(q => q.i.filter(c => c[0] === 'v').map(c => c[1])), ...st.h.filter(c => c && c[0] === 'v').map(c => c[1]), ...Q.filter(q => q.s.k === 'bed' && (q.ph === 2 || q.ph === 3)).flatMap(q => [q.i[0], q.i[0]]), ...all.filter(c => c[0] === 'j').flatMap(c => [c[1], c[1]]), ...Q.filter(q => home.e === q.s.k && q.ph === 1).flatMap(() => ['e', 'e']), ...Q.filter(q => home.m === q.s.k && q.ph === 1).flatMap(() => ['m', 'm'])];
      const box = crates.filter(c => c[0] === 'H'), miss = []; let feed = all.filter(c => c === 'h0').length - Q.filter(q => S0.AUTO[q.s.k] && q.ph === 1).length;
      for (const o of orders) { if (crates.includes(o[1])) continue; const i = box.findIndex(c => fits(c, o[1])), r = i >= 0 ? lack(box.splice(i, 1)[0], o) : o[1].slice(1); for (const c of r) { const k = stock.indexOf(c); if (k >= 0) stock.splice(k, 1); else { miss.push([o, c]); if ('abcem'.includes(c)) stock.push(c); } } }
      const dug = bed(q => q.ph === 1), raw = bed(q => q.ph === 0) || bed(q => q.ph === 5), dig = o => go(raw, 'กดทำงานค้างไว้เพื่อพรวนดิน', 0, null, 'w', o), grow = miss.some(m => 'abc'.includes(m[1])) && (dug || raw);
      if (dry && (dry > 1 || !grow)) return go(kind('well'), 'กดทำงานค้างที่ปั๊ม รดน้ำทุกแปลง', 2, null, 'w');
      for (const [o, c] of miss) {
        if ('abc'.includes(c)) { if (dug) return go(src('j' + c), 'หยิบเมล็ด' + VG[c], 1, 'j' + c, 'g', o); if (raw) return dig(o); }
        else if (c === 'f') { q = kind('pond', q => !q.i.length); if (q) return go(q, 'กดทำงานค้างไว้เพื่อตกปลา', 3, 'vf', 'w', o); }
        else if (feed > 0) feed--; else if (kind(home[c], q => !q.ph && !q.i.length)) return go(src('h0'), 'หยิบอาหารไปให้' + (c === 'e' ? 'ไก่' : 'วัว'), 1, 'h0', 'g', o);
      }
      // quiet moment: get the next bed going
      if (raw && !dug) return dig(); const few = [...'abc'].find(c => !stock.includes(c)); if (few && dug && Q.filter(q => q.s.k === 'bed' && q.ph > 1 && q.ph < 5).length < 4) return go(src('j' + few), 'ปลูก' + VG[few] + 'เผื่อไว้', 1, 'j' + few);
      return wait(orders.length ? 'รอผักโต' : 'รอครัวสั่งของ', 3, bed(q => q.ph === 3) || near(q => q.ph === 1 && S0.AUTO[q.s.k]));
    }
    const left = orders.map(o => [o, o[1].split(',').filter(c => c[0] !== '!')]), bay = o => kind('bay', q => q.s.a === String(o[4])), wants = c => left.find(n => n[1].includes(c));
    const part = c => c === 't1' ? 'ยางที่เติมลมแล้ว' : c === 'e1' ? 'เครื่องที่เชื่อมแล้ว' : c[0] === 'p' ? 'ถัง' + PT[c[1]] : '';
    if (h) {
      const o = wants(h); if (o) return go(bay(o[0]), 'ใส่' + part(h) + 'ให้รถช่อง ' + o[0][4], 2, h, 'g', o[0]);
      if (h === 't0' && wants('t1')) return go(kind('pump', q => !q.i.length), 'วางยางที่ปั๊มลม', 1, h) || park(); if (h === 'e0' && wants('e1')) return go(kind('weld', q => !q.i.length), 'วางเหล็กที่แท่นเชื่อม', 1, h) || park();
      if (h[0] === 'p') for (const [o, n] of left) for (const c of n) { const m = c[0] === 'p' && MIX[c[1]]; if (m && m.includes(h[1])) { const z = m.replace(h[1], ''); return go(src('p' + z), 'ตัก' + PT[z] + 'ผสมให้เป็น' + PT[c[1]], 1, c, 'g', o); } }
      return trash('ยังไม่มีรถคันไหนใช้ ทิ้งได้');
    }
    const done = left.find(n => !n[1].length); if (done) return go(bay(done[0]), 'กดทำงานค้างไว้เพื่อขันน็อต ช่อง ' + done[0][4], 3, null, 'w', done[0]);
    let q = near(q => (q.s.k === 'pump' || q.s.k === 'weld') && S0.process(L.job, q.s, q.i[0])); if (q) return go(q, q.s.k === 'pump' ? 'กดทำงานค้างไว้เพื่อเติมลม' : 'กดทำงานค้างไว้เพื่อเชื่อม', 1, q.i[0], 'w');
    q = near(q => (q.s.k === 'pump' || q.s.k === 'weld') && q.i.length && wants(q.i[0])); if (q) return go(q, 'หยิบ' + part(q.i[0]), 1, q.i[0]);
    q = pick(c => wants(c) || c === 't0' && wants('t1') || c === 'e0' && wants('e1'), 'หยิบของที่วางพักไว้', 0); if (q) return q;
    const sup = [...Q.filter(q => q.s.k !== 'bay').flatMap(q => q.i), ...st.f.map(f => f[3]), ...st.h].filter(c => /^[tep]/.test(c)).map(c => c === 't0' ? 't1' : c === 'e0' ? 'e1' : c);
    for (const [o, n] of left) for (const c of n) { let i = sup.indexOf(c); if (i < 0 && MIX[c[1]] && c[0] === 'p') i = sup.findIndex(a => a[0] === 'p' && MIX[c[1]].includes(a[1])); if (i >= 0) { sup.splice(i, 1); continue; } const s = c === 't1' ? 't0' : c === 'e1' ? 'e0' : 'p' + (MIX[c[1]] || c[1])[0]; return go(src(s), 'หยิบ' + (s === 't0' ? 'ยางแบน' : s === 'e0' ? 'เศษเหล็ก' : 'ถัง' + PT[s[1]]) + ' (รถช่อง ' + o[4] + ')', 0, s, 'g', o); }
    return wait(orders.length ? 'ช่วยเพื่อนดูแลรถที่เหลือ' : 'รอรถคันต่อไป', 0);
  }

  // Walking route to the target as points; sends you to the raft when it is across the water.
  function route(L, p, g, t) {
    const F = field(L, p.x, p.y), at = [Math.floor(p.y) * L.W + Math.floor(p.x)], wet = L.tiles[at[0]]?.k === 'void'; let goal = -1, d = Infinity;
    if (g.s >= 0) [goal, d] = spot(L, F, L.st[g.s]); else { goal = Math.floor(g.y) * L.W + Math.floor(g.x); d = F.D[goal]; }
    if (d === Infinity && L.src.movers) {
      const right = g.x > L.W / 2; if (wet) return { txt: 'รอแพถึงฝั่งแล้วก้าวลง', x: right ? 10.5 : 4.5, y: p.y, pts: [] };
      const r = L.src.movers.map(m => [...S0.mover(m, t), m]).sort((a, b) => Math.abs(a[1] + 1 - p.y) - Math.abs(b[1] + 1 - p.y))[0], mine = p.x < L.W / 2, here = mine ? r[0] < 5.12 : r[0] > 7.88;
      return { txt: here ? 'ก้าวขึ้นแพข้ามฝั่ง' : 'รอแพมาเทียบตรงนี้', x: here ? r[0] + 1 : mine ? 4.5 : 10.5, y: r[1] + 1, pts: [[p.x, p.y], [mine ? 4.5 : 10.5, r[1] + 1]] };
    }
    const pts = []; for (let i = goal; i >= 0 && d < Infinity; i = F.P[i]) pts.unshift([i % L.W + .5, (i / L.W | 0) + .5]); if (pts.length) pts[0] = [p.x, p.y]; 
    // the target is through a door: point at the door instead
    if (L.src.doors) for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) > 1.6) return { txt: '', via: 'เดินผ่านประตู', x: pts[i - 1][0], y: pts[i - 1][1], pts, show: pts.slice(0, i), d };
    return { txt: '', x: g.x, y: g.y, pts, d };
  }
  return { VG, PN, PZ, TEA, ND, NT, next, route, STEPS, field, spot };
})();
if (typeof module !== 'undefined') module.exports = Guide;
