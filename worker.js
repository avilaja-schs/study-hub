// Cloudflare Worker for avilasci.org.
//   avilasci.org            → home page (public/home/index.html), "This week" read live from GitHub
//   avilasci.org/teacher    → Mr. Avila's private teacher page (public/home/teacher.html)
//   www.avilasci.org        → sends people to avilasci.org
//   cards.avilasci.org (and study-hub.avilaja.workers.dev) → Study Cards (public/index.html)
// Every address also answers POST /api/<name> and keeps live-game connections at /live/ws.
import { handleApi } from './functions/_lib/router.js';
import { liveSocket } from './functions/_lib/livehub.js';
export { LiveHub } from './functions/_lib/livehub.js';

const HOME_HOST = 'avilasci.org';
// The labs list lives on the GitHub science page; the home page copies its "This week" list.
const GITHUB_HOME = 'https://avilaja-schs.github.io/';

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
    return env.ASSETS.fetch(request);   // Study Cards page, privacy.html, home/…
  }
};

// Home page with the newest "This week" list from the GitHub science page.
// If GitHub can't be reached, the list already in home/index.html stays.
async function homePage(request, env, url) {
  const res = await env.ASSETS.fetch(new Request(new URL('/home/', url), request));
  let html = await res.text();
  try {
    const gh = await fetch(GITHUB_HOME, { cf: { cacheTtl: 300, cacheEverything: true } });   // remembered for 5 minutes
    const week = gh.ok ? weekLinks(await gh.text()) : [];
    if (week.length) {
      html = html.replace(/<!--WEEK-->[\s\S]*?<!--\/WEEK-->/, '<!--WEEK-->' + week.map(weekCard).join('') + '<!--/WEEK-->');
    }
  } catch (e) { /* keep the built-in list */ }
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
    const name = plain(r[2]).replace(/^[^\p{L}\p{N}]+/u, '');   // drop the emoji in front
    const cls = plain(r[3] || '').replace(/^[·\s]+/, '');
    if (name) out.push({ href, name, cls });
  }
  return out;
}
const plain = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ').trim();
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const weekCard = (w) => '<a class="lab" href="' + escHtml(w.href) + '"><strong>' + escHtml(w.name) + '</strong>' +
  (w.cls ? '<span>' + escHtml(w.cls) + '</span>' : '') + '</a>';
