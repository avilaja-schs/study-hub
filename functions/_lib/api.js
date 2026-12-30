// STUDY HUB (public version) - server functions.
// The page calls these by name (POST /api/<name> with {args: [...]}).
// They return the same data shapes as the Google Apps Script version (Code.gs), so the
// student and teacher pages work the same. Ids of students are used where Code.gs used emails.
import {
  VERSION, MAX_CARDS, MAX_TEXT, MAX_IMAGE_CHARS, MAX_SETS, REVIEW_MAX, REVIEW_GAPS, DAILY_GOAL,
  UserError, fail, newId, secret, code, nowISO, clip, localNow, addDays, parse, folderList, periodsOf,
  assignState, byName, addMiss, keepCards, streakInfo, dueCount, shuffle
} from './util.js';

/* ================================================================
 * DATABASE HELPERS
 * ================================================================ */
const all = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results || [];
const one = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();
// Many statements at once (D1 runs a batch as one transaction)
async function batch(db, stmts) { for (let i = 0; i < stmts.length; i += 80) await db.batch(stmts.slice(i, i + 80)); }
// "id IN (?, ?, ...)" for a list (D1 allows up to 100 values per statement)
async function inList(db, sqlBefore, ids, sqlAfter = '', extra = []) {
  const out = [];
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    out.push(...await all(db, `${sqlBefore} (${part.map(() => '?').join(',')}) ${sqlAfter}`, ...part, ...extra));
  }
  return out;
}

/* ================================================================
 * WHO IS ASKING
 * ctx.user = { kind: 'teacher', tid, email, name, tz, settings } or { kind: 'student', sid, name } or null
 * ================================================================ */
function needTeacher(ctx) { if (!ctx.user || ctx.user.kind !== 'teacher') fail('Please sign in as a teacher.'); return ctx.user; }
function needStudent(ctx) { if (!ctx.user || ctx.user.kind !== 'student') fail('Please join a class first.'); return ctx.user; }
async function myClass(ctx, classId) {
  const t = needTeacher(ctx);
  const c = await one(ctx.db, 'SELECT * FROM classes WHERE id = ? AND tid = ?', String(classId), t.tid);
  if (!c) fail('Class not found.');
  return c;
}
async function mySet(ctx, setId) {
  const t = needTeacher(ctx);
  const s = await one(ctx.db, 'SELECT * FROM sets WHERE id = ? AND tid = ?', String(setId), t.tid);
  if (!s) fail('Set not found.');
  return s;
}
async function saveSettings(ctx, change) {
  const t = ctx.user; change(t.settings);
  await run(ctx.db, 'UPDATE teachers SET settings = ? WHERE id = ?', JSON.stringify(t.settings), t.tid);
}
async function teacherTz(db, tid) { const r = await one(db, 'SELECT tz FROM teachers WHERE id = ?', tid); return (r && r.tz) || 'America/Los_Angeles'; }

/* ================================================================
 * SIGN IN
 * ================================================================ */
// Teacher: Google sign-in button on the page -> Google gives a signed "credential" -> we check it with Google.
// role = 'teacher' or 'student' (students can also sign in with Google, so progress follows their account)
export async function login(ctx, credential, tz, role) {
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(credential || '')));
  const g = r.ok ? await r.json() : null;
  if (!g || g.aud !== ctx.env.GOOGLE_CLIENT_ID || String(g.email_verified) !== 'true' || !g.email) fail('Google sign-in did not work. Please try again.');
  const email = g.email.toLowerCase(), name = g.name || email.split('@')[0];
  return role === 'student' ? startStudentGoogle(ctx, email, name) : startTeacher(ctx, email, name, tz);
}
// Only for testing on my own computer (turned on with DEV_LOGIN=1 in .dev.vars, never online)
export async function devLogin(ctx, email, tz, role) {
  if (ctx.env.DEV_LOGIN !== '1') fail('Not available.');
  email = String(email).toLowerCase();
  return role === 'student' ? startStudentGoogle(ctx, email, email.split('@')[0]) : startTeacher(ctx, email, email.split('@')[0], tz);
}
// Student with Google: same student record on every device. If this browser already had a
// name-only student without an email, that record gets the email (keeps their classes and progress).
async function startStudentGoogle(ctx, email, name) {
  const db = ctx.db;
  const s = await one(db, 'SELECT id, token FROM students WHERE email = ?', email);
  if (s) return { token: s.token };
  if (ctx.user && ctx.user.kind === 'student') {
    const cur = await one(db, 'SELECT id, token, email FROM students WHERE id = ?', ctx.user.sid);
    if (cur && !cur.email) { await run(db, 'UPDATE students SET email = ? WHERE id = ?', email, cur.id); return { token: cur.token }; }
  }
  const id = newId(), token = 's' + secret(24);
  await run(db, 'INSERT INTO students (id, token, login, name, email, created, seen) VALUES (?, ?, ?, ?, ?, ?, ?)', id, token, code(8), clip(name, 60), email, nowISO(), nowISO());
  return { token };
}
async function startTeacher(ctx, email, name, tz) {
  let t = await one(ctx.db, 'SELECT * FROM teachers WHERE email = ?', email);
  if (t && t.banned) fail('This account is blocked.');
  tz = clip(tz, 60) || 'America/Los_Angeles';
  if (!t) {
    t = { id: newId(), email, name: clip(name, 80) };
    await run(ctx.db, 'INSERT INTO teachers (id, email, name, tz, settings, created) VALUES (?, ?, ?, ?, ?, ?)', t.id, email, t.name, tz,
      JSON.stringify({ folders: [], tags: ['Marine Bio', 'Bio', 'Other'], hiddenClasses: [] }), nowISO());
  } else await run(ctx.db, 'UPDATE teachers SET tz = ? WHERE id = ?', tz, t.id);
  const token = 't' + secret(24);
  await run(ctx.db, 'INSERT INTO sessions (token, tid, created) VALUES (?, ?, ?)', token, t.id, nowISO());
  return { token };
}
export async function logout(ctx) {
  if (ctx.token) await run(ctx.db, 'DELETE FROM sessions WHERE token = ?', ctx.token);
  return true;
}
// Slow down guessing (codes, logins): at most n tries per 10 minutes from one address
async function limit(ctx, what, n) {
  // counted per signed-in person when possible (a whole school can share one internet address)
  const who = ctx.user ? (ctx.user.sid || ctx.user.tid) : (ctx.ip || '?');
  const k = what + ':' + who, now = Date.now();
  const r = await one(ctx.db, 'SELECT n, until FROM hits WHERE k = ?', k);
  if (r && r.until > now && r.n >= n) fail('Too many tries. Please wait 10 minutes.');
  if (!r || r.until <= now) await run(ctx.db, 'INSERT OR REPLACE INTO hits (k, n, until) VALUES (?, 1, ?)', k, now + 600000);
  else await run(ctx.db, 'UPDATE hits SET n = n + 1 WHERE k = ?', k);
}

/* ================================================================
 * PAGE START
 * ================================================================ */
export async function boot(ctx) {
  const out = { version: VERSION, email: '', isTeacher: false, googleClientId: ctx.env.GOOGLE_CLIENT_ID || '', devLogin: ctx.env.DEV_LOGIN === '1', library: libraryOn(ctx) };
  if (!ctx.user) return out;
  if (ctx.user.kind === 'teacher') {
    out.email = ctx.user.email; out.isTeacher = true; out.teacherName = ctx.user.name;
    out.isAdmin = isAdmin(ctx);
    try { await runDueReports(ctx); } catch (e) {}
    out.teacher = await teacherData(ctx);
    out.student = { name: '', classes: [], streak: streakInfo({}, localNow(ctx.user.tz).slice(0, 10)) };
  } else {
    out.email = 'student'; out.studentId = ctx.user.sid;
    const s = await one(ctx.db, 'SELECT login, email, name FROM students WHERE id = ?', ctx.user.sid);
    out.studentEmail = s ? s.email || '' : ''; out.googleName = s ? s.name || '' : '';
    out.student = await studentData(ctx, ctx.user.sid);
  }
  return out;
}
// Public library on/off (wrangler.jsonc vars LIBRARY_ON = "1" to turn it on)
const libraryOn = (ctx) => ctx.env.LIBRARY_ON === '1';
const isAdmin = (ctx) => ctx.user && ctx.user.kind === 'teacher' && String(ctx.env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).includes(ctx.user.email);

