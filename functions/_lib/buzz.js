// QUICK BUZZ - a buzzer game. A question is on the screen; the first student to buzz answers it.
// It is saved as the class's live game (same "live" table, lobby and teams as live.js) with kind: 'buzz'.
//
// Buzzes are NOT part of the saved game record. Each buzz is its own row in "live_buzz", and the row
// number gives the order. So 30 students can buzz in the same second and nobody's buzz is lost.
//
// One question ("round") g.r:  { n, card, prompt, opts, right, openAt, out: [...], over, winner, rest: [...] }
//
// Fairness switches (all chosen before the game):
//   fair      = everyone who buzzes in the first 5 seconds goes into a drawing; fewer turns so far = better chance
//   all       = everyone answers: when someone gets the turn, the whole class picks an answer in secret.
//               Right answer = 1 point. The turn point (+1 more) goes to the first student in line who is right.
//   hide      = students (and the projector) see no scores until the end; each student sees only their own
//   classGoal = points the whole class tries to reach together (0 = off)
//
//   openAt = when buzzers unlock (reading time);  out = students who already missed;  rest = sitting out this one
import { fail, newId, nowISO, localNow, shuffle } from './util.js';
import { mutate, view, needOwnClass, push, playerOk, saveMisses, liveHere, lnorm } from './live.js';

const num = (x, lo, hi, dflt) => { const n = Number(x); return x === '' || x == null || isNaN(n) ? dflt : Math.max(lo, Math.min(hi, Math.round(n))); };
const DRAW_MS = 5000;   // Fair buzz: how long the drawing stays open
const EARLY_MS = 150;   // small allowance for clocks that differ a little

export async function loadBuzz(db, g) {
  g._buzz = g.r ? (await db.prepare('SELECT sid, at FROM live_buzz WHERE game_id = ? AND n = ? ORDER BY id').bind(g.gameId, g.r.n).all()).results || [] : [];
  g._picks = g.r && g.r.pickAt ? (await db.prepare('SELECT sid, i FROM live_picks WHERE game_id = ? AND n = ?').bind(g.gameId, g.r.n).all()).results || [] : [];
}
async function clearBuzz(db, gameId) { for (const t of ['live_buzz', 'live_picks']) await db.prepare('DELETE FROM ' + t + ' WHERE game_id = ?').bind(gameId).run(); }
const everyone = (g) => !!(g.settings.all && g.r && !g.r.aloud);   // "Everyone answers" (not for questions asked out loud)
const classPts = (g) => Object.values(g.pts || {}).reduce((a, b) => a + b, 0);
const teamOf = (g, sid) => (g.players[sid] || {}).team || '';
// May this student still answer the question? (on teams, each team gets one try per question)
function canPlay(g, sid) {
  const r = g.r, p = g.players[sid];
  if (!r || !p || r.rest.includes(sid)) return false;
  if (g.settings.who === 'teams') return !!p.team && !r.out.some((x) => x.team === p.team);
  return !r.out.some((x) => x.sid === sid);
}
// The line of students waiting to answer: drawing order first (fair buzz), then by who buzzed first
function queue(g) {
  if (!g.r || g.r.over) return [];
  const rows = (g._buzz || []).filter((b) => canPlay(g, b.sid)), d = g.r.drawn;
  return d ? d.map((sid) => rows.find((b) => b.sid === sid)).filter(Boolean).concat(rows.filter((b) => !d.includes(b.sid))) : rows;
}
// The drawing: a random order where each earlier turn makes the chance smaller (0 turns = 1, 1 turn = 1/3, 2 turns = 1/9 ...)
function draw(g) {
  const key = (sid) => -Math.log(1 - Math.random()) * Math.pow(3, (g.turns || {})[sid] || 0);
  g.r.drawn = queue(g).map((b) => ({ sid: b.sid, k: key(b.sid) })).sort((a, b) => a.k - b.k).map((x) => x.sid);
  g.r.drawnAt = Date.now();
  if (everyone(g)) g.r.pickAt = Date.now();
}
// A question to practice again: under 70% of the class right, or (one student at a time) someone missed it or nobody got it
const isHard = (r) => r.res ? r.res.right < 0.7 * r.res.total || !r.res.total : !r.winner || r.out.some((x) => x.why === 'wrong');
const hardIds = (g) => (g.log || []).filter((x) => x.id && x.hard).map((x) => x.id);
// Read-aloud time in seconds, so buzzers do not open while the question is still being read
const speakSecs = (s) => Math.min(30, 2 + String(s || '').split(/\s+/).length * 0.45);
const waitingDraw = (g) => !!(g.settings.fair && g.r && !g.r.drawn);
// Whose turn is it, and until when? (worked out from the buzz order, so there is nothing to keep in step)
function turn(g) {
  const q = queue(g), r = g.r;
  if (everyone(g)) return r.pickAt && !r.over ? { sid: q.length ? q[0].sid : '', deadline: g.settings.answerSec ? r.pickAt + g.settings.answerSec * 1000 : 0 } : null;
  if (!q.length || waitingDraw(g)) return null;
  const last = r.out.length ? r.out[r.out.length - 1].at : 0, start = Math.max(q[0].at, last, r.drawnAt || 0);
  return { sid: q[0].sid, start, deadline: g.settings.answerSec && !r.aloud ? start + g.settings.answerSec * 1000 : 0 };
}

