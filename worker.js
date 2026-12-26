// Cloudflare Worker: serves the page files in public/ and answers POST /api/<name>.
import { handleApi } from './functions/_lib/router.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = /^\/api\/([A-Za-z]+)$/.exec(url.pathname);
    if (m) {
      if (request.method !== 'POST') return new Response('Use POST', { status: 405 });
      return handleApi({ request, env, params: { fn: m[1] } });
    }
    return env.ASSETS.fetch(request);   // index.html, privacy.html
  }
};
