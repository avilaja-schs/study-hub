// Cloudflare Worker: serves the page files in public/, answers POST /api/<name>,
// and keeps live-game connections open at /live/ws (see functions/_lib/livehub.js).
import { handleApi } from './functions/_lib/router.js';
import { liveSocket } from './functions/_lib/livehub.js';
export { LiveHub } from './functions/_lib/livehub.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = /^\/api\/([A-Za-z]+)$/.exec(url.pathname);
    if (m) {
      if (request.method !== 'POST') return new Response('Use POST', { status: 405 });
      return handleApi({ request, env, params: { fn: m[1] } });
    }
    if (url.pathname === '/live/ws') return liveSocket(request, env);
    return env.ASSETS.fetch(request);   // index.html, privacy.html
  }
};