/* ---------- what each screen gets to see (the right answer only after the question is over) ---------- */
export function buzzView(g, me, isTeacher) {
  const ids = Object.keys(g.players), here = liveHere(g, ids), st = g.settings, r = g.r, pts = g.pts || {}, tn = turn(g), q = queue(g), hidden = st.hide && g.phase !== 'done';
  const name = (sid) => (g.players[sid] || {}).name || 'Student';
  const teamView = (t) => ({ id: t.id, name: t.name, emoji: t.emoji, score: hidden && (isTeacher || t.id !== teamOf(g, me)) ? null : t.score || 0, members: t.members.map((e) => ({ name: name(e), here: !!here[e], me: e === me })) });
  const v = { kind: 'buzz', gameId: g.gameId, classId: g.classId, ver: g._ver || 0, nb: (g._buzz || []).length + (g._picks || []).length, now: Date.now(), phase: g.phase,
    setTitle: g.setTitle, periods: g.periods, settings: st, teams: g.teams.map(teamView), nPlayers: ids.length, total: g.total, replay: !!g.replay, shown: g.used || 0, hasSet: g.deck.length > 0,
    goal: g.goal || 0, classPts: g.goal ? classPts(g) : 0,
    top: hidden ? [] : ids.map((e) => ({ name: name(e), pts: pts[e] || 0, me: e === me })).filter((x) => x.pts).sort((a, b) => b.pts - a.pts || (a.name < b.name ? -1 : 1)).slice(0, st.hide ? 3 : 8) };
  if (isTeacher) {
    v.players = ids.map((e) => ({ email: e, name: name(e), period: g.players[e].period, here: !!here[e], team: g.players[e].team || '' }));
    v.stats = ids.filter((e) => (g.stats || {})[e] || g.phase === 'done').map((e) => {
      const x = (g.stats || {})[e] || { r: 0, w: 0 }, tm = g.teams.find((t) => t.id === g.players[e].team);
      return { name: name(e), period: g.players[e].period || '', team: tm ? tm.emoji + ' ' + tm.name : '', r: x.r, w: x.w }; });
  } else v.players = [];
  if (g.phase === 'done') {
    if (isTeacher) v.nHard = hardIds(g).length;
    const best = Math.max(0, ...(st.who === 'teams' ? g.teams.map((t) => t.score || 0) : ids.map((e) => pts[e] || 0)));
    v.winners = !best ? [] : st.who === 'teams' ? g.teams.filter((t) => t.score === best).map((t) => t.emoji + ' ' + t.name) : ids.filter((e) => pts[e] === best).map(name);
    if (!isTeacher && me && g.players[me]) v.iWon = best > 0 && (st.who === 'teams' ? (g.teams.find((t) => t.id === teamOf(g, me)) || {}).score === best : pts[me] === best);
  }
  if (r) {
    const R = v.r = { n: r.n, aloud: !!r.aloud, openAt: r.openAt, over: !!r.over, winner: r.winner ? name(r.winner) : '',
      winnerTeam: r.winner && st.who === 'teams' ? ((g.teams.find((t) => t.id === teamOf(g, r.winner)) || {}).emoji || '') : '',
      out: r.out.map((x) => ({ name: name(x.sid), picked: x.i, why: x.why })), rest: r.rest.map(name),
      drawAt: waitingDraw(g) && r.openAt ? r.openAt + DRAW_MS : 0, picking: !!(everyone(g) && r.pickAt && !r.over),
      turn: tn ? { name: tn.sid ? name(tn.sid) : '', deadline: tn.deadline, sid: isTeacher ? tn.sid : '', me: !!me && tn.sid === me } : null };
    if (r.res) R.res = r.res;
    if (!r.aloud) {
      R.prompt = r.prompt; R.side = r.side; R.lang = g.lang || 'en'; R.es = r.es; R.vi = r.vi; R.img = r.img;
      if (tn && (isTeacher || tn.sid === me || R.picking) || r.over) R.opts = r.opts;
      if (r.over) { R.right = r.right; R.imgAfter = r.imgAfter; }
    }
    const inRoom = ids.filter((e) => here[e]).length;
    if (isTeacher) { R.next = q.slice(1, 6).map((b) => name(b.sid)); R.nBuzz = q.length; R.nPicked = (g._picks || []).length; R.nHere = Math.max(inRoom, R.nPicked); }
    else if (me) {
      R.mine = { can: canPlay(g, me), rest: r.rest.includes(me), missed: r.out.some((x) => x.sid === me), won: r.winner === me,
        teamMissed: st.who === 'teams' && r.out.some((x) => x.team === teamOf(g, me)), pos: waitingDraw(g) ? (q.some((b) => b.sid === me) ? 1 : 0) : q.findIndex((b) => b.sid === me) + 1,
        pick: ((g._picks || []).find((x) => x.sid === me) || { i: -1 }).i, gain: r.gain ? r.gain[me] || 0 : r.winner === me ? 1 : 0 };
    }
  }
  if (!isTeacher && me && g.players[me]) { v.myTeam = teamOf(g, me); v.myPts = pts[me] || 0; }
  return v;
}

