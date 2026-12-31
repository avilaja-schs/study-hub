// Cloudflare Worker for avilasci.org.
//   avilasci.org            → home page (public/home/index.html): "This week" + search list read live from GitHub,
//                             grading-period countdown from the database
//   avilasci.org/teacher    → Mr. Avila's private teacher page (public/home/teacher.html)
//   avilasci.org/teacher/links → his short links page (public/home/links.html)
//   avilasci.org/<word>     → short link (made on the teacher page); unknown or expired → friendly "not found"
//   www.avilasci.org        → sends people to avilasci.org
//   cards.avilasci.org (and study-hub.avilaja.workers.dev) → Study Cards (public/index.html)
// Every address also answers POST /api/<name> and keeps live-game connections at /live/ws.
import { handleApi, setup } from './functions/_lib/router.js';
import { liveSocket } from './functions/_lib/livehub.js';
import { findShortLink, gpPublic, okWord } from './functions/_lib/site.js';
export { LiveHub } from './functions/_lib/livehub.js';

const HOME_HOST = 'avilasci.org';
// The labs live on the GitHub science pages; the home page copies their lists.
const GITHUB_HOME = 'https://avilaja-schs.github.io/';
const GITHUB_CLASS_PAGES = [['biology/', 'Biology'], ['marine-biology/', 'Marine Biology']];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = /^\/api\/([A-Za-z]+)$/.exec(url.pathname);
    if (m) {
      if (request.method !== 'POST') return new Response('Use POST', { status: 405 });
      return handleApi({ request, env, params: { fn: m[1] } });
    }
    if (url.pathname === '/live/ws') return liveSocket(request, env);

    if (url.hostname === 'www.' + HOME_HOST) return Response.redirect('https://' + HOME_HOST + url.pathname + url.search, 301);
    // On the home address, "/" and "/teacher" are the home pages (testing: any address + ?site=home)
    const home = url.hostname === HOME_HOST || url.searchParams.get('site') === 'home';
    if (home && url.pathname === '/') return homePage(request, env, url);
    if (home && /^\/teacher\/?$/.test(url.pathname)) return env.ASSETS.fetch(new Request(new URL('/home/teacher', url), request));
    if (home && /^\/teacher\/links\/?$/.test(url.pathname)) return env.ASSETS.fetch(new Request(new URL('/home/links', url), request));
    // Short links: avilasci.org/kelp (letters, numbers, dashes; no dots, so files like privacy.html are never caught)
    const sl = /^\/([a-z][a-z0-9-]{1,29})\/?$/.exec(url.pathname);
    if (home && sl && okWord(sl[1])) {
      await setup(env.DB);
      const to = await findShortLink(env.DB, sl[1]);
      if (to) return new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store' } });
      return notFound(sl[1]);
    }
    return env.ASSETS.fetch(request);   // Study Cards page, privacy.html, home/…
  }
};

// Home page + newest "This week" list, all labs for the search box, and the grading-period countdown.
// If GitHub can't be reached, the lists already in home/index.html stay.
async function homePage(request, env, url) {
  const res = await env.ASSETS.fetch(new Request(new URL('/home/', url), request));
  let html = await res.text();
  const get = (u) => fetch(u, { cf: { cacheTtl: 300, cacheEverything: true } }).then((r) => (r.ok ? r.text() : ''));   // remembered 5 min
  const [front, ...classPages] = await Promise.all([get(GITHUB_HOME), ...GITHUB_CLASS_PAGES.map(([p]) => get(GITHUB_HOME + p))]).catch(() => ['']);
  try {
    const week = weekLinks(front || '');
    if (week.length) html = html.replace(/<!--WEEK-->[\s\S]*?<!--\/WEEK-->/, '<!--WEEK-->' + week.map(weekCard).join('') + '<!--/WEEK-->');
  } catch (e) { /* keep the built-in list */ }
  let labs = [];
  try { (classPages || []).forEach((page, i) => { labs = labs.concat(labCards(page || '', GITHUB_CLASS_PAGES[i][1])); }); } catch (e) {}
  let gp = null;
  try { await setup(env.DB); gp = await gpPublic(env.DB); } catch (e) {}
  const data = { labs, gp: gp && gp.show ? gp.periods : [] };
  html = html.replace('<!--DATA-->', '<script>window.SITE_DATA = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';</script>');
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' } });
}

// Reads the <li> items of <section class="week"> on the GitHub page:
// <li><a href="URL">🔬 Name</a> <span class="cls">· Biology</span></li>
export function weekLinks(page) {
  const sec = /<section class="week"[\s\S]*?<\/section>/.exec(page);
  if (!sec) return [];
  const out = [];
  const re = /<li>\s*<a href="([^"]+)">([\s\S]*?)<\/a>\s*(?:<span class="cls">([\s\S]*?)<\/span>)?/g;
  let r;
  while ((r = re.exec(sec[0])) && out.length < 8) {
    const href = new URL(r[1], GITHUB_HOME).href;
    if (!/^https:\/\//.test(href)) continue;
    const name = noEmoji(plain(r[2]));
    const cls = plain(r[3] || '').replace(/^[·\s]+/, '');
    if (name) out.push({ href, name, cls });
  }
  return out;
}
// Reads every lab card on a GitHub class page:
// <article class="lab">…<h3><a href="URL">🧬 Name</a></h3><p>What it is</p>…</article>
export function labCards(page, cls) {
  const out = [];
  const re = /<article class="lab">[\s\S]*?<h3><a href="([^"]+)">([\s\S]*?)<\/a><\/h3>(?:<p>([\s\S]*?)<\/p>)?/g;
  let r;
  while ((r = re.exec(page)) && out.length < 200) {
    const href = new URL(r[1], GITHUB_HOME).href;
    if (/^https:\/\//.test(href)) out.push({ href, name: noEmoji(plain(r[2])), desc: plain(r[3] || ''), cls });
  }
  return out;
}
const plain = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const noEmoji = (s) => s.replace(/^[^\p{L}\p{N}]+/u, '');   // drop the emoji in front
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const weekCard = (w) => '<a class="lab" href="' + escHtml(w.href) + '"><strong>' + escHtml(w.name) + '</strong>' +
  (w.cls ? '<span>' + escHtml(w.cls) + '</span>' : '') + '</a>';

// Short link that doesn't exist (or expired after 24 hours)
function notFound(word) {
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Link not found · avilasci.org</title><style>body{margin:0;font-family:Lexend,Verdana,sans-serif;background:#f3f7f6;color:#10303b;display:grid;place-items:center;min-height:100vh;text-align:center;padding:20px}' +
    'h1{font-size:30px;margin:0 0 10px}p{font-size:19px;line-height:1.5;color:#557481;margin:6px 0}a{display:inline-block;margin-top:18px;background:#0a7584;color:#fff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:12px;font-size:18px}</style></head>' +
    '<body><main><h1>avilasci.org/' + escHtml(word) + ' isn’t a link (any more).</h1>' +
    '<p>Check the spelling, or ask Mr. Avila for a new one.</p>' +
    '<p lang="es">Revisa cómo lo escribiste o pídele al Sr. Avila un enlace nuevo.</p>' +
    '<p lang="vi">Hãy kiểm tra lại chính tả, hoặc xin thầy Avila một đường dẫn mới.</p>' +
    '<a href="/">Go to the home page · Ir al inicio · Về trang chủ</a></main></body></html>';
  return new Response(html, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