const summary = (p) => !p ? { mastered: 0, matchBest: '', testBest: '', prepPassed: false }
  : { mastered: Number(p.mastered) || 0, matchBest: p.match_best || '', testBest: p.test_best || '', prepPassed: !!p.prep_passed };
const pausedNow = (c) => c.paused && Date.parse(c.paused) > Date.now() ? c.paused : '';

// What a student sees: their classes and the sets given to each.
// previewClassId (teacher): what a brand-new student of that class would see.
async function studentData(ctx, sid, previewClassId) {
  const db = ctx.db;
  let mine;
  if (previewClassId) mine = [{ class_id: previewClassId, name: 'Student preview', period: '' }];
  else mine = await all(db, 'SELECT * FROM members WHERE sid = ?', sid);
  const classIds = mine.map((r) => r.class_id);
  const classes = classIds.length ? (await inList(db, 'SELECT * FROM classes WHERE id IN', classIds)).filter((c) => !c.archived) : [];
  const assign = classes.length ? await inList(db, 'SELECT * FROM assign WHERE class_id IN', classes.map((c) => c.id), 'AND hidden = 0') : [];
  const setIds = [...new Set(assign.map((a) => a.set_id))];
  const sets = {};
  if (setIds.length) (await inList(db, 'SELECT id, title, description, folder, n FROM sets WHERE archived = 0 AND id IN', setIds)).forEach((s) => { sets[s.id] = s; });
  const prog = {};
  if (!previewClassId && setIds.length) {
    for (let i = 0; i < setIds.length; i += 90) {
      const part = setIds.slice(i, i + 90);
      (await all(db, `SELECT * FROM progress WHERE sid = ? AND set_id IN (${part.map(() => '?').join(',')})`, sid, ...part)).forEach((p) => { prog[p.set_id] = p; });
    }
  }
  const tzs = {};
  for (const c of classes) if (!tzs[c.tid]) tzs[c.tid] = await teacherTz(db, c.tid);
  const anyTz = classes.length ? tzs[classes[0].tid] : 'America/Los_Angeles';
  const today = localNow(anyTz).slice(0, 10);
  let streak = streakInfo({}, today);
  if (!previewClassId) { const r = await one(db, 'SELECT * FROM streaks WHERE sid = ?', sid); if (r) streak = streakInfo(parse(r.days), today, r.best); }
  return {
    name: mine.length ? mine[mine.length - 1].name : '',
    streak,
    classes: classes.map((c) => {
      const until = pausedNow(c), now = localNow(tzs[c.tid]);
      const me = mine.find((r) => r.class_id === c.id) || {};
      return {
        classId: c.id, name: c.name, pausedUntil: until, period: me.period || '', periods: periodsOf(c.periods),
        sets: until ? [] : assign.filter((a) => a.class_id === c.id && sets[a.set_id] && assignState(a, now) !== 'closed').map((a) => {
          const s = sets[a.set_id], p = prog[a.set_id], sum = summary(p), pd = p ? parse(p.data) : {};
          return {
            setId: s.id, title: s.title, description: s.description, folder: s.folder || '', count: s.n || 0,
            due: assignState(a, now) === 'open' ? dueCount(pd, s.n || 0, today) : 0,
            state: assignState(a, now), opens: a.opens, closes: a.closes,
            missed: Object.keys(pd.miss || {}).length,
            mastered: sum.mastered, matchBest: sum.matchBest, testBest: sum.testBest, prepPassed: sum.prepPassed
          };
        })
      };
    })
  };
}

export async function previewClass(ctx, classId) {
  await myClass(ctx, classId);
  return studentData(ctx, '', classId);
}

// What the teacher sees on the dashboard.
async function teacherData(ctx) {
  const t = ctx.user, db = ctx.db;
  const classes = await all(db, 'SELECT c.*, (SELECT COUNT(*) FROM members m WHERE m.class_id = c.id) AS students FROM classes c WHERE c.tid = ? ORDER BY c.created', t.tid);
  const sets = await all(db, 'SELECT id, title, description, term_lang, def_lang, folder, tags, public, archived, blocked, n, quiz, updated, created FROM sets WHERE tid = ? ORDER BY updated', t.tid);
  const assign = await all(db, 'SELECT a.* FROM assign a JOIN classes c ON c.id = a.class_id WHERE c.tid = ?', t.tid);
  const pauses = {};
  classes.forEach((c) => { if (pausedNow(c)) pauses[c.id] = c.paused; });
  let folders = folderList(t.settings.folders || []);
  sets.forEach((s) => { if (!s.archived) folders = folders.concat(folderList(s.folder)); });
  return {
    now: localNow(t.tz), autoReports: true, pauses, folders: folderList(folders).sort((a, b) => a.localeCompare(b)),
    hiddenClasses: t.settings.hiddenClasses || [], tags: t.settings.tags || [], lastBackup: t.settings.lastBackup || '',
    classes: classes.map((c) => ({ classId: c.id, name: c.name, code: c.code, archived: !!c.archived, periods: c.periods || '', students: c.students, google: !!c.google, domain: c.domain || '' })),
    sets: sets.map((s) => ({ setId: s.id, title: s.title, description: s.description, termLang: s.term_lang || 'en', defLang: s.def_lang || 'en', folder: s.folder || '',
      updated: s.updated, created: s.created || s.updated, archived: !!s.archived, count: s.n || 0, quiz: s.quiz || 0, tags: s.tags || '', public: !!s.public, blocked: !!s.blocked })),
    assign: assign.map((a) => ({ classId: a.class_id, setId: a.set_id, opens: a.opens, closes: a.closes, report: a.report, reported: a.reported, hidden: !!a.hidden }))
  };
}

/* ================================================================
 * STUDYING A SET
 * ================================================================ */
// Open sets a student may study in their classes (not archived/paused/hidden, between dates)
async function canStudentSee(ctx, sid, setId) {
  const rows = await all(ctx.db, `SELECT a.*, c.tid, c.paused, c.archived FROM assign a JOIN classes c ON c.id = a.class_id
    JOIN members m ON m.class_id = a.class_id AND m.sid = ? WHERE a.set_id = ? AND a.hidden = 0`, sid, setId);
  for (const a of rows) {
    if (a.archived || pausedNow(a)) continue;
    if (assignState(a, localNow(await teacherTz(ctx.db, a.tid))) === 'open') return a;
  }
  return null;
}
async function cardsOf(db, setId) {
  return all(db, 'SELECT * FROM cards WHERE set_id = ? ORDER BY ord', setId);
}
async function imagesFor(db, ids) {
  const out = {}; ids = [...new Set(ids.filter(Boolean))];
  if (ids.length) (await inList(db, 'SELECT id, data FROM images WHERE id IN', ids)).forEach((r) => { out[r.id] = r.data; });
  return out;
}
const cardOut = (c) => ({ cardId: c.id, term: c.term, definition: c.definition, imageId: c.image_id || '', quiz: !!c.quiz, es: c.es || '', vi: c.vi || '' });

