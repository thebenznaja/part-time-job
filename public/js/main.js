{
const $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ptj-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ptj-' + k, JSON.stringify(v)); } catch {} } };
const num = (v, d = 0) => Number.isFinite(v) ? v : d, inR = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(num(v))));
const ri = n => Math.floor(Math.random() * n), pic = (c, l) => el('img', { src: View.icon(c, l), alt: '' });

let me = store.get('me', null) || { nm: ['มือใหม่', 'กะดึก', 'ขยัน', 'สายชิล', 'ตัวตึง'][ri(5)] + (10 + ri(90)), lk: ri(6), co: ri(6) };
let bank = Math.max(0, num(store.get('bank', 0))), gear = Sim.gearOf(store.get('gear', [])); let best = store.get('best', {}), online = null, room = null, host = false, two = false, screen = 'menu', code = '';
let xp = Math.max(0, num(store.get('xp', 0))), stg = store.get('stages', []); if (!Array.isArray(stg)) stg = [];
const starOf = n => inR(stg[n], 4), openS = n => n === 1 || starOf(n - 1) > 0 || starOf(n) > 0, nextS = () => { for (let n = 1; n < Sim.STAGES.length; n++) if (!starOf(n)) return openS(n) ? n : 1; return Sim.STAGES.length - 1; };
const stage = n => { const g = Sim.STAGES[n]; return { sg: n, job: g.job, map: g.map, mode: 0 }; };
const rankBox = (e, note) => { const L = Sim.levelOf(xp); e.replaceChildren(el('b', { textContent: 'เลเวล ' + L.lv }), el('span', { textContent: L.rank }), el('i'), el('small', { textContent: note || `อีก ${L.need - L.at} XP ขึ้นเลเวล ${L.lv + 1}` })); e.children[2].style.setProperty('--w', L.at / L.need * 100 + '%'); };
// wardrobe: what is owned and what is worn; daily jobs; one save object for the cloud copy
const owned = (v, n) => Array.from({ length: n }, (_, i) => !i || Array.isArray(v) && !!v[i] ? 1 : 0);
let hats = owned(store.get('hats', []), Sim.HATS.length), rides = owned(store.get('rides', []), Sim.RIDES.length);
const wears = () => { me.ht = hats[inR(me.ht, hats.length)] ? inR(me.ht, hats.length) : 0; me.rd = rides[inR(me.rd, rides.length)] ? inR(me.rd, rides.length) : 0; }; wears();
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
let day = store.get('day', null); const dayNow = () => { if (!day || day.d !== today() || typeof day.c !== 'object') day = { d: today(), c: {}, ok: [] }; return Sim.daily(day.d); };
function tally(k, v = 1) { const Q = dayNow(); day.c[k] = k === 'mix' ? num(day.c.mix) | 1 << v : num(day.c[k]) + v; const done = []; Q.forEach((q, i) => { if (!day.ok[i] && dayAt(q) >= q.n) { day.ok[i] = 1; bank += 80; xp += 60; done.push(q.t); } }); store.set('day', day); if (done.length) { store.set('bank', bank); store.set('xp', xp); setTimeout(() => { Snd.play('quest'); toast('งานพิเศษสำเร็จ: ' + done.join(', ') + ' +฿' + 80 * done.length); }, 700); } return done; }
const dayAt = q => { const v = num(day.c[q.k]); return q.k === 'mix' ? v.toString(2).split('1').length - 1 : v; };
function paintDaily() { $('daily').replaceChildren(...dayNow().map((q, i) => { const n = Math.min(q.n, dayAt(q)), e = el('li', { className: day.ok[i] ? 'ok' : '' }, q.t, el('b', { textContent: day.ok[i] ? 'รับแล้ว ฿80' : `${n}/${q.n}` }), el('i')); e.lastChild.style.setProperty('--w', n / q.n * 100 + '%'); return e; })); }
const starSum = () => stg.reduce((a, v) => a + inR(v, 4), 0);
const saveNow = () => [{ v: 1, ts: Date.now(), me, bank, gear, best, xp, stg: [...stg].map(v => inR(v, 4)), hats, rides, day: day || null, learned: store.get('learned', 0) }, { nm: me.nm, lk: me.lk, co: me.co, ht: me.ht, xp, s: starSum(), r: starSum() * 1e6 + Math.min(999999, xp) }];
function merge(c) {                                                  // the richer copy keeps its money; stars are never lost
  if (!c) return; for (let n = 1; n < Sim.STAGES.length; n++) { const v = Math.max(starOf(n), inR(c.stg?.[n], 4)); if (v) stg[n] = v; } for (const k in c.best || {}) best[k] = Math.max(inR(best[k], 4), inR(c.best[k], 4));
  const h = owned(c.hats, hats.length), d = owned(c.rides, rides.length), old = num(c.xp); if (c.day?.d === today() && old >= xp) day = { d: c.day.d, c: c.day.c || {}, ok: Array.isArray(c.day.ok) ? c.day.ok : [] };
  if (old >= xp) { xp = old; bank = Math.max(0, num(c.bank)); gear = Sim.gearOf(c.gear); hats = h; rides = d; if (c.me && typeof c.me === 'object') me = { nm: String(c.me.nm || me.nm).slice(0, 12), lk: inR(c.me.lk, 6), co: inR(c.me.co, 6), ht: inR(c.me.ht, hats.length), rd: inR(c.me.rd, rides.length) }; }
  if (c.learned) store.set('learned', 1); wears(); for (const [k, v] of Object.entries({ stages: stg, best, xp, bank, gear, hats, rides, day, me })) store.set(k, v); $('nick').value = me.nm; paintMe(); learnBtn(); save(); lastUi = ''; if (screen === 'lobby') paintLobby();
}
function board(rows) {
  if (!rows) { $('boardm').textContent = 'ตารางอันดับใช้ได้เมื่อเปิดเกมจาก claude.ai และล็อกอินอยู่ ตอนนี้ความคืบหน้าเก็บไว้ในเครื่องนี้'; return; }
  const a = rows.filter(q => typeof q.nm === 'string').sort((a, b) => num(b.r) - num(a.r)), i = a.findIndex(q => q.me), show = a.slice(0, 5).map((q, n) => [q, n]); if (i > 4) show.push([a[i], i]);
  $('board').replaceChildren(...show.map(([q, n]) => el('li', { className: q.me ? 'me' : '' }, el('b', { textContent: n + 1 }), pic('who', inR(q.ht, hats.length) << 6 | inR(q.lk, 6) << 3 | inR(q.co, 6)), el('span', { textContent: q.nm.slice(0, 12) }), el('em', { textContent: `Lv.${Sim.levelOf(num(q.xp)).lv} · ${inR(q.s, 999)} ดาว` })))); $('boardm').textContent = a.length ? 'ชื่อบนป้ายของคุณจะแสดงในตารางนี้' : 'ยังไม่มีใครขึ้นอันดับ เล่นจบกะแรกแล้วชื่อคุณจะอยู่ตรงนี้';
}
let lob = { sg: 0, job: 0, map: 0, mode: 0, ph: 'lobby', slots: [], gid: 0 };
let G = null, bodies = [], snap = null, clock = -3.5, acc = 0, sent = 0, evSeen = 0, floats = [], remote = {}, noHost = 0, stale = 0, lastSt = null, lastUi = '', attract = 0, prev = 0, joined = 0;
const who2 = () => ({ nm: 'คนที่ 2', lk: (me.lk + 3) % 6, co: (me.co + 1) % 6 });
const save = () => { store.set('me', me); Keep.push(); if (room) room.set({ nm: me.nm, lk: me.lk, co: me.co, ht: me.ht, rd: me.rd, gr: gear, lv: Sim.levelOf(xp).lv }); };
let tt; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3200); };
const show = s => { screen = s; document.body.dataset.s = s; $('count').textContent = ''; };

