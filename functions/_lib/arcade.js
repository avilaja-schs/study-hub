// ARCADE GAMES - three games that use the teacher's study sets:
//   reef     = Kelp Forest Defense: each student protects their own kelp forest (the game runs on the student's screen)
//   treasure = Treasure Dive: right answer -> open a chest for pearls (the server decides what is inside)
//   escape   = Escape the Deep: the whole class powers one submarine up to the surface before time runs out
//
// Like Quick Buzz, the game is the class's live game (table "live", kind: 'arcade') and shares its lobby and real-time hub.
// Each student has one row in "arcade" (score, right, wrong), so many students can play at the same time without
// waiting for each other. Sets, cards, tags and folders are only READ here, never changed.
import { fail, newId, nowISO, localNow, parse, periodsOf } from './util.js';
import { mutate, getGame, view, needOwnClass, push, playerOk, saveMisses, lnorm } from './live.js';

const MODES = ['reef', 'treasure', 'escape'], HERE_MS = 25000, FASTEST_MS = 900;   // nobody answers faster than this
export const STAGES = 4;                                                            // Escape the Deep: 4 depth levels, 3 systems each
const PACE = { easy: 0.8, normal: 1.3, hard: 2 };                                   // Escape: right answers needed per student per minute
const num = (x, lo, hi, dflt) => { const n = Number(x); return x === '' || x == null || isNaN(n) ? dflt : Math.max(lo, Math.min(hi, Math.round(n))); };

export async function loadArc(db, g) {
  const rows = (await db.prepare('SELECT * FROM arcade WHERE game_id = ? ORDER BY name').bind(g.gameId).all()).results || [], now = Date.now();
  g._rows = rows.filter((r) => r.sid[0] !== '#'); g._rows.forEach((r) => { r.here = now - r.at < HERE_MS; });
  g._sys = Object.fromEntries(rows.filter((r) => r.sid[0] === '#').map((r) => [r.sid, r.score]));   // Escape: energy per system
}
const sysId = (stage, i) => '#' + (stage * 3 + i);
const energy = (g) => [0, 1, 2].map((i) => Math.min(g.esc.need, g._sys[sysId(g.esc.stage, i)] || 0));

export function arcView(g, me, isTeacher) {
  const rows = g._rows || [], here = rows.filter((r) => r.here), mine = rows.find((r) => r.sid === me), done = g.phase === 'done', hide = g.settings.hide && !done;
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  const v = { kind: 'arcade', mode: g.mode, gameId: g.gameId, classId: g.classId, ver: g._ver || 0, now: Date.now(), phase: g.phase, setTitle: g.setTitle, periods: g.periods, settings: g.settings,
    startedAt: g.startedAt || 0, endsAt: g.endsAt || 0, result: g.result || '', teams: [], players: [], nPlayers: rows.length, nHere: here.length,
    total: { r: sum('r'), w: sum('w'), score: sum('score') },
    top: hide ? [] : rows.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || b.r - a.r).slice(0, g.settings.hide ? 3 : 8).map((r) => ({ name: r.name, score: r.score, me: r.sid === me })) };
  if (g.mode === 'escape' && g.esc) v.esc = { stage: g.esc.stage, stages: STAGES, need: g.esc.need, sys: g.esc.stage < STAGES ? energy(g) : [g.esc.need, g.esc.need, g.esc.need],
    helped: here.filter((r) => r.help === g.esc.stage + 1).length, bonus: g.esc.bonus === g.esc.stage };
  if (isTeacher) {
    v.players = rows.map((r) => ({ email: r.sid, name: r.name, period: r.period, here: r.here, score: r.score }));
    v.stats = rows.map((r) => ({ name: r.name, period: r.period, team: '', r: r.r, w: r.w }));
  }
  if (mine) v.me = { score: mine.score, r: mine.r, w: mine.w, helped: !!g.esc && mine.help === g.esc.stage + 1 };
  return v;
}

