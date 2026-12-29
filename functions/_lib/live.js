// LIVE GAME - team race like Quizlet Live (same rules as the Apps Script version).
// The game is one JSON record per class in the "live" table. Changes use a version number,
// so two phones answering at the same moment can't overwrite each other (the second one retries).
// Phones say "I'm here" in the live_seen table (written at most every 8 seconds per phone).
import { fail, newId, nowISO, localNow, parse, periodsOf, addMiss, shuffle, clip } from './util.js';
import { buzzView, loadBuzz, saveBuzz, buzzGo, finishBuzz } from './buzz.js';   // Quick Buzz shares the lobby, teams and saving
export { buzzStart, buzzGo, buzzNext, buzzOpen, buzzReveal, buzzMark, buzz, buzzAnswer, buzzTimeout, buzzImage, buzzDraw, buzzPick, buzzAll, buzzReplay } from './buzz.js';

// Tell every phone and the projector about a change right away (Worker version only; Pages keeps polling)
export async function push(ctx, classId) {
  if (!ctx.env.LIVE) return;
  try { await ctx.env.LIVE.get(ctx.env.LIVE.idFromName(String(classId))).fetch('https://hub/push', { method: 'POST' }); } catch (e) { console.log('push: ' + e); }
}

import { arcView, loadArc, saveArcade, arcGo, arcPoll, finishArc, kickArc } from './arcade.js';   // the three arcade games
export { arcStart, arcGo, arcDeck, arcSync, arcChest, arcPower, arcTime } from './arcade.js';

const LIVE_SEEN_MS = 25000;   // a phone counts as "here" if it checked in during the last 25 s
const TEAM_NAMES = [['Sea Otters', '🦦'], ['Orcas', '🐳'], ['Octopuses', '🐙'], ['Sea Stars', '⭐'], ['Crabs', '🦀'], ['Sharks', '🦈'],
  ['Seals', '🦭'], ['Dolphins', '🐬'], ['Pufferfish', '🐡'], ['Shrimp', '🦐'], ['Squid', '🦑'], ['Sea Turtles', '🐢']];
export const lnorm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

let seenReady = false;
async function seenTable(db) {
  if (seenReady) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS live_seen (game_id TEXT, sid TEXT, at INTEGER, PRIMARY KEY (game_id, sid))').run();
  seenReady = true;
}
async function loadHere(db, g) {
  await seenTable(db);
  const rows = (await db.prepare('SELECT sid, at FROM live_seen WHERE game_id = ?').bind(g.gameId).all()).results || [];
  const now = Date.now(), here = {};
  rows.forEach((r) => { here[r.sid] = now - r.at < LIVE_SEEN_MS; });
  g._here = here; g._seenAt = Object.fromEntries(rows.map((r) => [r.sid, r.at]));
}
export const liveHere = (g, ids) => { const o = {}; ids.forEach((e) => { o[e] = !!(g._here || {})[e]; }); return o; };

export async function getGame(db, classId) {
  const r = await db.prepare('SELECT ver, state FROM live WHERE class_id = ?').bind(classId).first();
  if (!r) return null;
  const g = parse(r.state, null); if (!g) return null;
  g._ver = r.ver;
  if (g.kind === 'arcade') { await loadArc(db, g); return g; }
  await loadHere(db, g);
  if (g.kind === 'buzz') await loadBuzz(db, g);
  return g;
}
const clean = (g) => JSON.stringify(g, (k, v) => (k === '_here' || k === '_ver' || k === '_seenAt' || k === '_saveNow' || k === '_buzz' || k === '_picks' || k === '_rows' || k === '_sys') ? undefined : v);
// Change the game safely: read, change, write only if nobody else wrote in between (else try again)
export async function mutate(ctx, classId, change) {
  for (let i = 0; i < 8; i++) {
    const g = await getGame(ctx.db, classId);
    const out = change(g);
    if (!g || out === undefined || out === g && g._noWrite) return { g, out };
    const r = await ctx.db.prepare('UPDATE live SET state = ?, ver = ver + 1, updated = ? WHERE class_id = ? AND ver = ?').bind(clean(g), nowISO(), classId, g._ver).run();
    if (r.meta.changes) { g._ver++; if (g._saveNow) await (g.kind === 'buzz' ? saveBuzz : g.kind === 'arcade' ? saveArcade : saveResults)(ctx, g); await push(ctx, classId); return { g, out }; }
    await new Promise((res) => setTimeout(res, 30 + Math.random() * 120));
  }
  fail('The game is very busy. Please try again.');
}