// ---------- menu ----------
function paintMe() {
  rankBox($('rank')); paintDaily();
  $('face').src = View.icon('who', me.ht << 6 | me.lk << 3 | me.co); $('face').alt = View.LOOKS[me.lk][0]; { const k = Sim.SKILLS[me.lk]; $('skill').replaceChildren(pic('k' + me.lk), el('span', {}, el('b', { textContent: `${View.LOOKS[me.lk][0]}: ${k.name}` }), k.desc)); }
  [...$('cols').children].forEach((b, i) => b.setAttribute('aria-pressed', i === me.co));
}
$('nick').value = me.nm; $('nick').oninput = e => { me.nm = e.target.value.trim().slice(0, 12) || 'ไร้ชื่อ'; save(); };
View.COLORS.forEach((c, i) => { const b = el('button', { onclick: () => { me.co = i; save(); paintMe(); } }); b.style.background = c; b.setAttribute('aria-label', 'สีที่ ' + (i + 1)); $('cols').append(b); });
$('lookL').onclick = () => { me.lk = (me.lk + 5) % 6; save(); paintMe(); }; $('lookR').onclick = () => { me.lk = (me.lk + 1) % 6; save(); paintMe(); };
$('solo').onclick = () => { host = true; room = null; two = false; lob = { ...lob, ...stage(nextS()), ph: 'lobby', slots: ['me'] }; openLobby(); };
$('host').onclick = async () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; await enter(Array.from({ length: 4 }, () => a[ri(a.length)]).join(''), true); };
$('joinf').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (/^[A-Z0-9]{4}$/.test(c)) enter(c, false); else toast('รหัสห้องมี 4 ตัว'); };
async function enter(c, asHost) {
  if (!online || room) return; ['host', 'join'].forEach(i => $(i).disabled = true); let r; const slow = setTimeout(() => toast('กำลังปลุกเซิร์ฟเวอร์ รอสักครู่…'), 2500);
  try { r = await online.join(c); } catch { toast('ต่อเซิร์ฟเวอร์ไม่ได้ เช็กเน็ตแล้วลองอีกครั้ง'); return; } finally { clearTimeout(slow); ['host', 'join'].forEach(i => $(i).disabled = false); }
  room = r; host = asHost; code = c; two = false; noHost = 0; stale = 0; joined = performance.now(); remote = {};
  lob = { ...stage(nextS()), ph: 'lobby', slots: [], gid: 0 };
  room.set({ nm: me.nm, lk: me.lk, co: me.co, ht: me.ht, rd: me.rd, gr: gear, lv: Sim.levelOf(xp).lv, jt: Date.now(), host: asHost ? 1 : 0, lob: asHost ? lob : null, st: null, i: null });
  if (asHost) syncLobby(); try { history.replaceState(null, '', '#' + 'r-' + c.toLowerCase()); } catch {}
  openLobby();
}
function leave(msg) {
  if (room) { room.leave(); online?.advertise?.(null); try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
  room = null; host = false; G = null; snap = null; Snd.music(-1); show('menu'); demo(); if (msg) toast(msg);
}
function listOpen() {
  if (screen !== 'menu' || !online) return; const rs = online.open().filter(o => o && /^[A-Z0-9]{4}$/.test(o.c)).slice(0, 5), k = JSON.stringify(rs); if (k === listOpen.k) return; listOpen.k = k;
  $('open').replaceChildren(...rs.map(o => el('button', { onclick: () => enter(o.c, false) }, `ห้อง ${o.c} · ${Sim.JOBS[inR(o.j, Sim.JOBS.length)].name}`, el('span', { textContent: `${inR(o.n, 5)}/4` }))));
}
const goOnline = (n0 = 0) => Net.connect().then(n => {
  if (!n && n0 < 4) setTimeout(() => goOnline(n0 + 1), 4000);
  online = n; $('host').disabled = $('join').disabled = !n;
  $('netmsg').textContent = n ? 'ส่งรหัสห้องให้เพื่อน หรือเลือกห้องที่เปิดอยู่ด้านล่าง' : 'ตอนนี้ต่อออนไลน์ไม่ได้ ยังเล่นเครื่องเดียวกันได้ 2 คน';
  const h = /^#r-([a-z0-9]{4})$/i.exec(location.hash); if (n && h && screen === 'menu') enter(h[1].toUpperCase(), false);
});
goOnline();

// ---------- lobby ----------
const peers = () => room ? room.peers() : [], hostPeer = () => peers().filter(p => p.d.host === 1).sort((a, b) => num(a.d.jt) - num(b.d.jt))[0];
const myId = () => room ? peers().find(p => p.me)?.id : 'me';
const info = id => { if (isBot(id)) { const [lk, co] = botBits(id); return { nm: 'บอต' + View.LOOKS[lk][0], lk, co, bot: 1 }; } if (!room) return id === 'p2' ? who2() : { ...me, lv: Sim.levelOf(xp).lv }; const p = peers().find(p => p.id === id); if (!p) return null; return { nm: String(p.d.nm || 'เพื่อน').slice(0, 12), lk: inR(p.d.lk, 6), co: inR(p.d.co, 6), ht: inR(p.d.ht, hats.length), rd: inR(p.d.rd, rides.length), lv: inR(p.d.lv, 100) || 1 }; };
// Bots live in the slot list as "bot-<look>-<colour>-<level>", so everyone in the room can show them.
const isBot = id => /^bot-[0-5]-[0-5]-[0-2]$/.test(id), botBits = id => id.split('-').slice(1).map(Number); let botLv = inR(store.get('botlv', 1), 3), bots = [];
function addBot() { const c = lob.slots.map(s => info(s)).filter(Boolean), free = k => { const a = [0, 1, 2, 3, 4, 5].filter(i => !c.some(p => p[k] === i)); return a[ri(a.length)]; }; if (lob.slots.length < 4) setLob({ slots: [...lob.slots, `bot-${free('lk')}-${free('co')}-${botLv}`] }); }
function openLobby() { show('lobby'); lastUi = ''; loadMap(); paintLobby(); }
let shown = ''; function loadMap(j = lob.job, m = lob.map, sg = lob.sg, vs = Sim.variant(lob.mode)) { const k = [j, m, vs, !!sg && Sim.STAGES[sg].rules.includes('wax')].join(); if (shown !== k) { shown = k; View.load(j, m, sg, vs); } document.body.style.setProperty('--job', Sim.JOBS[j].color); }
function setLob(p) { if (!host) return; lob = { ...lob, ...p }; syncLobby(); loadMap(); paintLobby(); }
function syncLobby() {
  if (!room || !host) return; const ids = peers().filter(p => p.d.nm || p.me).map(p => p.id);
  let slots = lob.slots.map(s => ids.includes(s) || isBot(s) ? s : lob.ph === 'play' ? null : undefined).filter(s => s !== undefined);
  if (lob.ph !== 'play') { const mine = myId(); ids.sort((a, b) => (b === mine) - (a === mine)); ids.forEach(i => { if (slots.includes(i)) return; if (slots.length < 4) slots.push(i); else { const n = slots.findLastIndex(isBot); if (n >= 0) slots[n] = i; } }); }
  lob = { ...lob, slots }; const k = JSON.stringify(lob); if (k !== syncLobby.k) { syncLobby.k = k; room.set({ lob, host: 1 }); online.advertise?.(lob.ph === 'lobby' && slots.filter(s => !isBot(s)).length < 4 ? { c: code, j: lob.job, n: slots.filter(s => !isBot(s)).length } : null); }
}
function paintLobby() {
  const cs = lob.slots.map(s => s && info(s)), k = JSON.stringify([lob, cs, host, two, code, !!room]); if (k === lastUi) return; lastUi = k;
  const J = Sim.JOBS[lob.job], ro = host ? '' : 'ro', b = (sel, fn, ...c) => { const x = el('button', { className: ro, onclick: () => host && fn() }, ...c); x.setAttribute('aria-pressed', sel); return x; };
  $('lobt').textContent = room ? 'ห้องพักพนักงาน' : 'เลือกกะ'; $('codeb').hidden = !room; $('codeb').textContent = code;
  $('crew').replaceChildren(...[0, 1, 2, 3].map(i => cs[i] ? el(cs[i].bot ? 'button' : 'div', cs[i].bot ? { className: 'bot ' + ro, title: 'เอาบอตออก', onclick: () => host && setLob({ slots: lob.slots.filter((_, n) => n !== i) }) } : {}, pic('who', num(cs[i].ht) << 6 | cs[i].lk << 3 | cs[i].co), cs[i].nm, el('small', { textContent: (cs[i].lv ? `Lv.${cs[i].lv} · ` : '') + Sim.SKILLS[cs[i].lk].name })) : host && i === lob.slots.length ? el('button', { className: 'add', onclick: addBot }, el('b', { textContent: '+' }), 'เพิ่มบอต') : el('div', { className: 'none', textContent: 'ว่าง' })));
  const bl = lob.slots.filter(isBot).map(s => botBits(s)[2])[0]; $('blv').hidden = bl === undefined; $('blv').replaceChildren(...bl === undefined ? [] : Bot.LEVELS.map((v, i) => b(i === bl, () => { botLv = i; store.set('botlv', i); setLob({ slots: lob.slots.map(s => isBot(s) ? s.slice(0, -1) + i : s) }); }, v.name, el('span', { textContent: v.desc }))));
  const C = ['#1f8a7c', '#c9521f', '#c93b73', '#4a64c9', '#9a5a1f', '#b8321f', '#8a4f7d', '#2f7a45'];
  $('tabs').replaceChildren(b(lob.sg > 0, () => setLob(stage(nextS())), 'ไต่ด่าน'), b(!lob.sg, () => setLob({ sg: 0 }), 'เลือกเอง')); $('climb').hidden = !lob.sg; $('free').hidden = !!lob.sg;
  if (lob.sg) {
    $('stages').replaceChildren(...Sim.CHAPTERS.flatMap((t, c) => [el('h4', { textContent: `บทที่ ${c + 1}: ${t}` }), el('div', {}, ...Sim.STAGES.filter(g => g && g.c === c).map(g => { const n = g.n, v = starOf(n), x = b(n === lob.sg, () => setLob(stage(n)), String(n), el('span', { textContent: v ? '★'.repeat(v) : Sim.isBoss(n) ? 'บอส' : 'ใหม่' })); x.disabled = host && !openS(n); x.style.setProperty('--c', C[g.job]); x.setAttribute('aria-label', `ด่าน ${n} ${Sim.JOBS[g.job].maps[g.map].name} ${x.disabled ? 'ยังล็อกอยู่' : v + ' ดาว'}`); return x; }))]));
    const g = Sim.STAGES[lob.sg], T = Sim.targets(lob.slots.length || 1, g.job, g.map, g.n);
    $('sinfo').replaceChildren(el('b', { textContent: `ด่าน ${g.n}: ${J.name} · ${J.maps[g.map].name}` }), J.maps[g.map].twist, ...Sim.isBoss(g.n) ? [el('p', {}, el('em', { textContent: 'ด่านบอส' }), ' เจ้าของร้านมาตรวจงาน ทำใบสั่งของบอสให้ครบทุกหัวใจถึงจะได้ 3 ดาว')] : [], ...g.rules.map(k => el('p', {}, el('em', { textContent: Sim.RULES[k].name }), ' ' + Sim.RULES[k].desc)), el('p', { textContent: `ผ่านด่านที่ ฿${T[0]} · 2 ดาว ฿${T[1]} · 3 ดาว ฿${T[2]}` }));
  }
  $('jobs').replaceChildren(...Sim.JOBS.map((j, i) => { const x = b(i === lob.job, () => setLob({ job: i, map: 0 }), el('b', { textContent: j.name }), el('span', { textContent: j.tag })); x.style.setProperty('--c', C[i]); return x; }));
  $('maps').replaceChildren(...J.maps.map((m, i) => { const s = best[`${lob.job}/${i}`] || 0; return b(i === lob.map, () => setLob({ map: i }), m.name, el('span', { textContent: lob.mode !== 3 ? m.twist : m.shop ? 'ลูกค้ามารับหน้าร้านเอง ไม่ต้องขี่ไปส่ง' : lob.job === 1 ? 'ลูกค้ามารับพัสดุเอง ไม่ต้องรอประตูรถ' : m.twist }), el('span', { textContent: s ? `ดีสุด ${s} ดาว` : 'ยังไม่มีดาว' })); }));
  $('modes').replaceChildren(...Sim.MODES.map((m, i) => b(i === lob.mode, () => setLob({ mode: i }), m.name, el('span', { textContent: m.desc }))));
  $('how').replaceChildren(...J.steps.map((s, i) => el('li', {}, el('i', {}, ...J.show[i].map(c => pic(c))), s)));
  $('bank').textContent = '฿' + bank;
  $('shop').replaceChildren(...Sim.GEAR.map((e, i) => { const v = gear[i], c = e.cost[v], x = el('button', { disabled: c === undefined || bank < c, onclick: () => { if (bank < c) return; bank -= c; gear = gear.map((q, n) => n === i ? q + 1 : q); store.set('bank', bank); store.set('gear', gear); save(); Snd.play('cash'); lastUi = ''; paintLobby(); } }, pic('u' + i), el('span', {}, el('b', { textContent: e.name + (v ? ' ขั้น ' + v : '') }), e.desc), el('em', { textContent: c === undefined ? 'เต็มแล้ว' : '฿' + c })); return x; }));
  const wear = (id, list, own, key, k, ic) => $(id).replaceChildren(...list.map(([nm, c], i) => { const x = el('button', { disabled: !own[i] && bank < c, onclick: () => { if (!own[i]) { if (bank < c) return; bank -= c; own[i] = 1; store.set('bank', bank); store.set(key, own); Snd.play('cash'); } else Snd.play('ok'); me[k] = i; save(); paintMe(); lastUi = ''; paintLobby(); } }, pic(ic(i)), nm, el('small', { textContent: me[k] === i ? 'ใช้อยู่' : own[i] ? 'มีแล้ว' : '฿' + c })); x.setAttribute('aria-pressed', me[k] === i); return x; }));
  wear('hats', Sim.HATS, hats, 'hats', 'ht', i => 'hat' + i); wear('rides', Sim.RIDES, rides, 'rides', 'rd', i => 'ride' + i + me.co);
  $('goods').replaceChildren(...Sim.ITEMS.map((e, i) => [e, i]).filter(([e]) => !e.foe || lob.mode === 1).sort((a, b) => num(b[0].foe) - num(a[0].foe)).map(([e, i]) => el('li', {}, pic('i' + i), el('span', {}, el('b', { textContent: e.name + (e.foe ? ' (ก่อกวน)' : '') }), e.desc))));
  $('start').hidden = !host; $('waitm').hidden = host; $('two').hidden = !!room || matchMedia('(pointer:coarse)').matches && !two; $('two').textContent = two ? 'เอาคนที่ 2 ออก' : 'เพิ่มคนที่ 2';
  $('start').disabled = lob.mode === 1 && cs.filter(Boolean).length < 2; $('start').textContent = $('start').disabled ? 'แข่งทีมต้องมี 2 คน' : lob.sg ? 'เริ่มด่าน ' + lob.sg : 'เริ่มกะ';
}
$('back').onclick = () => leave();
$('two').onclick = () => { two = !two; setLob({ slots: ['me', ...two ? ['p2'] : [], ...lob.slots.filter(isBot)].slice(0, 4) }); };
$('codeb').onclick = () => navigator.clipboard?.writeText(code).then(() => toast('คัดลอกรหัสแล้ว ส่งให้เพื่อนได้เลย'), () => toast('รหัสห้องคือ ' + code));
$('next').onclick = () => { if (!host) return; if (lob.won && lob.sg < Sim.STAGES.length - 1) lob = { ...lob, ...stage(lob.sg + 1) }; if (room) room.set({ st: null }); $('start').onclick(); };
$('start').onclick = () => { if (!host) return; if (room) syncLobby(); lob = { ...lob, won: 0, slots: lob.slots.filter(Boolean), ph: 'play', gid: Date.now() }; syncLobby(); begin(); };

// ---------- a shift ----------
function begin() {
  learn = null; emoShow(false); $('q0').classList.remove('learn');
  loadMap(); View.clear(); const L = Sim.level(lob.job, lob.map, lob.sg, Sim.variant(lob.mode)); bodies = []; remote = {}; floats = []; evSeen = 0; snap = null; clock = -3.5; acc = 0; stale = 0; lastSt = null;
  lob.slots.forEach((id, n) => { const pal = !room && id === 'p2'; if (id === myId() || pal) { const b = Sim.newBody(...L.spawns[n]); Object.assign(b, { slot: n, dev: pal ? 1 : 0, g: 0, t: 0, w: 0, k: 0, u: 0 }); bodies.push(b); } });
  bots = host ? lob.slots.flatMap((id, n) => isBot(id) ? [Object.assign(Sim.newBody(...L.spawns[n]), { slot: n, lk: botBits(id)[0], lv: botBits(id)[2], m: Bot.make(), g: 0, w: 0, k: 0, u: 0 })] : []) : [];
  G = host ? Sim.create(lob.job, lob.map, lob.mode, lob.slots.length, Date.now() % 1e9, lob.sg) : null; if (G) snap = Sim.snapshot(G);
  $('orders').replaceChildren(); ordEls.clear(); adv = []; notes = []; noteT = 0; ['q0', 'q1', 'bonus'].forEach(i => { $(i).hidden = true; $(i).dataset.k = ''; }); $('note').classList.remove('on'); if (lob.sg) { const g = Sim.STAGES[lob.sg]; notify(`ด่าน ${g.n}: ` + (g.rules.map(k => Sim.RULES[k].name).join(' + ') || Sim.JOBS[g.job].maps[g.map].name), null, '#b58cf0'); } show('play'); Snd.boot(); Snd.music(lob.job); begin.n = 4; if (!bodies.length) toast('กะเริ่มแล้ว ดูไปก่อน รอบหน้าได้ลงงาน');
}
function finish() {
  show('end'); Snd.music(-1); const s = snap || { sc: [0, 0], d: 0, m: 0, n: [] }, T = Sim.targets(lob.slots.length, lob.job, lob.map, lob.sg), team = lob.mode === 1, ot = lob.mode === 2;
  const heart = Array.isArray(s.z) ? s.z : null, stars = team ? 0 : ot ? [70, 150, 240].filter(v => s.t >= v).length : Math.min(heart && heart[1] < heart[0] ? 2 : 3, T.filter(v => s.sc[0] >= v).length);
  $('endt').textContent = team ? s.sc[0] === s.sc[1] ? 'เสมอกัน' : s.sc[0] > s.sc[1] ? 'ทีมแดงชนะ' : 'ทีมฟ้าชนะ' : ['ยังไม่ผ่านด่าน', 'ผ่านด่าน!', 'ผ่านด่าน พนักงานดีเด่น!', 'ผ่านด่าน เลื่อนขั้นเลย!'][stars]; if (lob.sg) $('endt').textContent = stars ? lob.sg === Sim.STAGES.length - 1 ? 'จบครบทุกด่านแล้ว!' : `ผ่านด่าน ${lob.sg} แล้ว!` : `ยังไม่ผ่านด่าน ${lob.sg}`;
  $('ends').innerHTML = team ? '' : [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${i < stars ? '#ffc21a' : '#ddd7e8'}" d="M12 1.8l3 6.7 7.2.8-5.4 4.9 1.5 7.2L12 17.8l-6.3 3.6 1.5-7.2L1.8 9.3l7.2-.8z"/></svg>`).join('');
  $('ends').hidden = team; for (let i = 0; i < stars; i++) setTimeout(() => Snd.play('star'), 300 + i * 250);
  $('endv').textContent = team ? `${s.sc[0]} : ${s.sc[1]}` : `฿${s.sc[0]}`;
  const row = (a, b) => [el('dt', { textContent: a }), el('dd', { textContent: b })];
  const mySlot = bodies[0]?.slot, earn = mySlot === undefined ? 0 : Math.max(0, Math.round(num(s.sc[team ? mySlot % 2 : 0]))); bank += earn;
  const was = Sim.levelOf(xp).lv, first = lob.sg && mySlot !== undefined && stars && !starOf(lob.sg), gain = mySlot === undefined ? 0 : earn + 25 * stars + (first ? 60 : 0); xp += gain; const up = Sim.levelOf(xp), gift = Array.from({ length: up.lv - was }, (_, i) => 40 + 10 * (was + i + 1)).reduce((a, b) => a + b, 0); bank += gift; store.set('bank', bank); store.set('xp', xp);
  if (lob.sg && mySlot !== undefined && stars > starOf(lob.sg)) { stg[lob.sg] = stars; store.set('stages', stg); } lob.won = stars > 0 ? 1 : 0; save();
  rankBox($('endx'), up.lv > was ? `เลเวลอัป! ได้โบนัส ฿${gift} และเดินเร็วขึ้น` : `+${gain} XP · อีก ${up.need - up.at} XP ขึ้นเลเวล ${up.lv + 1}`); rankBox($('rank')); if (up.lv > was) setTimeout(() => Snd.play('quest'), 1100);
  if (mySlot !== undefined) { const T0 = []; if (num(s.n?.[mySlot])) T0.push(...tally('jobs', num(s.n[mySlot]))); if (earn) T0.push(...tally('cash', earn)); if (stars === 3) T0.push(...tally('star3')); if (stars) T0.push(...tally('pass')); if (lob.slots.filter(Boolean).length > 1) T0.push(...tally('team')); if (num(s.d)) T0.push(...tally('mix', lob.job)); $('endq').textContent = T0.length ? 'งานพิเศษสำเร็จ: ' + T0.join(', ') : ''; paintDaily(); save(); }
  $('next').hidden = !host || !lob.sg || stars > 0 && lob.sg === Sim.STAGES.length - 1; $('next').textContent = stars ? `ไปด่าน ${lob.sg + 1}` : 'ลองด่านนี้อีกครั้ง'; $('again').className = $('next').hidden ? 'big' : 'big alt';
  $('endd').replaceChildren(...[...row('เข้ากระเป๋าคุณ', `+฿${earn}`), ...row('ส่งงานสำเร็จ', s.d), ...row('ลูกค้าหนี', s.m), ...heart ? row('ใจบอส', `${num(heart[1])}/${num(heart[0])}`) : [], ...ot ? row('อยู่รอด', mmss(s.t)) : team ? [] : stars < 3 ? row('ดาวถัดไป', stars === 2 && heart && s.sc[0] >= T[2] ? 'ทำหัวใจบอสให้ครบ' : '฿' + T[stars]) : [], ...lob.slots.flatMap((id, i) => row((info(id)?.nm || 'ออกไปแล้ว') + (team ? i % 2 ? ' (ฟ้า)' : ' (แดง)' : ''), `ส่ง ${num(s.n?.[i])}`))]);
  $('again').hidden = !host; $('endw').hidden = host; const k = `${lob.job}/${lob.map}`; if (stars > (best[k] || 0)) { best[k] = stars; store.set('best', best); }
}
$('again').onclick = () => { if (!host) return; lob = { ...lob, ...lob.won && lob.sg && lob.sg < Sim.STAGES.length - 1 ? stage(lob.sg + 1) : {}, ph: 'lobby', slots: lob.slots.filter(Boolean) }; G = null; if (room) room.set({ st: null }); syncLobby(); openLobby(); };
let quitAt = 0; $('quit').onclick = () => { if (performance.now() - quitAt > 2500) { quitAt = performance.now(); return toast('กด ✕ อีกครั้งเพื่อออกจากกะ'); } if (room) leave(); else { G = null; Snd.music(-1); if (learn) { learn = null; $('q0').classList.remove('learn'); lob = { ...lob, ph: 'lobby' }; return leave(); } lob.ph = 'lobby'; openLobby(); } };
const muteIcon = () => { $('mute').innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${Snd.on ? '<path d="M17 8.5a5 5 0 010 7"/>' : '<path d="M17 9l5 6m0-6l-5 6"/>'}</svg>`; $('mute').setAttribute('aria-label', Snd.on ? 'ปิดเสียง' : 'เปิดเสียง'); };
$('mute').onclick = () => { Snd.toggle(); muteIcon(); };

// ---------- controls ----------
const keys = {}, touch = { x: 0, y: 0, w: 0 }, press = [{ g: 0, t: 0, d: 0, k: 0, u: 0 }, { g: 0, t: 0, d: 0, k: 0, u: 0 }];
const MAP = { Space: [0, 'g'], KeyQ: [0, 't'], ShiftLeft: [0, 'd'], Enter: [1, 'g'], NumpadEnter: [1, 'g'], Period: [1, 't'], ShiftRight: [1, 'd'], KeyF: [0, 'k'], KeyR: [0, 'u'], Comma: [1, 'k'], KeyM: [1, 'u'] };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || screen !== 'play') return; if (/^(Arrow|Space|Enter|Slash|Period|Comma)/.test(e.code)) e.preventDefault();
  { const n = /^Digit([0-9])$/.exec(e.code); if (n && !e.repeat) { const k = +n[1]; if (k >= 1 && k <= 6) say(bodies[0], k - 1); else if (bodies[1]) say(bodies[1], { 7: 0, 8: 1, 9: 2, 0: 4 }[k]); } }
  if (!e.repeat && MAP[e.code]) { const [d, k] = MAP[e.code]; press[bodies.length > 1 ? d : 0][k] = 1; } keys[e.code] = 1;
});
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
addEventListener('pointerdown', e => { Snd.boot(); if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
{ const s = $('stick'), k = s.firstElementChild; let id = null, ox = 0, oy = 0;
  const mv = e => { if (e.pointerId !== id) return; let x = (e.clientX - ox) / 48, y = (e.clientY - oy) / 48; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } touch.x = x; touch.y = y; k.style.setProperty('--x', x * 36 + 'px'); k.style.setProperty('--y', y * 36 + 'px'); };
  s.onpointerdown = e => { id = e.pointerId; s.setPointerCapture(id); const r = s.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; k.style.left = ox - r.left + 'px'; k.style.bottom = r.bottom - oy + 'px'; mv(e); }; s.onpointermove = mv;
  s.onpointerup = s.onpointercancel = e => { if (e.pointerId !== id) return; id = null; touch.x = touch.y = 0; k.style.cssText = ''; };
  document.querySelectorAll('#btns button').forEach(b => { const a = b.dataset.b; b.onpointerdown = e => { e.preventDefault(); if (a === 'w') touch.w = 1; else press[0][a] = 1; }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (a === 'w') touch.w = 0; }; }); }
addEventListener('contextmenu', e => { if (screen === 'play') e.preventDefault(); });
function read(b) {
  const solo = bodies.length < 2, A = b.dev === 0, w = A && keys.KeyW || (solo || !A) && keys.ArrowUp, s = A && keys.KeyS || (solo || !A) && keys.ArrowDown, a = A && keys.KeyA || (solo || !A) && keys.ArrowLeft, d = A && keys.KeyD || (solo || !A) && keys.ArrowRight;
  let x = (d ? 1 : 0) - (a ? 1 : 0), y = (s ? 1 : 0) - (w ? 1 : 0), wk = A && keys.KeyE || (solo || !A) && keys.Slash; if (A && !x && !y) { x = touch.x; y = touch.y; } if (A && touch.w) wk = 1;
  const p = press[b.dev], o = { x, y, w: wk ? 1 : 0, g: p.g, t: p.t, dash: p.d, k: p.k, u: p.u }; p.g = p.t = p.d = p.k = p.u = 0; return o;
}

// ---------- quick phrases ----------
const EMO = ['ช่วยด้วย!', 'ขออันนี้หน่อย', 'ส่งมาทางนี้!', 'ระวัง!', 'เยี่ยมมาก!', 'ขอโทษที', 'ได้เลย!'];
function say(b, k) {
  if (!b || clock < 0 || performance.now() - (b.sayAt || 0) < 500) return; b.sayAt = performance.now(); emoShow(false); let ic = '';
  if (k === 1 && snap) ic = CK(Guide.next(View.L, snap, b, CK(snap.h[b.slot]), clock, b.slot).ic || '');
  b.em = [(b.em?.[0] || 0) % 999 + 1, k, ic]; if (k < 3 && host) bots.forEach((o, i) => setTimeout(() => { if (bots.includes(o)) o.em = [(o.em?.[0] || 0) % 999 + 1, 6, '']; }, 600 + i * 350));
}
const emoShow = v => { $('emo').hidden = !v; $('talk').setAttribute('aria-expanded', v); };
$('talk').innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h14a3 3 0 013 3v7a3 3 0 01-3 3h-7l-5 4v-4H5a3 3 0 01-3-3V7a3 3 0 013-3z"/></svg>';
$('talk').onclick = () => emoShow($('emo').hidden); $('emo').append(...EMO.slice(0, 6).map((t, i) => el('button', { onclick: () => { say(bodies[0], i); emoShow(false); } }, t, el('kbd', { textContent: i + 1 }))));

// ---------- words for whatever is in front of you ----------
const FL = { a: 'ทิวลิปแดง', b: 'ทานตะวัน', c: 'ลาเวนเดอร์' }, CL = { a: 'เสื้อขาว', b: 'ถุงเท้าชมพู', c: 'ผ้าขนหนูฟ้า' }, GD = { a: 'โคมไฟ', b: 'หุ่นยนต์', c: 'หนังสือ', d: 'แก้ว' }, PT = { r: 'สีแดง', y: 'สีเหลือง', b: 'สีน้ำเงิน' };
const srcName = c => c === 'd0' ? 'ก้อนแป้ง' : c[0] === 'q' ? Guide.PZ[c[1]] : c === 'C' ? 'แก้วเปล่า' : c === 'o0' ? 'ไข่มุกดิบ' : c === 'o2' ? 'เยลลี่' : c[0] === 'N' ? Guide.ND[c[1]] : c[0] === 'G' ? Guide.NT[c[1]] : c[0] === 'm' ? Guide.PN[c[1]] : c[0] === 'r' ? 'โบว์สี' + { 1: 'แดง', 2: 'ฟ้า', 3: 'เขียว' }[c[1]] : c === 'K' ? 'กล่องเปล่า' : c === 't0' ? 'ยางแบน' : c === 'e0' ? 'เศษเหล็ก' : c[0] === 'l' ? CL[c[1]] : c[0] === 'g' ? GD[c[1]] : c[0] === 's' ? 'เมล็ด' + FL[c[1]] : PT[c[1]];
function hint(b, h) {
  const L = View.L, s = Sim.target(L, b); if (!s) return h ? 'หยิบ/วาง: วางลงพื้น · โยน: ปาไปข้างหน้า' : ''; const q = snap.s.find(q => q[0] === s.n) || [0, 0, 0, ''], it = q[3] ? q[3].split(',') : [], k = s.k, job = L.job;
  if (k === 'src') return h ? '' : 'หยิบ ' + srcName(s.a);
  if (k === 'washer' || k === 'dryer') { const n = k === 'washer' ? 'เครื่องซัก' : 'เครื่องอบ'; return q[1] === 1 ? n + 'กำลังทำงาน' : q[1] === 2 ? h ? 'มือไม่ว่าง' : 'หยิบผ้าออก' : h ? (h[0] === 'l' && h[2] === (k === 'washer' ? '0' : '1') ? 'ใส่' + n : n === 'เครื่องซัก' ? 'ใส่ได้เฉพาะผ้าที่ยังไม่ซัก' : 'ใส่ได้เฉพาะผ้าเปียก') : it.length ? 'ทำงาน: เปิด' + n : n + ' ใส่ได้ 2 ชิ้น'; }
  if (k === 'blow') return q[1] === 1 ? 'กำลังเป่าขน' : q[1] === 2 ? h ? 'มือไม่ว่าง' : 'อุ้มน้องออก' : h ? /^m.1/.test(h) ? 'พาเข้าตู้เป่าขน' : 'รับเฉพาะน้องที่อาบแล้ว' : 'ตู้เป่าขน';
  if (k === 'oven') return q[1] === 1 ? 'กำลังอบ' : q[1] === 2 ? h ? 'มือไม่ว่าง' : it[0] === 'zx' ? 'เอาพิซซ่าไหม้ออก' : 'หยิบพิซซ่าออก' : h ? /^y./.test(h) ? 'ใส่เตาอบ' : 'เตาอบ รับแป้งที่ใส่หน้าแล้ว' : 'เตาอบ';
  if (k === 'pot') { const n = job.id === 'boba' ? 'ไข่มุก' : 'เส้น'; return q[1] === 1 ? `กำลังต้ม${n}` : q[1] === 2 ? h ? Sim.combine(h, it[0]) ? `ตัก${n}ใส่` : job.id === 'boba' ? 'ถือแก้วที่กดชาแล้วมาตัก' : 'ถือชามสะอาดมาตัก' : `หยิบ${n}ออก` : h && /^(o0|N.0)$/.test(h) ? 'ใส่ลงหม้อ' : `หม้อต้ม${n}`; }
  if (k === 'tea') return (h === 'C' ? 'กด' : 'ถือแก้วเปล่ามากด') + Guide.TEA[s.a]; if (k === 'rack') return h ? h === 'U1' ? 'เก็บชามเข้าชั้น' : /^N.1$/.test(h) && it.length ? 'ใส่เส้นลงชาม' : 'ชั้นวางชามสะอาด' : it.length ? 'หยิบชามสะอาด' : 'ชามหมด ไปล้างก่อน'; if (k === 'ret') return h ? 'จุดคืนชาม' : it.length ? 'หยิบชามเปื้อน' : 'จุดคืนชาม ยังไม่มีชามเปื้อน';
  if (Sim.HOLD[k]) { const p = Sim.process(job, s, it[0]); if (p) return 'กดทำงานค้างไว้'; if (it.length) return h ? Sim.combine(h, it[0]) ? 'รวมกัน' : '' : 'หยิบขึ้น'; if (h && k !== 'table') return Sim.process(job, s, h) ? 'วาง' : { work: { wash: 'โต๊ะพับ รับผ้าแห้ง', ware: 'เครื่องปิดเทป รับกล่องที่ใส่ของแล้ว', bloom: 'โต๊ะริบบิ้น รับดอกไม้', pet: 'โต๊ะตัดขน รับน้องที่ขนแห้งแล้ว', pizza: 'โต๊ะนวด รับก้อนแป้ง', boba: 'เครื่องซีลฝา รับแก้วที่กดชาแล้ว', noodle: 'หม้อซุป รับชามที่ใส่เครื่องแล้ว' }[job.id], sink: 'อ่างล้าง รับชามเปื้อน', tub: 'อ่างอาบน้ำ รับน้องที่ยังไม่อาบ', stamp: 'แท่นตีตรา รับกล่องที่ปิดเทปแล้ว', pump: 'ปั๊มลม รับยางแบน', weld: 'แท่นเชื่อม รับเศษเหล็ก' }[k]; return h ? 'วาง' : ''; }
  if (k === 'bin' && h && /^[mn]/.test(h)) return h[0] === 'n' ? 'ถอดโบว์ออก' : 'น้องไม่ใช่ขยะ!'; if (k === 'bin' && h && /^[US]../.test(h)) return 'เททิ้ง เก็บชามไว้'; if (k === 'bin' && h && h[0] === 'U') return 'ชามห้ามทิ้ง เอาไปล้าง'; if (k === 'bin') return h && h[0] !== 'c' ? 'ทิ้ง' : ''; if (k === 'tap') return h && h[0] === 'c' ? 'หยิบ/วาง: เติมน้ำ' : 'ก๊อกน้ำ ถือบัวมาเติม'; if (k === 'out') return s.a && L.seats ? snap.o.some(o => o[4] === +s.a) ? 'ส่งให้ลูกค้าคนที่ ' + s.a : 'ช่องลูกค้า ' + s.a : s.a ? Sim.PLACES[s.a].name : h ? 'ส่งงาน' : 'ช่องส่งงาน';
  if (k === 'dock') return Sim.dockOpen(+s.a, clock, View.L) ? h ? View.L.src.homes ? 'ส่งของที่บ้านนี้' : 'ส่งขึ้นรถ' : 'ประตูรถเปิดอยู่' : 'ประตูปิด รอไฟเขียว';
  if (k === 'plot') return [h && h[0] === 's' ? 'ปลูก' : 'แปลงว่าง', h && h[0] === 'c' ? h === 'c0' ? 'น้ำหมด ไปเติมที่ก๊อก' : 'กดทำงานค้างเพื่อรดน้ำ' : 'ต้องรดน้ำ', 'กำลังโต', 'เก็บดอกไม้', 'เหี่ยวแล้ว ถอนไปทิ้ง'][q[1]];
  if (k === 'bay') return !it.length ? 'รอรถคันถัดไป' : it.every(c => c[0] === '!') ? 'กดทำงานค้างเพื่อขันน็อตส่งมอบ' : h && it.includes(h) ? 'ใส่ให้รถ' : 'รถยังขาดของอยู่'; return '';
}

// ---------- on-screen info ----------
const mmss = s => { s = Math.max(0, Math.ceil(num(s))); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; }, ordEls = new Map();
function needIcons(n) { if (/^[!tep]/.test(n)) return n.split(',').map(c => [c.replace('!', ''), c[0] === '!']); if (n[0] === 'n') return [[n[2] === '0' ? `m${n[1]}3` : n, 0]]; if ('zES'.includes(n[0])) return [[n, 0], ...n[0] === 'z' ? [...n.slice(1)].map(c => ['q' + c, 0]) : n[0] === 'S' ? [['N' + n[1] + '0', 0], ['G' + n[2], 0]] : n[2] === '0' ? [] : [['o' + n[2], 0]]]; if (n[0] === 'F') return [...n.slice(1)].map(c => ['F' + c, 0]); if (n[0] === 'Z') return [...n.slice(1, -1)].map(c => ['g' + c, 0]); return [...n.slice(1)].map(c => ['f' + c, 0]); }
$('stars').after(el('div', { id: 'evt', hidden: true }));
function hud() {
  const s = snap; $('time').textContent = mmss(s.l); $('time').classList.toggle('low', s.l < 20);
  const team = lob.mode === 1; $('score').textContent = team ? `${s.sc[0]} : ${s.sc[1]}` : '฿' + s.sc[0];
  if (lob.mode === 0 || lob.mode === 3) { const T = Sim.targets(lob.slots.length, lob.job, lob.map, lob.sg); $('stars').innerHTML = `<i style="width:${Math.min(100, num(s.sc[0]) / T[2] * 100)}%"></i>` + T.slice(0, 2).map(v => `<u style="left:${v / T[2] * 100}%"></u>`).join(''); } $('stars').hidden = lob.mode !== 0 && lob.mode !== 3;
  const seen = new Set();
  s.o.forEach(o => {
    seen.add(o[0]); let e = ordEls.get(o[0]);
    if (!e || e.need !== o[1] || e.vip !== num(o[5])) { const n = el('div', { className: 'ord' }), d = el('div', {}, ...needIcons(o[1]).map(([c, k]) => { const i = pic(c); if (k) i.className = 'ok'; return i; })); let lab = null; if (o[1][0] === 'Z') { const z = o[1].slice(-1); lab = el('p', { textContent: View.L.src.homes ? Sim.PLACES[z].name : (View.L.seats ? 'ตรา' : 'รถ') + { 1: 'แดง', 2: 'ฟ้า', 3: 'เขียว' }[z] }); lab.style.background = { 1: '#c92f26', 2: '#1f66c0', 3: '#1c7f43' }[z]; } else if (o[4] && !View.L.src.city && !View.L.seats) { lab = el('p', { textContent: 'ช่อง ' + o[4] }); lab.style.background = '#4b5763'; } if (o[1][0] === 'n') { lab = el('p', { textContent: o[1][2] === '0' ? 'ไม่ผูกโบว์' : 'โบว์' + { 1: 'แดง', 2: 'ฟ้า', 3: 'เขียว' }[o[1][2]] }); lab.style.background = { 0: '#4b5763', 1: '#c92f26', 2: '#1f66c0', 3: '#1c7f43' }[o[1][2]]; } if (o[4] && (View.L.src.city || View.L.seats) && Sim.PLACES[o[4]]) { const w = el('p', { textContent: View.L.seats ? (View.L.job.id === 'fix' ? 'ช่อง ' : 'ลูกค้า ') + o[4] : Sim.PLACES[o[4]].name }); w.style.background = { 4: '#a86400', 6: '#c22f70' }[o[4]] || new THREE.Color(Sim.PLACES[o[4]].c).multiplyScalar(.72).getStyle(); n.append(w); } if (num(o[5])) { n.classList.add('vip'); n.append(el('p', { className: 'gold', textContent: o[5] === 2 ? 'บอสสั่ง' : 'VIP x2.5' })); } if (lab) n.append(lab); n.append(d, el('i')); if (e) { e.n.replaceWith(n); n.style.animation = 'none'; } else $('orders').append(n); e = { need: o[1], vip: num(o[5]), n }; ordEls.set(o[0], e); }
    const k = o[2] / o[3]; e.n.lastChild.style.cssText = `--w:${Math.max(0, k * 100)}%;--k:${k > .5 ? '#2fae4e' : k > .22 ? '#f59f00' : '#e8372c'}`; e.n.classList.toggle('hot', k < .15);
  });
  const z = Array.isArray(s.z) ? s.z : null, v = Array.isArray(s.v) ? Sim.EVENTS[inR(s.v[0], 4)] : null, E = $('evt'), key = z ? 'z' + z : v ? v.name + s.v[1] : ''; E.hidden = !key;
  if (E.dataset.k !== key) { E.dataset.k = key; E.className = z ? 'boss' : ''; E.replaceChildren(...z ? [el('b', { textContent: num(z[1]) >= num(z[0]) ? 'บอสถูกใจ!' : 'ใจบอส' }), ...Array.from({ length: inR(z[0], 9) }, (_, i) => el('i', { className: i < num(z[1]) ? 'on' : '' }))] : v ? [el('b', { textContent: v.name }), ` ${num(s.v[1])}`] : []); }
  ordEls.forEach((e, k) => { if (!seen.has(k)) { e.n.remove(); ordEls.delete(k); } });
}
const ov = $('ov'), cx = ov.getContext('2d'); let dpr = 1; const pics = {};
const small = c => { if (!pics[c]) { pics[c] = new Image(); pics[c].src = View.icon(c); } return pics[c]; };
let dimK = 0; const dimC = document.createElement('canvas');
function overlay(who, dt) {
  const W = innerWidth, H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); if (ov.width !== Math.round(W * dpr) || ov.height !== Math.round(H * dpr)) { ov.width = Math.round(W * dpr); ov.height = Math.round(H * dpr); }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); if (screen !== 'play' && screen !== 'end' || !snap) return;
  const L = View.L, [ax] = View.project(0, 0, L.H / 2), [bx] = View.project(L.W, 0, L.H / 2), u = Math.max(26, (bx - ax) / L.W), t = performance.now() / 1000;
  const ev = Array.isArray(snap.v) && screen === 'play' ? snap.v[0] : -1; dimK += ((ev === 0 ? 1 : 0) - dimK) * Math.min(1, dt * 6);
  if (dimK > .02) {                                                // blackout: only a pool of light around each worker
    const D = dimC; if (D.width !== (W >> 1) || D.height !== (H >> 1)) { D.width = W >> 1; D.height = H >> 1; } const c = D.getContext('2d'); c.setTransform(.5, 0, 0, .5, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.fillStyle = `rgb(24 18 48/${.86 * dimK})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'destination-out';
    who.forEach(p => { if (!p || p.z > 0) return; const [x, y] = View.project(p.x, .6, p.y), q = u * 2.7, g = c.createRadialGradient(x, y, q * .25, x, y, q); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }); cx.drawImage(D, 0, 0, W, H);
  }
  if (ev === 1) { cx.strokeStyle = 'rgb(190 225 245/.55)'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 197.3 + t * 160) % (W + 80) - 40, y = (i * 311.7 + t * (820 + i % 5 * 60)) % (H + 60) - 30; cx.moveTo(x, y); cx.lineTo(x + 5, y + 22); } cx.stroke(); }
  if (ev === 3) { const g = cx.createLinearGradient(0, 0, 0, H * .3); g.addColorStop(0, 'rgb(255 208 80/.38)'); g.addColorStop(1, 'transparent'); cx.fillStyle = g; cx.fillRect(0, 0, W, H * .3); }
  const bar = (x, y, p, c, w = u * .95) => { const h = Math.max(7, u * .16); cx.fillStyle = '#5b3566'; cx.beginPath(); cx.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, h); cx.fill(); cx.fillStyle = c; cx.beginPath(); cx.roundRect(x - w / 2, y, Math.max(h, w * Math.min(1, p)), h, h); cx.fill(); };
  const bubble = (x, y, codes) => { const z = u * .62, w = codes.length * z + 8; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(x - w / 2, y - z - 4, w, z + 8, 9); cx.fill(); codes.forEach(([c, d], i) => { cx.globalAlpha = d ? .3 : 1; const im = small(c); if (im.complete) cx.drawImage(im, x - w / 2 + 4 + i * z, y - z, z, z); cx.globalAlpha = 1; if (d) { cx.strokeStyle = '#1c9a4b'; cx.lineWidth = 4; cx.beginPath(); const a = x - w / 2 + 4 + i * z; cx.moveTo(a + z * .25, y - z * .45); cx.lineTo(a + z * .45, y - z * .25); cx.lineTo(a + z * .8, y - z * .75); cx.stroke(); } }); };
  const mark = (x, y, s, c) => { const r = u * .24; cx.fillStyle = c; cx.beginPath(); cx.arc(x, y + Math.sin(t * 7) * 3, r, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.font = `600 ${r * 1.5}px Mali`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(s, x, y + 1 + Math.sin(t * 7) * 3); };
  const topOf = s => s.k === 'bay' ? .12 : s.k === 'plot' ? .45 : .7;   // height of the selection outline
  // Progress sits at the foot of the station. Where the foot is hidden (another counter right in front) or is the outline itself (car bays), it sits just inside the front edge.
  const progress = (s, p, c) => {
    const X = s.x + s.w / 2, z = s.y + s.h, up = Sim.height(L, s.x + .5, s.y + .5), front = L.tiles[z * L.W + s.x], inside = s.k === 'bay' || front?.k === 'solid' && !front.hid;
    const at = x => View.project(x, inside ? topOf(s) : .1, z, up), [x, y] = at(X), w = Math.min(u * .95, (at(X + .5)[0] - at(X - .5)[0]) * .84);
    bar(x, inside ? y - Math.max(7, u * .16) - Math.max(3, u * .07) - 3 : y - u * .1, p, c, w);
  };
  snap.s.forEach(q => {
    const s = L.st[q[0]]; if (!s) return; const X = s.x + s.w / 2, Z = s.y + s.h / 2, [x, y] = View.project(X, s.k === 'bay' ? 1.5 : 1.25, Z), it = q[3] ? q[3].split(',') : [], prog = (p, c) => progress(s, p, c);
    if (s.k === 'washer' || s.k === 'dryer') { if (q[1] === 1) prog(q[2], s.k === 'washer' ? '#5fd0f5' : '#ffb35c'); if (q[1] === 0 && it.length) bubble(x, y, it.map(c => [c, 0])); if (q[1] === 2 && it[0] !== 'lx') { if (s.k === 'dryer' && q[2] > .35) { if (q[2] < .7 || t * 5 % 1 < .6) mark(x, y - 6, '!', '#e8372c'); prog(q[2], '#e8372c'); } else mark(x, y - 6, '✓', '#1c9a4b'); } }
    else if (s.k === 'blow') { if (q[1] === 1) prog(q[2], '#ffb35c'); if (q[1] === 2) { if (q[2] < .5) mark(x, y - u * .5, '✓', '#1c9a4b'); else { if (q[2] < .75 || t * 5 % 1 < .6) mark(x, y - u * .5, '!', '#e8372c'); prog(q[2], '#e8372c'); } } }
    else if (s.k === 'oven' || s.k === 'pot') { const bad = /x$/.test(it[0] || ''); if (q[1] === 1) prog(q[2], s.k === 'oven' ? '#ffa53d' : '#5fd0f5'); if (q[1] === 2 && !bad) { if (q[2] < .5) mark(x, y - u * .5, '✓', '#1c9a4b'); else { if (q[2] < .75 || t * 5 % 1 < .6) mark(x, y - u * .5, '!', '#e8372c'); prog(q[2], '#e8372c'); } } }
    else if (s.k === 'rack' && !it.length) mark(x, y - 6, '0', '#e8372c');
    else if (s.k === 'plot') { const [a, b] = View.project(X, 1.5, Z); if (q[1] === 1) q[2] ? prog(q[2], '#5fd0f5') : bubble(a, b + 6, [['c3', 0]]); if (q[1] === 2) prog(q[2], '#7ddb6b'); if (q[1] === 3 && q[2] > .55) mark(a, b - 8, '!', '#e8372c'); }
    else if (s.k === 'bay') { if (it.length) { const all = it.every(c => c[0] === '!'); if (all) q[2] ? prog(q[2], '#ffd84d') : mark(x, y - 6, '✓', '#1c9a4b'); else bubble(x, y, needIcons(q[3])); } }
    else if (q[2] > 0) prog(q[2], '#ffd84d');
  });
  // what each waiting customer wants, with their number and how long they will still wait
  if (L.seats) [...snap.o].sort((a, b) => a[4] - b[4]).forEach(o => {
    const e = View.guests.get(o[0]); if (!e || !e.here || screen !== 'play' || L.src.zones && !bodies.some(b => b.x > L.src.zones[1][0])) return; const k = o[2] / o[3], z = u * .56, cs = /^[zESn]/.test(o[1]) ? needIcons(o[1]).slice(0, 1) : needIcons(o[1]), w = Math.max(u * .9, cs.length * z + 10), h = z + 17, [x0, y0] = View.project(e.x + .55, 1.15, e.y), x = Math.min(x0, W - w - 4), y = y0 - h / 2 + (k < .22 ? Math.sin(t * 24) * 2 : 0), c = Sim.PLACES[o[4]].c;
    cx.fillStyle = cx.strokeStyle = o[5] ? '#ffc21a' : c; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x + 2, y + h * .35); cx.lineTo(x - 8, y + h / 2); cx.lineTo(x + 2, y + h * .65); cx.fill(); cx.beginPath(); cx.roundRect(x, y, w, h, 10); cx.fillStyle = '#fffaf5'; cx.fill(); cx.stroke();
    cs.forEach(([q, d], i) => { const im = small(q); cx.globalAlpha = d ? .3 : 1; if (im.complete) cx.drawImage(im, x + w / 2 + (i - cs.length / 2) * z, y + 3, z, z); }); cx.globalAlpha = 1;
    cx.fillStyle = '#e6dcea'; cx.beginPath(); cx.roundRect(x + 6, y + h - 10, w - 12, 6, 3); cx.fill(); cx.fillStyle = k > .5 ? '#2fae4e' : k > .22 ? '#f59f00' : '#e8372c'; cx.beginPath(); cx.roundRect(x + 6, y + h - 10, Math.max(6, (w - 12) * Math.min(1, k)), 6, 3); cx.fill();
    cx.fillStyle = c; cx.beginPath(); cx.arc(x + 2, y + 2, 10, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.font = '700 13px Mali'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(o[4], x + 2, y + 3);
  });
  if (snap.c && snap.c[1] > .8) { const s = L.st[snap.c[0]], [x, y] = View.project(s.x + .5, 1.9, s.y + .5); bar(x, y - 12, (snap.c[1] - .8) / 4.7, '#e8372c'); }
  const mine = bodies[0]; bodies.forEach(b => { if (b.dead > 0 || clock < -9) return; const s = Sim.target(L, b); if (!s) return; const top = topOf(s), P = [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]].map(c => View.project(s.x + c[0], top, s.y + c[1], Sim.height(L, s.x + .5, s.y + .5))); cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(3, u * .07); cx.lineJoin = 'round'; cx.beginPath(); P.forEach((p, i) => i ? cx.lineTo(...p) : cx.moveTo(...p)); cx.closePath(); cx.stroke(); });
  who.forEach((p, i) => { if (!p || lob.slots.length < 2 && !p.big || p.z > 0) return; const [x, y] = View.project(p.x, 2.08, p.y); cx.font = '700 14px Mali'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const w = cx.measureText(p.nm).width + 14; cx.fillStyle = p.big ? '#3b3440' : lob.mode === 1 ? i % 2 ? '#1f66c0' : '#c92f26' : p.me ? '#5b3566' : 'rgb(91 53 102/.62)'; cx.beginPath(); cx.roundRect(x - w / 2, y - 22, w, 21, 7); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(p.nm, x, y - 11); });
  who.forEach((p, i) => {                                           // speech bubbles
    if (!p || !p.em || !p.b) return; if (p.b.emN !== p.em[0]) { p.b.emN = p.em[0]; p.b.emT = 2.6; Snd.play('pop'); } if (!((p.b.emT -= dt) > 0)) return;
    const [x, y0] = View.project(p.x, 2.08, p.y), k = Math.min(1, (2.6 - p.b.emT) * 7), y = y0 - (lob.slots.length > 1 ? 28 : 4), im = p.em[2] ? small(p.em[2]) : null; cx.save(); cx.translate(x, y); cx.scale(k, k); cx.font = '700 16px Mali'; cx.textAlign = 'left'; cx.textBaseline = 'middle';
    const t = EMO[p.em[1]], tw = cx.measureText(t).width, w = tw + 24 + (im ? 38 : 0), h = im ? 44 : 34, c = View.COLORS[p.color]; cx.fillStyle = '#fffaf5'; cx.strokeStyle = c; cx.lineWidth = 4; cx.beginPath(); cx.roundRect(-w / 2, -h - 9, w, h, 14); cx.stroke(); cx.fill(); cx.beginPath(); cx.moveTo(-8, -10); cx.lineTo(0, 0); cx.lineTo(8, -10); cx.fill(); cx.fillStyle = '#5b3566'; cx.fillText(t, -w / 2 + 12, -h / 2 - 8); if (im?.complete) cx.drawImage(im, w / 2 - 46, -h - 7, 40, 40); cx.restore();
  });
  cityMap(who, t);
  floats = floats.filter(f => (f.t += dt) < 1.4); floats.forEach(f => { const [x, y] = View.project(f.x, 1.5 + f.t, f.y); cx.font = `600 ${Math.round(u * .62)}px Mali`; cx.textAlign = 'center'; cx.lineWidth = 6; cx.strokeStyle = '#5b3566'; cx.lineJoin = 'round'; cx.globalAlpha = Math.min(1, (1.4 - f.t) * 3); cx.strokeText(f.s, x, y); cx.fillStyle = f.c; cx.fillText(f.s, x, y); cx.globalAlpha = 1; });
}
// ---------- city map ----------
// Streets, the six addresses and everybody on the road. Addresses with a waiting order are filled in, the one you are heading for pulses.
let mapImg = null, mapL = null;
function cityMap(who, t) {
  const L = View.L; if (!L.src.city || L.seats || screen !== 'play') return; const W = innerWidth, H = innerHeight, port = W <= 820 && H > W, tch = document.body.classList.contains('touch'), z = port ? 3.7 : H < 480 ? 3.2 : 5, w = L.W * z, h = L.H * z, X = !port && tch ? 14 : W - w - 16, Y = port ? 300 : tch ? 96 : 118;
  if (mapL !== L) { mapL = L; mapImg = document.createElement('canvas'); const q = 10, c = mapImg.getContext('2d'); mapImg.width = L.W * q; mapImg.height = L.H * q; c.fillStyle = '#a5e07f'; c.fillRect(0, 0, L.W * q, L.H * q); c.fillStyle = View.wall; c.fillRect(0, 3 * q, 12 * q, 9 * q); c.fillStyle = '#fff6e0'; c.fillRect(q, 4 * q, 10.5 * q, 7 * q); L.tiles.forEach((k, i) => { const x = i % L.W, y = i / L.W | 0; if (x < 12) return; if (k.k === 'road') { c.fillStyle = '#8b97c4'; c.fillRect(x * q, y * q, q + .5, q + .5); } else if (k.k === 'floor') { c.fillStyle = '#ffe0ae'; c.fillRect(x * q, y * q, q + .5, q + .5); } }); c.fillStyle = '#6d78a5'; c.fillRect(21 * q, 0, 2 * q, L.H * q); c.fillStyle = '#c9a77f'; c.fillRect(31.3 * q, 0, 1.4 * q, L.H * q); c.fillStyle = '#7a5a40'; for (let y = 0; y < L.H; y += .8) c.fillRect(31.3 * q, y * q, 1.4 * q, 2); }
  cx.save(); cx.fillStyle = '#fffaf5'; cx.beginPath(); cx.roundRect(X - 5, Y - 5, w + 10, h + 10, 11); cx.fill(); cx.beginPath(); cx.roundRect(X, Y, w, h, 7); cx.clip(); cx.drawImage(mapImg, X, Y, w, h);
  (L.src.cars || []).forEach(c => { const [a, b] = Sim.car(c, clock), l = c.hl || 1.15; cx.fillStyle = c.train ? '#e8443a' : '#ffffff'; cx.fillRect(X + (a - (c.train ? .55 : .4)) * z, Y + (b - l) * z, (c.train ? 1.1 : .8) * z, l * 2 * z); }); cx.restore();
  const goal = adv[0] && L.st.find(s => (s.k === 'out' || s.k === 'dock') && Math.hypot(s.x + .5 - adv[0].x, s.y + .5 - adv[0].y) < .1), dot = (x, y, r, f, b, lw = 2) => { cx.beginPath(); cx.arc(X + x * z, Y + y * z, r, 0, 7); cx.fillStyle = f; cx.fill(); cx.lineWidth = lw; cx.strokeStyle = b; cx.stroke(); };
  L.st.forEach(s => { if (s.k !== 'out' && s.k !== 'dock') return; const c = Sim.PLACES[s.a].c, on = snap.o.some(o => s.k === 'dock' ? o[1].slice(-1) === s.a : o[4] === +s.a), y = Math.max(.9, Math.min(L.H - .9, s.y + .5)); if (s === goal) { cx.globalAlpha = .45; dot(s.x + .5, y, z * (1.5 + Math.sin(t * 6) * .5), c, c); cx.globalAlpha = 1; } dot(s.x + .5, y, on ? z * 1.05 : z * .6, c, '#ffffff', on ? 2 : 1); });
  who.forEach(p => { if (p && !(p.z > 0) && !p.big) dot(p.x, p.y, p.me ? z * .95 : z * .7, View.COLORS[p.color], p.me ? '#3f2349' : '#ffffff', p.me ? 2.5 : 1.5); });
}
const FXC = { cash: ['#ffd84d', '#ff8fb8', '#8fe0ff'], done: ['#ffffff', '#ffd84d'], ding: ['#ffffff', '#8fe3ff'], bad: ['#6b5a48', '#8d8468'], splash: ['#8fdcf5', '#ffffff'], water: ['#5fd0f5'], shoo: ['#2f3142', '#454860'] };
function events() {
  for (const e of snap.e) { if (e[0] <= evSeen) continue; evSeen = e[0]; const [, k, x, y, v] = e; Snd.play(k); if (FXC[k] && x) View.burst(x, .9, y, FXC[k], k === 'cash' ? 26 : 9, k === 'cash' ? 4 : 2.4);
    if (k === 'cash') floats.push({ x, y, t: 0, s: '+฿' + num(v), c: '#ffd84d' }); if (k === 'dish' && num(snap.s.find(q => View.L.st[q[0]].k === 'rack')?.[3]?.length) === 0) notify('ชามหมดแล้ว รีบล้างชาม', 'U0', '#8fd3ea'); if (k === 'miss') floats.push({ x, y, t: 0, s: 'ลูกค้าหนี!', c: '#ff8d85' }); if (k === 'crow') notify('นกมาแล้ว วิ่งไปไล่เร็ว', 'crow', '#ff8fa0'); if (k === 'order') { const o = snap.o.at(-1); if (o) notify((View.L.seats ? 'ลูกค้ามาแล้ว! ' : 'งานใหม่! ') + orderName(o[1]), needIcons(o[1])[0][0], '#8fdcc8'); } if (k === 'gift') notify('กล่องของขวัญมาแล้ว รีบไปเก็บ', 'B0', '#ff8fb8'); if (k === 'got') floats.push({ x, y, t: 0, s: 'ได้' + (Sim.ITEMS[v]?.name || 'ของ'), c: '#ffffff' }); if (k === 'skill') { floats.push({ x, y, t: 0, s: (Sim.SKILLS[v]?.name || '') + '!', c: '#ff9fc4' }); View.burst(x, .8, y, ['#ffd84d', '#ff8fb8', '#8fe0ff'], 22, 4); } if (k === 'item') { floats.push({ x, y, t: 0, s: (Sim.ITEMS[v]?.name || '') + '!', c: '#8fe0ff' }); View.burst(x, .8, y, ['#8fe0ff', '#ffffff'], 18, 3.5); } if (k === 'x2') floats.push({ x, y: y - .6, t: 0, s: 'x2', c: '#6fd98a' });
    if (k === 'evt') { const E = Sim.EVENTS[inR(v, 4)]; notify(E.name + '! ' + E.desc, null, ['#b58cf0', '#8fd3ea', '#ffd257', '#ffd257'][inR(v, 4)]); } if (k === 'boss') notify('บอสสั่งงานเอง ทำใบสีทองให้ทัน', null, '#ffd257'); if (k === 'heart') floats.push({ x, y: y - .6, t: 0, s: 'บอสชอบ!', c: '#ff9fc4' }); if (k === 'bossno') notify('บอสไม่พอใจ เสียหัวใจ 1 ดวง', null, '#ff8fa0'); if (k === 'bossok') { notify('ชนะใจบอสแล้ว! +฿50', null, '#ffd257'); View.burst(x, 1.2, y, ['#ff6f91', '#ffd84d', '#ffffff'], 30, 4.5); } if (k === 'splat') floats.push({ x, y, t: 0, s: 'เปื้อนโคลน!', c: '#e8c39a' }); if (k === 'hop') floats.push({ x, y, t: 0, s: 'น้องหนี!', c: '#ffd257' });
    if (k === 'shove') floats.push({ x, y, t: 0, s: v ? 'กระเด็น!' : 'โอ๊ะ!', c: '#ffd257' }); if (k === 'slip') floats.push({ x, y, t: 0, s: 'ลื่น!', c: '#ffd84d' }); if (k === 'steal') floats.push({ x, y, t: 0, s: 'โดนฉก!', c: '#ff8d85' }); if (k === 'glue') { const me = bodies[0]?.slot; notify(me === undefined ? 'กาวหนืดมาแล้ว!' : me % 2 === v ? 'โดนกาวหนืด! เดินช้า 6 วินาที' : 'คู่แข่งติดกาว รีบทำแต้ม!', 'i8', '#c9f08a'); }
    if (k === 'qnew') notify('เควสโบนัสมาแล้ว!', null, '#ffd257'); if (k === 'quest') { notify('เควสสำเร็จ! +฿' + num(v), null, '#ffd257'); View.burst(x, 1.2, y, ['#ffd84d', '#ff8fb8', '#8fe0ff', '#ffffff'], 30, 4.5); } }
}