/* ---------- teacher ---------- */
export async function buzzStart(ctx, classId, o) {
  const cls = await needOwnClass(ctx, classId), db = ctx.db; o = o || {};
  const aloudOnly = o.show === 'aloud', answerWith = o.answerWith === 'def' ? 'def' : 'term', pics = o.pics !== false;
  let set = null, deck = [];
  if (!aloudOnly) {
    set = await db.prepare('SELECT * FROM sets WHERE id = ? AND tid = ?').bind(String(o.setId), ctx.user.tid).first();
    if (!set) fail('Please pick a study set.');
    let cards = (await db.prepare('SELECT * FROM cards WHERE set_id = ? ORDER BY ord').bind(set.id).all()).results || [];
    const quiz = cards.filter((c) => c.quiz);
    if (o.pool === 'quiz' && quiz.length >= 4) cards = quiz;
    // the picture belongs to the definition side, like on the flashcards
    deck = cards.map((c) => (answerWith === 'term'
      ? { id: c.id, p: c.definition, a: c.term, es: c.es || '', vi: c.vi || '', img: pics ? c.image_id || '' : '', after: '' }
      : { id: c.id, p: c.term, a: c.definition, es: '', vi: '', img: '', after: pics ? c.image_id || '' : '' }))
      .filter((c) => lnorm(c.a) && lnorm(c.a) !== '(picture)' && ((lnorm(c.p) && lnorm(c.p) !== '(picture)') || c.img));
    if (new Set(deck.map((c) => lnorm(c.a))).size < 4) fail('Quick Buzz needs at least 4 cards with different answers.');
  }
  const old = await db.prepare('SELECT state FROM live WHERE class_id = ?').bind(cls.id).first();
  if (old) { try { await clearBuzz(db, JSON.parse(old.state).gameId); } catch (e) {} }
  const count = num(o.count, 0, 500, 10);
  const g = {
    kind: 'buzz', gameId: newId(), classId: cls.id, setId: set ? set.id : '', setTitle: set ? set.title : 'Quick Buzz', phase: 'lobby', createdAt: nowISO(),
    periods: (o.periods || []).map(String).filter((p) => String(cls.periods || '').split(/[,;]+/).map((x) => x.trim()).includes(p)),
    settings: { who: o.who === 'teams' ? 'teams' : 'solo', teamSize: num(o.teamSize, 2, 10, 4), show: aloudOnly ? 'aloud' : 'screen', answerWith,
      read: num(o.read, 0, 60, 5), answerSec: num(o.answerSec, 0, 120, 15), rest: o.rest !== false, pics, speak: !!o.speak,
      fair: !!o.fair, all: !!o.all, hide: !!o.hide, classGoal: o.classGoal === 'auto' ? 'auto' : num(o.classGoal, 0, 9999, 0) },
    deck, lang: set ? (answerWith === 'term' ? set.def_lang : set.term_lang) || 'en' : 'en', total: aloudOnly ? 0 : count ? Math.min(count, deck.length) : deck.length,
    players: {}, teams: [], pts: {}, stats: {}, turns: {}, log: [], r: null
  };
  await db.prepare('INSERT INTO live (class_id, tid, ver, state, updated) VALUES (?, ?, 0, ?, ?) ON CONFLICT (class_id) DO UPDATE SET state = excluded.state, ver = live.ver + 1, updated = excluded.updated')
    .bind(cls.id, ctx.user.tid, JSON.stringify(g), nowISO()).run();
  await push(ctx, cls.id);
  g._here = {}; g._buzz = []; g._picks = [];
  return buzzView(g, '', true);
}
// Make the next question. aloud = the teacher says it, so it is not on the screen.
function newRound(g, aloud) {
  const n = g.r ? g.r.n + 1 : 1, r = { n, aloud: !!aloud, out: [], rest: [], over: false, winner: '', openAt: 0 };
  const active = Object.keys(g.players).filter((e) => liveHere(g, [e])[e]).length;
  if (g.settings.rest && g.run && g.run.n >= 2 && active >= 3) { r.rest = [g.run.sid]; g.run = null; }   // won 2 in a row: sit out one
  if (!aloud) {
    const c = (g.play || g.deck)[g.used++], others = {}, right = c.a; others[lnorm(right)] = 1;
    let opts = [right];
    shuffle(g.deck).forEach((x) => { if (opts.length < 4 && !others[lnorm(x.a)]) { others[lnorm(x.a)] = 1; opts.push(x.a); } });
    opts = shuffle(opts);
    Object.assign(r, { card: c.id, prompt: lnorm(c.p) === '(picture)' ? '' : c.p, es: c.es, vi: c.vi, img: c.img, imgAfter: c.after, side: g.settings.answerWith === 'def' ? 'term' : 'def',
      opts, right: opts.indexOf(right), openAt: Date.now() + Math.round(1000 * (g.settings.speak && g.settings.read ? Math.max(g.settings.read, speakSecs(c.p)) : g.settings.read)) });
  }
  g.r = r; g._buzz = []; g._picks = [];
}
function closeRound(g, winner) {
  const r = g.r; if (r.over) return;
  r.over = true; r.winner = winner || '';
  r.out.map((x) => x.sid).concat(winner ? [winner] : []).forEach((e) => { g.turns[e] = (g.turns[e] || 0) + 1; });
  if (winner) {
    g.pts[winner] = (g.pts[winner] || 0) + 1; stat(g, winner).r++;
    const t = g.teams.find((x) => x.id === teamOf(g, winner)); if (t) t.score = (t.score || 0) + 1;
    g.run = g.run && g.run.sid === winner ? { sid: winner, n: g.run.n + 1 } : { sid: winner, n: 1 };
  } else g.run = null;
  const nm = (sid) => (g.players[sid] || {}).name || '';
  g.log.push({ id: r.card || '', hard: isHard(r), q: r.aloud ? '(asked out loud)' : r.prompt || '(picture)', a: r.aloud ? '' : r.opts[r.right], by: winner ? nm(winner) : '', miss: r.out.filter((x) => x.why === 'wrong').map((x) => nm(x.sid)) });
}
// Everyone answers: score every secret pick at once
function closeAll(g) {
  const r = g.r; if (r.over) return;
  const line = queue(g).map((b) => b.sid), picks = (g._picks || []).filter((x) => g.players[x.sid]), pickOf = Object.fromEntries(picks.map((x) => [x.sid, x.i]));
  const winner = line.find((e) => pickOf[e] === r.right) || '', nm = (sid) => g.players[sid].name;
  r.over = true; r.winner = winner; r.gain = {};
  r.res = { counts: r.opts.map((_, i) => picks.filter((x) => x.i === i).length), right: picks.filter((x) => x.i === r.right).length, total: picks.length };
  picks.forEach((x) => {
    const s = stat(g, x.sid);
    if (x.i === r.right) { s.r++; r.gain[x.sid] = 1 + (x.sid === winner ? 1 : 0); g.pts[x.sid] = (g.pts[x.sid] || 0) + r.gain[x.sid]; } else { s.w++; s.missed.push(r.card); }
  });
  // teams: 1 point if at least half of the team here is right (so a bigger team has no advantage), +1 for the turn
  g.teams.forEach((t) => {
    const here = liveHere(g, t.members), n = t.members.filter((e) => here[e] || pickOf[e] !== undefined).length, ok = t.members.filter((e) => pickOf[e] === r.right).length;
    t.score = (t.score || 0) + (ok && ok * 2 >= n ? 1 : 0) + (winner && t.members.includes(winner) ? 1 : 0);
  });
  [...new Set([line[0], winner].filter(Boolean))].forEach((e) => { g.turns[e] = (g.turns[e] || 0) + 1; });
  g.run = winner ? { sid: winner, n: g.run && g.run.sid === winner ? g.run.n + 1 : 1 } : null;
  g.log.push({ id: r.card, hard: isHard(r), q: r.prompt || '(picture)', a: r.opts[r.right], by: r.res.right + ' of ' + r.res.total + ' students' + (winner ? ' (turn: ' + nm(winner) + ')' : ''), miss: picks.filter((x) => x.i !== r.right).map((x) => nm(x.sid)) });
}
const stat = (g, sid) => g.stats[sid] || (g.stats[sid] = { r: 0, w: 0, missed: [] });
// This student did not get it: 'wrong' counts as a miss, 'time' and 'skip' do not
function missTurn(g, sid, why, i) {
  g.r.out.push({ sid, team: teamOf(g, sid), why, i: i === undefined ? -1 : i, at: Date.now() });
  if (why === 'wrong') { const s = stat(g, sid); s.w++; if (g.r.card) s.missed.push(g.r.card); }
  if (!Object.keys(g.players).some((e) => canPlay(g, e))) closeRound(g, '');   // nobody left to try
}
function finish(g) { if (g.phase === 'buzz') { g.phase = 'done'; if (!g.saved) { g.saved = true; g._saveNow = true; } } }

