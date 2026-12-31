// Phone check: opens every Study Cards screen at phone size (390 × 844, like an iPhone 12–15)
// and reports anything that runs off the side of the screen or is too small to tap.
// Screenshots go to $SHOTS (default ./phone-shots). Run after run-test.sh starts the local server.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8788';
const SHOTS = process.env.SHOTS || 'phone-shots';
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0, n = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// What counts as a problem on a phone:
//  • the page scrolls sideways
//  • something sticks out past the right edge (unless it sits in a box that scrolls sideways on purpose)
//  • a button or box you tap is smaller than 32 px tall (Apple/Google suggest 44; 32 is the hard minimum we allow)
async function check(p, label) {
  await p.waitForTimeout(350);
  const r = await p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out = { scroll: document.documentElement.scrollWidth - W, wide: [], tiny: [] };
    const scrollsSideways = (el) => { for (let e = el.parentElement; e; e = e.parentElement) { const s = getComputedStyle(e); if (/(auto|scroll|hidden)/.test(s.overflowX) && e !== document.body && e !== document.documentElement) return true; } return false; };
    const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.placeholder || el.name || (el.tagName + (el.type ? '[' + el.type + ']' : '') + (el.className ? '.' + el.className : ''))).trim().replace(/\s+/g, ' ').slice(0, 40);
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      const s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.position === 'fixed' && b.right > W + 400) continue;
      if (b.right > W + 1 && !scrollsSideways(el) && el.children.length === 0) out.wide.push(name(el) + ' (' + Math.round(b.right - W) + ' px)');
      const tap = el.matches('button, [role=button], select, input:not([type=hidden]), [data-act]') && !el.matches('input[type=checkbox], input[type=radio], input[type=range]') && !el.closest('[aria-hidden=true]');
      if (tap && b.height < 32 && b.width > 2 && !el.closest('p, li, td, [data-form=devLogin]')) out.tiny.push(name(el) + ' (' + Math.round(b.width) + '×' + Math.round(b.height) + ')');
    }
    out.wide = [...new Set(out.wide)].slice(0, 8); out.tiny = [...new Set(out.tiny)].slice(0, 8);
    return out;
  });
  n++;
  const file = SHOTS + '/' + String(n).padStart(2, '0') + '-' + label.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.png';
  await p.screenshot({ path: file, fullPage: true });
  ok(r.scroll <= 1, label + ': no sideways scrolling' + (r.scroll > 1 ? ' (' + r.scroll + ' px too wide)' : ''));
  ok(!r.wide.length, label + ': nothing sticks out' + (r.wide.length ? ' → ' + r.wide.join(', ') : ''));
  ok(!r.tiny.length, label + ': buttons big enough to tap' + (r.tiny.length ? ' → ' + r.tiny.join(', ') : ''));
}
const tryClick = async (p, sel) => { const l = p.locator(sel).first(); if (await l.count()) { await l.click(); await p.waitForTimeout(300); return true; } return false; };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const phone = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await ctx.route(/fonts\.(googleapis|gstatic)|accounts\.google\.com/, (r) => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await p.goto(BASE + '/'); return p;
  };
  const api = (p, fn, ...args) => p.evaluate(([fn, args]) => call(fn, args), [fn, args]);

  // ---------- signed out ----------
  const w = await phone('welcome');
  await w.waitForSelector('.welcome-grid');
  await check(w, 'Welcome (sign in)');
  await w.click('[data-act=installApp]'); await w.waitForSelector('.modal.install');
  await check(w, 'Add to my device steps');

  // ---------- teacher ----------
  const tp = await phone('teacher');
  await tp.fill('[data-form=devLogin]:not([data-role]) input', 'phone@example.org'); await tp.click('[data-form=devLogin]:not([data-role]) button');
  await tp.waitForSelector('[data-act=tTab]');
  const td = await api(tp, 'saveClass', { name: 'Period 4 Biology', periods: '4' });
  const cls = td.classes[0];
  const cards = [['Cell membrane', 'Controls what goes in and out of the cell'], ['Nucleus', 'Holds the DNA'], ['Mitochondria', 'Makes energy (ATP) for the cell'],
    ['Ribosome', 'Makes proteins'], ['Chloroplast', 'Does photosynthesis in plant cells'], ['Cell wall', 'Stiff layer outside a plant cell membrane']].map(([term, definition]) => ({ term, definition }));
  const sv = await api(tp, 'saveSet', { title: 'Cell parts and what they do (a long title to test wrapping)', folders: ['Biology'], tags: ['Bio'], classIds: [cls.classId], cards });
  await tp.reload(); await tp.waitForSelector('[data-act=tTab]');
  await check(tp, 'Teacher: classes');
  await tp.click('[data-act=tTab][data-v=sets]');
  await check(tp, 'Teacher: study sets');
  await tp.locator('[data-act=editSet]').first().click(); await tp.waitForSelector('[data-act=edPublic], .ed-card, textarea', { state: 'attached' });
  await check(tp, 'Teacher: set editor');
  await tryClick(tp, '[data-act=home]');
  await tp.waitForSelector('[data-act=tTab]');
  await tp.click('[data-act=tTab][data-v=classes]');
  if (await tryClick(tp, '[data-act=openClass]')) await check(tp, 'Teacher: class page');
  if (await tryClick(tp, '[data-act=liveSetup]')) { await check(tp, 'Teacher: live game setup'); await tryClick(tp, '[data-act=closeModal]'); }
  if (await tryClick(tp, '[data-act=arcSetup]')) { await check(tp, 'Teacher: arcade games'); await tryClick(tp, '[data-act=closeModal]'); }
  await tryClick(tp, '[data-act=home]');
  await tp.waitForSelector('[data-act=tTab]');
  await tp.click('[data-act=tTab][data-v=sets]');
  if (await tryClick(tp, '[data-act=bulkOpen]')) { await check(tp, 'Teacher: bulk import'); await tryClick(tp, '[data-act=closeModal]'); }

  // ---------- student ----------
  const sp = await phone('student');
  await sp.waitForSelector('.welcome-grid');
  await sp.fill('[data-form=devLogin][data-role=student] input', 'phonekid@student.example.org'); await sp.click('[data-form=devLogin][data-role=student] button');
  await sp.waitForSelector('[data-form=join]');
  await check(sp, 'Student: join a class');
  await sp.fill('[data-form=join] [name=code]', cls.code); await sp.fill('[data-form=join] [name=name]', 'Kim P.');
  await sp.click('[data-form=join] button[type=submit]');
  await sp.waitForSelector('[data-act=joinPeriod]'); await check(sp, 'Student: pick period'); await sp.click('[data-act=joinPeriod]');
  await sp.waitForSelector('[data-act=openSet]', { timeout: 8000 }).catch(async () => { await sp.screenshot({ path: SHOTS + '/debug-join.png', fullPage: true }); console.log('DEBUG text:', (await sp.innerText('body')).slice(0, 1500)); });
  await check(sp, 'Student: home');
  await sp.locator('[data-act=openSet]').first().click(); await sp.waitForSelector('[data-act=mode][data-m=learn]');
  await check(sp, 'Student: set (flashcards)');
  // big phone Back button: shown on the set page, hidden on home; button and the phone's back gesture both go home
  ok(await sp.isVisible('#phone-back'), 'Phone Back button shows on the set page');
  await sp.click('#phone-back'); await sp.waitForSelector('[data-act=openSet]');
  ok(!(await sp.isVisible('#phone-back')), 'Phone Back button goes home and hides there');
  await sp.locator('[data-act=openSet]').first().click(); await sp.waitForSelector('[data-act=mode][data-m=learn]');
  await sp.goBack(); await sp.waitForSelector('[data-act=openSet]', { timeout: 5000 }).catch(() => {});
  ok(await sp.locator('[data-act=openSet]').count() > 0 && sp.url().startsWith(BASE), 'Phone back gesture goes home (stays in the app)');
  await sp.locator('[data-act=openSet]').first().click(); await sp.waitForSelector('[data-act=mode][data-m=learn]');
  await sp.click('[data-act=mode][data-m=learn]'); await sp.waitForTimeout(400);
  await check(sp, 'Student: learn');
  if (await tryClick(sp, '[data-act=lnPick]')) await check(sp, 'Student: learn answer');
  await sp.click('[data-act=mode][data-m=match]'); await sp.waitForTimeout(300);
  await check(sp, 'Student: match (start)');
  if (await tryClick(sp, '[data-act=mtStart]')) await check(sp, 'Student: match (playing)');
  await sp.click('[data-act=mode][data-m=test]'); await sp.waitForTimeout(300);
  await check(sp, 'Student: test setup');
  if (await tryClick(sp, '[data-act=qcStart]')) await check(sp, 'Student: test questions');
  await sp.locator('[data-act=mode][data-m=flash]').click().catch(() => {});
  if (await tryClick(sp, '[data-act=prepToggle]')) { await check(sp, 'Student: TEST PREP'); await tryClick(sp, '[data-act=prepGo]'); await check(sp, 'Student: TEST PREP question'); await tryClick(sp, '[data-act=prepToggle]'); }
  await tryClick(sp, '[data-act=leaveSet]'); await tryClick(sp, '[data-act=home]');
  if (await tryClick(sp, '[data-act=reviewStart]')) { await check(sp, 'Student: review today'); await tryClick(sp, '[data-act=reviewQuit]'); }

  // live game on the phone
  await api(tp, 'liveStart', cls.classId, { setId: sv.setId, goal: 3, teamSize: 2 });
  await tryClick(sp, '[data-act=home]');
  await sp.waitForSelector('[data-act=goLive]', { timeout: 15000 }).catch(() => {});
  if (await tryClick(sp, '[data-act=goLive]')) {
    await sp.waitForFunction(() => __S.lv && __S.lv.phase === 'lobby', null, { timeout: 15000 }).catch(() => {});
    await check(sp, 'Student: live game lobby');
    await api(tp, 'liveMakeTeams', cls.classId); await api(tp, 'liveGo', cls.classId);
    await sp.waitForSelector('.live-opt, [data-act=liveAnswer]', { timeout: 8000 }).catch(() => {});
    await check(sp, 'Student: live game question');
    await api(tp, 'liveEnd', cls.classId, true);
  }
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(n + ' screens checked. ' + (fails ? fails + ' problems' : 'ALL PASS'));
  process.exit(fails ? 1 : 0);
})();