export async function getSet(ctx, setId) {
  const db = ctx.db; setId = String(setId);
  const set = await one(db, 'SELECT * FROM sets WHERE id = ?', setId);
  if (!set) fail('This study set is not available.');
  const isOwner = ctx.user && ctx.user.kind === 'teacher' && ctx.user.tid === set.tid;
  let access = null;
  if (!isOwner) {
    if (ctx.user && ctx.user.kind === 'student' && !set.archived) access = await canStudentSee(ctx, ctx.user.sid, setId);
    if (!access && !(libraryOn(ctx) && set.public && !set.blocked && !set.archived)) fail('This study set is not available.');
  }
  const cards = (await cardsOf(db, setId)).map(cardOut);
  const images = await imagesFor(db, cards.map((c) => c.imageId));
  let progress = {}, name = '', className = '', period = '';
  if (access) {
    const p = await one(db, 'SELECT data FROM progress WHERE sid = ? AND set_id = ?', ctx.user.sid, setId);
    progress = p ? parse(p.data) : {};
    const m = await one(db, 'SELECT m.name, m.period, c.name AS cname FROM members m JOIN classes c ON c.id = m.class_id WHERE m.sid = ? AND m.class_id = ?', ctx.user.sid, access.class_id);
    if (m) { name = m.name; className = m.cname; period = m.period || ''; }
  }
  return {
    set: { setId: set.id, title: set.title, description: set.description, termLang: set.term_lang || 'en', defLang: set.def_lang || 'en', folder: set.folder || '' },
    cards, images, progress, name, className, period,
    publicView: !isOwner && !access   // studying a public set: nothing is saved
  };
}

// Save one student's progress on one set. Best scores are never lowered.
export async function saveProgress(ctx, setId, data) {
  if (!ctx.user || ctx.user.kind !== 'student') return data || {};   // teachers / public: nothing saved
  const sid = ctx.user.sid, db = ctx.db; setId = String(setId);
  if (!await canStudentSee(ctx, sid, setId)) fail('This study set is not available.');
  data = data || {};
  const cardIds = (await all(db, 'SELECT id FROM cards WHERE set_id = ?', setId)).map((c) => c.id);
  const row = await one(db, 'SELECT * FROM progress WHERE sid = ? AND set_id = ?', sid, setId);
  const old = row ? parse(row.data) : {};
  const learn = {}, src = data.learn || old.learn || {};
  cardIds.forEach((id) => { const v = Number(src[id]); if (v > 0) learn[id] = Math.min(2, v); });
  const starred = (data.starred || old.starred || []).filter((id) => cardIds.includes(id));
  const mb = [Number(old.matchBest), Number(data.matchBest)].filter((x) => x > 0);
  const tb = [Number(old.testBest), Number(data.testBest)].filter((x) => x >= 0 && !isNaN(x));
  const merged = {
    learn, starred,
    matchBest: mb.length ? Math.min(...mb) : '',
    testBest: tb.length ? Math.max(...tb) : '',
    prepPassed: !!(old.prepPassed || data.prepPassed),
    prepDate: old.prepDate || (data.prepPassed ? nowISO() : ''),
    miss: addMiss(old.miss, data.missDelta, cardIds),
    sr: keepCards(old.sr, cardIds)
  };
  const done = Math.max(0, Math.min(500, Math.round(Number(data.doneDelta) || 0)));
  if (done) await addPractice(ctx, sid, done);
  const mastered = cardIds.filter((id) => learn[id] === 2).length;
  await run(db, `INSERT INTO progress (sid, set_id, data, mastered, total, match_best, test_best, prep_passed, updated) VALUES (?,?,?,?,?,?,?,?,?)
    ON CONFLICT (sid, set_id) DO UPDATE SET data = excluded.data, mastered = excluded.mastered, total = excluded.total, match_best = excluded.match_best,
    test_best = excluded.test_best, prep_passed = excluded.prep_passed, updated = excluded.updated`,
    sid, setId, JSON.stringify(merged), mastered, cardIds.length, String(merged.matchBest), String(merged.testBest), merged.prepPassed ? 1 : 0, nowISO());
  return merged;
}

/* ---------- Review today + streaks ---------- */
async function studentToday(ctx, sid) {
  const r = await one(ctx.db, 'SELECT c.tid FROM members m JOIN classes c ON c.id = m.class_id WHERE m.sid = ? LIMIT 1', sid);
  return localNow(r ? await teacherTz(ctx.db, r.tid) : 'America/Los_Angeles').slice(0, 10);
}
async function addPractice(ctx, sid, n) {
  const today = await studentToday(ctx, sid);
  const row = await one(ctx.db, 'SELECT * FROM streaks WHERE sid = ?', sid), days = row ? parse(row.days) : {};
  days[today] = (days[today] || 0) + n;
  const keep = {}; Object.keys(days).sort().slice(-60).forEach((k) => { keep[k] = days[k]; });
  const info = streakInfo(keep, today, row ? row.best : 0);
  await run(ctx.db, 'INSERT INTO streaks (sid, days, best) VALUES (?, ?, ?) ON CONFLICT (sid) DO UPDATE SET days = excluded.days, best = excluded.best', sid, JSON.stringify(keep), info.best);
  return info;
}
async function openSetsIn(ctx, sid, classId) {
  const c = await one(ctx.db, 'SELECT c.* FROM classes c JOIN members m ON m.class_id = c.id AND m.sid = ? WHERE c.id = ?', sid, classId);
  if (!c) fail('You are not in this class.');
  if (c.archived || pausedNow(c)) return [];
  const now = localNow(await teacherTz(ctx.db, c.tid));
  const rows = await all(ctx.db, 'SELECT s.*, a.opens, a.closes FROM assign a JOIN sets s ON s.id = a.set_id WHERE a.class_id = ? AND a.hidden = 0 AND s.archived = 0', classId);
  return rows.filter((a) => assignState(a, now) === 'open');
}
export async function getReview(ctx, classId) {
  const st = needStudent(ctx), db = ctx.db, today = await studentToday(ctx, st.sid);
  const sets = await openSetsIn(ctx, st.sid, String(classId)), byId = {};
  sets.forEach((s) => { byId[s.id] = s; });
  const prog = {};
  for (const s of sets) { const p = await one(db, 'SELECT data FROM progress WHERE sid = ? AND set_id = ?', st.sid, s.id); if (p) prog[s.id] = parse(p.data); }
  const cardsBySet = {};
  for (const s of sets) { const cs = await cardsOf(db, s.id); if (cs.length) cardsBySet[s.id] = cs; }
  const pool = [];
  Object.keys(cardsBySet).forEach((sid) => {
    const pd = prog[sid] || {}, sr = pd.sr || {}, miss = pd.miss || {};
    cardsBySet[sid].forEach((c) => {
      const r = sr[c.id];
      if (r && r.due > today) return;
      pool.push({ c, pri: r ? 0 : miss[c.id] ? 1 : 2, key: r ? r.due : '', rnd: Math.random() });
    });
  });
  pool.sort((a, b) => a.pri - b.pri || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) || a.rnd - b.rnd);
  const cards = pool.slice(0, REVIEW_MAX).map((x) => {
    const c = x.c; let same = cardsBySet[c.set_id].filter((o) => o.id !== c.id && o.definition !== c.definition);
    if (same.length < 3) Object.keys(cardsBySet).forEach((sid) => { if (sid !== c.set_id) same = same.concat(cardsBySet[sid].filter((o) => o.definition !== c.definition).slice(0, 6)); });
    const wrong = [];
    while (same.length && wrong.length < 3) { const k = Math.floor(Math.random() * same.length); if (!wrong.includes(same[k].definition)) wrong.push(same[k].definition); same.splice(k, 1); }
    const s = byId[c.set_id];
    return { setId: c.set_id, setTitle: s.title, cardId: c.id, term: c.term, definition: c.definition, imageId: c.image_id || '', es: c.es || '', vi: c.vi || '',
      termLang: s.term_lang || 'en', defLang: s.def_lang || 'en', wrong, isNew: x.pri === 2 };
  });
  const row = await one(db, 'SELECT * FROM streaks WHERE sid = ?', st.sid);
  return { cards, images: await imagesFor(db, cards.map((c) => c.imageId)), streak: streakInfo(row ? parse(row.days) : {}, today, row ? row.best : 0) };
}
export async function saveReview(ctx, classId, results) {
  const st = needStudent(ctx), db = ctx.db, today = await studentToday(ctx, st.sid);
  results = (results || []).slice(0, 60);
  const ok = {}; (await openSetsIn(ctx, st.sid, String(classId))).forEach((s) => { ok[s.id] = 1; });
  const bySet = {};
  results.forEach((r) => { if (ok[r.setId]) (bySet[r.setId] = bySet[r.setId] || []).push(r); });
  let counted = 0;
  for (const sid of Object.keys(bySet)) {
    const ids = (await all(db, 'SELECT id FROM cards WHERE set_id = ?', sid)).map((c) => c.id);
    const row = await one(db, 'SELECT * FROM progress WHERE sid = ? AND set_id = ?', st.sid, sid);
    const pd = row ? parse(row.data) : {}, sr = pd.sr || {}, delta = {};
    bySet[sid].forEach((r) => {
      if (!ids.includes(r.cardId)) return;
      let box = sr[r.cardId] ? Number(sr[r.cardId].box) || 1 : 0;
      box = r.ok ? Math.min(REVIEW_GAPS.length, box + 1) : 1;
      sr[r.cardId] = { box, due: addDays(today, r.ok ? REVIEW_GAPS[box - 1] : 1) };
      delta[r.cardId] = (delta[r.cardId] || 0) + (r.ok ? -1 : 1);
      counted++;
    });
    pd.sr = keepCards(sr, ids); pd.miss = addMiss(pd.miss, delta, ids);
    const learn = pd.learn || {}, mastered = ids.filter((id) => Number(learn[id]) === 2).length;
    await run(db, `INSERT INTO progress (sid, set_id, data, mastered, total, match_best, test_best, prep_passed, updated) VALUES (?,?,?,?,?,?,?,?,?)
      ON CONFLICT (sid, set_id) DO UPDATE SET data = excluded.data, mastered = excluded.mastered, total = excluded.total, updated = excluded.updated`,
      st.sid, sid, JSON.stringify(pd), mastered, ids.length, row ? row.match_best : '', row ? row.test_best : '', row ? row.prep_passed : 0, nowISO());
  }
  return { streak: counted ? await addPractice(ctx, st.sid, counted) : streakInfo({}, today) };
}

