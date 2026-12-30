// Database tables for the public Study Cards (Cloudflare D1 = SQLite).
// Every teacher's data has a teacher id ("tid"), so teachers only ever see their own classes and sets.
// Students have no account: a random secret "token" kept in their browser, plus a "login code" to use another device.
// Changes to tables that already exist online (each is tried once per server start; "already done" errors are ignored)
export const MIGRATIONS = [
  `ALTER TABLE sets ADD COLUMN created TEXT`
];
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS teachers (id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, tz TEXT, settings TEXT DEFAULT '{}', created TEXT, banned INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, tid TEXT, created TEXT)`,
  `CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, token TEXT UNIQUE, login TEXT UNIQUE, name TEXT, email TEXT UNIQUE, created TEXT, seen TEXT)`,
  `CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, tid TEXT, name TEXT, code TEXT UNIQUE, periods TEXT, archived INTEGER DEFAULT 0, paused TEXT DEFAULT '', google INTEGER DEFAULT 0, domain TEXT DEFAULT '', created TEXT)`,
  `CREATE INDEX IF NOT EXISTS classes_tid ON classes(tid)`,
  `CREATE TABLE IF NOT EXISTS members (class_id TEXT, sid TEXT, name TEXT, period TEXT, joined TEXT, PRIMARY KEY (class_id, sid))`,
  `CREATE INDEX IF NOT EXISTS members_sid ON members(sid)`,
  `CREATE TABLE IF NOT EXISTS sets (id TEXT PRIMARY KEY, tid TEXT, title TEXT, description TEXT, term_lang TEXT, def_lang TEXT, folder TEXT, tags TEXT, public INTEGER DEFAULT 0, archived INTEGER DEFAULT 0, blocked INTEGER DEFAULT 0, n INTEGER DEFAULT 0, quiz INTEGER DEFAULT 0, updated TEXT, created TEXT)`,
  `CREATE INDEX IF NOT EXISTS sets_tid ON sets(tid)`,
  `CREATE INDEX IF NOT EXISTS sets_public ON sets(public, blocked)`,
  `CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY, set_id TEXT, ord INTEGER, term TEXT, definition TEXT, image_id TEXT, quiz INTEGER DEFAULT 0, es TEXT, vi TEXT)`,
  `CREATE INDEX IF NOT EXISTS cards_set ON cards(set_id, ord)`,
  `CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, tid TEXT, data TEXT, created TEXT)`,
  `CREATE INDEX IF NOT EXISTS images_tid ON images(tid)`,
  `CREATE TABLE IF NOT EXISTS assign (class_id TEXT, set_id TEXT, opens TEXT DEFAULT '', closes TEXT DEFAULT '', report TEXT DEFAULT '', reported TEXT DEFAULT '', hidden INTEGER DEFAULT 0, assigned TEXT, PRIMARY KEY (class_id, set_id))`,
  `CREATE INDEX IF NOT EXISTS assign_set ON assign(set_id)`,
  `CREATE TABLE IF NOT EXISTS progress (sid TEXT, set_id TEXT, data TEXT, mastered INTEGER, total INTEGER, match_best TEXT, test_best TEXT, prep_passed INTEGER DEFAULT 0, updated TEXT, PRIMARY KEY (sid, set_id))`,
  `CREATE INDEX IF NOT EXISTS progress_set ON progress(set_id)`,
  `CREATE TABLE IF NOT EXISTS streaks (sid TEXT PRIMARY KEY, days TEXT, best INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS snapshots (id TEXT PRIMARY KEY, tid TEXT, class_id TEXT, set_id TEXT, title TEXT, csv TEXT, created TEXT)`,
  `CREATE INDEX IF NOT EXISTS snapshots_tid ON snapshots(tid)`,
  `CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, set_id TEXT, reason TEXT, created TEXT, done INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS live (class_id TEXT PRIMARY KEY, tid TEXT, ver INTEGER DEFAULT 0, state TEXT, updated TEXT)`,
  // Quick Buzz: one row per buzz; the row number (id) is the order students buzzed in
  `CREATE TABLE IF NOT EXISTS live_buzz (id INTEGER PRIMARY KEY AUTOINCREMENT, game_id TEXT, n INTEGER, sid TEXT, at INTEGER, UNIQUE (game_id, n, sid))`,
  // Arcade games: one row per student (and '#0'.. = the submarine's systems in Escape the Deep)
  `CREATE TABLE IF NOT EXISTS arcade (game_id TEXT, sid TEXT, name TEXT, period TEXT, score INTEGER, r INTEGER, w INTEGER, help INTEGER, last INTEGER, data TEXT, at INTEGER, PRIMARY KEY (game_id, sid))`,
  // Quick Buzz "Everyone answers": each student's secret pick (i = which choice)
  `CREATE TABLE IF NOT EXISTS live_picks (game_id TEXT, n INTEGER, sid TEXT, i INTEGER, PRIMARY KEY (game_id, n, sid))`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER, until INTEGER)`,
  // small site settings (k = name): teacherTools = links on the private teacher page
  `CREATE TABLE IF NOT EXISTS site (k TEXT PRIMARY KEY, v TEXT)`,
  // short links avilasci.org/<word>; expires NULL = keep forever
  `CREATE TABLE IF NOT EXISTS shortlinks (word TEXT PRIMARY KEY, url TEXT, tag TEXT, created TEXT, expires TEXT, hits INTEGER)`
];
