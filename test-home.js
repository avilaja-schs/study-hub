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
const byName = (n) => (mine.find((m) => m[0] === n) || [])[1] || '';
  ok(/AKfycbzfd_p4k-8s78/.test(byName('Group maker')), 'Group maker = Class Picker link');
    ok(/\/exec\?page=screen$/.test(byName('Classroom Screen')), 'Classroom Screen = teacher version (?page=screen)');
  ok(byName('Study Cards') === 'https://cards.avilasci.org/', 'Study Cards link');
  ok(mine.some((m) => m[0] === 'Hotspot Studio' && m[1] === 'https://avilaja-schs.github.io/hotspot-studio/') && mine.some((m) => m[0] === 'AVID Pass Maker'), 'Hotspot Studio + AVID Pass Maker buttons added to My classroom tools');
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
  // columns inside a group: each column is its own stack (My classroom tools has 3)
  const g0 = t.locator('#groups .group').nth(0);
  const countsBefore = await g0.locator('.sub').evaluateAll((cs) => cs.map((c) => c.querySelectorAll('.lk').length));
  ok(countsBefore.length === 3, 'My classroom tools: 3 columns inside the group ' + JSON.stringify(countsBefore));
  const firstBtn = g0.locator('.sub[data-c="0"] .lk').first(), lastSub = g0.locator('.sub[data-c="2"] .lk').last();
  const movingName = (await firstBtn.innerText()).replace('⠿', '').trim();
  const b1 = await firstBtn.boundingBox(), b2 = await lastSub.boundingBox();
  await t.mouse.move(b1.x + 20, b1.y + b1.height / 2); await t.mouse.down();
  const ty = b2.y + b2.height * 0.85;
  for (let i = 1; i <= 15; i++) { await t.mouse.move(b1.x + 20 + (b2.x + 40 - b1.x - 20) * i / 15, b1.y + b1.height / 2 + (ty - b1.y - b1.height / 2) * i / 15); await t.waitForTimeout(25); }
  await t.waitForTimeout(100); await t.mouse.up(); await t.waitForTimeout(300);
  const countsAfter = await g0.locator('.sub').evaluateAll((cs) => cs.map((c) => c.querySelectorAll('.lk').length));
  const inThird = (await g0.locator('.sub[data-c="2"] .lk').allInnerTexts()).map((x) => x.replace('⠿', '').trim());
  ok(countsAfter[0] === countsBefore[0] - 1 && countsAfter[2] === countsBefore[2] + 1 && inThird.includes(movingName), 'drag a button into another column of the group ' + JSON.stringify(countsAfter));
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
  await t.keyboard.type('Labs to grade');   // the new group's name box is selected
  await t.locator('#groups .group:has(.g-title:focus) [data-x=add]').click();
  await t.fill('#shName', 'Microscope'); await t.fill('#shUrl', 'https://avilaja-schs.github.io/microscope/'); await t.click('#shDone');
  // layout: 2 columns, and "Full width" for Sites 3
  await t.click('#colChips [data-cols="2"]');
  ok(await t.locator('#groups .band.cols').first().locator('.col').count() === 2, 'columns: 2');
  const s3 = t.locator('#groups .group', { has: t.locator('.g-title[value="Sites 3"]') });
  await s3.locator('[data-x=style]').click();
  await s3.locator('[data-x=full]').check();
  ok(await t.locator('#groups .band.full .g-title[value="Sites 3"]').count() === 1, 'Sites 3 is full width');
  const s3b = t.locator('#groups .group', { has: t.locator('.g-title[value="Sites 3"]') });
  await s3b.locator('[data-x=per][data-v="4"]').click();
  ok(await s3b.locator('.subs').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length) === 4 && await s3b.locator('.sub').count() === 4, 'Sites 3: 4 columns inside the group');
  // drag a whole group (⠿) into the other column
  const sitesTwo = t.locator('#groups .group', { has: t.locator('.g-title[value="Sites 2"]') });
  const fromCol = await sitesTwo.evaluate((e) => e.parentElement.dataset.col);
  const target = t.locator('#groups .band.cols').last().locator('.col[data-col="' + (fromCol === '0' ? 1 : 0) + '"] > .group').first();
  const hb = await sitesTwo.locator('.g-handle').boundingBox();
  await target.scrollIntoViewIfNeeded();
  const hb2 = await sitesTwo.locator('.g-handle').boundingBox(), tb2 = await target.boundingBox();
  await t.mouse.move(hb2.x + 10, hb2.y + 10); await t.mouse.down();
  for (let i = 1; i <= 15; i++) { await t.mouse.move(hb2.x + 10 + (tb2.x + 40 - hb2.x - 10) * i / 15, hb2.y + 10 + (tb2.y + 20 - hb2.y - 10) * i / 15); await t.waitForTimeout(25); }
  await t.waitForTimeout(100); await t.mouse.up(); await t.waitForTimeout(300);
  const toCol = await t.locator('#groups .group', { has: t.locator('.g-title[value="Sites 2"]') }).evaluate((e) => e.parentElement.dataset.col);
  ok(toCol !== fromCol, 'drag a group to the other column (' + fromCol + ' → ' + toCol + ')');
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
  const savedCounts = await t.locator('.group').nth(0).locator('.sub').evaluateAll((cs) => cs.map((c) => c.querySelectorAll('.lk').length));
  ok(JSON.stringify(savedCounts) === JSON.stringify(countsAfter), 'saved after reload: columns inside the group keep their buttons ' + JSON.stringify(savedCounts));
  ok(await t.locator('.band.full .group h3', { hasText: 'Sites 3' }).count() === 1 && await t.locator('.band.cols').first().locator('.col').count() === 2, 'saved after reload: 2 columns + full-width group');
  ok(await t.locator('.col .group h3', { hasText: 'Sites 2' }).evaluate((e) => e.closest('.col').dataset.col) === toCol, 'saved after reload: group stays in its new column');
  ok(await t.locator('.group h3', { hasText: 'Labs to grade' }).count() === 1 && await t.locator('a.lk', { hasText: 'Kelp news' }).getAttribute('href') === 'https://kelpwatch.org', 'saved: new group + new button (https:// added)');
  // a deleted added button stays deleted
  await t.click('#editBtn'); await t.waitForSelector('#groups .group.edit');
  await t.locator('#groups .group').nth(0).locator('.lk', { hasText: 'Hotspot Studio' }).click();
  await t.click('#shDel'); await t.click('#shDel');
  await t.click('#saveBtn'); await t.waitForSelector('#editbar.hidden', { state: 'attached' });
  await t.reload(); await t.waitForSelector('#home:not(.hidden)');
  ok(await t.locator('a.lk', { hasText: 'Hotspot Studio' }).count() === 0, 'deleted Hotspot Studio button is not added back');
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

  // short links: big button on the teacher page opens their own page
  ok(await t.locator('.short').count() === 0, 'teacher page: no separate Short links section');
  await t.goto(BASE + '/teacher/links?site=home');
  await t.waitForSelector('#home:not(.hidden)');
  ok(await t.locator('h1', { hasText: 'Short links' }).count() === 1, 'short links page opens (already signed in)');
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
  await t.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/links-page.png', fullPage: true });
  // permanent links straight from the teacher page button
  await t.goto(BASE + '/teacher/links?site=home#permanent'); await t.waitForSelector('#permPanel:not(.hidden)');
  ok(true, '📌 Permanent links button opens the permanent list');
  const other = await mk(); await other.goto(BASE + '/teacher/links?site=home'); await other.waitForSelector('#devForm:not(.hidden)');
  await other.fill('#devForm input', 'kid2@example.org'); await other.click('#devForm button'); await other.waitForSelector('#signinMsg:has-text("only for Mr. Avila")');
  ok(true, 'short links page: other accounts refused');

  // ---- page look ----
  await t.goto(BASE + '/teacher?site=home'); await t.waitForSelector('#home:not(.hidden)');
  await t.click('#lookBtn'); await t.waitForSelector('#lookPanel:not(.hidden)');
  await t.click('#lookBody [data-l=tab][data-v=gradient]'); await t.click('#lookBody [data-l=grad][data-v=kelp]');
  ok(/linear-gradient/.test(await t.evaluate(() => document.body.style.backgroundImage)), 'background: gradient shows right away');
  await t.click('#lookBody [data-x="sec-links"][data-c="#10303b"]');
  ok(await t.locator('#linksPanel').evaluate((e) => getComputedStyle(e).backgroundColor) === 'rgb(16, 48, 59)', 'section color: My links panel');
  await t.click('#lookBody [data-x="header"][data-c="#fde68a"]');
  ok(await t.locator('#topBar .brand').evaluate((e) => getComputedStyle(e).color) === 'rgb(16, 48, 59)', 'light top bar color → dark words');
  await t.locator('#lookBody [data-l=show][data-v=gp]').uncheck();
  ok(await t.locator('.sec[data-sec=gp]').isHidden(), 'hide the countdown');
  await t.click('#lookBody [data-l=up][data-v=links]');
  ok(await t.evaluate(() => [...document.querySelectorAll('#sections > .sec')].map((e) => e.dataset.sec).join(',')) === 'links,gp', 'move My links above the countdown');
  await t.click('#lookBody [data-l=shape][data-v=pill]'); await t.locator('#lookBody [data-l=shadow]').check();
  ok(await t.evaluate(() => getComputedStyle(document.querySelector('.lk')).borderRadius) === '999px', 'pill buttons');
  // upload a picture
  await t.click('#lookBody [data-l=tab][data-v=image]');
  await t.waitForFunction(() => !/Loading your pictures/.test(document.getElementById('lookBody').textContent));
  await t.setInputFiles('#bgFile', 'public/icons/icon-512.png');
  await t.waitForSelector('#lookBody [data-l=pic]');
  ok(/url\("data:image\/jpeg/.test(await t.evaluate(() => document.body.style.backgroundImage)), 'uploaded picture becomes the background');
  await t.click('#lookSave'); await t.waitForSelector('#lookPanel.hidden', { state: 'attached' });
  await t.reload(); await t.waitForSelector('#home:not(.hidden)');
  await t.waitForFunction(() => /url\("data:image/.test(document.body.style.backgroundImage));
  ok(await t.locator('.sec[data-sec=gp]').isHidden() && await t.locator('#linksPanel').evaluate((e) => getComputedStyle(e).backgroundColor) === 'rgb(16, 48, 59)', 'page look saved after reload (picture, hidden countdown, colors)');
  await t.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/teacher.png', fullPage: true });
  // delete the picture, back to the original look
  await t.click('#lookBtn'); await t.click('#lookBody [data-l=tab][data-v=image]');
  await t.waitForSelector('#lookBody [data-l=picdel]');
  await t.click('#lookBody [data-l=picdel]'); await t.click('#lookBody [data-l=picdel]');
  await t.waitForFunction(() => !document.querySelector('#lookBody [data-l=pic]'));
  ok(true, 'delete a picture (2 taps)');
  await t.click('#lookReset'); await t.click('#lookReset'); await t.click('#lookSave'); await t.waitForSelector('#lookPanel.hidden', { state: 'attached' });
  ok(await t.locator('.sec[data-sec=gp]').isVisible() && !(await t.evaluate(() => document.body.style.backgroundImage)), 'back to the original look');
  // dark mode: home page button, remembered on the teacher page
  const dk = await mk();
  await dk.goto(BASE + '/?site=home'); await dk.click('#themeBtn');
  ok(await dk.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'home page: dark mode button');
  ok(await dk.locator('.door').first().evaluate((e) => getComputedStyle(e).backgroundColor) === 'rgb(21, 38, 45)', 'home page dark colors');
  await dk.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/home-dark.png', fullPage: true });
  await dk.goto(BASE + '/teacher?site=home');
  ok(await dk.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'teacher page remembers dark mode');
  await dk.click('#themeBtn');
  ok(await dk.evaluate(() => document.documentElement.dataset.theme) === 'light', 'teacher page: light mode button');
  const dctx = await browser.newContext({ colorScheme: 'dark' }); const dp = await dctx.newPage();
  await dp.goto(BASE + '/?site=home');
  ok(await dp.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'starts dark when the device is set to dark');
  await dp.goto(BASE + '/'); await dp.waitForSelector('.welcome-grid');
  ok(await dp.locator('[data-act=theme]').count() === 1 && await dp.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'Study Cards: dark like the device + 🌙 button on the sign-in page');
  await dctx.close();
  await t.evaluate(() => { localStorage.setItem('avs-theme', 'dark'); }); await t.reload(); await t.waitForSelector('#home:not(.hidden)');
  await t.screenshot({ path: '/tmp/claude-0/s/399281964540/scratchpad/teacher-dark.png', fullPage: true });
  await t.evaluate(() => { localStorage.setItem('avs-theme', 'light'); }); await t.reload(); await t.waitForSelector('#home:not(.hidden)');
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
