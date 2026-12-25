// Relay: ids never clash with the page's own slot names, and a dropped player gets their seat back.
const { spawn } = require('child_process'), WebSocket = require('ws'), assert = require('assert'), PORT = 3977;
const sv = spawn('node', [__dirname + '/../server.js'], { env: { ...process.env, PORT, GRACE: 400 }, stdio: ['ignore', 'pipe', 'inherit'] }); process.on('exit', () => sv.kill());
const wait = ms => new Promise(r => setTimeout(r, ms));
const open = () => new Promise(ok => { const w = new WebSocket('ws://localhost:' + PORT); w.log = []; w.on('message', b => { const m = JSON.parse(b); w.log.push(m); if (m.hi) ok(w); }); });
const join = async (w, key, room = 'abcd') => { w.send(JSON.stringify({ join: room, key })); await wait(80); return w.log.findLast(m => m.in); };
sv.stdout.once('data', async () => {
  const K = ['a', 'b', 'c'].map(c => c.repeat(24)), a = await open(), b = await open(), A = await join(a, K[0]), B = await join(b, K[1]);
  for (const j of [A, B]) assert(!/^(p2|me|bot-)/.test(j.you), 'id clashes with a local slot name: ' + j.you);
  a.send(JSON.stringify({ set: { nm: 'host', host: 1 } })); await wait(50); a.terminate(); await wait(100);
  assert(!b.log.some(m => m.bye), 'a drop is not a goodbye');
  const c = await open(), C = await join(c, K[2]); assert(C.in.some(([id, d]) => id === A.you && d.host === 1), 'newcomers still find the host');
  const a2 = await open(), A2 = await join(a2, K[0]); assert.equal(A2.you, A.you, 'same seat after a drop'); await wait(500); assert(!b.log.some(m => m.bye));
  a2.terminate(); await wait(600); assert(b.log.some(m => m.bye === A.you), 'the seat is freed in the end');
  const n = b.log.length; c.send(JSON.stringify({ leave: 1 })); await wait(80); assert(b.log.slice(n).some(m => m.bye === C.you), 'leaving is immediate');
  console.log('ok relay'); process.exit();
});
setTimeout(() => { console.log('timeout'); process.exit(1); }, 10000).unref();