function newQ(g, team) {
  const pool = g.pool, ans = g.settings.answerWith === 'def' ? 'd' : 't', pr = ans === 'd' ? 't' : 'd';
  const choices = pool.filter((c) => c.id !== team.lastCard);
  const card = choices[Math.floor(Math.random() * choices.length)] || pool[0];
  const here = liveHere(g, team.members); let members = team.members.filter((e) => here[e]);
  if (!members.length) members = team.members.slice();
  const want = Math.max(4, Math.min(12, members.length * 3)), seen = {}; let opts = [card[ans]];
  seen[lnorm(card[ans])] = 1;
  shuffle(pool).forEach((c) => { const x = c[ans]; if (opts.length < want && !seen[lnorm(x)]) { seen[lnorm(x)] = 1; opts.push(x); } });
  opts = shuffle(opts);
  const holders = {}, order = shuffle(members);
  order.forEach((e) => { holders[e] = []; });
  opts.forEach((o, i) => { holders[order[i % order.length]].push(i); });
  team.qid = (team.qid || 0) + 1; team.lastCard = card.id;
  team.q = { qid: team.qid, card: card.id, prompt: card[pr], opts, right: opts.indexOf(card[ans]), holders };
}
export const playerOk = (g, member) => !g.periods.length || g.periods.includes(member.period || '');

export function view(g, me, isTeacher) {
  if (g.kind === 'buzz') return buzzView(g, me, isTeacher);
  if (g.kind === 'arcade') return arcView(g, me, isTeacher);
  const here = liveHere(g, Object.keys(g.players));
  const v = { gameId: g.gameId, classId: g.classId, phase: g.phase, setTitle: g.setTitle, periods: g.periods, settings: g.settings,
    winner: g.winner || '', startedAt: g.startedAt || '', misses: g.misses || 0, result: g.result || '',
    stats: isTeacher ? Object.keys(g.players).filter((e) => (g.stats || {})[e] || g.players[e].team).map((e) => {
      const x = (g.stats || {})[e] || { r: 0, w: 0 }, pl = g.players[e] || {}, tm = g.teams.find((t) => t.id === pl.team);
      return { name: pl.name || e, period: pl.period || '', team: tm ? tm.emoji + ' ' + tm.name : '', r: x.r, w: x.w }; }) : [],
    teams: g.teams.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, score: t.score, best: t.best || 0, done: !!t.done,
      members: t.members.map((e) => ({ name: (g.players[e] || {}).name || 'Student', here: !!here[e], me: e === me })) })),
    players: Object.keys(g.players).map((e) => ({ email: isTeacher ? e : '', name: g.players[e].name, period: g.players[e].period, here: !!here[e], team: g.players[e].team || '' }))
  };
  if (!isTeacher && me && g.players[me]) {
    const team = g.teams.find((t) => t.id === g.players[me].team);
    v.myTeam = team ? team.id : '';
    if (team && team.q && g.phase === 'play') v.q = { qid: team.q.qid, prompt: team.q.prompt, mine: (team.q.holders[me] || []).map((i) => ({ i, text: team.q.opts[i] })) };
    if (team && team.last) v.last = team.last;
  }
  return v;
}

export async function needOwnClass(ctx, classId) {
  if (!ctx.user || ctx.user.kind !== 'teacher') fail('Please sign in as a teacher.');
  const c = await ctx.db.prepare('SELECT * FROM classes WHERE id = ? AND tid = ?').bind(String(classId), ctx.user.tid).first();
  if (!c) fail('Class not found.');
  return c;
}
function emptyTeams(n, avoid) {
  const used = (avoid || []).map((t) => t.name);
  return shuffle(TEAM_NAMES).filter((x) => !used.includes(x[0])).slice(0, n).map((x, i) => ({ id: 't' + Date.now().toString(36) + i, name: x[0], emoji: x[1], members: [], score: 0, best: 0 }));
}

