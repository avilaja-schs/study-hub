// Plays Kelp Forest Defense with pretend students, to check it is winnable but not too easy.
const K = require('./src/kelp-engine.js');
function play(level, perMin, minutes, smart) {
  const st = K.kelpNew(level); let t = 0, nextRight = 60 / perMin, right = 0; const order = [1, 4, 3, 6, 0, 7, 5, 8, 2, 9]; let think = 0;
  while (t < minutes * 60) {
    K.kelpStep(st, 0.05); t += 0.05;
    if (t >= nextRight) { nextRight += 60 / perMin; st.shells += K.KELP.perRight; right++; }
    if ((think -= 0.05) <= 0) {   // spend shells, then start the next wave after a short pause
      think = 2; const free = order.find((p) => !st.towers[p]), used = order.filter((p) => st.towers[p]);
      const up = used.find((p) => st.towers[p].lv < 3 && smart);
      if (free !== undefined && used.length < 4) K.kelpBuy(st, free, st.shells >= 140 ? 'otter' : used.length < 2 ? 'star' : smart ? 'none' : 'star');
      else if (up !== undefined && K.kelpUp(st, up)) { /* upgraded */ } else if (free !== undefined && st.shells >= (smart ? 140 : 50)) K.kelpBuy(st, free, smart ? 'otter' : 'star');
      if (!st.running) K.kelpStart(st);
    }
  }
  return { waves: st.cleared, tries: st.tries, right };
}
let bad = 0; const rows = [];
for (const level of ['easy', 'normal', 'hard']) for (const [who, rate, smart] of [['struggling', 1.5, false], ['average', 3.5, true], ['fast', 7, true]]) { const x = play(level, rate, 10, smart); rows.push({ level, who, ...x }); }
console.table(rows);
const at = (l, w) => rows.find((r) => r.level === l && r.who === w);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
ok(rows.every((r) => r.waves >= 3), 'every student clears at least 3 waves in 10 minutes');
ok(at('normal', 'fast').waves > at('normal', 'struggling').waves, 'more right answers = more waves');
const idle = play('normal', 0.01, 10, false); ok(idle.waves <= 4 && idle.waves < at('normal', 'struggling').waves, 'not answering questions gets stuck (' + idle.waves + ' waves)');
process.exit(bad ? 1 : 0);