/* ---------- teacher ---------- */
async function readCards(db, setId, pool, answerWith) {   // the set's cards as questions (p = shown, a = answer)
  let cards = (await db.prepare('SELECT id, term, definition, image_id, quiz, es, vi FROM cards WHERE set_id = ? ORDER BY ord').bind(setId).all()).results || [];
  const quiz = cards.filter((c) => c.quiz); if (pool === 'quiz' && quiz.length >= 4) cards = quiz;
  const pic = (s) => lnorm(s) === '(picture)';
  return cards.map((c) => (answerWith === 'def' ? { id: c.id, p: c.term, a: c.definition, es: '', vi: '', img: '' }
    : { id: c.id, p: pic(c.definition) ? '' : c.definition, a: c.term, es: c.es || '', vi: c.vi || '', img: c.image_id || '' }))
    .filter((c) => lnorm(c.a) && !pic(c.a) && ((lnorm(c.p) && !pic(c.p)) || c.img));
}
export async function arcStart(ctx, classId, o) {
  const cls = await needOwnClass(ctx, classId), db = ctx.db; o = o || {};
  if (!MODES.includes(o.mode)) fail('Please pick a game.');
  const set = await db.prepare('SELECT * FROM sets WHERE id = ? AND tid = ?').bind(String(o.setId), ctx.user.tid).first();
  if (!set) fail('Please pick a study set.');
  const answerWith = o.answerWith === 'def' ? 'def' : 'term', pool = o.pool === 'all' ? 'all' : 'quiz';
  if (new Set((await readCards(db, set.id, pool, answerWith)).map((c) => lnorm(c.a))).size < 4) fail('These games need at least 4 cards with different answers.');
  const old = await db.prepare('SELECT state FROM live WHERE class_id = ?').bind(cls.id).first();
  if (old) await db.prepare('DELETE FROM arcade WHERE game_id = ?').bind(parse(old.state).gameId || '').run();
  const g = { kind: 'arcade', mode: o.mode, gameId: newId(), classId: cls.id, setId: set.id, setTitle: set.title, lang: (answerWith === 'def' ? set.term_lang : set.def_lang) || 'en', phase: 'lobby', createdAt: nowISO(),
    periods: (o.periods || []).map(String).filter((p) => periodsOf(cls.periods).includes(p)),
    settings: { minutes: num(o.minutes, 2, 40, 10), level: PACE[o.level] ? o.level : 'normal', steal: !!o.steal, hide: o.hide !== false, answerWith, pool } };
  await db.prepare('INSERT INTO live (class_id, tid, ver, state, updated) VALUES (?, ?, 0, ?, ?) ON CONFLICT (class_id) DO UPDATE SET state = excluded.state, ver = live.ver + 1, updated = excluded.updated')
    .bind(cls.id, ctx.user.tid, JSON.stringify(g), nowISO()).run();
  await push(ctx, cls.id);
  g._rows = []; g._sys = {};
  return arcView(g, '', true);
}
export async function arcGo(ctx, classId) {   // start, or play again with the same settings
  await needOwnClass(ctx, classId); classId = String(classId);
  const now = await getGame(ctx.db, classId);
  if (!now || now.kind !== 'arcade') fail('No game is open. Start a new one.');
  if (now.phase === 'play') return arcView(now, '', true);
  if (!now._rows.length) fail('No students have joined yet.');
  // a new round gets a new id, so late messages from the last round cannot change this one
  const id = newId(), here = Math.max(1, now._rows.filter((r) => r.here).length);
  await ctx.db.batch([
    ctx.db.prepare("DELETE FROM arcade WHERE game_id = ? AND sid LIKE '#%'").bind(now.gameId),
    ctx.db.prepare("UPDATE arcade SET game_id = ?, score = 0, r = 0, w = 0, help = 0, last = 0, data = '{}' WHERE game_id = ?").bind(id, now.gameId)]);
  const { g } = await mutate(ctx, classId, (g) => {
    const t = Date.now();
    Object.assign(g, { gameId: id, phase: 'play', startedAt: t, endsAt: t + g.settings.minutes * 60000, result: '', saved: false });
    if (g.mode === 'escape') g.esc = { stage: 0, bonus: -1, need: Math.max(1, Math.ceil(here * g.settings.minutes * PACE[g.settings.level] / (STAGES * 3))) };
    return g;
  });
  const fresh = await getGame(ctx.db, classId); await push(ctx, classId);
  return arcView(fresh || g, '', true);
}
export function finishArc(g, result) { if (g.phase === 'play') { g.phase = 'done'; g.result = result; if (!g.saved) { g.saved = true; g._saveNow = true; } } }
export async function kickArc(ctx, g, who) { await ctx.db.prepare('DELETE FROM arcade WHERE game_id = ? AND sid = ?').bind(g.gameId, String(who)).run(); await push(ctx, g.classId); return arcView(await getGame(ctx.db, g.classId), '', true); }