/* ---------- teacher ---------- */
export async function liveStart(ctx, classId, o) {
  const cls = await needOwnClass(ctx, classId), db = ctx.db; o = o || {};
  const set = await db.prepare('SELECT * FROM sets WHERE id = ? AND tid = ?').bind(String(o.setId), ctx.user.tid).first();
  if (!set) fail('Please pick a class and a study set.');
  let cards = (await db.prepare('SELECT id, term, definition, quiz FROM cards WHERE set_id = ? ORDER BY ord').bind(set.id).all()).results || [];
  const quiz = cards.filter((c) => c.quiz);
  if (o.pool === 'quiz' && quiz.length >= 4) cards = quiz;
  const pool = cards.map((c) => ({ id: c.id, t: c.term, d: c.definition }));
  const distinct = {}; pool.forEach((c) => { distinct[lnorm(o.answerWith === 'def' ? c.d : c.t)] = 1; });
  if (Object.keys(distinct).length < 4) fail('The live game needs at least 4 different cards.');
  const g = {
    gameId: newId(), classId: cls.id, setId: set.id, setTitle: set.title, phase: 'lobby', createdAt: nowISO(),
    periods: (o.periods || []).map(String).filter((p) => periodsOf(cls.periods).includes(p)),
    settings: {
      answerWith: o.answerWith === 'def' ? 'def' : 'term',
      goal: Math.max(3, Math.min(30, Number(o.goal) || 12)),
      teamSize: Math.max(2, Math.min(6, Number(o.teamSize) || 3)),
      penalty: /^(reset|minus1|none)$/.test(o.penalty) ? o.penalty : 'reset',
      mode: o.mode === 'altruism' ? 'altruism' : 'race',
      need: Math.max(1, Math.min(12, Number(o.need) || 3)),
      minAll: Math.max(0, Math.min(30, o.minAll === 0 || o.minAll === '0' ? 0 : (Number(o.minAll) || 5))),
      misses: Math.max(1, Math.min(20, Number(o.misses) || 4))
    },
    pool, players: {}, teams: []
  };
  g.settings.minAll = Math.min(g.settings.minAll, g.settings.goal);
  await db.prepare('INSERT INTO live (class_id, tid, ver, state, updated) VALUES (?, ?, 0, ?, ?) ON CONFLICT (class_id) DO UPDATE SET state = excluded.state, ver = live.ver + 1, updated = excluded.updated')
    .bind(cls.id, ctx.user.tid, JSON.stringify(g), nowISO()).run();
  await push(ctx, cls.id);
  g._here = {};
  return view(g, '', true);
}
export async function liveTeacher(ctx, classId) {
  await needOwnClass(ctx, classId);
  const g = await getGame(ctx.db, String(classId));
  return g ? view(g, '', true) : null;
}
export async function liveOpenPick(ctx, classId) {
  await needOwnClass(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g || g.kind === 'arcade') fail('No live game. Start a new one.');
    const here = liveHere(g, Object.keys(g.players));
    const n = Math.max(2, Math.ceil(Object.keys(g.players).filter((e) => here[e]).length / g.settings.teamSize));
    g.teams = emptyTeams(Math.min(n, TEAM_NAMES.length));
    Object.keys(g.players).forEach((e) => { g.players[e].team = ''; });
    g.phase = 'pick'; g.winner = '';
    return g;
  });
  return view(g, '', true);
}
export async function liveAddTeam(ctx, classId) {
  await needOwnClass(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g || g.phase !== 'pick') fail('Teams can be added while students are picking.');
    if (g.teams.length >= TEAM_NAMES.length) fail('That is the most teams there can be.');
    g.teams = g.teams.concat(emptyTeams(1, g.teams));
    return g;
  });
  return view(g, '', true);
}
export async function liveMakeTeams(ctx, classId) {
  await needOwnClass(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g || g.kind === 'arcade') fail('No live game. Start a new one.');
    const here = liveHere(g, Object.keys(g.players));
    const ids = shuffle(Object.keys(g.players).filter((e) => here[e]));
    if (!ids.length) fail('No students have joined yet.');
    let n = Math.max(1, Math.round(ids.length / g.settings.teamSize));
    if (ids.length >= 4) n = Math.max(2, n);
    n = Math.min(n, TEAM_NAMES.length);
    const names = shuffle(TEAM_NAMES);
    g.teams = [];
    for (let i = 0; i < n; i++) g.teams.push({ id: 't' + i, name: names[i][0], emoji: names[i][1], members: [], score: 0, best: 0 });
    Object.keys(g.players).forEach((e) => { g.players[e].team = ''; });
    ids.forEach((e, i) => { g.teams[i % n].members.push(e); g.players[e].team = g.teams[i % n].id; });
    g.phase = 'teams'; g.winner = '';
    return g;
  });
  return view(g, '', true);
}
export async function liveGo(ctx, classId) {
  await needOwnClass(ctx, classId);
  const now = await getGame(ctx.db, String(classId));
  if (now && now.kind === 'buzz') return buzzGo(ctx, classId);
  if (now && now.kind === 'arcade') return arcGo(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g || !g.teams.length) fail('Make teams first.');
    if (g.phase === 'pick') {
      const here = liveHere(g, Object.keys(g.players));
      Object.keys(g.players).filter((e) => here[e] && !g.players[e].team).forEach((e) => {
        const room = g.teams.filter((t) => t.members.length && t.members.length < g.settings.teamSize);
        const small = (room.length ? room : g.teams).slice().sort((a, b) => a.members.length - b.members.length)[0];
        small.members.push(e); g.players[e].team = small.id;
      });
      g.teams = g.teams.filter((t) => t.members.length);
      if (!g.teams.length) fail('No students have joined yet.');
    }
    g.teams.forEach((t) => { t.score = 0; t.best = 0; t.last = null; t.done = false; newQ(g, t); });
    g.phase = 'play'; g.startedAt = nowISO(); g.winner = ''; g.misses = 0; g.result = ''; g.stats = {}; g.saved = false;
    return g;
  });
  return view(g, '', true);
}
export async function liveEnd(ctx, classId, close) {
  await needOwnClass(ctx, classId);
  if (close) { await ctx.db.prepare('DELETE FROM live WHERE class_id = ?').bind(String(classId)).run(); await push(ctx, classId); return null; }
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    if (g.kind === 'buzz') finishBuzz(g);
    if (g.kind === 'arcade') { finishArc(g, 'stopped'); return g; }
    if (g.phase === 'play') { g.phase = 'done'; if (g.settings.mode === 'altruism' && !g.result) g.result = 'stopped'; markSave(g); }
    return g;
  });
  return g ? view(g, '', true) : null;
}
export async function liveKick(ctx, classId, who) {
  await needOwnClass(ctx, classId);
  const now = await getGame(ctx.db, String(classId));
  if (now && now.kind === 'arcade') return kickArc(ctx, now, who);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    if (!g.players[who]) { g._noWrite = true; return g; }
    g.teams.forEach((t) => { const k = t.members.indexOf(who); if (k >= 0) { t.members.splice(k, 1); if (g.phase === 'play' && t.members.length && !t.done) newQ(g, t); } });
    g.teams = g.teams.filter((t) => t.members.length || (g.phase !== 'play' && g.phase !== 'buzz'));
    delete g.players[who];
    return g;
  });
  return g ? view(g, '', true) : null;
}

