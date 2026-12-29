// LIVE GAME, real time: one "hub" per class keeps an open connection (WebSocket) to every phone
// and the projector. When the game changes, the hub sends each one its own up-to-date view at once,
// so nobody has to keep asking "anything new?" every 2 seconds.
// The game rules and the saved game stay in live.js / the database; the hub only delivers news.
import { getGame, view, playerOk } from './live.js';
import { whoIs } from './router.js';

// GET /live/ws?class=<id>  (the sign-in token travels in the WebSocket "protocol" header, not in the address)
export async function liveSocket(request, env) {
  if (request.headers.get('upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 });
  if (!env.LIVE) return new Response('Live hub not set up', { status: 501 });
  const classId = new URL(request.url).searchParams.get('class') || '';
  const protos = (request.headers.get('sec-websocket-protocol') || '').split(',').map((x) => x.trim());
  const user = await whoIs(env.DB, protos[1] || '');
  if (!user || !classId) return new Response('Not signed in', { status: 401 });
  let role, sid = '', period = '';
  if (user.kind === 'teacher') {
    const c = await env.DB.prepare('SELECT id FROM classes WHERE id = ? AND tid = ?').bind(classId, user.tid).first();
    if (!c) return new Response('Not your class', { status: 403 });
    role = 'teacher';
  } else {
    const m = await env.DB.prepare('SELECT period FROM members WHERE class_id = ? AND sid = ?').bind(classId, user.sid).first();
    if (!m) return new Response('Not in this class', { status: 403 });
    role = 'student'; sid = user.sid; period = m.period || '';
  }
  const headers = new Headers(request.headers);
  headers.set('x-role', role); headers.set('x-sid', sid); headers.set('x-period', period); headers.set('x-class', classId);
  return env.LIVE.get(env.LIVE.idFromName(classId)).fetch(new Request('https://hub/ws', { headers }));
}

export class LiveHub {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === '/ws') {
      const pair = new WebSocketPair(), client = pair[0], server = pair[1];
      const info = { role: request.headers.get('x-role'), sid: request.headers.get('x-sid') || '', period: request.headers.get('x-period') || '', classId: request.headers.get('x-class') };
      this.state.acceptWebSocket(server);          // "hibernation": costs nothing while the class is quiet
      server.serializeAttachment(info);
      await this.sendViews([server]);
      return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'sh' } });
    }
    if (path === '/push') {
      // Many changes at once (a whole class buzzing): finish the current send, then send the newest once more.
      if (this.busy) { this.again = true; return new Response('ok'); }
      this.busy = true;
      try { do { this.again = false; await this.sendViews(this.state.getWebSockets()); } while (this.again); } finally { this.busy = false; }
      return new Response('ok');
    }
    return new Response('not found', { status: 404 });
  }
  async sendViews(sockets) {
    if (!sockets.length) return;
    const first = sockets[0].deserializeAttachment() || {};
    const g = await getGame(this.env.DB, first.classId);
    for (const ws of sockets) {
      const a = ws.deserializeAttachment() || {};
      let v;
      if (!g) v = a.role === 'teacher' ? null : { none: true };
      else if (a.role === 'teacher') v = view(g, '', true);
      else if (!playerOk(g, { period: a.period })) v = { none: true, otherPeriod: true, periods: g.periods };
      else v = view(g, a.sid, false);
      try { ws.send(JSON.stringify({ v })); } catch (e) {}
    }
  }
  webSocketMessage(ws, msg) { if (msg === 'ping') { try { ws.send('pong'); } catch (e) {} } }
  webSocketClose(ws, code) { try { ws.close(code, 'bye'); } catch (e) {} }
  webSocketError(ws) { try { ws.close(1011, 'error'); } catch (e) {} }
}
