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
  // search (no GitHub locally → no labs; give it some to test)
  await p.evaluate(() => { window.SITE_DATA.labs = [{ name: 'Microscope 3D Lab', desc: 'Focus and magnify', cls: 'Biology', href: 'https://x/m/' },
    { name: 'Seaweed ID Lab', desc: 'Identify seaweeds', cls: 'Marine Biology', href: 'https://x/s/' }]; });
  await p.fill('#q', 'seaweed');
  ok(await p.locator('#results a').count() === 1 && /Seaweed ID Lab/.test(await p.locator('#results a').innerText()), 'search: seaweed → Seaweed ID Lab');
  await p.fill('#q', 'biologia marina');
  ok(await p.locator('#results a').count() === 1, 'search in Spanish class name (biologia marina)');
  await p.fill('#q', 'zzzz');
  ok(/No labs match/.test(await p.locator('#results').innerText()), 'search: nothing found message');
  await p.click('#qClear');
  ok(await p.locator('#results li').count() === 0, 'clear search');
  // Study Cards still on the normal address
  const sc = await mk();
  await sc.goto(BASE + '/');
  await sc.waitForSelector('.welcome-grid');
  ok((await sc.title()).startsWith('Study Cards'), 'Study Cards page title: ' + await sc.title());
  ok(await sc.locator('text=Study Hub').count() === 0, 'no "Study Hub" left on the sign-in page');
  ok(await sc.locator('link[rel=manifest]').count() === 1, 'Study Cards has an app manifest');
  const man = await sc.evaluate(() => fetch('/manifest.webmanifest').then((r) => r.json()));
  ok(man.name === 'Study Cards' && man.icons.length === 3 && man.display === 'standalone', 'manifest: name, 3 icons, opens like an app');
  const icon = await sc.evaluate(() => fetch('/icons/icon-512.png').then((r) => r.status));
  ok(icon === 200, 'app icon file loads');
  await sc.click('[data-act=installApp]');
  await sc.waitForSelector('.modal.install');
  ok(await sc.locator('.install-box').count() === 3 && /Install page as app/.test(await sc.locator('.modal.install').innerText()), 'install steps: Chromebook, iPhone, Android');
  await sc.click('.modal.install [data-act=closeModal]');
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
  await t.waitForSelector('#home:not(.hidden)');
  const groupTitles = await t.locator('.group h3').allTextContents();
  ok(groupTitles[0] === 'My classroom tools' && groupTitles.includes('Everyday Tools') && groupTitles.includes('AVID'), 'link groups: ' + groupTitles.length + ' (' + groupTitles.slice(0, 3).join(', ') + '…)');
  const mine = await t.locator('.group').first().locator('a').evaluateAll((a) => a.map((x) => [x.textContent, x.getAttribute('href')]));
  ok(mine[0][0] === 'Group maker' && /AKfycbzfd_p4k-8s78/.test(mine[0][1]), 'Group maker = Class Picker link');
  ok(mine[1][0] === 'Classroom Screen' && /\/exec\?page=screen$/.test(mine[1][1]), 'Classroom Screen = teacher version (?page=screen)');
  ok(mine[2][1] === 'https://cards.avilasci.org/', 'Study Cards link');
  ok(await t.locator('.lk').count() > 60, 'all Everyday Tools links copied (' + await t.locator('.lk').count() + ')');
  await t.fill('#lq', 'canvas gradebook');
  ok(await t.locator('.lk').count() === 2, 'search my links: "canvas gradebook" → 2');
  await t.fill('#lq', '');
  // edit mode: drag and drop, tap a button to change it, group look
  await t.click('#editBtn');
  await t.waitForSelector('#groups .group.edit .lgrid');
  await t.waitForFunction(() => !!window.Sortable);
  ok(await t.locator('#editbar').isVisible(), 'edit mode: Save / Cancel bar');
  // drag "Flippity Groups" (2nd in Everyday Tools) onto the first button of that group
  const ev = t.locator('#groups .group').nth(1);
  const src = ev.locator('.lk').nth(1), dst = ev.locator('.lk').nth(0);
  const sb = await src.boundingBox(), db = await dst.boundingBox();
  await t.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2); await t.mouse.down();
  for (let i = 1; i <= 12; i++) { await t.mouse.move(sb.x + sb.width / 2 + (db.x - sb.x) * i / 12, sb.y + sb.height / 2 + (db.y - sb.y) * i / 12); await t.waitForTimeout(25); }
  await t.mouse.move(db.x + 10, db.y + db.height / 2); await t.waitForTimeout(80); await t.mouse.up(); await t.waitForTimeout(300);
  ok(/Flippity Groups/.test(await ev.locator('.lk').nth(0).innerText()), 'drag a button to a new spot');
  // drag a button into another group (Everyday Tools → My classroom tools)
  const from = t.locator('#groups .group').nth(1).locator('.lk').nth(2), to = t.locator('#groups .group').nth(0).locator('.lk').last();
  const fb = await from.boundingBox(), tb = await to.boundingBox();
  const movedName = (await from.innerText()).replace('⠿', '').trim();
  await t.mouse.move(fb.x + 20, fb.y + fb.height / 2); await t.mouse.down();
  for (let i = 1; i <= 15; i++) { await t.mouse.move(fb.x + 20 + (tb.x + tb.width * 0.8 - fb.x - 20) * i / 15, fb.y + fb.height / 2 + (tb.y + tb.height / 2 - fb.y - fb.height / 2) * i / 15); await t.waitForTimeout(25); }
  await t.waitForTimeout(80); await t.mouse.up(); await t.waitForTimeout(300);
  const mineNames = (await t.locator('#groups .group').nth(0).locator('.lk').allInnerTexts()).map((x) => x.replace('⠿', '').trim());
  ok(mineNames.includes(movedName), 'drag a button into another group (' + movedName + ')');
  // tap a button → change name, link, color
  await ev.locator('.lk').nth(0).click();
  await t.waitForSelector('#sheet:not(.hidden)');
  await t.fill('#shName', 'Flippity Groups (old)');
  await t.fill('#shUrl', 'https://script.google.com/x/exec');
  await t.click('#shColors [data-c="#1d4ed8"]');
  ok(/Flippity Groups \(old\)/.test(await ev.locator('.lk').nth(0).innerText()), 'name changes on the button right away');
  const bg = await ev.locator('.lk').nth(0).evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]);
  ok(bg[0] === 'rgb(29, 78, 216)' && bg[1] === 'rgb(255, 255, 255)', 'button color blue with white words (easy to read)');
  await t.click('#shDone');
  // group look: group color, button color, font, size
  await ev.locator('[data-x=style]').click();
  await ev.locator('[data-x=gcolor][data-c="#10303b"]').click();
  await t.locator('#groups .group').nth(1).locator('[data-x=bcolor][data-c="#fde68a"]').click();
  await t.locator('#groups .group').nth(1).locator('select[data-x=font]').selectOption('Comic Neue');
  await t.locator('#groups .group').nth(1).locator('[data-x=size][data-v=l]').click();
  const g1 = t.locator('#groups .group').nth(1);
  const look = await g1.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).fontFamily, getComputedStyle(e.querySelector('.lk:nth-child(2)')).backgroundColor, getComputedStyle(e.querySelector('.lk')).fontSize]);
  ok(look[0] === 'rgb(16, 48, 59)' && /Comic Neue/.test(look[1]) && look[2] === 'rgb(253, 230, 138)' && look[3] === '19px', 'group color, button color, font and size: ' + look.join(' | '));
  // add a button and a group
  await g1.locator('[data-x=add]').click();
  await t.fill('#shName', 'Kelp news'); await t.fill('#shUrl', 'kelpwatch.org'); await t.click('#shDone');
  await t.click('#addGroup');
  await t.locator('#groups .group').last().locator('.g-title').fill('Labs to grade');
  await t.locator('#groups .group').last().locator('[data-x=add]').click();
  await t.fill('#shName', 'Microscope'); await t.fill('#shUrl', 'https://avilaja-schs.github.io/microscope/'); await t.click('#shDone');
  // bad link is refused
  await g1.locator('.lk').nth(0).click(); await t.fill('#shUrl', 'ftp://bad'); await t.click('#shDone');
  await t.click('#saveBtn'); await t.waitForFunction(() => /https/.test(document.getElementById('editMsg').textContent));
  ok(true, 'a bad link is refused');
  await t.locator('#groups .group').nth(1).locator('.lk').nth(0).click(); await t.fill('#shUrl', 'https://script.google.com/x/exec'); await t.click('#shDone');
  await t.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/teacher-edit.png', fullPage: true });
  await t.click('#saveBtn'); await t.waitForSelector('#editbar.hidden', { state: 'attached' });
  await t.reload(); await t.waitForSelector('#home:not(.hidden)');
  const v1 = t.locator('.group').nth(1);
  ok((await v1.locator('a').first().innerText()) === 'Flippity Groups (old)', 'saved after reload: moved + renamed');
  const lk2 = await v1.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector('a')).backgroundColor, getComputedStyle(e).fontFamily]);
  ok(lk2[0] === 'rgb(16, 48, 59)' && lk2[1] === 'rgb(29, 78, 216)' && /Comic Neue/.test(lk2[2]), 'saved after reload: colors + font');
  ok(await t.locator('.group h3', { hasText: 'Labs to grade' }).count() === 1 && await t.locator('a.lk', { hasText: 'Kelp news' }).getAttribute('href') === 'https://kelpwatch.org', 'saved: new group + new button (https:// added)');
  // Cancel throws away changes (2 taps)
  await t.click('#editBtn'); await t.waitForSelector('#groups .group.edit');
  await t.locator('#groups .group').nth(0).locator('.g-title').fill('Changed!');
  await t.click('#cancelBtn'); ok(await t.locator('#cancelBtn').innerText() === 'Sure?', 'Cancel with changes asks "Sure?"');
  await t.click('#cancelBtn'); await t.waitForSelector('#editbar.hidden', { state: 'attached' });
  ok((await t.locator('.group h3').first().textContent()) !== 'Changed!', 'Cancel keeps the old links');

  // grading-period countdown
  await t.waitForFunction(() => /ends in/.test(document.getElementById('gpTitle').textContent));
  const gpT = await t.locator('#gpTitle').innerText();
  ok(/^Grading Period \d ends in/.test(gpT), 'teacher countdown: ' + gpT + ' ' + await t.locator('#gpD').innerText() + ' days');
  await t.click('#gpEditBtn');
  ok(await t.locator('.gp-edit-row').count() === 6, '6 ESUHSD grading periods to start');
  await t.locator('.gp-edit-row').nth(0).locator('.g-name').fill('Test period');
  const soon = new Date(Date.now() + 3 * 864e5 + 5 * 36e5 + 30 * 6e4);
  const loc = new Date(soon.getTime() - soon.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  await t.locator('.gp-edit-row').nth(0).locator('.g-when').fill(loc);
  await t.click('#gpSave'); await t.waitForSelector('#gpEditor.hidden', { state: 'attached' });
  ok((await t.locator('#gpTitle').innerText()).startsWith('Test period ends in') && await t.locator('#gpD').innerText() === '3', 'changed date shows: 3 days');
  // home page shows the same countdown (in Spanish too)
  const hp = await mk();
  await hp.goto(BASE + '/?site=home');
  await hp.click('[data-lang=en]');
  ok(!(await hp.locator('#gp').getAttribute('class')).includes('hidden') && await hp.locator('#gpD').innerText() === '3' && /^Test period ends in/.test(await hp.locator('#gpTitle').innerText()), 'home page countdown matches');
  await hp.click('[data-lang=es]');
  ok(await hp.locator('[data-t=days]').innerText() === 'días', 'countdown in Spanish');
  await hp.click('[data-lang=en]');
  // hide on home page
  await t.click('#gpEditBtn'); await t.uncheck('#gpShow'); await t.click('#gpSave'); await t.waitForSelector('#gpEditor.hidden', { state: 'attached' });
  await hp.reload();
  ok((await hp.locator('#gp').getAttribute('class')).includes('hidden'), 'countdown can be hidden from the home page');
  await t.click('#gpEditBtn'); await t.check('#gpShow'); await t.click('#gpSave'); await t.waitForSelector('#gpEditor.hidden', { state: 'attached' });

  // short links
  await t.fill('#slUrl', 'https://avilaja-schs.github.io/seaweed-id/');
  await t.click('#slMake');
  await t.waitForSelector('#big:not(.hidden)');
  const bigW = (await t.locator('#bigWord').innerText()).replace(/\s/g, '');
  ok(/^avilasci\.org\/[a-z]+$/.test(bigW), 'random word link, shown big: ' + bigW);
  const word = bigW.split('/')[1];
  await t.keyboard.press('Escape');
  ok(await t.locator('#big').getAttribute('class').then((c) => c.includes('hidden')), 'Esc closes the big view');
  ok(/deleted in 2[34] h/.test(await t.locator('#slToday').innerText()), 'new link is deleted after 24 hours by default');
  // the short link works
  const r1 = await t.evaluate((w) => fetch('/' + w + '?site=home', { redirect: 'manual' }).then((r) => r.type === 'opaqueredirect' || r.status === 302), word);
  ok(r1, 'avilasci.org/' + word + ' redirects');
  const ctx2 = await browser.newContext(); const pg2 = await ctx2.newPage();
  const resp = await pg2.request.get(BASE + '/' + word + '?site=home', { maxRedirects: 0 });
  ok(resp.status() === 302 && resp.headers().location === 'https://avilaja-schs.github.io/seaweed-id/', 'redirect goes to the right page');
  const nf = await pg2.request.get(BASE + '/nosuchword?site=home', { maxRedirects: 0 });
  ok(nf.status() === 404 && /isn’t a link/.test(await nf.text()), 'unknown word → friendly "not found" page');
  const priv = await pg2.request.get(BASE + '/privacy.html?site=home');
  ok(priv.status() === 200, 'privacy page still works on the home address');
  // own word + tag + forever
  await t.fill('#slUrl', 'docs.google.com/document/d/abc');
  await t.fill('#slWord', 'Kelp Lab');
  ok(await t.inputValue('#slWord') === 'kelp-lab', 'word is made lowercase');
  await t.fill('#slTag', 'Marine Bio');
  await t.check('#slForever');
  await t.click('#slMake'); await t.waitForSelector('#big:not(.hidden)');
  await t.click('#bigClose');
  await t.fill('#slUrl', 'https://example.org'); await t.fill('#slWord', 'kelp-lab'); await t.uncheck('#slForever');
  await t.click('#slMake'); await t.waitForSelector('#slMsg.bad');
  ok(/already taken/.test(await t.locator('#slMsg').innerText()), 'taken word is refused');
  await t.fill('#slWord', 'teacher'); await t.click('#slMake'); await t.waitForSelector('#slMsg.bad:has-text("used by the site")');
  ok(true, 'site words (teacher) are refused');
  await t.fill('#slUrl', ''); await t.fill('#slWord', '');
  // make the random one permanent with 📌, tag it Bio
  await t.locator('#slToday .sl[data-w="' + word + '"] [data-a=keep]').click();
  await t.waitForFunction((w) => !document.querySelector('#slToday .sl[data-w="' + w + '"]'), word);
  await t.click('#permBtn');
  ok(await t.locator('#permList .sl').count() === 2, '📌 Permanent links: 2');
  await t.locator('#permList .sl[data-w="' + word + '"] [data-a=tag]').click();
  await t.locator('#permList .tagEdit input').fill('Bio');
  await t.locator('#permList [data-a=tagSave]').click();
  await t.waitForSelector('#permTags .chip[data-tag="Bio"]');
  await t.click('#permTags .chip[data-tag="Marine Bio"]');
  ok(await t.locator('#permList .sl').count() === 1 && await t.locator('#permList .w').innerText() === 'avilasci.org/kelp-lab', 'tag filter: Marine Bio → kelp-lab');
  await t.click('#permTags .chip[data-tag=""]');
  await t.fill('#permQ', 'seaweed');
  ok(await t.locator('#permList .sl').count() === 1, 'search permanent links');
  await t.fill('#permQ', '');
  const del = t.locator('#permList .sl[data-w="kelp-lab"] [data-a=del]');
  await del.click(); ok(await del.innerText() === 'Sure?', 'delete asks "Sure?" first');
  await del.click(); await t.waitForFunction(() => !document.querySelector('#permList .sl[data-w="kelp-lab"]'));
  ok(true, 'deleted after second tap');
  await t.click('#permBack');
  // an expired link stops working (pretend 25 hours passed)
  await t.fill('#slUrl', 'https://example.org/old'); await t.fill('#slWord', 'oldlink'); await t.click('#slMake'); await t.waitForSelector('#big:not(.hidden)'); await t.click('#bigClose');
  require('child_process').execSync("npx wrangler d1 execute DB --local --command \"UPDATE shortlinks SET expires = '2000-01-01T00:00:00.000Z' WHERE word = 'oldlink'\"", { stdio: 'ignore' });
  const old = await pg2.request.get(BASE + '/oldlink?site=home', { maxRedirects: 0 });
  ok(old.status() === 404, 'a link older than 24 hours no longer works');
  await t.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/teacher.png', fullPage: true });
  const tp = await mk(390, 844);
  await tp.goto(BASE + '/teacher?site=home');
  await tp.waitForSelector('#devForm:not(.hidden)');
  await tp.fill('#devForm input', 'admin@example.org'); await tp.click('#devForm button'); await tp.waitForSelector('#home:not(.hidden)');
  ok(await tp.evaluate(() => document.documentElement.scrollWidth) <= 390, 'teacher page fits a phone');
  await tp.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/teacher-phone.png', fullPage: true });
  await ctx2.close();
  await t.click('#outBtn'); await t.waitForSelector('#signin:not(.hidden)');
  ok(true, 'sign out');
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