/* ---------- results: a downloadable report + live misses added to students' missed cards ---------- */
function markSave(g) { if (!g.saved) { g.saved = true; g._saveNow = true; } }
async function saveResults(ctx, g) {
  try {
    const db = ctx.db;
    const cls = await db.prepare('SELECT * FROM classes WHERE id = ?').bind(g.classId).first(); if (!cls) return;
    const tz = (await db.prepare('SELECT tz FROM teachers WHERE id = ?').bind(cls.tid).first() || {}).tz;
    const stats = g.stats || {};
    const ids = Object.keys(g.players).filter((e) => stats[e] || g.players[e].team);
    ids.forEach((e) => { if (!stats[e]) stats[e] = { r: 0, w: 0, missed: [] }; });
    const rows = [['Student', 'Period', 'Team', 'Right', 'Wrong', 'Team score', 'Result']];
    ids.forEach((e) => {
      const pl = g.players[e] || {}, tm = g.teams.find((t) => t.id === pl.team);
      const won = g.settings.mode === 'altruism' ? ({ win: 'Class won (Wheel of Altruism)', lose: 'Class lost: ' + g.misses + ' misses', stopped: 'Stopped by teacher' }[g.result] || '') : (tm && tm.id === g.winner ? 'winner' : '');
      rows.push([pl.name || '', pl.period || '', tm ? tm.emoji + ' ' + tm.name : '', String(stats[e].r), String(stats[e].w), tm ? String(tm.score) : '', won]);
    });
    const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    await db.prepare('INSERT INTO snapshots (id, tid, class_id, set_id, title, csv, created) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(newId(), cls.tid, g.classId, g.setId, ('Live game ' + localNow(tz).replace('T', ' ') + ' ' + cls.name + ' - ' + g.setTitle).slice(0, 120), csv, nowISO()).run();
    await saveMisses(db, g.setId, stats);
  } catch (e) { console.log('live save: ' + e); }
}
// Add missed cards from a game to each student's "Missed cards" (also used by Quick Buzz)
export async function saveMisses(db, setId, stats) {
    const cardIds = ((await db.prepare('SELECT id FROM cards WHERE set_id = ?').bind(setId).all()).results || []).map((c) => c.id);
    for (const e of Object.keys(stats)) {
      if (!stats[e].missed || !stats[e].missed.length) continue;
      const delta = {}; stats[e].missed.forEach((id) => { delta[id] = (delta[id] || 0) + 1; });
      const row = await db.prepare('SELECT data FROM progress WHERE sid = ? AND set_id = ?').bind(e, setId).first();
      const d = row ? parse(row.data) : {};
      d.miss = addMiss(d.miss, delta, cardIds);
      await db.prepare(`INSERT INTO progress (sid, set_id, data, mastered, total, match_best, test_best, prep_passed, updated) VALUES (?, ?, ?, 0, ?, '', '', 0, ?)
        ON CONFLICT (sid, set_id) DO UPDATE SET data = excluded.data, updated = excluded.updated`).bind(e, setId, JSON.stringify(d), cardIds.length, nowISO()).run();
    }
}

function altruism(g, t, ok) {
  const st = g.settings;
  if (!ok) {
    g.misses = (g.misses || 0) + 1;
    if (g.misses >= st.misses) { g.phase = 'done'; g.result = 'lose'; g.teams.forEach((x) => { x.q = null; }); markSave(g); return; }
    newQ(g, t); return;
  }
  if (t.score >= st.goal) { t.score = st.goal; t.done = true; t.q = null; }
  const need = Math.min(st.need, g.teams.length), atGoal = g.teams.filter((x) => x.score >= st.goal).length;
  if (atGoal >= need && g.teams.every((x) => x.score >= st.minAll)) { g.phase = 'done'; g.result = 'win'; g.teams.forEach((x) => { x.q = null; }); markSave(g); return; }
  if (!t.done) newQ(g, t);
}

/* ---------- students ---------- */
async function myLiveGame(ctx) {
  if (!ctx.user || ctx.user.kind !== 'student') fail('Please join a class first.');
  const rows = (await ctx.db.prepare('SELECT m.*, l.state FROM members m JOIN live l ON l.class_id = m.class_id WHERE m.sid = ?').bind(ctx.user.sid).all()).results || [];
  for (const r of rows) { const g = parse(r.state, null); if (g && g.phase !== 'closed') return { classId: r.class_id, member: r }; }
  return null;
}
export async function livePoll(ctx) {
  const f = await myLiveGame(ctx), me = ctx.user && ctx.user.sid;
  if (!f) return { none: true };
  let g = await getGame(ctx.db, f.classId);
  if (!g) return { none: true };
  if (!playerOk(g, f.member)) return { none: true, otherPeriod: true, periods: g.periods };
  if (g.kind === 'arcade') return arcPoll(ctx, g, f.member);
  // "I'm here" (written at most every 8 seconds)
  const last = (g._seenAt || {})[me] || 0;
  if (Date.now() - last > 8000) await ctx.db.prepare('INSERT INTO live_seen (game_id, sid, at) VALUES (?, ?, ?) ON CONFLICT (game_id, sid) DO UPDATE SET at = excluded.at').bind(g.gameId, me, Date.now()).run();
  g._here[me] = true;
  const p = g.players[me];
  let needWrite = false;
  if (!p && g.phase !== 'done') needWrite = true;
  else if (p && !p.team && (g.phase === 'teams' || g.phase === 'play' || g.phase === 'buzz') && g.teams.length) needWrite = true;
  else if (p && p.team && g.phase === 'play') {
    const t = g.teams.find((x) => x.id === p.team);
    if (t && t.q) { const holder = Object.keys(t.q.holders).find((e) => t.q.holders[e].includes(t.q.right)); if (holder && holder !== me && !liveHere(g, [holder])[holder]) needWrite = true; }
  }
  if (needWrite) {
    const r = await mutate(ctx, f.classId, (g2) => {
      if (!g2) return undefined;
      g2._here[me] = true;
      let p2 = g2.players[me];
      if (!p2 && g2.phase !== 'done') p2 = g2.players[me] = { name: f.member.name || 'Student', period: f.member.period || '', team: '' };
      if (p2 && !p2.team && (g2.phase === 'teams' || g2.phase === 'play' || g2.phase === 'buzz') && g2.teams.length) {
        const small = g2.teams.slice().sort((a, b) => a.members.length - b.members.length)[0];
        small.members.push(me); p2.team = small.id;
      }
      if (p2 && p2.team && g2.phase === 'play') {
        const t2 = g2.teams.find((x) => x.id === p2.team);
        if (t2 && t2.q) { const h2 = Object.keys(t2.q.holders).find((e) => t2.q.holders[e].includes(t2.q.right)); if (!h2 || (h2 !== me && !liveHere(g2, [h2])[h2])) newQ(g2, t2); }
      }
      return g2;
    });
    g = r.g; if (!g) return { none: true };
  }
  return view(g, me, false);
}
export async function livePick(ctx, classId, teamId) {
  const me = ctx.user && ctx.user.kind === 'student' ? ctx.user.sid : fail('Please join a class first.');
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    if (g.phase !== 'pick' || !g.players[me]) { g._noWrite = true; return g; }
    const t = g.teams.find((x) => x.id === teamId);
    if (!t || t.members.includes(me) || t.members.length >= g.settings.teamSize) { g._noWrite = true; return g; }
    g.teams.forEach((x) => { const k = x.members.indexOf(me); if (k >= 0) x.members.splice(k, 1); });
    t.members.push(me); g.players[me].team = t.id;
    if (g.teams.every((x) => x.members.length >= g.settings.teamSize) && g.teams.length < TEAM_NAMES.length) g.teams = g.teams.concat(emptyTeams(1, g.teams));
    return g;
  });
  return g ? view(g, me, false) : { none: true };
}
export async function liveAnswer(ctx, classId, qid, optIndex) {
  const me = ctx.user && ctx.user.kind === 'student' ? ctx.user.sid : fail('Please join a class first.');
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    const p = g.players[me];
    const t = p && g.teams.find((x) => x.id === p.team);
    if (g.phase !== 'play' || !t || !t.q || t.q.qid !== Number(qid) || !(t.q.holders[me] || []).includes(Number(optIndex))) { g._noWrite = true; return g; }
    const q = t.q, ok = Number(optIndex) === q.right;
    if (ok) t.score++;
    else if (g.settings.penalty === 'reset') t.score = 0;
    else if (g.settings.penalty === 'minus1') t.score = Math.max(0, t.score - 1);
    t.best = Math.max(t.best || 0, t.score);
    g.stats = g.stats || {};
    const stt = g.stats[me] || (g.stats[me] = { r: 0, w: 0, missed: [] });
    if (ok) stt.r++; else { stt.w++; if (q.card) stt.missed.push(q.card); }
    t.last = { qid: q.qid, ok, by: p.name, picked: q.opts[Number(optIndex)], right: q.opts[q.right], prompt: q.prompt, score: t.score };
    if (g.settings.mode === 'altruism') altruism(g, t, ok);
    else if (t.score >= g.settings.goal) { g.phase = 'done'; g.winner = t.id; t.q = null; markSave(g); }
    else newQ(g, t);
    return g;
  });
  return g ? view(g, me, false) : { none: true };
}
