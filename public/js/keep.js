// Progress that follows the player between devices, and the shared ranking table.
// Uses the page's own data store on claude.ai; anywhere else it stays quiet and the browser copy is all there is.
const Keep = (() => {
  let mine = null, row = null, ready = false, busy = false, again = false, timer = 0, state = null, last = '';
  const plain = v => v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : null;
  async function flush() {
    if (!ready || !state) return; if (busy) { again = true; return; } busy = true;
    try { const [save, rank] = state(), k = JSON.stringify([{ ...save, ts: 0 }, rank]); if (k !== last) { await mine.set(save); await row.set(rank); last = k; } } catch (e) { if (e?.code === 'invalid_argument') ready = false; }   // view-only visitors cannot save
    busy = false; if (again) { again = false; push(); }
  }
  const push = () => { clearTimeout(timer); if (ready) timer = setTimeout(flush, 1500); };
  // state() -> [save, rankRow]; merge(saved) is called once, before anything is written.
  async function start(getState, merge, board) {
    if (!window.claude?.use) return board(null); let db, id;
    try { const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); db = d; id = await u?.id(); } catch {} if (!db) return board(null);
    db.collection('board').orderBy('r', 'desc').limit(50).onSnapshot(s => board(s.docs.map(d => ({ ...plain(d.data()), me: d.id === id }))), () => board(null));
    if (!id) return; mine = db.doc('data/users/' + id + '/save'); row = db.doc('board/' + id); state = getState; let stop = null;
    const got = s => { if (ready || s.metadata.fromCache) return; ready = true; if (s.exists) merge(plain(s.data())); push(); setTimeout(() => stop?.(), 0); };
    stop = mine.onSnapshot(got, () => {});
  }
  return { start, push };
})();
