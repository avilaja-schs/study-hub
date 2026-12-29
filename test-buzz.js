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
  // sets in folders with tags: the games must never change them (checked again at the end)
  await raw(T, 'saveSet', { title: 'Tagged set', folders: ['Marine Biology', 'QL'], tags: ['Marine Bio', 'Mine'], cards: words.map(([term, definition]) => ({ term, definition, quiz: true })) });
  const library = async () => { const t = (await raw(T, 'boot')).teacher, cards = []; for (const x of t.sets) cards.push((await raw(T, 'getSet', x.setId)).cards); return JSON.stringify([t.sets, t.folders, t.tags, t.assign, cards]); };
  const before = await library();
  const stu = [];
  for (let i = 0; i < 30; i++) { const s = await raw('', 'devLogin', 'buzz' + i + '@student.example.org', '', 'student'); stu.push({ tk: s.token, name: 'Student ' + String(i).padStart(2, '0') }); await raw(s.token, 'joinClass', C.code, stu[i].name, i % 2 ? '1' : '2'); }

  // ---- real screens: teacher + 2 students (laptop + phone) ----
  const tp = await open('teacher', T), a = await open('A', stu[0].tk), b = await open('B', stu[1].tk, { width: 360, height: 700 }, 'es');
  await tp.waitForSelector('.side'); await tp.locator('.side-link:has-text("Biology")').first().click();
  await tp.click('[data-act=buzzSetup]'); await shot(tp, 'setup');
  await tp.selectOption('[name=read]', '3'); await tp.selectOption('[name=answerSec]', '10'); await tp.selectOption('[name=count]', '5');
  for (const n of ['fair', 'all', 'hide']) await tp.uncheck('[name=' + n + ']');
  await tp.selectOption('[name=classGoal]', '0');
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
  // ---- keeping everyone in the game: fair buzz + everyone answers + hidden scores + class goal ----
  const ALL = { setId: sv.setId, who: 'solo', read: 0, count: 0, answerSec: 10, fair: true, all: true, hide: true, classGoal: 'auto', rest: false };
  const ten = stu.slice(0, 10), pickRight = async (s, n, right) => { const v = await raw(s.tk, 'livePoll'), k = v.r.opts.indexOf(key[v.r.prompt]); return raw(s.tk, 'buzzPick', C.classId, n, right ? k : (k + 1) % 4); };
  await raw(T, 'buzzStart', C.classId, ALL); await joinAll(ten); g = await raw(T, 'liveGo', C.classId); await sleep(20);
  ok(g.goal === 36, 'automatic class goal: 60% of 10 students x 6 questions (' + g.goal + ')');
  await Promise.all(ten.slice(0, 9).map((s) => raw(s.tk, 'buzz', C.classId, 1))); g = await raw(T, 'liveTeacher', C.classId);
  ok(!g.r.turn && !g.r.opts && g.r.nBuzz === 9, 'drawing: no turn yet, however fast someone buzzed'); g = await raw(T, 'buzzDraw', C.classId, 1); ok(!g.r.picking, 'drawing cannot be held early');
  await raw(ten[9].tk, 'buzz', C.classId, 1); g = await raw(T, 'liveTeacher', C.classId); ok(g.r.picking && g.r.turn.name, 'everyone has buzzed: the drawing is held at once'); const holder = g.r.turn.name;
  await Promise.all(ten.slice(0, 9).map((s, i) => pickRight(s, 1, i < 6))); g = await raw(T, 'liveTeacher', C.classId);
  ok(g.r.picking && g.r.nPicked === 9 && g.r.right === undefined && !g.r.res && !g.top.length, 'secret picks: projector shows only how many answered');
  m = await raw(ten[0].tk, 'buzzPick', C.classId, 1, 3); m = await raw(ten[0].tk, 'livePoll'); ok(m.r.mine.pick >= 0 && !m.r.res && m.r.right === undefined && !m.top.length, 'first pick counts; student sees no scores or answer yet');
  await pickRight(ten[9], 1, false); g = await raw(T, 'liveTeacher', C.classId); ok(g.r.over && g.r.res.right === 6 && g.r.res.total === 10 && g.r.res.counts.reduce((x, y) => x + y) === 10, 'last pick shows the answer: 6 of 10 right');
  ok(g.classPts === 7 && !g.top.length && g.r.winner, 'class points = 6 right + 1 turn point; scores still hidden');
  m = await Promise.all(ten.map((s) => raw(s.tk, 'livePoll'))); ok(m.filter((v) => v.myPts === 1).length === 5 && m.filter((v) => v.myPts === 2).length === 1 && m.find((v) => v.myPts === 2).r.mine.gain === 2, 'right = 1 point, turn = 2, each student sees only their own');
  await raw(T, 'buzzNext', C.classId, 1); await sleep(20); g = await raw(T, 'buzzAll', C.classId, 2); ok(g.r.picking && !g.r.turn.name, 'nobody buzzed: teacher can let everyone answer'); await pickRight(ten[0], 2, true);
  ok(await raw(ten[1].tk, 'buzzAll', C.classId, 2).then(() => false, () => true), 'students cannot use that button');
  g = await raw(T, 'buzzTimeout', C.classId, 2); ok(!g.r.over, 'cannot end early'); await sleep(10100); g = await raw(T, 'buzzTimeout', C.classId, 2); ok(g.r.over && g.r.res.right === 1 && g.r.res.total === 1, 'time limit shows the answer');
  await raw(T, 'liveEnd', C.classId, false); g = await raw(T, 'liveTeacher', C.classId); ok(g.phase === 'done' && g.top.length === 3 && g.winners.length, 'scores appear at the end (top 3)');
  // fairness of the drawing: one fast student who already had 2 turns should win far less often than the others
  await raw(T, 'buzzStart', C.classId, { ...ALL, all: false, answerSec: 0, show: 'aloud', classGoal: 0 }); const four = stu.slice(0, 4); await joinAll(four); await raw(T, 'liveGo', C.classId); let first = 0, seen = {}, N = 60;
  for (let n = 1; n <= N; n++) { await raw(T, 'buzzOpen', C.classId, n); for (const s of four) await raw(s.tk, 'buzz', C.classId, n); g = await raw(T, 'liveTeacher', C.classId); seen[g.r.turn.name] = (seen[g.r.turn.name] || 0) + 1; if (g.r.turn.name === four[0].name) first++; await raw(T, 'buzzMark', C.classId, n, g.r.turn.sid, 'right'); await raw(T, 'buzzNext', C.classId, n); }
  ok(Math.max(...Object.values(seen)) - Math.min(...Object.values(seen)) <= 6, 'over ' + N + ' questions turns are shared evenly even though the same student always buzzes first: ' + JSON.stringify(seen));
  // teams + everyone answers
  await raw(T, 'buzzStart', C.classId, { ...ALL, who: 'teams', teamSize: 5, fair: false }); await joinAll(ten); await raw(T, 'liveMakeTeams', C.classId); g = await raw(T, 'liveGo', C.classId); await sleep(20); ok(g.teams.every((x) => x.score === null), 'team scores hidden');
  const t1 = ten.filter((s) => g.players.find((p) => p.name === s.name).team === g.teams[0].id), t2x = ten.filter((s) => !t1.includes(s)); await raw(t2x[0].tk, 'buzz', C.classId, 1);
  for (const [i, s] of t1.entries()) await pickRight(s, 1, i < 3); for (const [i, s] of t2x.entries()) await pickRight(s, 1, i < 2); await raw(T, 'liveEnd', C.classId, false); g = await raw(T, 'liveTeacher', C.classId);
  ok(g.teams[0].score === 1 && g.teams[1].score === 1, 'team point needs half the team right; turn point goes to the other team');
  // a full class: 30 buzz together, then 30 pick together
  await raw(T, 'buzzStart', C.classId, { ...ALL, classGoal: 60 }); await joinAll(stu); await raw(T, 'liveGo', C.classId); await sleep(20); await Promise.all(stu.map((s) => raw(s.tk, 'buzz', C.classId, 1)));
  g = await raw(T, 'liveTeacher', C.classId); ok(g.r.picking, '30 buzz at once: drawing held'); const full = await raw(stu[0].tk, 'livePoll'), rightI = full.r.opts.indexOf(key[full.r.prompt]); t0 = Date.now();
  await Promise.all(stu.map((s, i) => raw(s.tk, 'buzzPick', C.classId, 1, i < 21 ? rightI : (rightI + 1) % 4))); g = await raw(T, 'liveTeacher', C.classId); ok(g.r.over && g.r.res.right === 21 && g.r.res.total === 30 && g.classPts === 22, '30 answers at once: all counted (' + (Date.now() - t0) + ' ms)');
  // replay only the missed questions
  await raw(T, 'buzzStart', C.classId, { ...ALL, count: 3, classGoal: 30 }); await joinAll(ten); await raw(T, 'liveGo', C.classId); const missedQ = [];
  for (let n = 1; n <= 3; n++) { await sleep(20); g = await raw(T, 'buzzAll', C.classId, n); if (n < 3) missedQ.push(g.r.prompt); for (const [i, s] of ten.entries()) await pickRight(s, n, n === 3 ? i < 8 : i < 6); g = await raw(T, 'buzzNext', C.classId, n); }
  ok(g.phase === 'done' && g.nHard === 2, 'game knows which questions to replay: 60% right yes, 80% right no'); g = await raw(T, 'buzzReplay', C.classId); ok(g.total === 2 && g.replay && g.goal === 20 && missedQ.includes(g.r.prompt), 'replay has only the 2 missed questions, with a smaller class goal');
  for (let n = 1; n <= 2; n++) { await sleep(20); g = await raw(T, 'buzzAll', C.classId, n); if (n === 2) ok(missedQ.includes(g.r.prompt), 'second one is also a missed question'); for (const s of ten) await pickRight(s, n, true); g = await raw(T, 'buzzNext', C.classId, n); }
  ok(g.phase === 'done' && g.nHard === 0 && await raw(T, 'buzzReplay', C.classId).then(() => false, () => true), 'all right now: nothing left to replay'); g = await raw(T, 'liveGo', C.classId); ok(g.total === 3 && !g.replay, 'Play again goes back to the full game');
  // the same on real screens
  await raw(T, 'liveEnd', C.classId, true); await tp.click('[data-act=liveBackToClass]'); await tp.click('[data-act=buzzSetup]'); for (const n of ['fair', 'all', 'hide']) await tp.check('[name=' + n + ']'); await tp.selectOption('[name=classGoal]', '20'); await tp.selectOption('[name=read]', '0');
  await tp.locator('[name=fair]').scrollIntoViewIfNeeded(); await shot(tp, 'setup2'); await tp.click('[data-form=buzzSetup] [type=submit]');
  await tp.waitForFunction(() => __S.lt && __S.lt.players.filter((p) => p.here).length === 2, null, { timeout: 25000 }); await tp.click('[data-act=liveGo]');
  await a.waitForSelector('.bz-btn.on', { timeout: 6000 }); await b.waitForSelector('.bz-btn.on'); await shot(b, 'fair-phone'); await a.click('.bz-btn.on'); await a.waitForSelector("text=You're in the drawing"); await shot(tp, 'fair-open'); await shot(a, 'fair-in');
  await b.waitForSelector('[data-act=bzPick]', { timeout: 9000 }); await a.waitForSelector('text=worth 2 points'); ok(true, 'after 5 seconds the drawing is held and everyone gets the choices'); ok(await b.evaluate(() => document.querySelector('.bz-opts').getBoundingClientRect().bottom <= innerHeight + 1), 'phone scrolls to the choices'); await shot(b, 'pick-phone');
  await wrongPick(b, false); await b.waitForSelector('text=Respuesta guardada'); await tp.waitForSelector('text=1 of 2 answered'); await shot(tp, 'pick'); await shot(b, 'picked-phone'); await wrongPick(a, true);
  await tp.waitForSelector('text=1 of 2 got it right'); await a.waitForSelector('text=+2 points'); await b.waitForSelector('text=Esta vez no'); ok(await tp.locator('.bz-scores').count() === 0 && await a.locator('.bz-scores').count() === 0, 'no scoreboard on any screen'); await shot(tp, 'all-over'); await shot(b, 'miss-phone');
  await tp.click('[data-act=bzNext]'); await tp.waitForSelector('text=Question 2 of'); await tp.waitForSelector('[data-act=bzReveal]'); await tp.waitForSelector('text=Everyone answers!', { timeout: 9000 }); await tp.click('[data-act=bzReveal]'); await tp.waitForSelector('text=0 of 0 got it right'); ok(true, 'nobody buzzed: everyone still gets to answer');
  ok(await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: still no sideways scroll'); await tp.click('[data-act=bzEnd]'); await tp.click('[data-act=confirmYes]'); await tp.waitForSelector('.bz-scores'); await shot(tp, 'done2'); await tp.click('[data-act=bzReplay]'); await tp.waitForSelector('text=🔁 Replay'); ok(true, 'Replay button starts the short game');
  await tp.evaluate(() => { window.said = []; speechSynthesis.speak = (u) => said.push([u.lang, u.text]); }); await tp.click('[data-act=bzSay][data-l=""]'); ok(await tp.evaluate(() => said[0][1] === __S.lt.r.prompt && /^en/.test(said[0][0])), 'Read aloud button reads the question'); await shot(tp, 'replay'); await raw(T, 'liveEnd', C.classId, true);
  // ---- out loud only, then the old live game still works ----
  g = await raw(T, 'buzzStart', C.classId, { show: 'aloud', who: 'solo' }); await joinAll(stu.slice(0, 4)); g = await raw(T, 'liveGo', C.classId); ok(g.r.aloud && !g.r.openAt, 'out-loud game needs no study set'); await raw(T, 'liveEnd', C.classId, true);
  g = await raw(T, 'liveStart', C.classId, { setId: sv.setId, goal: 3, teamSize: 2 }); await joinAll(stu.slice(0, 4)); await Promise.all(stu.slice(0, 4).map((s) => raw(s.tk, 'livePoll'))); await raw(T, 'liveMakeTeams', C.classId); g = await raw(T, 'liveGo', C.classId); ok(g.phase === 'play' && !g.kind, 'team race still works'); await raw(T, 'liveEnd', C.classId, true);
  ok(await library() === before, 'sets, cards, tags, folders and class assignments are exactly the same after all games');
  ok(!errors.length, 'no page errors ' + errors.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await browser.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('CRASH', e); process.exit(1); });