// ---------- quests ----------
let guideOn = store.get('guide', 1), adv = [], advAt = 0, notes = [], noteT = 0;
$('help').onclick = () => { guideOn = guideOn ? 0 : 1; store.set('guide', guideOn); helpBtn(); toast(guideOn ? 'เปิดลูกศรช่วยเหลือแล้ว' : 'ปิดลูกศรช่วยเหลือแล้ว'); }; const helpBtn = () => $('help').setAttribute('aria-pressed', !!guideOn); helpBtn();
const keyOf = (b, a) => !a || document.body.classList.contains('touch') ? [] : [el('kbd', { textContent: bodies.length > 1 && b.dev ? { g: 'Enter', w: '/' }[a] : { g: 'Space', w: 'E' }[a] })];
const orderName = n => /^[!tep]/.test(n) ? 'ซ่อมรถ' : n[0] === 'n' ? Guide.PN[n[1]] + (n[2] === '0' ? ' ไม่ผูกโบว์' : ' โบว์' + { 1: 'แดง', 2: 'ฟ้า', 3: 'เขียว' }[n[2]]) : n[0] === 'z' ? 'พิซซ่า' + [...n.slice(1)].map(c => Guide.PZ[c]).filter((c, i, a) => a.indexOf(c) === i).join('+') : n[0] === 'E' ? Guide.TEA[n[1]] + { 0: '', 1: ' ไข่มุก', 2: ' เยลลี่' }[n[2]] : n[0] === 'S' ? Guide.ND[n[1]] + Guide.NT[n[2]] : n[0] === 'F' ? 'ซักพับ ' + (n.length - 1) + ' ชิ้น' : n[0] === 'Z' ? (View.L.src.homes ? 'ส่ง' + Sim.PLACES[n.slice(-1)].name : (View.L.seats ? 'แพ็กตรา' : 'แพ็กส่งรถ') + { 1: 'แดง', 2: 'ฟ้า', 3: 'เขียว' }[n.slice(-1)]) : 'ช่อดอกไม้ ' + (n.length - 1) + ' ดอก';
function notify(txt, ic, k) { if (notes.length < 3) notes.push([txt, ic, k]); }
function noteTick(dt) { noteT -= dt; if (noteT < .3) $('note').classList.remove('on'); if (noteT <= 0 && notes.length) { const [t, ic, k] = notes.shift(); $('note').replaceChildren(...ic ? [pic(ic)] : [], el('span', { textContent: t })); $('note').style.setProperty('--k', k); $('note').classList.add('on'); noteT = 2; } }
function quests() {
  const L = View.L, steps = Guide.STEPS[L.job.id]; adv = [];
  [0, 1].forEach(n => {
    const b = bodies[n], box = $('q' + n); if (!b || !guideOn || !snap || snap.x || b.dead > 0) { box.hidden = true; return; }
    const g = Guide.next(L, snap, b, CK(snap.h[b.slot]), clock, b.slot), r = Guide.route(L, b, g, clock), txt = r.txt || (r.via ? r.via + 'ไป' : '') + g.txt, f = info(lob.slots[b.slot]) || me, near = g.s >= 0 && !r.txt && !r.via && Sim.target(L, b)?.n === g.s, o = snap.o.find(o => o[0] === g.o) || snap.o[0];
    if (!g.drop && (g.act || r.txt || g.ic === 'crow' || g.s >= 0)) { const s = L.st[g.s], top = r.txt ? .7 : r.via ? 2.5 : g.s < 0 ? .75 : { plot: 1.35, bay: 2.35, table: 1.35, bin: 1.05 }[s.k] || 1.5; adv.push({ x: r.x, y: r.y, h: top, pts: near ? [] : r.show || r.pts, color: f.co }); }
    const k = [txt, g.act, g.step, g.ic, o && o[1], near].join('|'); box.hidden = false; if (box.dataset.k === k) return; const same = box.dataset.t === txt; box.dataset.k = k; box.dataset.t = txt; box.style.setProperty('--k', View.COLORS[f.co]);
    const bar = el('ol', {}, ...steps.map((s, i) => el('li', { className: i < g.step ? 'ok' : i === g.step ? 'now' : '', title: s })));
    box.replaceChildren(el('h4', { textContent: (bodies.length > 1 ? f.nm + ': ' : 'เควส: ') + (o ? orderName(o[1]) : 'รอลูกค้า') + ' · ' + steps[Math.min(g.step, steps.length - 1)] }), el('div', { className: 'do' }, ...g.ic ? [pic(g.ic)] : [], el('span', { textContent: txt }), ...keyOf(b, r.txt || r.via ? '' : g.act)), bar); if (!same) { box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); }
  });
  const q = snap?.q, B = $('bonus'); B.hidden = !Array.isArray(q); if (!B.hidden) { const t = (q[0] ? 'โบนัส: ส่งงานก่อนลูกค้ารอเกินครึ่งเวลา' : `โบนัส: ส่งงาน ${num(q[2])}/${num(q[1])} ชิ้นให้ทัน`) + ` +฿${num(q[4])}`; if (B.firstChild?.textContent !== t) B.replaceChildren(el('span', { textContent: t }), el('i')); B.lastChild.style.setProperty('--w', num(q[3]) / (q[0] ? 40 : 50) * 100 + '%'); }
}