/* ---------- students ---------- */
async function player(ctx, classId) {   // the running game + my row (or null)
  const me = ctx.user && ctx.user.kind === 'student' ? ctx.user.sid : fail('Please join a class first.');
  const g = await getGame(ctx.db, String(classId));
  return { me, g: g && g.kind === 'arcade' ? g : null, row: g && g.kind === 'arcade' ? g._rows.find((r) => r.sid === me) : null };
}
// Join the game (called from livePoll, which has checked class and period) and say "I'm here"
export async function arcPoll(ctx, g, member) {
  const me = ctx.user.sid, row = g._rows.find((r) => r.sid === me), now = Date.now();
  if (!row && g.phase !== 'done') {
    await ctx.db.prepare("INSERT OR IGNORE INTO arcade (game_id, sid, name, period, score, r, w, help, last, data, at) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, '{}', ?)").bind(g.gameId, me, member.name || 'Student', member.period || '', now).run();
    await push(ctx, g.classId); g = await getGame(ctx.db, g.classId);
  } else if (row && now - row.at > 8000) { await ctx.db.prepare('UPDATE arcade SET at = ? WHERE game_id = ? AND sid = ?').bind(now, g.gameId, me).run(); row.at = now; row.here = true; }
  return g ? arcView(g, me, false) : { none: true };
}
export async function arcDeck(ctx, classId) {
  const { g } = await player(ctx, classId);
  if (!g) return null;
  if (!await ctx.db.prepare('SELECT 1 FROM members WHERE class_id = ? AND sid = ?').bind(g.classId, ctx.user.sid).first()) fail('Please join a class first.');
  return { gameId: g.gameId, lang: g.lang, cards: await readCards(ctx.db, g.setId, g.settings.pool, g.settings.answerWith) };
}
// Every few seconds each student's screen reports its totals (r = right, w = wrong, miss = {card: times}, wave = waves cleared)
export async function arcSync(ctx, classId, gameId, d) {
  const { g, row, me } = await player(ctx, classId); d = d || {};
  if (!g) return { none: true };
  if (!row || g.gameId !== gameId || g.phase !== 'play') return arcView(g, me, false);
  const ms = Math.min(Date.now(), g.endsAt) - g.startedAt, most = Math.ceil(ms / FASTEST_MS) + 2;   // not more than is possible in this time
  const r = Math.max(row.r, num(d.r, 0, most, 0)), w = Math.max(row.w, num(d.w, 0, most, 0)), score = g.mode === 'reef' ? Math.max(row.score, num(d.wave, 0, Math.ceil(ms / 6000), 0)) : null;
  const miss = {}; Object.keys(d.miss || {}).slice(0, 500).forEach((id) => { miss[String(id).slice(0, 40)] = num(d.miss[id], 0, 20, 0); });
  await ctx.db.prepare('UPDATE arcade SET r = ?, w = ?, data = ?, at = ?' + (score === null ? '' : ', score = ' + Number(score)) + ' WHERE game_id = ? AND sid = ?').bind(r, w, JSON.stringify(miss), Date.now(), g.gameId, me).run();
  Object.assign(row, { r, w, here: true }, score === null ? {} : { score });
  return arcView(g, me, false);
}
// Treasure Dive: what is in the chest? [kind, pearls, chance]. "steal" only takes from students who have MORE pearls.
const CHESTS = [['pearls', 10, 20], ['pearls', 20, 26], ['pearls', 30, 22], ['pearls', 50, 12], ['big', 100, 4], ['empty', 0, 8], ['double', 0, 8]];
export async function arcChest(ctx, classId, gameId) {
  const { g, row, me } = await player(ctx, classId), db = ctx.db;
  if (!g || !row || g.gameId !== gameId || g.mode !== 'treasure' || g.phase !== 'play' || Date.now() > g.endsAt + 1000) return { v: g ? arcView(g, me, false) : { none: true } };
  const now = Date.now(), ok = await db.prepare('UPDATE arcade SET last = ?, at = ? WHERE game_id = ? AND sid = ? AND last < ?').bind(now, now, g.gameId, me, now - FASTEST_MS).run();
  if (!ok.meta.changes) return { v: arcView(g, me, false), slow: true };
  const others = g._rows.filter((r) => r.sid !== me), scores = g._rows.map((r) => r.score).sort((a, b) => a - b), mid = scores[Math.floor(scores.length / 2)] || 0;
  const rich = others.filter((r) => r.score > row.score && r.score >= 20), list = CHESTS.concat(g.settings.steal && rich.length ? [['steal', 0, 16]] : []);
  let x = Math.random() * list.reduce((a, c) => a + c[2], 0), c = list[0]; for (c of list) { x -= c[2]; if (x < 0) break; }
  let kind = c[0], n = c[1], boost = false;
  if (kind === 'double') n = Math.max(10, Math.min(100, row.score));           // double, but never more than +100
  if (n && row.score < mid) { n = Math.round(n * 1.5); boost = true; }         // helpful current: half again as much for students who are behind
  if (kind === 'steal') {
    const from = rich[Math.floor(Math.random() * rich.length)]; n = Math.min(100, Math.ceil(from.score * 0.2));
    await db.prepare('UPDATE arcade SET score = MAX(0, score - ?) WHERE game_id = ? AND sid = ?').bind(n, g.gameId, from.sid).run(); from.score -= n;
  }
  if (n) await db.prepare('UPDATE arcade SET score = score + ? WHERE game_id = ? AND sid = ?').bind(n, g.gameId, me).run();
  row.score += n; row.here = true;
  return { got: { kind, n, boost }, v: arcView(g, me, false) };
}
// Escape the Deep: one right answer = one energy for a system (0 pumps, 1 motor, 2 air)
export async function arcPower(ctx, classId, gameId, sys) {
  const { g, row, me } = await player(ctx, classId), db = ctx.db; sys = num(sys, 0, 2, 0);
  if (!g || !row || g.gameId !== gameId || g.mode !== 'escape' || g.phase !== 'play' || Date.now() > g.endsAt + 1000) return g ? arcView(g, me, false) : { none: true };
  const now = Date.now(), st = g.esc.stage, e = energy(g);
  if (e[sys] >= g.esc.need) sys = e.indexOf(Math.min(...e));                    // that one is full: help the emptiest system, so no answer is wasted
  const ok = await db.prepare('UPDATE arcade SET last = ?, at = ?, score = score + 1, help = ? WHERE game_id = ? AND sid = ? AND last < ?').bind(now, now, st + 1, g.gameId, me, now - FASTEST_MS).run();
  if (!ok.meta.changes) return arcView(g, me, false);
  const add = (i, n) => db.prepare("INSERT INTO arcade (game_id, sid, name, period, score, r, w, help, last, data, at) VALUES (?, ?, '', '', ?, 0, 0, 0, 0, '{}', 0) ON CONFLICT (game_id, sid) DO UPDATE SET score = score + excluded.score").bind(g.gameId, sysId(st, i), n).run();
  await add(sys, 1);
  let g2 = await getGame(db, g.classId); if (!g2 || g2.gameId !== gameId) return { none: true };
  if (g2.phase === 'play' && g2.esc.stage === st) {
    const here = g2._rows.filter((r) => r.here), all = here.length > 1 && here.every((r) => r.help === st + 1);
    if (all && g2.esc.bonus !== st) {   // the whole crew helped on this level: bonus energy for every system
      const b = await mutate(ctx, g.classId, (x) => { if (!x || x.gameId !== gameId || x.phase !== 'play' || x.esc.stage !== st || x.esc.bonus === st) { if (x) x._noWrite = true; return x; } x.esc.bonus = st; return x; });
      if (b.g && !b.g._noWrite) { for (const i of [0, 1, 2]) await add(i, Math.max(1, Math.round(g2.esc.need * 0.15))); g2 = await getGame(db, g.classId); }
    }
    if (g2 && energy(g2).every((n) => n >= g2.esc.need)) {
      await mutate(ctx, g.classId, (x) => {
        if (!x || x.gameId !== gameId || x.phase !== 'play' || x.esc.stage !== st) { if (x) x._noWrite = true; return x; }
        x.esc.stage++; if (x.esc.stage >= STAGES) finishArc(x, 'win'); return x;
      });
      g2 = await getGame(db, g.classId);
    }
  }
  return g2 ? arcView(g2, me, false) : { none: true };
}
// Time is up (any screen in the class may report it; the server checks its own clock)
export async function arcTime(ctx, classId) {
  const teacher = ctx.user && ctx.user.kind === 'teacher'; if (teacher) await needOwnClass(ctx, classId); else await player(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    if (g.kind === 'arcade' && g.phase === 'play' && Date.now() >= g.endsAt) finishArc(g, g.mode === 'escape' ? 'lose' : 'time'); else g._noWrite = true;
    return g;
  });
  return g ? view(g, teacher ? '' : ctx.user.sid, teacher) : null;
}