async function change(ctx, classId, fn) {   // teacher buttons
  await needOwnClass(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g || g.kind !== 'buzz') fail('No Quick Buzz game. Start a new one.');
    if (fn(g) === false) g._noWrite = true;
    return g;
  });
  return view(g, '', true);
}
export const buzzReplay = (ctx, classId) => buzzGo(ctx, classId, true);   // a short game with only the questions the class missed
export async function buzzGo(ctx, classId, replay) {   // start (or play again)
  await needOwnClass(ctx, classId);
  const row = await ctx.db.prepare('SELECT state FROM live WHERE class_id = ?').bind(String(classId)).first();
  if (row) await clearBuzz(ctx.db, JSON.parse(row.state).gameId);
  return change(ctx, classId, (g) => {
    if (g.phase === 'buzz') return false;
    const again = hardIds(g); if (replay && !again.length) fail('No missed questions to replay.');
    if (!Object.keys(g.players).length) fail('No students have joined yet.');
    if (g.settings.who === 'teams') {
      if (!g.teams.length) fail('Make teams first.');
      const here = liveHere(g, Object.keys(g.players));
      Object.keys(g.players).filter((e) => here[e] && !g.players[e].team).forEach((e) => {
        const room = g.teams.filter((t) => t.members.length < g.settings.teamSize);
        const small = (room.length ? room : g.teams).slice().sort((a, b) => a.members.length - b.members.length)[0];
        small.members.push(e); g.players[e].team = small.id;
      });
      g.teams = g.teams.filter((t) => t.members.length);
    } else { g.teams = []; Object.keys(g.players).forEach((e) => { g.players[e].team = ''; }); }
    g.teams.forEach((t) => { t.score = 0; });
    if (!g.count) g.count = g.total;   // the normal number of questions (a replay is shorter)
    g.deck = shuffle(g.deck); g.replay = !!replay;
    g.play = replay ? g.deck.filter((c) => again.includes(c.id)) : g.deck.slice(0, g.count);
    g.total = g.play.length;
    Object.assign(g, { phase: 'buzz', startedAt: nowISO(), used: 0, asked: 0, pts: {}, stats: {}, turns: {}, log: [], run: null, r: null, saved: false });
    // automatic class goal: about 6 of every 10 answers right
    const cg = g.settings.classGoal, people = Object.keys(liveHere(g, Object.keys(g.players))).filter((e) => g._here[e]).length || 1, qs = g.total || 10;
    g.goal = cg === 'auto' ? Math.max(3, Math.round(0.6 * qs * (g.settings.all && g.settings.show !== 'aloud' ? people : 1))) : replay && cg ? Math.max(1, Math.round(cg * qs / (g.count || qs))) : cg;
    newRound(g, g.settings.show === 'aloud');
  });
}
// n = the question number on the teacher's screen, so a double click cannot skip a question
export const buzzNext = (ctx, classId, n, aloud) => change(ctx, classId, (g) => {
  if (g.phase !== 'buzz' || !g.r || g.r.n !== Number(n)) return false;
  if (!g.r.over) closeRound(g, '');
  if (aloud || g.settings.show === 'aloud') return void newRound(g, true);
  if (g.used >= g.total) return void finish(g);
  newRound(g, false);
});
export const buzzOpen = (ctx, classId, n) => change(ctx, classId, (g) => {   // unlock the buzzers now
  if (g.phase !== 'buzz' || g.r.n !== Number(n) || g.r.over || (g.r.openAt && g.r.openAt <= Date.now())) return false;
  g.r.openAt = Date.now();
});
export const buzzReveal = (ctx, classId, n) => change(ctx, classId, (g) => {
  if (g.phase !== 'buzz' || g.r.n !== Number(n) || g.r.over) return false;
  if (g.r.pickAt) closeAll(g); else closeRound(g, '');
});
export const buzzAll = (ctx, classId, n) => change(ctx, classId, (g) => {   // nobody buzzes: let everyone answer now
  if (g.phase !== 'buzz' || g.r.n !== Number(n) || g.r.over || g.r.pickAt || !everyone(g) || g.r.openAt > Date.now()) return false;
  if (waitingDraw(g)) draw(g); else g.r.pickAt = Date.now();
});
// what = 'right' | 'wrong' (questions asked out loud) or 'skip' (student is away or passes)
export const buzzMark = (ctx, classId, n, sid, what) => change(ctx, classId, (g) => {
  const t = g.phase === 'buzz' && g.r.n === Number(n) ? turn(g) : null;
  if (!t || t.sid !== sid || everyone(g)) return false;
  if (what === 'skip') missTurn(g, sid, 'skip');
  else if (!g.r.aloud) return false;
  else if (what === 'right') closeRound(g, sid);
  else missTurn(g, sid, 'wrong');
});