/* ================================================================
 * STUDENTS: JOINING A CLASS (no account: name + class code)
 * ================================================================ */
export async function joinClass(ctx, codeIn, name, period) {
  await limit(ctx, 'join', 30);
  const db = ctx.db;
  codeIn = clip(codeIn, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
  name = clip(name, 60);
  if (!name) return { ok: false, error: 'NO_NAME' };
  const cls = codeIn && await one(db, 'SELECT * FROM classes WHERE code = ? AND archived = 0', codeIn);
  if (!cls) return { ok: false, error: 'BAD_CODE' };
  const periods = periodsOf(cls.periods);
  period = clip(period, 10);
  if (periods.length && !periods.includes(period)) return { ok: false, error: 'NEED_PERIOD', periods, className: cls.name };
  // Every student signs in with Google first (no made-up accounts). A class can also allow only one school's emails.
  const me = ctx.user && ctx.user.kind === 'student' ? await one(db, 'SELECT email FROM students WHERE id = ?', ctx.user.sid) : null;
  if (!me || !me.email) return { ok: false, error: 'NEED_GOOGLE', className: cls.name, domain: cls.domain || '' };
  if (cls.domain && !me.email.endsWith('@' + cls.domain)) return { ok: false, error: 'BAD_DOMAIN', className: cls.name, domain: cls.domain };
  const sid = ctx.user.sid, token = '', login = '';
  await run(db, `INSERT INTO members (class_id, sid, name, period, joined) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (class_id, sid) DO UPDATE SET name = excluded.name, period = excluded.period`, cls.id, sid, name, period, nowISO());
  return { ok: true, className: cls.name, token, login, student: await studentData(ctx, sid) };
}
// A student changes their own period; the teacher can change anyone's (pass the student id).
export async function setPeriod(ctx, classId, period, who) {
  const db = ctx.db; classId = String(classId);
  let sid;
  if (who) { await myClass(ctx, classId); sid = String(who); }
  else sid = needStudent(ctx).sid;
  const cls = await one(db, 'SELECT * FROM classes WHERE id = ?', classId);
  if (!cls) fail('Class not found.');
  period = clip(period, 10);
  const periods = periodsOf(cls.periods);
  if (periods.length && !periods.includes(period)) fail('Please pick one of the periods.');
  const r = await run(db, 'UPDATE members SET period = ? WHERE class_id = ? AND sid = ?', period, classId, sid);
  if (!r.meta.changes) fail('Not in this class.');
  return who ? classReport(ctx, classId) : studentData(ctx, sid);
}

/* ================================================================
 * TEACHER: CLASSES
 * ================================================================ */
async function newClassCodeValue(db) {
  for (let i = 0; i < 20; i++) { const c = code(6); if (!await one(db, 'SELECT id FROM classes WHERE code = ?', c)) return c; }
  return code(8);
}
export async function saveClass(ctx, c) {
  const t = needTeacher(ctx), name = clip(c && c.name, 80);
  if (!name) fail('Please type a class name.');
  const periods = c.periods == null ? null : periodsOf(c.periods).join(', ');
  if (c.classId) {
    await myClass(ctx, c.classId);
    if (c.domain != null) {   // only students with this school email ending may join ('' = any Google account)
      const domain = clip(c.domain, 80).toLowerCase().replace(/^@/, '');
      if (domain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) fail('Please type a school email ending like esuhsd.org');
      await run(ctx.db, 'UPDATE classes SET domain = ? WHERE id = ?', domain, c.classId);
    }
    if (periods !== null) await run(ctx.db, 'UPDATE classes SET name = ?, periods = ? WHERE id = ?', name, periods, c.classId);
    else await run(ctx.db, 'UPDATE classes SET name = ? WHERE id = ?', name, c.classId);
  } else {
    const n = await one(ctx.db, 'SELECT COUNT(*) AS n FROM classes WHERE tid = ?', t.tid);
    if (n.n >= 100) fail('You can have at most 100 classes.');
    await run(ctx.db, 'INSERT INTO classes (id, tid, name, code, periods, created) VALUES (?, ?, ?, ?, ?, ?)', newId(), t.tid, name, await newClassCodeValue(ctx.db),
      periods !== null ? periods : '1, 2, 3, 4, 5, 6, 7', nowISO());
  }
  return teacherData(ctx);
}
export async function setClassHidden(ctx, classId, hidden) {
  needTeacher(ctx);
  await saveSettings(ctx, (s) => { s.hiddenClasses = (s.hiddenClasses || []).filter((x) => x !== classId); if (hidden) s.hiddenClasses.push(String(classId)); });
  return teacherData(ctx);
}
export async function setClassArchived(ctx, classId, archived) {
  await myClass(ctx, classId);
  await run(ctx.db, 'UPDATE classes SET archived = ? WHERE id = ?', archived ? 1 : 0, classId);
  return teacherData(ctx);
}
// Removes the class, its student list and which sets it has. NEVER removes sets, cards, pictures or progress.
export async function deleteClass(ctx, classId) {
  await myClass(ctx, classId);
  await batch(ctx.db, [
    ctx.db.prepare('DELETE FROM classes WHERE id = ?').bind(classId),
    ctx.db.prepare('DELETE FROM members WHERE class_id = ?').bind(classId),
    ctx.db.prepare('DELETE FROM assign WHERE class_id = ?').bind(classId),
    ctx.db.prepare('DELETE FROM live WHERE class_id = ?').bind(classId)
  ]);
  await saveSettings(ctx, (s) => { s.hiddenClasses = (s.hiddenClasses || []).filter((x) => x !== classId); });
  return teacherData(ctx);
}
export async function newClassCode(ctx, classId) {
  await myClass(ctx, classId);
  await run(ctx.db, 'UPDATE classes SET code = ? WHERE id = ?', await newClassCodeValue(ctx.db), classId);
  return teacherData(ctx);
}
export async function removeMember(ctx, classId, sid) {
  await myClass(ctx, classId);
  await run(ctx.db, 'DELETE FROM members WHERE class_id = ? AND sid = ?', classId, String(sid));
  return classReport(ctx, classId);
}
export async function setAssigned(ctx, classId, setId, on) {
  await myClass(ctx, classId); await mySet(ctx, setId);
  if (on) await run(ctx.db, 'INSERT OR IGNORE INTO assign (class_id, set_id, assigned) VALUES (?, ?, ?)', classId, setId, nowISO());
  else await run(ctx.db, 'DELETE FROM assign WHERE class_id = ? AND set_id = ?', classId, setId);
  return teacherData(ctx);
}
export async function setAssignHidden(ctx, classId, setId, hidden) {
  await myClass(ctx, classId);
  const r = await run(ctx.db, 'UPDATE assign SET hidden = ? WHERE class_id = ? AND set_id = ?', hidden ? 1 : 0, classId, String(setId));
  if (!r.meta.changes) fail('Give the set to this class first.');
  return teacherData(ctx);
}
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
export async function setAssignDates(ctx, classId, setId, d) {
  await myClass(ctx, classId);
  d = d || {};
  const opens = String(d.opens || ''), closes = String(d.closes || ''), report = String(d.report || '');
  if (opens && !DATE_TIME.test(opens)) fail('Please pick a full open date and time.');
  if (closes && !DATE_TIME.test(closes)) fail('Please pick a full close date and time.');
  if (report && !DATE_ONLY.test(report)) fail('Please pick a report day.');
  if (opens && closes && closes <= opens) fail('Please make the close date later than the open date.');
  const a = await one(ctx.db, 'SELECT * FROM assign WHERE class_id = ? AND set_id = ?', classId, String(setId));
  if (!a) fail('Assign the set to this class first.');
  await run(ctx.db, 'UPDATE assign SET opens = ?, closes = ?, report = ?, reported = ? WHERE class_id = ? AND set_id = ?',
    opens, closes, report, a.report !== report ? '' : a.reported, classId, String(setId));
  return teacherData(ctx);
}
// Close classes for students for some hours: targets = classId, list of classIds, or 'ALL'
export async function setPause(ctx, targets, hours) {
  const t = needTeacher(ctx);
  hours = Number(hours);
  if (!(hours > 0 && hours <= 240)) fail('Please pick between 1 and 240 hours.');
  targets = [].concat(targets || []).map(String);
  if (!targets.length) fail('Please tick at least one class.');
  const until = new Date(Date.now() + hours * 3600000).toISOString();
  if (targets.includes('ALL')) await run(ctx.db, 'UPDATE classes SET paused = ? WHERE tid = ?', until, t.tid);
  else for (const id of targets) { await myClass(ctx, id); await run(ctx.db, 'UPDATE classes SET paused = ? WHERE id = ?', until, id); }
  return teacherData(ctx);
}
export async function endPause(ctx, target) {
  const t = needTeacher(ctx);
  if (target === 'ALL') await run(ctx.db, "UPDATE classes SET paused = '' WHERE tid = ?", t.tid);
  else await run(ctx.db, "UPDATE classes SET paused = '' WHERE id = ? AND tid = ?", String(target), t.tid);
  return teacherData(ctx);
}
export async function setAutoReports(ctx) { needTeacher(ctx); return teacherData(ctx); }   // always on here

// Progress table for one class: every student x every assigned set, plus the hardest cards.
export async function classReport(ctx, classId) {
  const cls = await myClass(ctx, classId), db = ctx.db;
  const sets = await all(db, 'SELECT s.id, s.title, s.n FROM assign a JOIN sets s ON s.id = a.set_id WHERE a.class_id = ? AND s.archived = 0', classId);
  const students = (await all(db, 'SELECT m.*, s.email AS gmail FROM members m JOIN students s ON s.id = m.sid WHERE m.class_id = ?', classId)).sort(byName);
  const prog = {};
  if (sets.length && students.length) {
    (await all(db, `SELECT p.* FROM progress p JOIN members m ON m.sid = p.sid AND m.class_id = ? JOIN assign a ON a.set_id = p.set_id AND a.class_id = ?`, classId, classId))
      .forEach((p) => { prog[p.sid + '|' + p.set_id] = p; });
  }
  const period = {}; students.forEach((st) => { period[st.sid] = st.period || ''; });
  const hard = {};
  for (const s of sets) {
    const tally = {};
    students.forEach((st) => {
      const p = prog[st.sid + '|' + s.id]; if (!p) return;
      const miss = parse(p.data).miss || {};
      Object.keys(miss).forEach((id) => {
        const x = tally[id] || (tally[id] = { total: 0, students: 0, byPeriod: {} });
        x.total += Number(miss[id]) || 0; x.students++;
        x.byPeriod[period[st.sid]] = (x.byPeriod[period[st.sid]] || 0) + (Number(miss[id]) || 0);
      });
    });
    const ids = Object.keys(tally).sort((a, b) => tally[b].total - tally[a].total).slice(0, 25);
    const cards = {}; if (ids.length) (await inList(db, 'SELECT id, term, definition FROM cards WHERE id IN', ids)).forEach((c) => { cards[c.id] = c; });
    hard[s.id] = ids.filter((id) => cards[id]).map((id) => ({ cardId: id, term: cards[id].term, definition: cards[id].definition, total: tally[id].total, students: tally[id].students, byPeriod: tally[id].byPeriod }));
  }
  const snaps = await all(db, 'SELECT id, title, created FROM snapshots WHERE class_id = ? ORDER BY created DESC LIMIT 50', classId);
  return {
    classId, name: cls.name, code: cls.code, periods: periodsOf(cls.periods), google: !!cls.google, domain: cls.domain || '', hard, snapshots: snaps,
    sets: sets.map((s) => ({ setId: s.id, title: s.title, count: s.n || 0 })),
    students: students.map((st) => {
      const cells = {};
      sets.forEach((s) => { const p = prog[st.sid + '|' + s.id]; if (p) cells[s.id] = summary(p); });
      return { email: st.sid, gmail: st.gmail || '', name: st.name, period: st.period || '', joined: st.joined, cells };
    })
  };
}

/* ---------- report snapshots (saved as a table you can download) ---------- */
async function snapshot(ctx, a, tid) {
  const db = ctx.db;
  const cls = await one(db, 'SELECT * FROM classes WHERE id = ?', a.class_id), set = await one(db, 'SELECT * FROM sets WHERE id = ?', a.set_id);
  if (!cls || !set) return '';
  const tz = await teacherTz(db, tid), total = set.n || 0;
  const rows = [['Student', 'Email', 'Period', 'Learn mastered', 'Cards', 'Mastered %', 'Best test %', 'Best match (s)', 'TEST PREP passed', 'Last studied']];
  const prog = {}; (await all(db, 'SELECT * FROM progress WHERE set_id = ?', a.set_id)).forEach((p) => { prog[p.sid] = p; });
  (await all(db, 'SELECT m.*, s.email FROM members m JOIN students s ON s.id = m.sid WHERE m.class_id = ?', a.class_id)).sort(byName).forEach((m) => {
    const p = prog[m.sid] || {}, mas = Number(p.mastered) || 0;
    rows.push([m.name, m.email || '', m.period || '', String(mas), String(total), String(total ? Math.round(100 * mas / total) : 0), p.test_best || '', p.match_best || '', p.prep_passed ? 'yes' : '', p.updated || '']);
  });
  const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const title = ('Report ' + (a.report || localNow(tz).slice(0, 10)) + ' ' + cls.name + ' - ' + set.title).slice(0, 120);
  await run(db, 'INSERT INTO snapshots (id, tid, class_id, set_id, title, csv, created) VALUES (?, ?, ?, ?, ?, ?, ?)', newId(), tid, a.class_id, a.set_id, title, csv, nowISO());
  return title;
}
async function runDueReports(ctx) {
  const t = ctx.user, now = localNow(t.tz);
  const due = (await all(ctx.db, "SELECT a.* FROM assign a JOIN classes c ON c.id = a.class_id WHERE c.tid = ? AND a.report != '' AND a.reported = ''", t.tid))
    .filter((a) => now >= a.report + 'T23:00');
  for (const a of due) { await snapshot(ctx, a, t.tid); await run(ctx.db, 'UPDATE assign SET reported = ? WHERE class_id = ? AND set_id = ?', nowISO(), a.class_id, a.set_id); }
  return due.length;
}
export async function snapshotNow(ctx, classId, setId) {
  const t = needTeacher(ctx); await myClass(ctx, classId);
  const a = await one(ctx.db, 'SELECT * FROM assign WHERE class_id = ? AND set_id = ?', classId, String(setId));
  if (!a) fail('Assign the set to this class first.');
  return snapshot(ctx, { ...a, report: localNow(t.tz).slice(0, 10) }, t.tid);
}
export async function getSnapshot(ctx, id) {
  const t = needTeacher(ctx);
  const r = await one(ctx.db, 'SELECT title, csv FROM snapshots WHERE id = ? AND tid = ?', String(id), t.tid);
  if (!r) fail('Report not found.');
  return r;
}

/* ================================================================
 * TEACHER: FOLDERS AND TAGS
 * ================================================================ */
export async function addFolder(ctx, name) {
  needTeacher(ctx); name = String(name || '').replace(/,/g, ' ').trim().slice(0, 60);
  if (!name) fail('Please type a folder name.');
  await saveSettings(ctx, (s) => { s.folders = folderList((s.folders || []).concat([name])); });
  return teacherData(ctx);
}
export async function addTag(ctx, name) {
  needTeacher(ctx); name = String(name || '').replace(/,/g, ' ').trim().slice(0, 40);
  if (!name) fail('Please type a tag name.');
  await saveSettings(ctx, (s) => { s.tags = folderList((s.tags || []).concat([name])); });
  return teacherData(ctx);
}
export async function moveSetFolder(ctx, setId, from, to) {
  const row = await mySet(ctx, setId);
  to = to === '~none' ? '' : String(to || '').replace(/,/g, ' ').trim().slice(0, 60);
  let list = folderList(row.folder).filter((f) => f !== from);
  if (!to && from === '~none') list = folderList(row.folder);
  if (to && !list.includes(to)) list.push(to);
  await run(ctx.db, 'UPDATE sets SET folder = ? WHERE id = ?', list.join(', '), setId);
  if (to) await saveSettings(ctx, (s) => { s.folders = folderList((s.folders || []).concat([to])); });
  return teacherData(ctx);
}
export async function renameFolder(ctx, oldName, newName) {
  const t = needTeacher(ctx);
  newName = String(newName || '').replace(/,/g, ' ').trim().slice(0, 60);
  const swap = (list) => folderList(list.map((f) => f === oldName ? newName : f));
  const rows = await all(ctx.db, 'SELECT id, folder FROM sets WHERE tid = ?', t.tid);
  const stmts = rows.filter((r) => folderList(r.folder).includes(oldName)).map((r) => ctx.db.prepare('UPDATE sets SET folder = ? WHERE id = ?').bind(swap(folderList(r.folder)).join(', '), r.id));
  await batch(ctx.db, stmts);
  await saveSettings(ctx, (s) => { s.folders = swap(s.folders || []); });
  return teacherData(ctx);
}

/* ================================================================
 * TEACHER: STUDY SETS
 * ================================================================ */
async function cleanCards(ctx, setId, list) {
  const t = ctx.user;
  const oldIds = new Set((await all(ctx.db, 'SELECT id FROM cards WHERE set_id = ?', setId)).map((c) => c.id));
  const imgIds = [...new Set(list.map((c) => clip(c.imageId, 40)).filter(Boolean))];
  const mine = new Set();
  for (let i = 0; i < imgIds.length; i += 90) {
    const part = imgIds.slice(i, i + 90);
    (await all(ctx.db, `SELECT id FROM images WHERE tid = ? AND id IN (${part.map(() => '?').join(',')})`, t.tid, ...part)).forEach((r) => mine.add(r.id));
  }
  return list.map((c) => ({
    id: c.cardId && oldIds.has(c.cardId) ? c.cardId : newId(),
    term: clip(c.term, MAX_TEXT), definition: clip(c.definition, MAX_TEXT),
    image_id: mine.has(clip(c.imageId, 40)) ? clip(c.imageId, 40) : '', quiz: c.quiz ? 1 : 0, es: clip(c.es, MAX_TEXT), vi: clip(c.vi, MAX_TEXT)
  })).filter((c) => c.term || c.definition || c.image_id);
}
function cardStmts(db, setId, cards) {
  return [db.prepare('DELETE FROM cards WHERE set_id = ?').bind(setId)].concat(cards.map((c, i) =>
    db.prepare('INSERT INTO cards (id, set_id, ord, term, definition, image_id, quiz, es, vi) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(c.id, setId, i + 1, c.term, c.definition, c.image_id, c.quiz, c.es, c.vi)));
}
export async function saveSet(ctx, s) {
  const t = needTeacher(ctx), db = ctx.db;
  const title = clip(s && s.title, 120);
  if (!title) fail('Please type a title for the set.');
  let setId = s.setId ? String(s.setId) : '';
  let row = null;
  if (setId) row = await mySet(ctx, setId);
  else {
    const n = await one(db, 'SELECT COUNT(*) AS n FROM sets WHERE tid = ?', t.tid);
    if (n.n >= MAX_SETS) fail('You have reached the limit of ' + MAX_SETS + ' sets.');
    setId = newId();
  }
  const cards = await cleanCards(ctx, setId, s.cards || []);
  if (!cards.length) fail('Add at least one card.');
  if (cards.length > MAX_CARDS) fail('A set can have at most ' + MAX_CARDS + ' cards.');
  const bad = cards.map((c, i) => (!c.term || !c.definition) ? i + 1 : 0).filter(Number);
  if (bad.length) fail('Card ' + bad.join(', ') + ' needs both a term and a definition.');
  const folder = folderList(s.folders || s.folder).join(', ');
  const tags = Array.isArray(s.tags) ? folderList(s.tags).join(', ') : (row ? row.tags : '');
  const pub = s.public == null ? (row ? row.public : 0) : (s.public ? 1 : 0);
  const quizN = cards.filter((c) => c.quiz).length;
  const lang = (x) => /^(en|es|vi)$/.test(x) ? x : 'en';
  const stmts = [row
    ? db.prepare('UPDATE sets SET title=?, description=?, term_lang=?, def_lang=?, folder=?, tags=?, public=?, n=?, quiz=?, updated=? WHERE id=?')
      .bind(title, clip(s.description, 500), lang(s.termLang), lang(s.defLang), folder, tags, pub, cards.length, quizN, nowISO(), setId)
    : db.prepare('INSERT INTO sets (id, tid, title, description, term_lang, def_lang, folder, tags, public, n, quiz, updated, created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(setId, t.tid, title, clip(s.description, 500), lang(s.termLang), lang(s.defLang), folder, tags, pub, cards.length, quizN, nowISO(), nowISO())]
    .concat(cardStmts(db, setId, cards));
  // classes that get this set (class buttons in the editor); kept classes keep their dates
  if (Array.isArray(s.classIds)) {
    const mineCls = new Set((await all(db, 'SELECT id FROM classes WHERE tid = ?', t.tid)).map((c) => c.id));
    const want = s.classIds.map(String).filter((id) => mineCls.has(id));
    const have = (await all(db, 'SELECT class_id FROM assign WHERE set_id = ?', setId)).map((a) => a.class_id);
    have.filter((id) => !want.includes(id)).forEach((id) => stmts.push(db.prepare('DELETE FROM assign WHERE class_id = ? AND set_id = ?').bind(id, setId)));
    want.filter((id) => !have.includes(id)).forEach((id) => stmts.push(db.prepare('INSERT INTO assign (class_id, set_id, assigned) VALUES (?, ?, ?)').bind(id, setId, nowISO())));
  }
  await batch(db, stmts);
  await saveSettings(ctx, (st) => { st.folders = folderList((st.folders || []).concat(folderList(folder))); if (tags) st.tags = folderList((st.tags || []).concat(folderList(tags))); });
  await cleanImages(ctx);
  return { setId, teacher: await teacherData(ctx) };
}
// Pictures no card uses any more (only this teacher's, uploaded more than 1 day ago or already used)
async function cleanImages(ctx) {
  const dayAgo = new Date(Date.now() - 86400000).toISOString();
  await run(ctx.db, `DELETE FROM images WHERE tid = ? AND created < ? AND id NOT IN
    (SELECT c.image_id FROM cards c JOIN sets s ON s.id = c.set_id WHERE s.tid = ? AND c.image_id != '')`, ctx.user.tid, dayAgo, ctx.user.tid);
}
export async function duplicateSet(ctx, setId) {
  const set = await mySet(ctx, setId), db = ctx.db, newSet = newId();
  const cards = (await cardsOf(db, setId)).map((c) => ({ ...c, id: newId() }));
  await batch(db, [db.prepare('INSERT INTO sets (id, tid, title, description, term_lang, def_lang, folder, tags, public, n, quiz, updated, created) VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?)')
    .bind(newSet, set.tid, (set.title + ' (copy)').slice(0, 120), set.description, set.term_lang, set.def_lang, set.folder, set.tags, set.n, set.quiz, nowISO(), nowISO())]
    .concat(cardStmts(db, newSet, cards).slice(1)));
  return { setId: newSet, teacher: await teacherData(ctx) };
}
export async function setSetArchived(ctx, setId, archived) {
  await mySet(ctx, setId);
  await run(ctx.db, 'UPDATE sets SET archived = ? WHERE id = ?', archived ? 1 : 0, setId);
  return teacherData(ctx);
}
// Only archived sets can be deleted; the page asks "Are you sure?" first.
export async function deleteSet(ctx, setId) {
  const row = await mySet(ctx, setId), db = ctx.db;
  if (!row.archived) fail('Archive the set before deleting it.');
  await batch(db, ['DELETE FROM sets WHERE id = ?', 'DELETE FROM cards WHERE set_id = ?', 'DELETE FROM assign WHERE set_id = ?', 'DELETE FROM progress WHERE set_id = ?', 'DELETE FROM reports WHERE set_id = ?']
    .map((sql) => db.prepare(sql).bind(setId)));
  await run(db, 'UPDATE images SET created = ? WHERE tid = ?', '2000-01-01', ctx.user.tid);   // let the cleanup check them now
  await cleanImages(ctx);
  return teacherData(ctx);
}
export async function saveImage(ctx, dataUrl) {
  const t = needTeacher(ctx);
  dataUrl = String(dataUrl || '');
  if (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(dataUrl)) fail('That file is not a picture.');
  if (dataUrl.length > MAX_IMAGE_CHARS) fail('That picture is too big. Try a smaller one.');
  const id = 'img' + newId();
  await run(ctx.db, 'INSERT INTO images (id, tid, data, created) VALUES (?, ?, ?, ?)', id, t.tid, dataUrl, nowISO());
  return id;
}

// Bulk import (e.g. everything from Quizlet). Each set: {title, folders, classIds|classes, cards:[{t,d,es,vi,img,src}]}
// img = a picture (data: URL) or the id of a picture saved in an earlier batch.
export async function importSets(ctx, list, lite) {
  const t = needTeacher(ctx), db = ctx.db;
  list = (list || []).slice(0, 25);
  const classes = await all(db, 'SELECT id, name FROM classes WHERE tid = ?', t.tid);
  const byName2 = {}; classes.forEach((c) => { byName2[c.name.toLowerCase()] = c.id; });
  const have = await one(db, 'SELECT COUNT(*) AS n FROM sets WHERE tid = ?', t.tid);
  if (have.n + list.length > MAX_SETS) fail('That would go over the limit of ' + MAX_SETS + ' sets.');
  const imgMap = {}, sameData = {}, stmts = [], knownImg = new Set();
  const refs = []; list.forEach((s) => (s.cards || []).forEach((c) => { if (/^img\w+$/.test(String(c.img || ''))) refs.push(String(c.img)); }));
  for (let i = 0; i < refs.length; i += 90) {
    const part = refs.slice(i, i + 90);
    (await all(db, `SELECT id FROM images WHERE tid = ? AND id IN (${part.map(() => '?').join(',')})`, t.tid, ...part)).forEach((r) => knownImg.add(r.id));
  }
  let added = 0, folders = [];
  for (const s of list) {
    const title = clip(s.title, 120); if (!title) continue;
    const setId = newId();
    const cards = (s.cards || []).slice(0, MAX_CARDS).map((c) => {
      let img = '';
      const v = String(c.img || '');
      if (/^img\w+$/.test(v) && knownImg.has(v)) img = v;
      else if (/^data:image\/(jpeg|png|webp|gif);base64,/.test(v) && v.length <= MAX_IMAGE_CHARS) {
        img = sameData[v];
        if (!img) { img = sameData[v] = 'img' + newId(); stmts.push(db.prepare('INSERT INTO images (id, tid, data, created) VALUES (?, ?, ?, ?)').bind(img, t.tid, v, nowISO())); }
        if (c.src) imgMap[String(c.src).slice(0, 500)] = img;
      }
      const term = clip(c.t, MAX_TEXT) || (img ? '(picture)' : ''), def = clip(c.d, MAX_TEXT) || (img ? '(picture)' : '');
      return { id: newId(), term, definition: def, image_id: img, quiz: c.q ? 1 : 0, es: clip(c.es, MAX_TEXT), vi: clip(c.vi, MAX_TEXT) };
    }).filter((c) => c.term && c.definition);
    if (!cards.length) continue;
    const fl = folderList(s.folders || s.folder); folders = folders.concat(fl);
    stmts.push(db.prepare('INSERT INTO sets (id, tid, title, description, term_lang, def_lang, folder, tags, public, n, quiz, updated, created) VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?)')
      .bind(setId, t.tid, title, clip(s.description, 500), 'en', 'en', fl.join(', '), folderList(s.tags).join(', '), cards.length, cards.filter((c) => c.quiz).length, nowISO(), nowISO()));
    stmts.push(...cardStmts(db, setId, cards).slice(1));
    const cids = [].concat(s.classIds || []).map(String).filter((id) => classes.some((c) => c.id === id))
      .concat([].concat(s.classes || []).map((n) => byName2[String(n).toLowerCase()]).filter(Boolean));
    [...new Set(cids)].forEach((cid) => stmts.push(db.prepare('INSERT OR IGNORE INTO assign (class_id, set_id, assigned) VALUES (?, ?, ?)').bind(cid, setId, nowISO())));
    added++;
  }
  await batch(db, stmts);
  if (folders.length) await saveSettings(ctx, (st) => { st.folders = folderList((st.folders || []).concat(folders)); });
  return { added, imgMap, teacher: lite ? null : await teacherData(ctx) };
}

/* ================================================================
 * BACKUP: the page downloads everything in parts and saves one file
 * part = 'meta' | 'sets' | 'images' | 'progress'; offset = how many it already has
 * ================================================================ */
export async function exportPart(ctx, part, offset) {
  const t = needTeacher(ctx), db = ctx.db; offset = Math.max(0, Number(offset) || 0);
  if (part === 'meta') {
    const classes = await all(db, 'SELECT id, name, code, periods, archived, domain, created FROM classes WHERE tid = ?', t.tid);
    const students = await all(db, `SELECT m.class_id AS classId, m.name, m.period, m.joined, s.email FROM members m JOIN classes c ON c.id = m.class_id
      JOIN students s ON s.id = m.sid WHERE c.tid = ?`, t.tid);
    const assign = await all(db, 'SELECT a.class_id AS classId, a.set_id AS setId, a.opens, a.closes, a.report, a.hidden FROM assign a JOIN classes c ON c.id = a.class_id WHERE c.tid = ?', t.tid);
    return { teacher: { email: t.email, name: t.name }, classes, students, assign, folders: t.settings.folders || [], tags: t.settings.tags || [] };
  }
  if (part === 'sets') {
    const sets = await all(db, 'SELECT * FROM sets WHERE tid = ? ORDER BY id LIMIT 40 OFFSET ?', t.tid, offset);
    const items = [];
    for (const s of sets) {
      const cards = (await cardsOf(db, s.id)).map((c) => ({ t: c.term, d: c.definition, es: c.es || '', vi: c.vi || '', img: c.image_id || '', q: c.quiz ? 1 : 0 }));
      const cls = (await all(db, 'SELECT c.name FROM assign a JOIN classes c ON c.id = a.class_id WHERE a.set_id = ?', s.id)).map((c) => c.name);
      items.push({ setId: s.id, title: s.title, description: s.description, folders: folderList(s.folder), tags: folderList(s.tags), classes: cls, public: !!s.public, archived: !!s.archived, cards });
    }
    return { items, more: sets.length === 40 };
  }
  if (part === 'images') {
    const rows = await all(db, 'SELECT id, data FROM images WHERE tid = ? ORDER BY id LIMIT 60 OFFSET ?', t.tid, offset);
    return { items: rows, more: rows.length === 60 };
  }
  if (part === 'progress') {
    const rows = await all(db, `SELECT s.email, p.set_id AS setId, p.mastered, p.total, p.test_best AS testBest, p.match_best AS matchBest, p.prep_passed AS prepPassed, p.updated
      FROM progress p JOIN sets x ON x.id = p.set_id JOIN students s ON s.id = p.sid WHERE x.tid = ? ORDER BY p.set_id, s.email LIMIT 1000 OFFSET ?`, t.tid, offset);
    return { items: rows, more: rows.length === 1000 };
  }
  fail('Unknown part.');
}
export async function markBackup(ctx) {
  needTeacher(ctx);
  await saveSettings(ctx, (s) => { s.lastBackup = nowISO(); });
  return teacherData(ctx);
}

/* ================================================================
 * PUBLIC LIBRARY + REPORTS
 * ================================================================ */
export async function searchPublic(ctx, q, offset) {
  if (!libraryOn(ctx)) return [];
  q = clip(q, 80).toLowerCase(); offset = Math.max(0, Math.min(2000, Number(offset) || 0));
  const words = q.split(/\s+/).filter(Boolean).slice(0, 5);
  const where = ['s.public = 1', 's.blocked = 0', 's.archived = 0'].concat(words.map(() => '(LOWER(s.title) LIKE ? OR LOWER(s.description) LIKE ? OR LOWER(s.tags) LIKE ?)'));
  const args = []; words.forEach((w) => { const p = '%' + w.replace(/[%_]/g, '') + '%'; args.push(p, p, p); });
  const rows = await all(ctx.db, `SELECT s.id, s.title, s.description, s.n, s.tags, s.updated, t.name AS author FROM sets s JOIN teachers t ON t.id = s.tid
    WHERE ${where.join(' AND ')} ORDER BY s.updated DESC LIMIT 30 OFFSET ?`, ...args, offset);
  return rows.map((r) => ({ setId: r.id, title: r.title, description: r.description, count: r.n, tags: r.tags, author: firstName(r.author) }));
}
const firstName = (n) => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[p.length - 1][0] + '.' : p[0] || 'A teacher'; };
export async function reportSet(ctx, setId, reason) {
  await limit(ctx, 'report', 30);
  const s = await one(ctx.db, 'SELECT id FROM sets WHERE id = ? AND public = 1', String(setId));
  if (!s) fail('Set not found.');
  await run(ctx.db, 'INSERT INTO reports (id, set_id, reason, created) VALUES (?, ?, ?, ?)', newId(), s.id, clip(reason, 500), nowISO());
  return true;
}
export async function adminData(ctx) {
  if (!isAdmin(ctx)) fail('Not allowed.');
  const reports = await all(ctx.db, `SELECT r.*, s.title, s.blocked, t.email AS owner FROM reports r JOIN sets s ON s.id = r.set_id JOIN teachers t ON t.id = s.tid
    WHERE r.done = 0 ORDER BY r.created DESC LIMIT 100`);
  const counts = await one(ctx.db, 'SELECT (SELECT COUNT(*) FROM teachers) AS teachers, (SELECT COUNT(*) FROM students) AS students, (SELECT COUNT(*) FROM sets) AS sets, (SELECT COUNT(*) FROM sets WHERE public = 1) AS public');
  return { reports, counts };
}
export async function adminSetBlocked(ctx, setId, blocked) {
  if (!isAdmin(ctx)) fail('Not allowed.');
  await run(ctx.db, 'UPDATE sets SET blocked = ? WHERE id = ?', blocked ? 1 : 0, String(setId));
  await run(ctx.db, 'UPDATE reports SET done = 1 WHERE set_id = ?', String(setId));
  return adminData(ctx);
}
export async function adminReportDone(ctx, id) {
  if (!isAdmin(ctx)) fail('Not allowed.');
  await run(ctx.db, 'UPDATE reports SET done = 1 WHERE id = ?', String(id));
  return adminData(ctx);
}

/* ================================================================
 * MR. AVILA'S PRIVATE TEACHER PAGE (avilasci.org/teacher)
 * Only ADMIN_EMAILS can read or change this list of links. The tools it
 * links to (Class Picker, Classroom Screen) are also locked by Google to
 * "Only myself", so even a copied link will not open for anyone else.
 * ================================================================ */
const TOOL_DEFAULTS = [
  { name: 'Class Picker', url: '', note: 'Groups, name picker, timer' },
  { name: 'Classroom Screen', url: '', note: 'Projector board, timers, groups' },
  { name: 'Study Cards', url: 'https://cards.avilasci.org/', note: 'Sets, classes and games' }
];
export async function myTools(ctx) {
  if (!isAdmin(ctx)) fail('NOT_ADMIN');
  const r = await one(ctx.db, 'SELECT v FROM site WHERE k = ?', 'teacherTools');
  return { name: ctx.user.name, email: ctx.user.email, tools: (r && parse(r.v)) || TOOL_DEFAULTS };
}
export async function saveMyTools(ctx, tools) {
  if (!isAdmin(ctx)) fail('NOT_ADMIN');
  if (!Array.isArray(tools) || tools.length > 30) fail('Too many links (30 at most).');
  const clean = tools.map((x) => ({ name: clip(x && x.name, 60).trim(), url: clip(x && x.url, 2000).trim(), note: clip(x && x.note, 160).trim() }))
    .filter((x) => x.name || x.url);
  for (const x of clean) {
    if (!x.name) fail('Every link needs a name.');
    if (x.url && !/^https:\/\/[^\s"'<>]+$/.test(x.url)) fail('"' + x.name + '": the link must start with https://');
  }
  await run(ctx.db, 'INSERT OR REPLACE INTO site (k, v) VALUES (?, ?)', 'teacherTools', JSON.stringify(clean));
  return myTools(ctx);
}

export { UserError };
export * from './live.js';
