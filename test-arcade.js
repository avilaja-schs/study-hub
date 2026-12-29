// Arcade games test: 1 teacher + students on a local server (run by run-test.sh).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8788', SHOT = process.env.SHOT || '';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const raw = async (tk, fn, ...args) => { const j = await (await fetch(BASE + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tk }, body: JSON.stringify({ args }) })).json(); if (!j.ok) throw new Error(fn + ': ' + j.error); return j.v; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), refused = (p) => p.then(() => false, () => true);
(async () => {
  const browser = await chromium.launch(), errors = [];
  const open = async (name, tk, size, lang) => {
    const ctx = await browser.newContext({ viewport: size || { width: 1366, height: 768 } });
    await ctx.route(/fonts\.(googleapis|gstatic)|accounts\.google\.com/, (r) => r.abort());
    await ctx.addInitScript((t) => { localStorage.setItem('sh-token', t[0]); if (t[1]) localStorage.setItem('sh-lang', t[1]); }, [tk, lang]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(name + ': ' + e.message)); await p.goto(BASE + '/'); return p;
  };
  const shot = async (p, n, full) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + n + '.png', fullPage: !!full }); };
  const T = (await raw('', 'devLogin', 'arc-teacher@example.org', 'America/Los_Angeles', 'teacher')).token;
  const td = await raw(T, 'saveClass', { name: 'Biology', periods: '1, 2' }), C = td.classes[0].classId, code = td.classes[0].code;
  const words = [['Enzyme', 'A protein that speeds up reactions', 'Una proteína que acelera reacciones'], ['Substrate', 'What an enzyme works on'], ['Osmosis', 'Water moving across a membrane'], ['Glucose', 'A simple sugar'], ['Catalase', 'Breaks down hydrogen peroxide'], ['Starch', 'A chain of glucose']];
  const sv = await raw(T, 'saveSet', { title: 'Enzymes', folders: ['Biology', 'QL'], tags: ['Bio'], classIds: [C], cards: words.map(([term, definition, es]) => ({ term, definition, es: es || '' })) });
  const library = async () => { const t = (await raw(T, 'boot')).teacher, cards = []; for (const x of t.sets) cards.push((await raw(T, 'getSet', x.setId)).cards); return JSON.stringify([t.sets, t.folders, t.tags, t.assign, cards]); }, before = await library();
  const stu = [];
  for (let i = 0; i < 30; i++) { const s = await raw('', 'devLogin', 'arc' + i + '@student.example.org', '', 'student'); stu.push({ tk: s.token, name: 'Student ' + String(i).padStart(2, '0') }); await raw(s.token, 'joinClass', code, stu[i].name, i % 2 ? '1' : '2'); }
  const join = (list) => Promise.all(list.map((s) => raw(s.tk, 'livePoll')));

  // ---- rules on the server ----
  ok(await refused(raw(stu[0].tk, 'arcStart', C, { mode: 'reef', setId: sv.setId })), 'students cannot start a game');
  await raw(T, 'arcStart', C, { mode: 'treasure', setId: sv.setId, minutes: 5, steal: true }); await join(stu); let g = await raw(T, 'liveTeacher', C); ok(g.players.length === 30 && g.phase === 'lobby', '30 students join at once');
  g = await raw(T, 'liveGo', C); const id = g.gameId; ok(g.phase === 'play' && g.nPlayers === 30, 'game starts');
  let t0 = Date.now(), x = await Promise.all(stu.map((s) => raw(s.tk, 'arcChest', C, id))); ok(x.every((y) => y.got), '30 chests opened at the same time (' + (Date.now() - t0) + ' ms)');
  x = await raw(stu[0].tk, 'arcChest', C, id); ok(x.slow && !x.got, 'opening chests too fast is refused'); ok(!x.v.top.length, 'scores hidden from students');
  let sum = 0, stole = 0, kinds = {}; for (let k = 0; k < 8; k++) { await sleep(950); x = await Promise.all(stu.map((s) => raw(s.tk, 'arcChest', C, id))); x.forEach((y) => { if (y.got) { kinds[y.got.kind] = (kinds[y.got.kind] || 0) + 1; if (y.got.kind === 'steal') stole++; } }); }
  g = await raw(T, 'liveTeacher', C); ok(stole > 0 && g.players.every((p) => p.score >= 0), 'stealing works, nobody goes below 0 ' + JSON.stringify(kinds));
  await raw(stu[1].tk, 'arcSync', C, id, { r: 5, w: 2, miss: { [JSON.parse(before)[4][0][0].cardId]: 2 } }); await raw(stu[2].tk, 'arcSync', C, id, { r: 99999, w: 0 }); g = await raw(T, 'liveTeacher', C); ok(g.stats.find((s) => s.name === 'Student 02').r < 60, 'impossible scores are capped');
  await raw(T, 'liveEnd', C, false); g = await raw(T, 'liveTeacher', C); ok(g.phase === 'done' && g.top.length === 3, 'end: top 3 shown'); const rep = await raw(T, 'classReport', C), sn = rep.snapshots.find((s) => /^Treasure Dive/.test(s.title)), csv = JSON.stringify(await raw(T, 'getSnapshot', sn.id)); ok(/Pearls/.test(csv) && /Most missed questions/.test(csv) && /A protein that/.test(csv), 'report with the most missed questions');
  ok(Object.values((await raw(stu[1].tk, 'getSet', sv.setId)).progress.miss || {})[0] === 2, 'missed cards go to that student');
  await raw(T, 'arcStart', C, { mode: 'treasure', setId: sv.setId, minutes: 5 }); await join(stu); g = await raw(T, 'liveGo', C); kinds = {}; for (let k = 0; k < 6; k++) { x = await Promise.all(stu.map((s) => raw(s.tk, 'arcChest', C, g.gameId))); x.forEach((y) => { if (y.got) kinds[y.got.kind] = 1; }); await sleep(950); } ok(!kinds.steal, 'no stealing when the switch is off');
  // escape: the class wins together
  await raw(T, 'arcStart', C, { mode: 'escape', setId: sv.setId, minutes: 2, level: 'easy' }); await join(stu); g = await raw(T, 'liveGo', C); ok(g.esc.need === 4 && g.esc.stage === 0, 'escape: energy needed fits the class size (' + g.esc.need + ' per system)'); const e1 = g.gameId;
  await Promise.all(stu.slice(0, 11).map((s, i) => raw(s.tk, 'arcPower', C, e1, i % 3))); g = await raw(T, 'liveTeacher', C); ok(g.esc.stage === 0 && g.esc.sys.reduce((a, b) => a + b) === 11 && g.esc.helped === 11, 'energy from 11 students at once: all counted'); await raw(stu[11].tk, 'arcPower', C, e1, 0); g = await raw(T, 'liveTeacher', C); ok(g.esc.stage === 1, 'level done: up to the next one, even when a student picked a full system');
  let rounds = 0; while (g.phase === 'play' && rounds++ < 20) { await sleep(950); await Promise.all(stu.map((s) => raw(s.tk, 'arcPower', C, e1, Math.floor(Math.random() * 3)))); g = await raw(T, 'liveTeacher', C); } ok(g.phase === 'done' && g.result === 'win', 'the crew escapes together');
  await raw(T, 'arcStart', C, { mode: 'escape', setId: sv.setId, minutes: 10, level: 'normal' }); await join(stu.slice(0, 5)); g = await raw(T, 'liveGo', C); await Promise.all(stu.slice(0, 5).map((s) => raw(s.tk, 'arcPower', C, g.gameId, 0))); g = await raw(T, 'liveTeacher', C); ok(g.esc.bonus && g.esc.sys[1] > 0, 'bonus energy when the whole crew helps'); await raw(T, 'arcTime', C); g = await raw(T, 'liveTeacher', C); ok(g.phase === 'play', 'cannot be ended early by the clock'); await raw(T, 'liveEnd', C, true);

  // ---- real screens ----
  const tp = await open('teacher', T), a = await open('A', stu[0].tk), b = await open('B', stu[1].tk, { width: 360, height: 700 }, 'es');
  await tp.waitForSelector('.side'); await tp.locator('.side-link:has-text("Biology")').first().click();
  const key = Object.fromEntries(words.map((w) => [w[1], w[0]]));
  const answer = async (p, right) => { await p.waitForFunction(() => ARC_ && ARC_.q && ARC_.q.state === 'ask'); const i = await p.evaluate((r) => r ? ARC_.q.right : (ARC_.q.right + 1) % ARC_.q.opts.length, right); await p.click('[data-act=arcPick][data-i="' + i + '"]'); };
  const begin = async (mode, set) => { await tp.click('[data-act=arcSetup]'); await tp.check('[name=mode][value=' + mode + ']'); if (set) await set(); await shot(tp, 'arc-setup-' + mode); await tp.click('[data-form=arcSetup] [type=submit]'); await tp.waitForSelector('text=students joined'); for (const p of [a, b]) if (await p.locator('[data-act=goLive]').count()) await p.click('[data-act=goLive]');
    await tp.waitForFunction(() => __S.lt.players.filter((q) => q.here).length === 2, null, { timeout: 25000 }); await shot(tp, 'arc-lobby-' + mode); await tp.click('[data-act=liveGo]'); await a.waitForSelector('.arc-play [data-act=arcPick]', { timeout: 15000 }); await b.waitForSelector('.arc-play [data-act=arcPick]', { timeout: 15000 }); };
  const wide = async (p, m) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), m + ': no sideways scroll');

  await begin('reef'); await a.click('.kpad[data-i="1"]'); await a.click('[data-act=kBuy][data-k=star]'); ok(await a.evaluate(() => ARC_.st.shells) === 0, 'defense: 50 shells buy a sea star');
  await answer(a, true); await a.waitForFunction(() => ARC_.st.shells === 20 && ARC_.q.state === 'ask'); await answer(a, false); await a.waitForSelector('#arcQ .fb.bad'); await shot(a, 'reef-wrong'); const missedP = await a.evaluate(() => ARC_.q.card.p); await a.click('[data-act=arcNext]');
  let back = false; for (let i = 0; i < 5 && !back; i++) { await a.waitForFunction(() => ARC_.q.state === 'ask'); back = await a.evaluate((p) => ARC_.q.again && ARC_.q.card.p === p, missedP); if (!back) await answer(a, true); await sleep(1050); } ok(back, 'a missed question comes back a few questions later'); if (back) await shot(a, 'reef-again');
  await a.click('.kpad[data-i="3"]'); await a.click('[data-act=kBuy]:not([disabled]) >> nth=0'); await a.click('[data-act=kWave]'); await a.click('[data-act=kFast]'); await sleep(6000); await shot(a, 'reef-play'); await shot(b, 'reef-phone', true); await wide(b, 'defense on a phone');
  ok(await b.evaluate(() => Math.min(...[...document.querySelectorAll('.kpad')].map((k) => k.getBoundingClientRect().width))) >= 38, 'phone: reef spots are big enough to tap');
  await a.waitForFunction(() => ARC_.st.cleared >= 1, null, { timeout: 60000 }); ok(true, 'wave 1 cleared'); await a.reload(); await a.waitForSelector('[data-act=goLive]'); await a.click('[data-act=goLive]'); await a.waitForSelector('.arc-play [data-act=arcPick]', { timeout: 15000 }); ok(await a.evaluate(() => ARC_.st.cleared >= 1 && Object.keys(ARC_.st.towers).length === 2), 'page refresh keeps the game');
  await tp.waitForFunction(() => __S.lt.total.score >= 1 && __S.lt.total.w >= 1, null, { timeout: 15000 }); await shot(tp, 'reef-teacher'); await tp.click('[data-act=arcEnd]'); await tp.click('[data-act=confirmYes]'); await a.waitForSelector('text=Time is up'); await shot(tp, 'reef-done');

  await begin('treasure', async () => { ok(await tp.locator('#arcLevel').isHidden() && await tp.locator('#arcSteal').isVisible() && !await tp.isChecked('[name=steal]'), 'setup: stealing starts off'); }); ok(await a.locator('.chest:enabled').count() === 0, 'treasure: chests locked until a right answer'); await answer(a, true); await a.waitForSelector('.chest:enabled'); await shot(a, 'chest-pick'); await a.click('.chest >> nth=1'); await a.waitForSelector('[data-act=arcNext]'); await shot(a, 'chest-open'); ok(await a.evaluate(() => ARC_.pearls === __S.lv.me.score), 'pearls match the server'); await a.click('[data-act=arcNext]');
  await answer(b, true); await b.click('.chest >> nth=0'); await b.waitForSelector('[data-act=arcNext]'); await shot(b, 'chest-phone', true); await wide(b, 'treasure on a phone'); await tp.click('[data-act=arcEnd]'); await tp.click('[data-act=confirmYes]'); await b.waitForSelector('.live-wait'); await sleep(300);

  await begin('escape'); await answer(a, true); await a.waitForSelector('[data-act=arcPower]'); await shot(a, 'esc-power'); await a.click('[data-act=arcPower][data-i="1"]'); await tp.waitForFunction(() => __S.lt.esc.sys[1] === 1, null, { timeout: 5000 }); await shot(tp, 'esc-teacher'); await answer(b, true); await b.click('[data-act=arcPower][data-i="0"]'); await b.waitForFunction(() => __S.lv.esc.bonus, null, { timeout: 5000 }); await sleep(1300); await shot(b, 'esc-phone', true); await wide(b, 'escape on a phone'); ok(true, 'escape: energy moves the submarine on every screen'); await shot(tp, 'esc-teacher2');
  // time runs out by itself
  await tp.evaluate(() => { BZ_.off += 9.9 * 60000; }); await sleep(2500); ok((await raw(T, 'liveTeacher', C)).phase === 'play', 'a wrong clock on one computer cannot end the game'); await tp.click('[data-act=arcEnd]'); await tp.click('[data-act=confirmYes]'); await a.waitForSelector('text=from the surface'); await shot(tp, 'esc-lost'); await raw(T, 'liveEnd', C, true);

  // ---- alone, from a study set ----
  await a.click('[data-act=home]'); await a.locator('[data-act=openSet]').first().click(); await a.waitForSelector('[data-act=arcSolo]'); await shot(a, 'solo-buttons'); await a.click('[data-act=arcSolo][data-m=treasure]');
  for (let i = 0; i < 20; i++) { await answer(a, i % 4 !== 0); if (i % 4) await a.click('.chest >> nth=2'); await a.click('[data-act=arcNext]'); } await a.waitForSelector('text=Your best'); ok(await a.evaluate(() => ARC_.r === 15 && ARC_.w === 5), 'alone: 20 questions, then the result'); await shot(a, 'solo-end'); await a.click('[data-act=arcLeave]'); await a.waitForSelector('[data-act=mode]');
  await a.click('[data-act=arcSolo][data-m=reef]'); await a.waitForSelector('#kelpCv'); await answer(a, true); await a.waitForFunction(() => ARC_.st.shells === 70); await a.click('[data-act=lang][data-l=vi]').catch(() => {}); await a.waitForSelector('text=Vỏ sò'); ok(await a.evaluate(() => ARC_.st.shells === 70), 'changing the language keeps the game'); await a.click('[data-act=arcLeave]'); await sleep(3500); ok(Object.keys((await raw(stu[0].tk, 'getSet', sv.setId)).progress.miss || {}).length > 0, 'misses while playing alone are saved for review');
  ok(await library() === before, 'sets, cards, tags, folders and class assignments are exactly the same after all games'); ok(!errors.length, 'no page errors ' + errors.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await browser.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('CRASH', e.message.slice(0, 900), (e.stack || '').split('\n').filter((l) => /test-arcade/.test(l)).slice(0, 2).join('')); process.exit(1); });
