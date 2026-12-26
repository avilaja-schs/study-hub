// Cloudflare Pages: POST /api/<name> (the same code the Worker uses)
import { handleApi } from '../_lib/router.js';
export const onRequestPost = handleApi;
