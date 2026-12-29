// Quick Buzz test: 1 teacher + students on a local server (run by run-test.sh after test-e2e.js).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8788', SHOT = process.env.SHOT || '';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const raw = async (tk, fn, ...args) => { const j = await (await fetch(BASE + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tk }, body: JSON.stringify({ args }) })).json(); if (!j.ok) throw new Error(j.error); return j.v; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch(), errors = [];
  const open = async (name, tk, size, lang) => {
    const ctx = await browser.newContext({ viewport: size || { width: 1366, height: 768 } });
    await ctx.route(/fonts\.(googleapis|gstatic)|accounts\.google\.com/, (r) => r.abort());
    await ctx.addInitScript((t) => { localStorage.setItem('sh-token', t[0]); if (t[1]) localStorage.setItem('sh-lang', t[1]); }, [tk, lang]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(name + ': ' + e.message)); await p.goto(BASE + '/'); return p;
  };
  const shot = async (p, n) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + n + '.png' }); };
  const T = (await raw('', 'devLogin', 'buzz-teacher@example.org', 'America/Los_Angeles', 'teacher')).token;
  let td = await raw(T, 'saveClass', { name: 'Biology', periods: '1, 2' }); const C = td.classes.find((c) => c.name === 'Biology');
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const img = await raw(T, 'saveImage', png); const imgId = img.id || img.imageId || img;
  const words = [['Enzyme', 'A protein that speeds up reactions', 'Una proteína que acelera reacciones'], ['Substrate', 'What an enzyme works on'], ['Osmosis', 'Water moving across a membrane'], ['Glucose', 'A simple sugar'], ['Catalase', 'Breaks down hydrogen peroxide'], ['Starch', 'A chain of glucose']];
  const sv = await raw(T, 'saveSet', { title: 'Enzymes', classIds: [C.classId], cards: words.map(([term, definition, es], i) => ({ term, definition, es: es || '', imageId: i === 0 ? imgId : '' })) });
  const key = Object.fromEntries(words.map((w) => [w[1], w[0]]));
  const stu = [];
  for (let i = 0; i < 30; i++) { const s = await raw('', 'devLogin', 'buzz' + i + '@student.example.org', '', 'student'); stu.push({ tk: s.token, name: 'Student ' + String(i).padStart(2, '0') }); await raw(s.token, 'joinClass', C.code, stu[i].name, i % 2 ? '1' : '2'); }

  // ---- real screens: teacher + 2 students (laptop + phone) ----
  const tp = await open('teacher', T), a = await open('A', stu[0].tk), b = await open('B', stu[1].tk, { width: 360, height: 700 }, 'es');
  await tp.waitForSelector('.side'); await tp.locator('.side-link:has-text("Biology")').first().click();
  await tp.click('[data-act=buzzSetup]'); await shot(tp, 'setup');
  await tp.selectOption('[name=read]', '3'); await tp.selectOption('[name=answerSec]', '10'); await tp.selectOption('[name=count]', '5');
  await tp.click('[data-form=buzzSetup] [type=submit]'); await tp.waitForSelector('text=students joined');
  for (const p of [a, b]) { await p.click('[data-act=goLive]'); }
  await tp.waitForFunction(() => __S.lt.players.filter((p) => p.here).length === 2, null, { timeout: 15000 });
  await shot(tp, 'lobby'); await tp.click('[data-act=liveGo]');
  await a.waitForSelector('.bz-btn'); ok(await a.locator('.bz-btn').isDisabled(), 'buzzer is locked while students read');
  const early = await raw(stu[0].tk, 'buzz', C.classId, 1); ok(early.r.mine.pos === 0, 'server refuses a buzz during reading time');
  ok(!JSON.stringify(await raw(stu[0].tk, 'livePoll')).includes('"opts"') && early.r.right === undefined, 'phones do not receive the choices or the answer early');
  await shot(a, 'read');
  await a.waitForSelector('.bz-btn.on', { timeout: 6000 }); await shot(b, 'phone-buzz'); await shot(tp, 'open');
  await b.locator('.bz-btn.on').dispatchEvent('pointerdown', { button: 0 }); await b.waitForSelector('.bz-opts button', { timeout: 3000 });
  await a.waitForFunction(() => __S.lv.r.turn, null, { timeout: 3000 }); await a.keyboard.press('Space');
  await a.waitForFunction(() => __S.lv.r.mine.pos === 2, null, { timeout: 3000 }); ok(true, 'first buzz answers, second one waits in line (Space bar works)');
  await tp.waitForSelector('text=Next in line: Student 00'); await shot(tp, 'turn'); await shot(b, 'phone-turn');
  const wrongPick = async (p, right) => { const q = await p.evaluate(() => __S.lv.r.prompt || __S.lv.r.es); const ans = key[q]; const o = p.locator('.bz-opts button'); const n = await o.count(); for (let i = 0; i < n; i++) { const is = (await o.nth(i).innerText()).includes(ans); if (is === right) { await o.nth(i).click(); return; } } };
  await wrongPick(b, false); await a.waitForSelector('.bz-opts button', { timeout: 3000 });
  ok(await a.locator('.bz-opts button').count() === 3 && await tp.evaluate(() => __S.lt.r.right === undefined), 'wrong answer: next student gets the turn, answer still hidden');
  await wrongPick(a, true); await tp.waitForSelector('text=Student 00 +1'); await a.waitForSelector('.fb.good'); ok(true, 'right answer: point, answer shown to everyone'); await shot(tp, 'over'); await shot(a, 'won');
  // time runs out
  await tp.click('[data-act=bzNext]'); await a.waitForSelector('.bz-btn.on', { timeout: 6000 }); await a.click('.bz-btn.on'); await a.waitForSelector('.bz-opts button');
  await tp.waitForSelector('text=Student 00 (time)', { timeout: 13000 }); ok(true, 'time limit passes the turn'); await b.waitForSelector('.bz-btn.on');
  await tp.click('[data-act=bzReveal]'); await tp.waitForSelector('text=Nobody got this one');
  // ask out loud in the middle of a game
  await tp.click('[data-act=bzNextAloud]'); await tp.click('[data-act=bzOpen]'); await b.waitForSelector('.bz-btn.on'); await b.click('.bz-btn.on');
  await tp.waitForSelector('[data-act=bzRight]'); await shot(tp, 'aloud'); await tp.click('[data-act=bzRight]'); await tp.waitForSelector('text=Student 01 +1'); ok(true, 'ask out loud: teacher marks right');
  ok(await tp.evaluate(() => __S.lt.shown) === 2, 'out-loud question does not use up a card');
  await tp.click('[data-act=bzEnd]'); await tp.click('[data-act=confirmYes]'); await tp.waitForSelector('text=tie!'); await shot(tp, 'done'); await a.waitForSelector('text=You won'); 
  const rep = await raw(T, 'classReport', C.classId), sn = rep.snapshots.find((s) => /^Quick Buzz/.test(s.title));
  const csv = sn && await raw(T, 'getSnapshot', sn.id); const txt = csv && (csv.csv || JSON.stringify(csv)); ok(/Times buzzed/.test(txt) && /Student 00/.test(txt) && /asked out loud/.test(txt), 'report saved');
  const bset = await raw(stu[1].tk, 'getSet', sv.setId); ok(Object.values(bset.progress.miss || {}).reduce((x, y) => x + y, 0) === 1, 'missed card added for the student who missed');
  ok(await raw(stu[2].tk, 'buzzImage', C.classId, imgId) === png, 'card picture loads for students in the class');
  const out = await raw('', 'devLogin', 'outsider@student.example.org', '', 'student'); ok(await raw(out.token, 'buzzImage', C.classId, imgId).then(() => false, () => true), 'but not for other students');
  for (const p of [b]) ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: no sideways scroll');

  // ---- 30 students: solo, all buzz at once ----
  await raw(T, 'buzzStart', C.classId, { setId: sv.setId, who: 'solo', read: 0, count: 0, answerSec: 0 });
  const joinAll = async (list) => { for (let k = 0; k < 6; k++) { const v = await Promise.all(list.map((s) => raw(s.tk, 'livePoll').catch(() => ({})))); if (v.every((x) => x.myPts !== undefined)) return true; } return false; };
  ok(await joinAll(stu), '30 students join the lobby');
  let g = await raw(T, 'liveGo', C.classId); await sleep(50);
  let t0 = Date.now(); let r = await Promise.all(stu.map((s) => raw(s.tk, 'buzz', C.classId, 1).then(() => 1, (e) => e.message)));
  ok(r.every((x) => x === 1), '30 buzzes at once: none lost (' + (Date.now() - t0) + ' ms)');
  let pos = (await Promise.all(stu.map((s) => raw(s.tk, 'livePoll')))).map((v) => v.r.mine.pos).sort((x, y) => x - y); ok(pos.join() === stu.map((_, i) => i + 1).join(), 'everyone has a different place in line, 1 to 30');
  await Promise.all([raw(stu[3].tk, 'buzz', C.classId, 1), raw(stu[3].tk, 'buzz', C.classId, 1)]); g = await raw(T, 'liveTeacher', C.classId); ok(g.nb === 30, 'a second tap does not count twice');
  // win 2 in a row -> rest
  const winBy = async (s, n) => { const v = await raw(T, 'liveTeacher', C.classId); if (v.r.turn) for (let k = 0; k < 40; k++) { const w = await raw(T, 'liveTeacher', C.classId); if (!w.r.turn || w.r.turn.name === s.name) break; await raw(T, 'buzzMark', C.classId, n, w.r.turn.sid, 'skip'); }
    else await raw(s.tk, 'buzz', C.classId, n); const m = await raw(s.tk, 'livePoll'); return raw(s.tk, 'buzzAnswer', C.classId, n, m.r.opts.indexOf(key[m.r.prompt])); };
  await winBy(stu[5], 1); await raw(T, 'buzzNext', C.classId, 1); const d = await raw(T, 'buzzNext', C.classId, 1); ok(d.r.n === 2, 'double click on Next does not skip a question'); await sleep(20);
  let w = await winBy(stu[5], 2); ok(w.myPts === 2, 'two wins in a row'); await raw(T, 'buzzNext', C.classId, 2); await sleep(20);
  w = await raw(stu[5].tk, 'buzz', C.classId, 3); ok(w.r.mine.rest && w.r.mine.pos === 0, 'then rests one question');
  let bad = await raw(stu[6].tk, 'buzzAnswer', C.classId, 3, 0); ok(!bad.r.out.length, 'cannot answer without the turn');
  await raw(T, 'buzzNext', C.classId, 3); await sleep(20); w = await raw(stu[5].tk, 'buzz', C.classId, 4); ok(w.r.mine.pos === 1, 'and plays again after that');
  ok(await raw(stu[5].tk, 'buzzNext', C.classId, 4).then(() => false, () => true), 'a student cannot press teacher buttons');
  await raw(T, 'buzzNext', C.classId, 4); await raw(T, 'buzzNext', C.classId, 5); await raw(T, 'buzzNext', C.classId, 6); g = await raw(T, 'liveTeacher', C.classId); ok(g.phase === 'done' && g.winners[0] === stu[5].name, 'game ends after the last card, winner shown');

  // ---- teams, period 2 only ----
  await raw(T, 'buzzStart', C.classId, { setId: sv.setId, who: 'teams', teamSize: 5, read: 0, answerSec: 0, periods: ['2'], answerWith: 'def' });
  const p2 = stu.filter((_, i) => i % 2 === 0); await joinAll(p2); ok((await raw(stu[1].tk, 'livePoll')).otherPeriod === true, 'other period cannot join');
  await raw(T, 'liveMakeTeams', C.classId); g = await raw(T, 'liveGo', C.classId); ok(g.phase === 'buzz' && g.teams.length === 3, 'teams made'); await sleep(20);
  const mates = g.players.filter((p) => p.team === g.teams[0].id).map((p) => stu.find((s) => s.name === p.name)), foe = stu.find((s) => s.name === g.players.find((p) => p.team === g.teams[1].id).name);
  await raw(mates[0].tk, 'buzz', C.classId, 1); await raw(mates[1].tk, 'buzz', C.classId, 1); await raw(foe.tk, 'buzz', C.classId, 1);
  const def = Object.fromEntries(words.map((x) => [x[0], x[1]])); let m = await raw(mates[0].tk, 'livePoll'); await raw(mates[0].tk, 'buzzAnswer', C.classId, 1, m.r.opts.findIndex((x) => x !== def[m.r.prompt]));
  g = await raw(T, 'liveTeacher', C.classId); ok(g.r.turn.name === foe.name, 'after a miss the turn goes to another team'); m = await raw(foe.tk, 'livePoll'); await raw(foe.tk, 'buzzAnswer', C.classId, 1, m.r.opts.indexOf(def[m.r.prompt]));
  g = await raw(T, 'liveTeacher', C.classId); ok(g.teams[1].score === 1 && g.teams[0].score === 0, 'team gets the point'); await raw(T, 'liveEnd', C.classId, true);
  // ---- out loud only, then the old live game still works ----
  g = await raw(T, 'buzzStart', C.classId, { show: 'aloud', who: 'solo' }); await joinAll(stu.slice(0, 4)); g = await raw(T, 'liveGo', C.classId); ok(g.r.aloud && !g.r.openAt, 'out-loud game needs no study set'); await raw(T, 'liveEnd', C.classId, true);
  g = await raw(T, 'liveStart', C.classId, { setId: sv.setId, goal: 3, teamSize: 2 }); await joinAll(stu.slice(0, 4)); await Promise.all(stu.slice(0, 4).map((s) => raw(s.tk, 'livePoll'))); await raw(T, 'liveMakeTeams', C.classId); g = await raw(T, 'liveGo', C.classId); ok(g.phase === 'play' && !g.kind, 'team race still works'); await raw(T, 'liveEnd', C.classId, true);
  ok(!errors.length, 'no page errors ' + errors.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await browser.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('CRASH', e); process.exit(1); });
