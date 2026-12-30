// Tests the avilasci.org home page and the private teacher page on the local server.
// (Locally "?site=home" stands in for the avilasci.org address.)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8788';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (w = 1366, h = 900) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.route(/fonts\.(googleapis|gstatic)|accounts\.google\.com/, (r) => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    return p;
  };
  // ---- home ----
  const p = await mk();
  await p.goto(BASE + '/?site=home');
  ok(await p.locator('h1').innerText() === 'Welcome! Pick your class to get started.', 'home page shows on the home address');
  ok(await p.locator('.door').count() === 3 && await p.locator('.door.cards strong').innerText() === 'Study Cards', '3 doors: Biology, Marine Biology, Study Cards');
  ok(await p.locator('.door.cards').getAttribute('href') === 'https://cards.avilasci.org/', 'Study Cards door goes to cards.avilasci.org');
  const labs = await p.locator('.lab').count();
  ok(labs >= 1, 'This week has ' + labs + ' labs');
  ok(await p.locator('footer a[href="/teacher"]').count() === 1, 'footer has Teacher sign in');
  ok(await p.locator('text=Class Picker').count() === 0, 'home page never names the private tools');
  await p.click('[data-lang=es]');
  ok(await p.locator('h1').innerText() === '¡Bienvenidos! Elige tu clase para empezar.', 'Spanish');
  ok(await p.locator('.lab span').first().innerText().then((t) => /Biolog/.test(t)), 'lab class name in Spanish: ' + await p.locator('.lab span').first().innerText());
  await p.reload();
  ok(await p.locator('h1').innerText() === '¡Bienvenidos! Elige tu clase para empezar.', 'language remembered');
  await p.click('[data-lang=vi]');
  ok((await p.locator('h1').innerText()).startsWith('Chào mừng'), 'Vietnamese');
  await p.click('[data-lang=en]');
  // Study Cards still on the normal address
  const sc = await mk();
  await sc.goto(BASE + '/');
  await sc.waitForSelector('.welcome-grid');
  ok((await sc.title()).startsWith('Study Cards'), 'Study Cards page title: ' + await sc.title());
  ok(await sc.locator('text=Study Hub').count() === 0, 'no "Study Hub" left on the sign-in page');
  // phone width: doors stack, nothing wider than the screen
  const ph = await mk(390, 844);
  await ph.goto(BASE + '/?site=home');
  const sw = await ph.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 390, 'phone: no sideways scrolling (' + sw + ' px)');
  const xs = await ph.locator('.door').evaluateAll((d) => d.map((e) => e.getBoundingClientRect().left));
  ok(xs.every((x) => x === xs[0]), 'phone: doors stack in one column');
  await ph.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/home-phone.png', fullPage: true });
  await p.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/home-desk.png', fullPage: true });

  // ---- teacher page ----
  const t = await mk();
  await t.goto(BASE + '/teacher?site=home');
  await t.waitForSelector('#devForm:not(.hidden)');
  ok(await t.locator('h1:visible').innerText() === 'Teacher sign in', 'teacher page asks to sign in');
  ok(!(await t.content()).includes('script.google.com'), 'no tool links in the page before sign-in');
  // someone else signs in → refused
  await t.fill('#devForm input', 'kid@example.org'); await t.click('#devForm button');
  await t.waitForSelector('#signinMsg:has-text("only for Mr. Avila")');
  ok(true, 'other account: "only for Mr. Avila", no links');
  const direct = await t.evaluate(() => fetch('/api/myTools', { method: 'POST', body: '{}' }).then((r) => r.json()));
  ok(!direct.ok, 'server refuses the links without sign-in');
  // admin signs in
  await t.fill('#devForm input', 'admin@example.org'); await t.click('#devForm button');
  await t.waitForSelector('#tools:not(.hidden)');
  ok(await t.locator('.tool').count() === 3, 'admin sees 3 tools');
  ok(await t.locator('.tool.missing').count() === 2, 'Class Picker + Classroom Screen ask for their link');
  await t.click('#editBtn');
  await t.locator('.edit-row').nth(0).locator('.e-url').fill('http://bad');
  await t.click('#saveBtn');
  await t.waitForSelector('#editMsg.bad');
  ok(/https/.test(await t.locator('#editMsg').innerText()), 'a non-https link is refused');
  await t.locator('.edit-row').nth(0).locator('.e-url').fill('https://script.google.com/a/macros/esuhsd.org/s/TESTID/exec');
  await t.click('#saveBtn');
  await t.waitForSelector('#tools:not(.hidden)');
  const hrefs = await t.locator('a.tool').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
  ok(hrefs.includes('https://script.google.com/a/macros/esuhsd.org/s/TESTID/exec'), 'Class Picker link saved');
  ok(hrefs.includes('https://script.google.com/a/macros/esuhsd.org/s/TESTID/exec?page=screen'), 'Classroom Screen = Class Picker + ?page=screen');
  await t.reload(); await t.waitForSelector('#tools:not(.hidden)');
  ok(await t.locator('a.tool').count() === 3, 'still signed in and saved after reload');
  // a teacher who is not the admin can't read the list either
  const other = await t.evaluate(async () => {
    const r = await fetch('/api/devLogin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args: ['teach2@example.org', 'UTC', 'teacher'] }) }).then((r) => r.json());
    return fetch('/api/myTools', { method: 'POST', headers: { authorization: 'Bearer ' + r.v.token }, body: '{}' }).then((r) => r.json());
  });
  ok(!other.ok && other.error === 'NOT_ADMIN', 'another teacher is refused by the server');
  await t.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/teacher.png', fullPage: true });
  await t.click('#outBtn'); await t.waitForSelector('#signin:not(.hidden)');
  ok(true, 'sign out');
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
