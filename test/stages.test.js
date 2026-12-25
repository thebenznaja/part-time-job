// Every stage must be winnable: average bots earn at least one star. `node test/stages.test.js [chapter]`
process.env.LIB = 1; const { shift, S } = require('./bot.test.js'), assert = require('assert'), only = process.argv[2];
assert.equal(S.STAGES.length, 89); assert.deepEqual([0, 199, 200, 460].map(x => S.levelOf(x).lv), [1, 1, 2, 3]);
S.STAGES.slice(1).filter(g => only === undefined || g.c === +only).forEach(g => {
  const out = [1, 2, 4].map(n => { const T = S.targets(n, g.job, g.map, g.n), a = [1, 2].map(lv => [77, 154].map(s => shift(g.job, g.map, n, s, 0, 0, lv, g.n))), av = r => r.reduce((v, q) => v + q.sc, 0) / r.length, stars = v => T.filter(t => v >= t).length; assert(process.env.SOFT || Math.max(...a[1].map(q => q.sc)) >= T[0], `stage ${g.n} cannot be passed with ${n}`); return `${n}P avg ฿${av(a[0]).toFixed(0)} ${stars(av(a[0]))}* pro ฿${av(a[1]).toFixed(0)} ${stars(av(a[1]))}* falls ${a[0][0].falls} (${T})${a[1][0].z ? ' hearts ' + a[0][0].z + ' pro ' + a[1][0].z : ''}`; });
  console.log(g.n, S.JOBS[g.job].maps[g.map].name, g.rules.join('+') || '-', '|', out.join(' | '));
});
