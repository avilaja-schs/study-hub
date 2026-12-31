// Every page request comes here: POST /api/<function name>  body: {"args": [...]}
// Answer: {"ok": true, "v": <result>} or {"ok": false, "error": "<message to show>"}
import * as api from './api.js';
import { SCHEMA, MIGRATIONS } from './schema.js';
import { UserError, parse, nowISO } from './util.js';

// Functions the page may call (everything else in api.js is internal)
const PUBLIC = new Set(['login', 'devLogin', 'logout', 'boot', 'previewClass', 'getSet', 'saveProgress', 'getReview', 'saveReview',
  'joinClass', 'setPeriod', 'saveClass', 'setClassHidden', 'setClassArchived', 'deleteClass', 'newClassCode', 'removeMember', 'setAssigned',
  'setAssignHidden', 'setAssignDates', 'setPause', 'endPause', 'setAutoReports', 'classReport', 'snapshotNow', 'getSnapshot', 'addFolder', 'addTag',
  'moveSetFolder', 'renameFolder', 'saveSet', 'duplicateSet', 'setSetArchived', 'deleteSet', 'saveImage', 'importSets', 'searchPublic', 'reportSet',
  'adminData', 'adminSetBlocked', 'adminReportDone', 'exportPart', 'markBackup', 'myTools', 'saveMyTools', 'linkList', 'linkMake', 'linkUpdate', 'linkDelete', 'gpGet', 'gpSave', 'saveLook', 'bgList', 'bgAdd', 'bgGet', 'bgDelete',
  'liveStart', 'liveTeacher', 'liveOpenPick', 'liveAddTeam', 'livePick', 'liveMakeTeams', 'liveGo', 'liveEnd', 'liveKick', 'livePoll', 'liveAnswer',
  'buzzStart', 'buzzGo', 'buzzNext', 'buzzOpen', 'buzzReveal', 'buzzMark', 'buzz', 'buzzAnswer', 'buzzTimeout', 'buzzImage', 'buzzDraw', 'buzzPick', 'buzzAll', 'buzzReplay',
  'arcStart', 'arcGo', 'arcDeck', 'arcSync', 'arcChest', 'arcPower', 'arcTime']);

let ready = false;   // tables are created once per server start
export async function setup(db) {
  if (ready) return;
  await db.batch(SCHEMA.map((sql) => db.prepare(sql)));
  for (const sql of MIGRATIONS) { try { await db.prepare(sql).run(); } catch (e) { /* already done */ } }
  // sets from before "created" existed: use their last-changed date
  await db.prepare('UPDATE sets SET created = updated WHERE created IS NULL').run();
  ready = true;
}

export async function whoIs(db, token) {
  if (!token) return null;
  if (token[0] === 't') {
    const r = await db.prepare('SELECT t.* FROM sessions s JOIN teachers t ON t.id = s.tid WHERE s.token = ?').bind(token).first();
    if (r && !r.banned) return { kind: 'teacher', tid: r.id, email: r.email, name: r.name, tz: r.tz, settings: parse(r.settings) };
  } else if (token[0] === 's') {
    const r = await db.prepare('SELECT id, name, seen FROM students WHERE token = ?').bind(token).first();
    if (r) {
      if (!r.seen || r.seen.slice(0, 10) !== nowISO().slice(0, 10)) await db.prepare('UPDATE students SET seen = ? WHERE id = ?').bind(nowISO(), r.id).run();
      return { kind: 'student', sid: r.id, name: r.name };
    }
  }
  return null;
}

export async function handleApi({ request, env, params }) {
  const fn = String(params.fn || '');
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (!PUBLIC.has(fn) || typeof api[fn] !== 'function') return json({ ok: false, error: 'Unknown action.' }, 404);
  try {
    if (!env.DB) throw new Error('Database is not connected (D1 binding "DB" missing).');
    await setup(env.DB);
    const body = await request.json().catch(() => ({}));
    const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const ctx = { env, db: env.DB, token, ip: request.headers.get('cf-connecting-ip') || '', user: await whoIs(env.DB, token) };
    const v = await api[fn](ctx, ...(Array.isArray(body.args) ? body.args : []));
    return json({ ok: true, v: v === undefined ? null : v });
  } catch (e) {
    if (e instanceof UserError) return json({ ok: false, error: e.message });
    console.log('ERROR in ' + fn + ': ' + (e && e.stack || e));
    return json({ ok: false, error: 'Something went wrong. Please try again.' }, 500);
  }
}
