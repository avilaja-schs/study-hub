// End-to-end test of the public Study Cards on a local Cloudflare server (npx wrangler pages dev --port 8788).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8788';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.route(/fonts\.(googleapis|gstatic)|accounts\.google\.com/, (r) => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(name + ': ' + m.text()); });
    await p.goto(BASE + '/'); return p;
  };
  const api = (p, fn, ...args) => p.evaluate(([fn, args]) => call(fn, args), [fn, args]);

  // ---- welcome ----
  const tp = await newPage('teacher');
  await tp.waitForSelector('.welcome-grid');
  ok(await tp.locator('text=I\'m a student').isVisible() && await tp.locator('text=I\'m a teacher').isVisible(), 'welcome page: student, teacher, library');
  ok(await tp.locator('[data-form=stuLogin]').count() === 0, 'no name-only / login-code student sign-in');
  // ---- teacher ----
  await tp.fill('[data-form=devLogin]:not([data-role]) input', 'jaime@example.org'); await tp.click('[data-form=devLogin]:not([data-role]) button');
  await tp.waitForSelector('.side');
  ok(true, 'teacher signed in → dashboard');
  let td = await api(tp, 'saveClass', { name: 'Marine Biology', periods: '1, 2' });
  const cls = td.classes[0];
  const cards = [['Blade', 'Leaf-like part of kelp'], ['Stipe', 'Stem-like part of kelp'], ['Holdfast', 'Root-like part that anchors kelp'], ['Pneumatocyst', 'Gas-filled float'], ['Sea otter', 'Keystone species that eats urchins']]
    .map(([term, definition]) => ({ term, definition }));
  const r1 = await api(tp, 'saveSet', { title: 'Kelp forest vocabulary', folders: ['Marine Biology'], tags: ['Marine Bio'], public: true, classIds: [cls.classId], cards });
  ok(r1.teacher.sets[0].public && r1.teacher.sets[0].count === 5, 'set saved (public, 5 cards, given to class)');
  await tp.reload(); await tp.waitForSelector('.side');
  await tp.click('[data-act=tTab][data-v=sets]');
  ok(await tp.locator('.chip.pubc').count() === 1, 'Study sets list shows 🌍 Public');
  await tp.locator('.set-row:has-text("Kelp") [data-act=editSet]').first().click();
  await tp.waitForSelector('[data-act=edPublic]');
  ok(await tp.locator('[data-act=edPublic][aria-pressed=true]').count() === 1, 'editor has the Public switch (on)');
  await tp.click('text=💾 Save set'); await tp.waitForSelector('#toast:has-text("Saved")');

  // ---- sort study sets ----
  const mk = async (title) => { await api(tp, 'saveSet', { title, folders: ['Sorting'], cards: cards.slice(0, 2) }); await tp.waitForTimeout(1100); };
  await mk('Banana set'); await mk('Apple set'); await mk('Cherry set');
  await api(tp, 'saveSet', { ...(await api(tp, 'boot')).teacher.sets.filter((x) => x.title === 'Banana set').map((x) => ({ setId: x.setId, title: 'Banana set', folders: ['Sorting'], cards: cards.slice(0, 3) }))[0] });
  await tp.reload(); await tp.waitForSelector('.side'); await tp.click('[data-act=tTab][data-v=sets]');
  const order = async () => (await tp.locator('.set-row strong').allInnerTexts()).filter((x) => / set$/.test(x)).join(',');
  ok(await order() === 'Apple set,Banana set,Cherry set', 'sort A → Z (' + await order() + ')');
  await tp.selectOption('#setSort', 'new'); ok(await order() === 'Cherry set,Apple set,Banana set', 'sort newest created (' + await order() + ')');
  await tp.selectOption('#setSort', 'old'); ok(await order() === 'Banana set,Apple set,Cherry set', 'sort oldest created (' + await order() + ')');
  await tp.selectOption('#setSort', 'mod'); ok(await order() === 'Banana set,Cherry set,Apple set', 'sort recently changed (' + await order() + ')');
  await tp.reload(); await tp.waitForSelector('.side'); await tp.click('[data-act=tTab][data-v=sets]');
  ok(await tp.inputValue('#setSort') === 'mod', 'sort choice remembered');
  await tp.selectOption('#setSort', 'az');

  // ---- student with Google ----
  const sp = await newPage('student');
  await sp.waitForSelector('.welcome-grid'); ok(await sp.locator('#gsiStu').count() === 1, 'student Google button spot is there');
  await sp.fill('[data-form=devLogin][data-role=student] input', 'maria@student.example.org'); await sp.click('[data-form=devLogin][data-role=student] button');
  await sp.waitForSelector('[data-form=join]');
  ok(true, 'student signed in with Google → join page');
  await sp.fill('[data-form=join] [name=code]', cls.code); await sp.fill('[data-form=join] [name=name]', 'Maria G.');
  await sp.click('[data-form=join] button[type=submit]');
  await sp.click('[data-act=joinPeriod][data-p="2"]');
  await sp.waitForSelector('[data-act=openSet]');
  ok(await sp.locator('[data-act=openSet]:has-text("Kelp")').count() > 0, 'student joined (period 2) and sees the set');
  ok(await sp.locator('.streak').isVisible(), 'streak + daily goal on home');
  await sp.locator('[data-act=openSet]:has-text("Kelp")').first().click();
  await sp.waitForSelector('[data-act=mode][data-m=learn]');
  await sp.click('[data-act=fcMove][data-d="1"]'); await sp.click('[data-act=fcMove][data-d="1"]');
  await sp.click('[data-act=mode][data-m=learn]'); await sp.waitForSelector('[data-act=lnPick]');
  await sp.locator('[data-act=lnPick]').first().click(); await sp.waitForTimeout(3500);
  await sp.click('[data-act=leaveSet]'); await sp.waitForTimeout(1500);
  const rep = await api(tp, 'classReport', cls.classId);
  ok(rep.students.length === 1 && rep.students[0].gmail === 'maria@student.example.org', 'teacher sees the student with her Google email');
  ok(rep.students[0].cells && Object.keys(rep.students[0].cells).length === 1, 'student progress saved and visible to teacher');
  // review today
  await sp.click('[data-act=home]').catch(() => {}); await sp.waitForSelector('[data-act=reviewStart]');
  await sp.click('[data-act=reviewStart]'); await sp.waitForSelector('[data-act=reviewPick]');
  ok(await sp.evaluate(() => __S.rv.cards.length) === 5, 'Review today works');
  await sp.locator('[data-act=reviewPick]').first().click(); await sp.click('#rvNext'); await sp.click('[data-act=reviewQuit]'); await sp.waitForSelector('.streak');

  // ---- domain rule ----
  await api(tp, 'saveClass', { classId: cls.classId, name: 'Marine Biology', domain: 'school.org' });
  const op = await newPage('other');
  await op.fill('[data-form=devLogin][data-role=student] input', 'random@gmail.com'); await op.click('[data-form=devLogin][data-role=student] button');
  await op.waitForSelector('[data-form=join]');
  const jr = await api(op, 'joinClass', cls.code, 'Fake', '1');
  ok(!jr.ok && jr.error === 'BAD_DOMAIN', 'class limited to @school.org: a gmail.com account cannot join');
  const anon = await newPage('anon');
  const jr2 = await api(anon, 'joinClass', cls.code, 'No account', '1');
  ok(!jr2.ok && jr2.error === 'NEED_GOOGLE', 'joining without Google sign-in is refused');
  await api(tp, 'saveClass', { classId: cls.classId, name: 'Marine Biology', domain: '' });

  // ---- public library (no sign-in) ----
  await anon.click('[data-act=libOpen]'); await anon.waitForSelector('.lib-card');
  ok(await anon.locator('.lib-card:has-text("Kelp forest vocabulary")').count() === 1, 'public library lists the set (no sign-in)');
  ok(/by jaime/.test(await anon.locator('.lib-card').first().innerText()), 'shows the teacher\'s short name');
  await anon.fill('#libQ', 'zebra'); await anon.click('[data-form=libSearch] button'); await anon.waitForSelector('text=No public sets found');
  await anon.fill('#libQ', 'kelp'); await anon.click('[data-form=libSearch] button'); await anon.waitForSelector('.lib-card');
  await anon.locator('.lib-card').first().click(); await anon.waitForSelector('[data-act=pubReport]');
  ok(await anon.locator('text=your answers are not saved').count() === 1, 'public set opens to study (not saved)');
  await anon.click('[data-act=mode][data-m=match]'); await anon.waitForTimeout(300);
  await anon.click('[data-act=pubReport]'); await anon.fill('[data-form=pubReport] textarea', 'Test report'); await anon.click('[data-form=pubReport] button[type=submit]');
  await anon.waitForSelector('#toast:has-text("Thank you")');
  ok(true, 'report sent');
  const deep = await newPage('deep'); await deep.goto(BASE + '/#set=' + r1.setId); await deep.reload(); await deep.waitForSelector('[data-act=pubReport]');
  ok(true, 'a shared #set= link opens the public set');

  // ---- admin ----
  const ap = await newPage('admin');
  await ap.fill('[data-form=devLogin]:not([data-role]) input', 'admin@example.org'); await ap.click('[data-form=devLogin]:not([data-role]) button');
  await ap.waitForSelector('[data-act=adminOpen]'); await ap.click('[data-act=adminOpen]'); await ap.waitForSelector('text=Test report');
  await ap.click('[data-act=adminBlock][data-v="1"]'); await ap.waitForTimeout(800);
  const lib2 = await api(anon, 'searchPublic', 'kelp', 0);
  ok(lib2.length === 0, 'admin hid the set → gone from library');
  ok(await api(tp, 'adminData').then(() => false, () => true), 'normal teachers cannot open admin');
  const other = await api(op, 'classReport', cls.classId).then(() => false, () => true);
  ok(other, 'a student cannot read the class report');

  // ---- live game ----
  await api(tp, 'liveStart', cls.classId, { setId: r1.setId, goal: 3, teamSize: 2 });
  const lv = await api(sp, 'livePoll');
  ok(lv.phase === 'lobby' && lv.players.length === 1, 'live game: student joins the lobby');
  await api(tp, 'liveMakeTeams', cls.classId); const g1 = await api(tp, 'liveGo', cls.classId);
  ok(g1.phase === 'play', 'live game started');
  for (let i = 0; i < 3; i++) { const v = await api(sp, 'livePoll'); const right = v.q.mine.find(() => true); await api(sp, 'liveAnswer', cls.classId, v.q.qid, right.i); }
  const g2 = await api(tp, 'liveTeacher', cls.classId);
  ok(g2.stats.length === 1 && g2.stats[0].r + g2.stats[0].w === 3, 'live answers counted (' + JSON.stringify(g2.stats[0]) + ')');
  await api(tp, 'liveEnd', cls.classId, false);
  const rep2 = await api(tp, 'classReport', cls.classId);
  ok(rep2.snapshots.length >= 1, 'live results saved as a downloadable report');
  // ---- live game in real time (hub pushes changes; backup checks only every 10 s) ----
  await api(tp, 'liveStart', cls.classId, { setId: r1.setId, goal: 3, teamSize: 2 });
  await sp.click('[data-act=home]').catch(() => {}); await sp.waitForSelector('[data-act=goLive]');
  await sp.click('[data-act=goLive]'); await sp.waitForFunction(() => __S.lv && __S.lv.phase === 'lobby', null, { timeout: 15000 });
  await sp.waitForTimeout(2500);   // first check-in done, real-time connection open
  const t0 = Date.now();
  await api(tp, 'liveMakeTeams', cls.classId);
  await sp.waitForFunction(() => __S.lv && __S.lv.phase === 'teams', null, { timeout: 9000 }).catch(() => {});
  const lag = Date.now() - t0;
  ok(lag < 2500, 'student phone updates right away when the teacher makes teams (' + lag + ' ms)');
  await api(tp, 'liveGo', cls.classId);
  await sp.waitForSelector('.live-opt, [data-act=liveAnswer]', { timeout: 4000 }).then(() => ok(true, 'question appears on the phone right away'), () => ok(false, 'question appears on the phone right away'));
  await api(tp, 'liveEnd', cls.classId, true);
  await sp.click('[data-act=home]').catch(() => {});

  // ---- backup ----
  await tp.click('[data-act=tTab][data-v=classes]').catch(() => {});
  ok(await tp.locator('text=You have not made a backup yet').count() >= 1, 'dashboard reminds: no backup yet');
  const [dl] = await Promise.all([tp.waitForEvent('download', { timeout: 30000 }), tp.click('.side [data-act=backup]')]);
  const file = require('path').join(require('os').tmpdir(), 'sh-backup.json');
  await dl.saveAs(file);
  const bk = JSON.parse(require('fs').readFileSync(file, 'utf8'));
  const kb = bk.sets.find((x) => x.title === 'Kelp forest vocabulary');
  ok(bk.sets.length === 4 && kb && kb.cards.length === 5 && bk.students.length === 1 && bk.students[0].email === 'maria@student.example.org', 'backup file has the set, cards and students (' + dl.suggestedFilename() + ')');
  await tp.waitForSelector('#toast:has-text("Backup saved")');
  ok(await tp.locator('text=You have not made a backup yet').count() === 0, 'reminder goes away after a backup');
  // restore into another teacher with Bulk import
  const t2 = await newPage('teacher2');
  await t2.fill('[data-form=devLogin]:not([data-role]) input', 'other@example.org'); await t2.click('[data-form=devLogin]:not([data-role]) button');
  await t2.waitForSelector('.side'); await t2.click('.side [data-act=bulkOpen]');
  await t2.setInputFiles('#bulkFile', file); await t2.waitForSelector('text=4 sets');
  await t2.click('[data-act=bulkGo]'); await t2.waitForSelector('#toast:has-text("Imported")');
  const td2 = await api(t2, 'boot');
  const k2 = td2.teacher.sets.find((x) => x.title === 'Kelp forest vocabulary');
  ok(td2.teacher.sets.length === 4 && k2 && k2.count === 5 && k2.tags === 'Marine Bio', 'backup file imports back with Bulk import (cards + tags)');

  // ---- delete class keeps sets ----
  td = await api(tp, 'deleteClass', cls.classId);
  ok(td.classes.length === 0 && td.sets.length === 4, 'delete class keeps the sets');
  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await browser.close();
})().catch((e) => { console.log('CRASH', e); process.exit(1); });