/* ---------- report + missed cards ---------- */
export async function saveArcade(ctx, g) {
  try {
    const db = ctx.db, cls = await db.prepare('SELECT * FROM classes WHERE id = ?').bind(g.classId).first(); if (!cls) return;
    const tz = (await db.prepare('SELECT tz FROM teachers WHERE id = ?').bind(cls.tid).first() || {}).tz, label = { reef: 'Waves cleared', treasure: 'Pearls', escape: 'Energy added' }[g.mode], name = { reef: 'Kelp Forest Defense', treasure: 'Treasure Dive', escape: 'Escape the Deep' }[g.mode];
    const rows = [['Student', 'Period', 'Right', 'Wrong', label]], all = {}, stats = {};
    g._rows.forEach((r) => {
      rows.push([r.name, r.period || '', r.r, r.w, r.score]);
      const miss = parse(r.data); stats[r.sid] = { missed: [] };
      Object.keys(miss).forEach((id) => { all[id] = (all[id] || 0) + miss[id]; for (let i = 0; i < Math.min(3, miss[id]); i++) stats[r.sid].missed.push(id); });
    });
    if (g.mode === 'escape') rows.push([], ['Result', g.result === 'win' ? 'The crew escaped!' : 'Reached level ' + (g.esc.stage + 1) + ' of ' + STAGES]);
    const text = Object.fromEntries((await readCards(db, g.setId, 'all', g.settings.answerWith)).map((c) => [c.id, c])), plain = (s) => String(s).replace(/<\/?(b|u|sup|sub|mark)( class="[ypg]")?>/g, '');
    const hard = Object.keys(all).filter((id) => text[id] && all[id]).sort((a, b) => all[b] - all[a]).slice(0, 20);
    if (hard.length) { rows.push([], ['Most missed questions', 'Answer', 'Times missed']); hard.forEach((id) => rows.push([plain(text[id].p) || '(picture)', plain(text[id].a), all[id]])); }
    const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"').join(',')).join('\r\n');
    await db.prepare('INSERT INTO snapshots (id, tid, class_id, set_id, title, csv, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(newId(), cls.tid, g.classId, g.setId, (name + ' ' + localNow(tz).replace('T', ' ') + ' ' + cls.name + ' - ' + g.setTitle).slice(0, 120), csv, nowISO()).run();
    await saveMisses(db, g.setId, stats);
  } catch (e) { console.log('arcade save: ' + e); }
}
