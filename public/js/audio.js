// Original synthesised sounds and a small generated tune per job.
const Snd = (() => {
  let ac, out, mus, on = true, timer, step = 0, when = 0, song = null, fast = 1;
  try { on = localStorage.getItem('ptj-mute') !== '1'; } catch {}
  const boot = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); mus = ac.createGain(); mus.gain.value = .22; mus.connect(out); out.connect(ac.destination); out.gain.value = on ? .5 : 0; timer = setInterval(tune, 60); } catch { return; } } if (ac.state === 'suspended') ac.resume().catch(() => {}); };
  function tone(f, d, type = 'sine', v = .3, slide = 0, at = 0, to = out) {
    if (!ac) return; const t = Math.max(ac.currentTime, at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + .02);
  }
  const seq = (ns, gap, ...a) => ns.forEach((n, i) => tone(n, a[0] || .15, a[1] || 'triangle', a[2] || .3, 0, ac && ac.currentTime + i * gap));
  const FX = {
    ok: () => tone(420, .08, 'triangle', .3, 200), put: () => tone(300, .09, 'triangle', .3, -120), no: () => tone(150, .14, 'square', .1, -40), done: () => seq([660, 880], .07), start: () => tone(180, .3, 'sawtooth', .08, 160),
    dig: () => seq([240, 190], .07, .09, 'triangle', .3), rain: () => seq([1200, 900, 1100, 800, 1000, 700], .05, .1, 'sine', .14), fish: () => { tone(500, .3, 'sine', .3, 600); seq([880, 1175], .12, .15); },
    ding: () => seq([988, 1318], .1, .3, 'sine'), water: () => seq([900, 700, 1000], .05, .08, 'sine', .15), cash: () => seq([784, 988, 1175, 1568], .06, .22), miss: () => seq([300, 220], .14, .25, 'sawtooth', .12), bad: () => seq([260, 180], .12, .2, 'square', .1),
    splash: () => tone(700, .35, 'sine', .3, -600), throw: () => tone(350, .18, 'sine', .25, 500), order: () => seq([660, 660], .09, .07, 'square', .07), crow: () => seq([520, 430], .12, .1, 'sawtooth', .15), shoo: () => tone(500, .25, 'triangle', .3, 700), tele: () => tone(300, .3, 'sine', .3, 1200),
    dash: () => tone(220, .12, 'sawtooth', .06, 200), tick: () => tone(700, .06, 'square', .1), go: () => seq([523, 784], .1, .3), over: () => seq([784, 659, 523, 392], .16, .3), quest: () => seq([784, 988, 1175, 1568, 1976], .08, .3, 'sine'), qnew: () => seq([880, 1108, 1318], .09, .2, 'sine', .2), qfail: () => tone(300, .2, 'triangle', .15, -100), skill: () => seq([523, 784, 1047, 1318], .05, .2, 'triangle', .3), item: () => seq([1318, 1047, 1568], .06, .18, 'sine', .25), got: () => seq([880, 1318], .07, .15, 'sine', .25), gift: () => seq([1047, 1318, 1047], .08, .12, 'sine', .15), x2: () => tone(1760, .3, 'sine', .2, 400), splat: () => tone(260, .16, 'sine', .25, -160), hop: () => seq([520, 780, 620], .07, .1, 'triangle', .25), evt: () => seq([587, 440, 587], .1, .14, 'square', .1), boss: () => seq([196, 247, 294], .1, .2, 'triangle', .35), heart: () => seq([784, 1047, 1318], .07, .2, 'sine', .3), bossok: () => seq([523, 659, 784, 1047, 1318], .09, .3, 'triangle', .35), bossno: () => seq([294, 233], .16, .3, 'triangle', .3), shove: () => { tone(150, .16, 'square', .16, -70); tone(520, .3, 'sine', .28, 620); }, slip: () => tone(900, .4, 'sine', .28, -700), steal: () => seq([660, 990, 1320], .05, .1, 'triangle', .3), glue: () => seq([240, 190, 150], .09, .16, 'sine', .35), pop: () => seq([740, 1100], .05, .09, 'sine', .22), bell: () => seq([1244, 988], .22, .2, 'triangle', .16), dish: () => seq([1568, 1318], .06, .1, 'triangle', .2), star: () => seq([880, 1175], .07, .3)
  };
  const SONG = [{ b: 116, s: [0, 2, 4, 7, 9], r: 57, w: 'sine' }, { b: 124, s: [0, 3, 5, 7, 10], r: 52, w: 'square' }, { b: 104, s: [0, 2, 4, 7, 11], r: 60, w: 'triangle' }, { b: 132, s: [0, 2, 5, 7, 10], r: 50, w: 'sawtooth' }, { b: 112, s: [0, 2, 4, 7, 9], r: 55, w: 'triangle' }, { b: 126, s: [0, 2, 4, 5, 9], r: 53, w: 'triangle' }, { b: 118, s: [0, 4, 7, 9, 11], r: 56, w: 'sine' }, { b: 108, s: [0, 2, 5, 7, 9], r: 58, w: 'square' }, { b: 120, s: [0, 2, 4, 7, 9], r: 55, w: 'sine' }];
  function tune() {
    if (!song || !on || !ac || ac.state !== 'running') { when = 0; return; }
    if (when < ac.currentTime) when = ac.currentTime + .05;
    while (when < ac.currentTime + .2) {
      const hz = n => 440 * 2 ** ((n - 69) / 12), bar = step >> 4, root = song.r + [0, 5, -3, 2][bar % 4], i = step % 16, d = 60 / song.b / 4 / fast, h = (step * 7 + (bar % 8) * 5 + (i * i) % 11) % 5;
      if (i % 4 === 0) tone(hz(root - 12 + (i === 8 ? 7 : 0)), d * 3, 'triangle', .5, 0, when, mus);
      if ([0, 3, 6, 8, 11, 14].includes(i) || bar % 2 && i === 13) tone(hz(root + 12 + song.s[h]), d * 1.8, song.w, song.w === 'sine' ? .4 : song.w === 'triangle' ? .35 : .1, 0, when, mus);
      if (i % 4 === 2) tone(5200, .03, 'square', .04, -2000, when, mus); if (i % 8 === 4) tone(190, .09, 'triangle', .4, -110, when, mus);
      when += d; step++;
    }
  }
  return { boot, play: k => { if (on && ac && FX[k]) FX[k](); }, music: (j, f = 1) => { song = j < 0 ? null : SONG[j]; fast = f; }, get on() { return on; }, toggle() { on = !on; boot(); if (out) out.gain.value = on ? .5 : 0; try { localStorage.setItem('ptj-mute', on ? '0' : '1'); } catch {} return on; } };
})();