// ---------- first shift: one key at a time ----------
const LEARN = [
  { t: ['เดินด้วย W A S D หรือปุ่มลูกศร', 'ลากนิ้วที่วงกลมซ้ายเพื่อเดิน'], ok: (b, s) => (learn.d += Math.hypot(b.x - learn.x, b.y - learn.y), learn.x = b.x, learn.y = b.y, learn.d > 2.5) },
  { t: ['ไปที่ตะกร้าตามลูกศร แล้วกดหยิบ', 'ไปที่ตะกร้าตามลูกศร แล้วแตะ หยิบ/วาง'], a: 'g', to: ['src', 'la0'], ok: (b, s, h) => h === 'la0' },
  { t: ['เอาเสื้อไปใส่เครื่องซัก กดปุ่มเดิมเพื่อวาง', 'เอาเสื้อไปใส่เครื่องซัก แตะ หยิบ/วาง'], a: 'g', to: ['washer'], ok: (b, s) => at('washer', q => q[3]) },
  { t: ['กดทำงานเพื่อเปิดเครื่อง', 'แตะ ทำงาน เพื่อเปิดเครื่อง'], a: 'w', to: ['washer', q => q[3]], ok: (b, s) => at('washer', q => q[1] > 0) },
  { t: ['ระหว่างรอ ลองกด Shift เพื่อพุ่งตัว', 'ระหว่างรอ ลองแตะ พุ่ง'], ok: b => b.cd > 0 },
  { t: ['ซักเสร็จแล้วหยิบผ้าเปียก ไปใส่เครื่องอบ', 'ซักเสร็จแล้วหยิบผ้าเปียก ไปใส่เครื่องอบ'], a: 'g', to: ['washer', q => q[3]], hold: ['dryer'], ok: (b, s) => at('dryer', q => q[3]) },
  { t: ['กดทำงานเปิดเครื่องอบ พออบเสร็จให้รีบหยิบก่อนไหม้', 'แตะ ทำงาน เปิดเครื่องอบ พอเสร็จให้รีบหยิบ'], a: 'w', to: ['dryer', q => q[3]], ok: (b, s, h) => h === 'la2' },
  { t: ['วางบนโต๊ะพับ', 'วางบนโต๊ะพับ'], a: 'g', to: ['work'], ok: (b, s) => at('work', q => q[3]) },
  { t: ['กดทำงานค้างไว้จนพับเสร็จ', 'แตะ ทำงาน ค้างไว้จนพับเสร็จ'], a: 'w', to: ['work', q => q[3]], ok: (b, s, h) => h === 'Fa' || at('work', q => q[3] === 'Fa') },
  { t: ['ลองโยน: หยิบผ้าแล้วกด Q ของจะลอยไปข้างหน้า', 'ลองโยน: หยิบผ้าแล้วแตะ โยน'], to: ['work', q => q[3]], ok: (b, s) => s.f.some(f => f[3] === 'Fa') },
  { t: ['เก็บผ้ามาส่งที่ช่องส่งงาน ลูกค้ารออยู่', 'เก็บผ้ามาส่งที่ช่องส่งงาน ลูกค้ารออยู่'], a: 'g', fl: 1, hold: ['out'], ok: (b, s) => s.d > 0 },
  { t: ['กด F ใช้สกิลประจำตัว แต่ละตัวละครไม่เหมือนกัน', 'แตะรูปสกิลของคุณ แต่ละตัวละครไม่เหมือนกัน'], ok: b => b.k > 0 }
];
let learn = null; const at = (k, f) => snap.s.some(q => View.L.st[q[0]].k === k && f(q));
function learnBtn() { const v = store.get('learned', 0); $('learn').className = v ? 'done' : 'big alt'; $('learn').textContent = v ? 'ฝึกอีกรอบ' : 'ฝึกงาน'; } learnBtn();
$('learn').onclick = () => { host = true; room = null; two = false; lob = { sg: 0, job: 0, map: 0, mode: 0, ph: 'play', slots: ['me'], gid: Date.now() }; begin(); learn = { n: 0, d: 0, x: bodies[0].x, y: bodies[0].y }; const o = { id: G.id++, need: 'Fa', rem: 90, tot: 90, v: 0 }; G.ord = [o]; snap = Sim.snapshot(G); $('note').classList.remove('on'); notes = []; };
function calm() { G.left = 150; G.next = 9; G.gT = G.qT = 9; G.vT = 99; G.ord.forEach(o => { o.rem = o.tot; }); }   // no clock, no crowd
function teach() {
  if (!LEARN[learn.n]) return;
  const b = bodies[0], h = CK(snap.h[0]), S = LEARN[learn.n], box = $('q0'); adv = []; if (S.ok(b, snap, h)) { learn.n++; Snd.play('done'); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); if (learn.n === LEARN.length) return setTimeout(taught, 900); return; }
  const w = h && S.hold || !(h && S.fl) && S.to, L = View.L; let p = null; if (S.fl && !h) { const f = snap.f[0]; if (f) p = [f[1], f[2], .75]; } else if (w) { const c = L.st.filter(s => { const q = snap.s.find(q => q[0] === s.n) || [s.n, 0, 0, '']; return s.k === w[0] && (typeof w[1] === 'string' ? s.a === w[1] : !w[1] || w[1](q)); }).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; if (c) p = [c.x + c.w / 2, c.y + c.h / 2, 1.5, c]; }
  if (p) { const r = Guide.route(L, b, { s: p[3] ? p[3].n : -1, x: p[0], y: p[1] }, clock); adv.push({ x: p[0], y: p[1], h: p[2], pts: Sim.target(L, b)?.n === p[3]?.n ? [] : r.pts, color: me.co }); }
  box.hidden = false; box.style.setProperty('--k', '#ffc53d'); box.classList.add('learn'); const t = S.t[+document.body.classList.contains('touch')], k = learn.n + t; if (box.dataset.k === k) return; box.dataset.k = k;
  box.replaceChildren(el('h4', { textContent: `ฝึกงาน ${learn.n + 1}/${LEARN.length}` }), el('div', { className: 'do' }, el('span', { textContent: t }), ...keyOf(b, S.a)), el('ol', {}, ...LEARN.map((_, i) => el('li', { className: i < learn.n ? 'ok' : i === learn.n ? 'now' : '' }))));
}
function taught() {
  if (!learn) return; learn = null; G = null; $('q0').classList.remove('learn'); const first = !store.get('learned', 0); store.set('learned', 1); if (first) { bank += 60; xp += 80; store.set('bank', bank); store.set('xp', xp); } learnBtn(); save(); rankBox($('rank')); Snd.play('quest'); Snd.music(-1);
  lob = { ...stage(nextS()), ph: 'lobby', slots: ['me'], gid: 0 }; openLobby(); toast(first ? 'ผ่านฝึกงาน! รับเงินขวัญถุง ฿60 แล้วเริ่มด่าน 1 ได้เลย' : 'ผ่านฝึกงานแล้ว!');
}