/* ---------- students ---------- */
const student = (ctx) => ctx.user && ctx.user.kind === 'student' ? ctx.user.sid : fail('Please join a class first.');
export async function buzz(ctx, classId, n) {
  const me = student(ctx), now = Date.now(); classId = String(classId); n = Number(n);
  const { g } = await mutate(ctx, classId, (g) => { if (g) g._noWrite = true; return g; });   // just read the game
  if (!g || g.kind !== 'buzz') return { none: true };
  const r = g.r;
  if (g.phase === 'buzz' && r && r.n === n && !r.over && !r.pickAt && r.openAt && now >= r.openAt - EARLY_MS && canPlay(g, me)) {
    const x = await ctx.db.prepare('INSERT OR IGNORE INTO live_buzz (game_id, n, sid, at) VALUES (?, ?, ?, ?)').bind(g.gameId, n, me, now).run();
    // the line may be ready now: everyone here has buzzed (fair buzz), or the first buzz starts "Everyone answers"
    const out = x.meta.changes ? await mutate(ctx, classId, (g) => {
      if (!g || g.phase !== 'buzz' || g.r.n !== n || g.r.over || g.r.pickAt) { if (g) g._noWrite = true; return g; }
      if (waitingDraw(g)) {
        const here = liveHere(g, Object.keys(g.players)), left = Object.keys(g.players).filter((e) => here[e] && canPlay(g, e) && !g._buzz.some((b) => b.sid === e));
        if (left.length) g._noWrite = true; else draw(g);
      } else if (everyone(g)) g.r.pickAt = Date.now();
      else g._noWrite = true;
      return g;
    }) : null;
    if (out && out.g) { if (out.g._noWrite) await push(ctx, classId); else await loadBuzz(ctx.db, out.g); return view(out.g, me, false); }
    await loadBuzz(ctx.db, g);
  }
  return view(g, me, false);
}
export async function buzzAnswer(ctx, classId, n, i) {
  const me = student(ctx);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    const t = g.kind === 'buzz' && g.phase === 'buzz' && g.r.n === Number(n) ? turn(g) : null;
    if (!t || t.sid !== me || g.r.aloud || everyone(g) || !g.r.opts[Number(i)] || g.r.out.some((x) => x.i === Number(i))) { g._noWrite = true; return g; }
    if (Number(i) === g.r.right) closeRound(g, me); else missTurn(g, me, 'wrong', Number(i));
    return g;
  });
  return g ? view(g, me, false) : { none: true };
}
// Everyone answers: my secret pick (the first pick counts)
export async function buzzPick(ctx, classId, n, i) {
  const me = student(ctx); classId = String(classId); n = Number(n); i = Number(i);
  const { g } = await mutate(ctx, classId, (g) => { if (g) g._noWrite = true; return g; });
  if (!g || g.kind !== 'buzz') return { none: true };
  const t = g.phase === 'buzz' && g.r.n === n && everyone(g) ? turn(g) : null;
  if (!t || !g.players[me] || g.r.opts[i] === undefined || (t.deadline && Date.now() > t.deadline + 300)) return view(g, me, false);
  await ctx.db.prepare('INSERT OR IGNORE INTO live_picks (game_id, n, sid, i) VALUES (?, ?, ?, ?)').bind(g.gameId, n, me, i).run();
  const out = await mutate(ctx, classId, (g) => {   // everyone here has picked: show the answer
    if (!g) return undefined;
    const here = liveHere(g, Object.keys(g.players)), done = g._picks.map((x) => x.sid);
    if (g.phase === 'buzz' && g.r.n === n && !g.r.over && Object.keys(g.players).every((e) => !here[e] || done.includes(e))) closeAll(g); else g._noWrite = true;
    return g;
  });
  if (!out.g) return { none: true };
  if (out.g._noWrite) await push(ctx, classId);
  return view(out.g, me, false);
}
async function inClass(ctx, classId) {
  if (ctx.user && ctx.user.kind === 'teacher') { await needOwnClass(ctx, classId); return true; }
  if (!await ctx.db.prepare('SELECT 1 FROM members WHERE class_id = ? AND sid = ?').bind(String(classId), student(ctx)).first()) fail('Please join a class first.');
  return false;
}
// Fair buzz: the 5 seconds are over, hold the drawing (any screen may ask; the server checks its own clock)
export async function buzzDraw(ctx, classId, n) {
  const teacher = await inClass(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    if (g.kind === 'buzz' && g.phase === 'buzz' && g.r.n === Number(n) && !g.r.over && waitingDraw(g) && g.r.openAt && Date.now() >= g.r.openAt + DRAW_MS) draw(g); else g._noWrite = true;
    return g;
  });
  return g ? view(g, teacher ? '' : ctx.user.sid, teacher) : null;
}
// Time is up: any screen in the class may report it; the server checks its own clock
export async function buzzTimeout(ctx, classId, n) {
  const teacher = await inClass(ctx, classId);
  const { g } = await mutate(ctx, String(classId), (g) => {
    if (!g) return undefined;
    const t = g.kind === 'buzz' && g.phase === 'buzz' && g.r.n === Number(n) ? turn(g) : null;
    if (!t || !t.deadline || Date.now() < t.deadline) { g._noWrite = true; return g; }
    if (everyone(g)) closeAll(g); else missTurn(g, t.sid, 'time');
    return g;
  });
  return g ? view(g, teacher ? '' : ctx.user.sid, teacher) : null;
}
// One card picture, loaded once by each screen (pictures are too big to send with every update)
export async function buzzImage(ctx, classId, imageId) {
  const u = ctx.user, c = await ctx.db.prepare('SELECT tid FROM classes WHERE id = ?').bind(String(classId)).first();
  if (!u || !c) fail('Not available.');
  if (u.kind === 'teacher' ? u.tid !== c.tid : !await ctx.db.prepare('SELECT 1 FROM members WHERE class_id = ? AND sid = ?').bind(String(classId), u.sid).first()) fail('Not available.');
  const row = await ctx.db.prepare('SELECT data FROM images WHERE id = ? AND tid = ?').bind(String(imageId), c.tid).first();
  return row ? row.data : '';
}