// ---------- frame ----------
const CK = v => typeof v === 'string' && v.length < 9 ? v : '';
function okSnap(s) { return s && typeof s === 'object' && [s.s, s.f, s.o, s.e, s.h, s.sc].every(Array.isArray) && s.s.every(q => Array.isArray(q) && View.L.st[q[0]]) && s.f.every(Array.isArray) && s.o.every(o => Array.isArray(o) && typeof o[1] === 'string'); }
const kit = n => Array.isArray(snap?.p?.[n]) ? snap.p[n] : [0, 1, -1, 0, 0], crewB = n => (Array.isArray(snap?.b) && snap.b[lob.mode === 1 ? n % 2 : 0]) || [0, 0, 0, 0];
const r2 = v => Math.round(v * 100) / 100, boost = (n, sh = gear[0]) => (num(kit(n)[3]) > 0 ? 1.6 : 1) * (num(crewB(n)[1]) > 0 ? 1.3 : 1) * (num(crewB(n)[4]) > 0 ? .55 : 1) * (1 + .07 * sh) * (sh === gear[0] && n === bodies[0]?.slot ? 1 + Math.min(10, Sim.levelOf(xp).lv - 1) * .01 : 1);
const aura = n => num(crewB(n)[4]) > 0 ? ['#c9f08a', '#a5d860'] : num(kit(n)[3]) > 0 || num(crewB(n)[1]) > 0 ? ['#ffb52e', '#ff6f61'] : kit(n)[4] || num(crewB(n)[3]) > 0 ? ['#ffd84d', '#6fd98a'] : num(crewB(n)[0]) > 0 ? ['#ff6fa8', '#b58cf0'] : null;
function kits() {
  const t = document.body.classList.contains('touch'), cell = (box, ic, key, cd, max, name) => { const k = [ic, key].join(); if (box.dataset.k !== k) { box.dataset.k = k; box.title = name; box.replaceChildren(...ic ? [pic(ic)] : [], el('u'), ...key ? [el('kbd', { textContent: key })] : []); } box.style.setProperty('--cd', cd > 0 ? Math.min(100, cd / Math.max(1, max) * 100) + '%' : '0%'); box.classList.toggle('ready', !!ic && cd <= 0); const u = box.querySelector('u'), v = cd > 0 ? String(Math.ceil(cd)) : ''; if (u.textContent !== v) u.textContent = v; };
  [0, 1].forEach(n => { const b = bodies[n], K = $('kit' + n); K.hidden = !b || t || clock < 0; if (!b || clock < 0) return; const p = kit(b.slot), lk = (info(lob.slots[b.slot]) || me).lk, it = inR(num(p[2]) + 1, Sim.ITEMS.length + 1) - 1, tl = !n && !learn && (b.cd0 !== undefined && num(p[0]) > b.cd0 + 2 && tally('skill'), it >= 0 && b.it0 === -1 && tally('gift'), b.cd0 = num(p[0]), b.it0 = it), two = bodies.length > 1 && b.dev; cell(K.children[0], 'k' + lk, two ? ',' : 'F', num(p[0]), num(p[1], 1), Sim.SKILLS[lk].name); cell(K.children[1], it < 0 ? '' : 'i' + it, two ? 'M' : 'R', 0, 1, it < 0 ? 'ยังไม่มีของ' : Sim.ITEMS[it].name); if (!n && t) { cell($('bk'), 'k' + lk, '', num(p[0]), num(p[1], 1), 'สกิล'); cell($('bu'), it < 0 ? '' : 'i' + it, '', 0, 1, 'ใช้ของ'); } });
  const B = crewB(bodies[0]?.slot || 0), on = [['งานไว', B[0]], ['วิ่งไว', B[1]], ['หยุดเวลารอ', B[2]], ['เงิน 2 เท่า', B[3]], ['ติดกาว', B[4]]].filter(a => num(a[1]) > 0).map(a => `${a[0]} ${Math.ceil(a[1])}`).join(' · '); if ($('buff').textContent !== on) $('buff').textContent = on;
}
function play(dt) {
  const L = View.L, before = clock;
  if (host && G) clock = G.t; else { clock += dt; if (snap) clock += (snap.t - clock) * Math.min(1, dt * (Math.abs(snap.t - clock) > .5 ? 20 : 1.2)); }
  // everyone's bodies
  const seen = {}; if (room) peers().forEach(p => seen[p.id] = p);
  const mine = Object.fromEntries(bodies.map(b => [b.slot, b])), others = [];
  lob.slots.forEach((id, n) => { if (!id || mine[n] || host && isBot(id)) return; const bt = isBot(id), i = bt ? (Array.isArray(snap?.bt) ? snap.bt : []).find(a => Array.isArray(a) && a[10] === n) : seen[id]?.d.i; if (!Array.isArray(i)) { if (!bt && !seen[id]) delete remote[n]; return; } if (i[9] !== lob.gid) return; const r = remote[n] ||= { x: num(i[0]), y: num(i[1]) }; Object.assign(r, { tx: Math.max(-1, Math.min(L.W + 1, num(i[0]))), ty: Math.max(-1, Math.min(L.H + 1, num(i[1]))), dx: num(i[2]), dy: num(i[3], 1), w: i[4], g: num(i[5]), t: num(i[6]), z: num(i[7]), k: num(i[8]?.[0]), u: num(i[8]?.[1]), em: Array.isArray(i[8]) && i[8][2] ? [num(i[8][2]), inR(i[8][3], EMO.length), CK(i[8][4])] : r.em, dn: num(i[11]) }); const px = r.x, py = r.y, k = Math.hypot(r.tx - r.x, r.ty - r.y) > 2.5 ? 1 : Math.min(1, dt * 14); r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; r.mv = Math.hypot(r.x - px, r.y - py) / dt > .8; r.z = r.z > 0 ? Math.max(.01, (r.zz = (r.zz ?? 1.5) - dt)) : (r.zz = undefined, 0); others.push(r); });
  lob.slots.forEach((_, s) => {                                      // shoves: the host decides, each body flies on its own device
    const b = mine[s] || remote[s] || bots.find(o => o.slot === s); if (!b) return; b.fly = Math.max(0, (b.fly || 0) - dt);
    if (Sim.jolt(b, snap?.kb?.[s])) { b.fly = Sim.STUN; View.burst(b.x, .8, b.y, ['#ffd84d', '#ffffff'], 12, 3.2); }
  });
  const n = Math.min(4, Math.ceil(dt / (1 / 60) - .01)) || 1, chief = Sim.isBoss(lob.sg) ? Sim.boss(L, clock) : null, wet = Array.isArray(snap?.v) && snap.v[0] === 1; if (chief) others.push(chief); [...bodies, ...bots].forEach(b => { b.wet = wet; });
  bodies.forEach(b => { const i = clock >= 0 && !snap?.x ? read(b) : { x: 0, y: 0 }; if (i.dash && b.cd <= 0 && !(b.stun > 0)) { Snd.play('dash'); View.burst(b.x, .1, b.y, ['#ffffff'], 5, 1.5); } if (clock >= 0) for (let q = 0; q < n; q++) { Sim.move(L, b, i, dt / n, clock + dt * q / n, [...others, ...bots.filter(o => !o.dead), ...bodies.filter(o => o !== b && !o.dead)], boost(b.slot)); i.dash = 0; } b.w = i.w || 0; b.g += i.g || 0; b.t += i.t || 0; b.k += i.k || 0; b.u += i.u || 0; b.mv = Math.hypot(i.x, i.y) > .2; if (b.tele) { b.tele = 0; Snd.play('tele'); View.burst(b.x, .5, b.y, ['#ff7bf0', '#5de3ff'], 14); } if (b.dead > 1.48) { Snd.play(View.L.src.cars ? 'bad' : 'splash'); View.burst(b.x, 0, b.y, FXC.splash, 14); } });
  if (host && snap) bots.forEach(b => {                              // teammates run by this browser
    b.tele = b.tele || 0; const i = Bot.step(b.m, L, snap, b, b.slot, b.lk, clock, dt, bots.filter(o => o !== b).map(o => Bot.claim(o.m, snap, o.slot)), b.lv, lob.mode === 1 ? lob.slots.flatMap((_, s) => { const o = s % 2 !== b.slot % 2 && (bodies.find(q => q.slot === s) || bots.find(q => q.slot === s) || remote[s]); return o && !(o.dead > 0 || o.z > 0) ? [{ slot: s, x: o.x, y: o.y }] : []; }) : []); b.tele = 0;
    if (clock >= 0) for (let q = 0; q < n; q++) Sim.move(L, b, i, dt / n, clock + dt * q / n, [...others, ...bodies, ...bots].filter(o => o !== b && !o.dead && !(o.z > 0)), boost(b.slot, 0)), i.dash = 0;
    if (b.tele) View.burst(b.x, .5, b.y, ['#ff7bf0', '#5de3ff'], 14); if (b.dead > 1.48) View.burst(b.x, 0, b.y, FXC.splash, 14); b.w = i.w; b.g += i.g; b.k += i.k; b.u += i.u; b.mv = Math.hypot(i.x, i.y) > .15; mine[b.slot] = b;
  });
  const now = performance.now();
  if (room && bodies[0] && now - sent > 33) { const b = bodies[0], r = v => Math.round(v * 100) / 100; room.set({ i: [r(b.x), r(b.y), r(b.dx), r(b.dy), b.w, b.g, b.t, b.dead > 0 ? 1 : 0, [b.k, b.u, ...b.em || []], lob.gid, 0, b.dn] }); }
  if (host && G) {
    acc = Math.min(.25, acc + dt); const inp = lob.slots.map((id, s) => { const b = mine[s]; if (b) return { x: b.x, y: b.y, dx: b.dx, dy: b.dy, w: b.w, g: b.g, t: b.t || 0, z: b.dead > 0, s: b.dn, k: b.k, u: b.u, lk: b.m ? b.lk : (info(id) || me).lk, gr: b.m ? undefined : gear }; const r = remote[s]; return id && seen[id] && r ? { x: r.tx, y: r.ty, dx: r.dx, dy: r.dy, w: r.w, g: r.g, t: r.t, z: r.z > 0, s: r.dn, k: r.k, u: r.u, lk: inR(seen[id].d.lk, 6), gr: seen[id].d.gr } : null; });
    while (acc >= 1 / 60) { if (learn) calm(); Sim.step(G, 1 / 60, inp); acc -= 1 / 60; } snap = Sim.snapshot(G);
    if (room && now - sent > 33) room.set({ st: { ...snap, g: lob.gid, bt: bots.map(b => [r2(b.x), r2(b.y), r2(b.dx), r2(b.dy), b.w, 0, 0, b.dead > 0 ? 1 : 0, [0, 0, ...b.em || []], lob.gid, b.slot]) } });
  } else if (room) { const s = hostPeer()?.d.st; if (s && s !== lastSt && s.g === lob.gid && okSnap(s)) { lastSt = s; snap = s; stale = 0; if (evSeen === 0 && s.t > 2) evSeen = s.e.at(-1)?.[0] || 0; } else stale += dt; }
  if (now - sent > 33) sent = now;
  const c = Math.ceil(-clock); $('count').textContent = stale > 2.5 ? '' : clock < 0 && c <= 3 ? c : clock < .7 && clock >= 0 ? 'ลุย!' : ''; if (clock < 0 && c < begin.n && c <= 3) { begin.n = c; Snd.play('tick'); } if (before < 0 && clock >= 0) Snd.play('go'); if (stale > 2.5 && stale - dt <= 2.5) toast('กำลังรอหัวหน้าห้อง…');
  const who = lob.slots.map((id, s) => { const b = mine[s] || remote[s], f = id && info(id); return b && f ? { x: b.x, y: b.y, dx: b.dx, dy: b.dy, look: f.lk, color: f.co, hat: num(f.ht), ride: num(f.rd), nm: f.nm, h: CK(snap?.h[s]), z: mine[s] ? b.dead : b.z, moving: b.mv, working: b.w && !b.mv, aura: aura(s), me: s === bodies[0]?.slot, loc: !!mine[s] && !mine[s].m, em: b.em, fly: b.fly, b } : null; });
  for (const c of L.src.cars || []) if (c.train) { const nr = clock > 0 && Sim.trainNear(c, clock); if (nr && (play.bell = (play.bell || 0) - dt) <= 0) { play.bell = .55; if (bodies.some(b => b.x > 12)) Snd.play('bell'); } if (!nr) play.bell = 0; }
  if (chief) who.push({ ...chief, look: 0, color: 4, hat: 9, ride: 0, nm: 'บอส', h: '', z: 0, moving: clock > 0, big: 1 });
  if (snap) { events(); hud(); noteTick(dt); if ((advAt -= dt) <= 0 && clock > 0) { advAt = .12; if (learn) teach(); else quests(); } kits(); const h = bodies[0] && clock > 0 ? guideOn || learn ? '' : hint(bodies[0], CK(snap.h[bodies[0].slot])) : clock < 0 && !document.body.classList.contains('touch') ? bodies.length > 1 ? 'ซ้าย: WASD, Space หยิบ, E ทำงาน, Q โยน, Shift พุ่ง/ผลัก, F สกิล, R ของ   |   ขวา: ลูกศร, Enter, /, จุด, Shift ขวา, จุลภาค สกิล, M ของ' : 'WASD เดิน · Space หยิบ/วาง · E ทำงาน · Q โยน · Shift พุ่ง/ผลัก · F สกิล · R ใช้ของ' : ''; if ($('hint').textContent !== h) $('hint').textContent = h; Snd.music(lob.job, snap.l < 25 ? 1.25 : 1); if (snap.x) { if (host && room) { room.set({ st: { ...snap, g: lob.gid } }); lob = { ...lob, ph: 'end' }; syncLobby(); } finish(); } }
  return who;
}
const EMPTY = { s: [], f: [], o: [], e: [], h: [], sc: [0, 0], c: 0 };
function demo() { const o = attract++; loadMap(o * 5 % Sim.JOBS.length, Math.floor(o / Sim.JOBS.length + o) % 4, 0, false); demo.t = 0; }
function idle(now) { const L = View.L, J = L.job; return L.spawns.map((s, i) => { const a = now * .7 + i * 1.6; return { x: s[0] + Math.sin(a) * .5, y: s[1] + Math.cos(a) * .3, dx: Math.cos(a), dy: -Math.sin(a), look: i ? (me.lk + i) % 6 : me.lk, color: i ? (me.co + i) % 6 : me.co, hat: i ? 0 : me.ht, ride: i ? 0 : me.rd, h: J.show[i][0], moving: 1 }; }); }
let unseated = 0;
function roomTick(dt) {
  if (!room) return; if (room.lost?.()) return leave('หลุดจากห้อง ลองเข้าใหม่อีกครั้ง'); const h = hostPeer();
  if (host) { if (h && !h.me && num(h.d.jt) < num(peers().find(p => p.me)?.d.jt, 1e15)) { host = false; room.set({ host: 0, st: null, lob: null }); G = null; } else syncLobby(); }
  if (!host) {
    if (h) {
      noHost = 0; if (screen !== 'lobby' || lob.slots.length > 3 || lob.slots.includes(myId())) unseated = 0; else if ((unseated += dt) > 4) { unseated = -8; toast('เจอห้องแล้ว รอหัวหน้าห้องกลับมาที่หน้าเกม'); }
      const l = h.d.lob; if (l && typeof l === 'object' && Array.isArray(l.slots)) {
        const was = lob; lob = { sg: inR(l.sg, Sim.STAGES.length), job: inR(l.job, Sim.JOBS.length), map: inR(l.map, Sim.JOBS[0].maps.length), mode: inR(l.mode, Sim.MODES.length), ph: l.ph, slots: l.slots.slice(0, 4), gid: num(l.gid) };
        if (lob.ph === 'play' && lob.gid !== was.gid) begin(); else if (lob.ph === 'lobby' && screen !== 'lobby') { Snd.music(-1); openLobby(); } else if (lob.ph === 'end' && screen === 'play' && stale > 1) finish(); if (screen === 'lobby') loadMap();
      }
    } else if ((noHost += dt) > 2.5) {
      if (!lob.slots.length) return leave(`ไม่พบห้อง ${code} เช็กรหัส และเปิดเกมจากลิงก์เดียวกับเพื่อน`);
      const first = peers().slice().sort((a, b) => num(a.d.jt) - num(b.d.jt) || (a.id < b.id ? -1 : 1))[0];
      if (first?.me) { host = true; noHost = 0; G = null; syncLobby.k = ''; lob = { ...lob, ph: 'lobby', slots: lob.slots.filter(isBot) }; syncLobby(); Snd.music(-1); openLobby(); toast('หัวหน้าห้องออกไป คุณรับช่วงต่อ'); }
    }
  }
  if (screen === 'lobby') paintLobby();
}
function rect() {
  const w = innerWidth, h = innerHeight, port = w <= 820 && h > w;
  if (screen === 'play' || screen === 'end') return port ? { l: 4, r: 4, t: 292, b: 165 } : document.body.classList.contains('touch') ? { l: 40, r: 196, t: h * .18, b: guideOn ? 66 : 10 } : { l: 14, r: 14, t: Math.min(104, h * .18), b: guideOn ? 112 : 58 };
  const p = $(screen).offsetWidth; return port ? { l: 6, r: 6, t: 10, b: h * .67 } : { l: Math.min(p, w * .7) + 16, r: 16, t: 24, b: 24 };
}
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.1, Math.max(.001, (ms - prev) / 1000)), now = ms / 1000; prev = ms;
  try {
    roomTick(dt); let who, st = EMPTY, t = now;
    if (screen === 'play') { who = play(dt); st = snap || EMPTY; t = clock; if (screen === 'end') st = snap; frame.who = who; }
    else if (screen === 'end') { who = frame.who || []; st = snap || EMPTY; t = clock; }
    else { if (screen === 'menu' && (demo.t += dt) > 9) demo(); who = idle(now); listOpen(); }
    View.draw(st, who, t, dt, now, rect(), screen === 'play' && (guideOn || learn) ? adv : null); overlay(who, dt);
  } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } }
}
View.init($('gl')); paintMe(); Keep.start(saveNow, merge, board); muteIcon(); demo(); requestAnimationFrame(frame);
// keep the lobby alive when a new version of the page loads
window.claude?.hot?.snapshot?.(() => ({ code: room ? code : '' }));
self.ptj = { get s() { return { screen, lob, snap, clock, host, bodies, remote, G, code, peers: peers().length }; } };
}