/* ---------- game over: report for the class page + missed cards ---------- */
export async function saveBuzz(ctx, g) {
  try {
    const db = ctx.db, cls = await db.prepare('SELECT * FROM classes WHERE id = ?').bind(g.classId).first(); if (!cls) return;
    const tz = (await db.prepare('SELECT tz FROM teachers WHERE id = ?').bind(cls.tid).first() || {}).tz;
    const times = {}; ((await db.prepare('SELECT sid, COUNT(*) AS c FROM live_buzz WHERE game_id = ? GROUP BY sid').bind(g.gameId).all()).results || []).forEach((x) => { times[x.sid] = x.c; });
    const rows = [['Student', 'Period', 'Team', 'Right', 'Wrong', 'Points', 'Times buzzed']];
    Object.keys(g.players).sort((a, b) => (g.players[a].name < g.players[b].name ? -1 : 1)).forEach((e) => {
      const p = g.players[e], s = g.stats[e] || { r: 0, w: 0 }, t = g.teams.find((x) => x.id === p.team);
      rows.push([p.name, p.period || '', t ? t.name + ' (' + t.score + ')' : '', s.r, s.w, (g.pts || {})[e] || 0, times[e] || 0]);
    });
    const plain = (s) => String(s).replace(/<\/?(b|u|sup|sub|mark)( class="[ypg]")?>/g, '');
    if (g.goal) rows.push([], ['Class goal', g.goal, 'Class points', classPts(g)]);
    rows.push([], ['Question', 'Answer', 'Got it right', 'Missed it']);
    g.log.forEach((x) => rows.push([plain(x.q), plain(x.a), x.by || 'nobody', x.miss.join('; ')]));
    // a leading = + - @ would run as a formula in a spreadsheet, so put a ' in front
    const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"').join(',')).join('\r\n');
    await db.prepare('INSERT INTO snapshots (id, tid, class_id, set_id, title, csv, created) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(newId(), cls.tid, g.classId, g.setId, ((g.replay ? 'Quick Buzz replay ' : 'Quick Buzz ') + localNow(tz).replace('T', ' ') + ' ' + cls.name + (g.setId ? ' - ' + g.setTitle : '')).slice(0, 120), csv, nowISO()).run();
    if (g.setId) await saveMisses(db, g.setId, g.stats);
  } catch (e) { console.log('buzz save: ' + e); }
}
export { finish as finishBuzz };
