// avilasci.org extras: Mr. Avila's private teacher page (links + short links + grading-period countdown).
// Every function here is for ADMIN_EMAILS only, except the read-only helpers the Worker uses
// for redirects and the home page (findShortLink, gpPublic).
import { fail, clip, nowISO, parse } from './util.js';
import { TEACHER_LINKS } from './teacher-links.js';

const one = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();
const all = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results || [];
const isAdmin = (ctx) => ctx.user && ctx.user.kind === 'teacher' &&
  String(ctx.env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).includes(ctx.user.email);
const mustAdmin = (ctx) => { if (!isAdmin(ctx)) fail('NOT_ADMIN'); };
const getSite = async (db, k) => { const r = await one(db, 'SELECT v FROM site WHERE k = ?', k); return r ? parse(r.v, null) : null; };
const putSite = (db, k, v) => run(db, 'INSERT OR REPLACE INTO site (k, v) VALUES (?, ?)', k, JSON.stringify(v));

/* ================================================================
 * MY LINKS (groups of links, like the Everyday Tools Google Site)
 * stored in site k = 'teacherTools' as { groups: [{ title, links: [{name, url}] }] }
 * ================================================================ */
const NEW_BUTTONS = [
  { key: 'hotspot', name: 'Hotspot Studio', url: 'https://avilaja-schs.github.io/hotspot-studio/' },
  { key: 'avidpass', name: 'AVID Pass Maker', url: 'https://claude.ai/artifact/KRHMm4BJnqtwYDKEUK5R2F' }
];
export async function myTools(ctx) {
  mustAdmin(ctx);
  let v = await getSite(ctx.db, 'teacherTools');
  if (Array.isArray(v)) {   // first version was one flat list: keep it as the top group
    const top = TEACHER_LINKS.groups[0];
    const mine = v.map((x) => ({ name: x.name, url: x.url || '' }));
    // keep a link she pasted (e.g. Class Picker) in the matching top-group row
    const links = top.links.map((l) => { const m = mine.find((x) => x.name === l.name || (/class picker/i.test(x.name) && /group maker/i.test(l.name))); return m && m.url ? { name: l.name, url: m.url } : l; });
    v = { groups: [{ title: top.title, links }].concat(TEACHER_LINKS.groups.slice(1)) };
  }
  if (!v || !Array.isArray(v.groups)) v = TEACHER_LINKS;
  // Buttons added for Mr. Avila later on: put in "My classroom tools" ONE time (he can move or delete them after)
  const added = Array.isArray(v.added) ? v.added.slice() : [];
  const todo = NEW_BUTTONS.filter((b) => added.indexOf(b.key) < 0);
  if (todo.length && v.groups.length) {
    v = JSON.parse(JSON.stringify(v));   // a copy, so the starting list in teacher-links.js is never changed
    const g0 = v.groups[0];
    todo.forEach((b) => {
      if (!g0.links.some((l) => l.url === b.url)) g0.links.push({ name: b.name, url: b.url, color: '' });   // no column yet: the page shares it out
      added.push(b.key);
    });
    v = Object.assign({}, v, { added });
    await putSite(ctx.db, 'teacherTools', v);
  }
  const look = (await getSite(ctx.db, 'teacherLook')) || {};
  return { name: ctx.user.name, email: ctx.user.email, groups: v.groups, look, laidOut: !!v.laidOut };
}
// Look of a group (all optional): color = group background, btn = button color,
// font = one of LINK_FONTS, size = s / m / l / xl. A single button can have its own color.
export const LINK_FONTS = ['Lexend', 'Atkinson Hyperlegible', 'Nunito', 'Poppins', 'Montserrat', 'Roboto', 'Open Sans',
  'Merriweather', 'Comic Neue', 'Patrick Hand', 'Fredoka', 'Oswald'];
const hex = (c) => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? String(c).toLowerCase() : '');
export async function saveMyTools(ctx, groups) {
  mustAdmin(ctx);
  if (!Array.isArray(groups) || groups.length > 40) fail('Too many groups (40 at most).');
  let count = 0;
  const clean = groups.map((g) => ({
    title: clip(g && g.title, 80),
    color: hex(g && g.color), btn: hex(g && g.btn),
    font: LINK_FONTS.indexOf(g && g.font) >= 0 ? g.font : '',
    size: ['s', 'm', 'l', 'xl'].indexOf(g && g.size) >= 0 ? g.size : '',
    // board layout: col = which column (0-3), full = across the whole page, per = buttons per row (0 = as many as fit)
    col: Math.max(0, Math.min(3, parseInt(g && g.col, 10) || 0)), full: !!(g && g.full), per: Math.max(0, Math.min(4, parseInt(g && g.per, 10) || 0)),
    links: (Array.isArray(g && g.links) ? g.links : []).map((x) => ({ name: clip(x && x.name, 80), url: clip(x && x.url, 2000), color: hex(x && x.color), c: Math.max(0, Math.min(3, parseInt(x && x.c, 10) || 0)) }))
      .filter((x) => x.name || x.url)
  })).filter((g) => g.title || g.links.length);
  for (const g of clean) {
    for (const x of g.links) {
      count++;
      if (!x.name) fail('Every button needs a name.');
      if (x.url && !/^https?:\/\/[^\s"'<>]+$/.test(x.url)) fail('"' + x.name + '": the link must start with https://');
    }
  }
  if (count > 400) fail('Too many links (400 at most).');
  const before = (await getSite(ctx.db, 'teacherTools')) || {};
  await putSite(ctx.db, 'teacherTools', { groups: clean, laidOut: true, added: Array.isArray(before.added) ? before.added : [] });
  return myTools(ctx);
}

/* ================================================================
 * PAGE LOOK of the teacher page (site k = 'teacherLook') and background pictures
 * look: { theme colors…, bg: {kind: none|color|gradient|image|photo, v}, header, sec: {gp, short, links}, order: [...],
 *         hidden: {gp, short, links}, shape: rounded|square|pill, borders, shadow, columns: 2|3|4 }
 * pictures: site k = 'bg:<id>' (picture, ≤ 1.4 MB as text) and 'bgt:<id>' (small preview)
 * ================================================================ */
const SECTIONS = ['gp', 'short', 'links'];
const GRADIENTS = ['ocean', 'kelp', 'sunset', 'tidepool', 'sand', 'night', 'mint', 'coral'];
export async function saveLook(ctx, look) {
  mustAdmin(ctx);
  look = look || {};
  const bg = look.bg || {};
  const kind = ['none', 'color', 'gradient', 'image', 'photo'].indexOf(bg.kind) >= 0 ? bg.kind : 'none';
  let v = '';
  if (kind === 'color') v = hex(bg.v);
  if (kind === 'gradient') v = GRADIENTS.indexOf(bg.v) >= 0 ? bg.v : 'ocean';
  if (kind === 'image') { v = /^[a-z0-9]{6,20}$/.test(bg.v || '') ? bg.v : ''; if (v && !(await one(ctx.db, 'SELECT 1 FROM site WHERE k = ?', 'bg:' + v))) v = ''; }
  if (kind === 'photo') v = clip(bg.v, 40).replace(/[^a-z0-9-]/g, '');
  const sec = {}, hidden = {};
  SECTIONS.forEach((k) => { sec[k] = hex(look.sec && look.sec[k]); hidden[k] = !!(look.hidden && look.hidden[k]); });
  const order = (Array.isArray(look.order) ? look.order : []).filter((k, i, a) => SECTIONS.indexOf(k) >= 0 && a.indexOf(k) === i);
  SECTIONS.forEach((k) => { if (order.indexOf(k) < 0) order.push(k); });
  const clean = {
    bg: { kind: v || kind === 'none' ? kind : 'none', v }, header: hex(look.header), sec, hidden, order,
    shape: ['rounded', 'square', 'pill'].indexOf(look.shape) >= 0 ? look.shape : 'rounded',
    borders: look.borders !== false, shadow: !!look.shadow,
    columns: [2, 3, 4].indexOf(+look.columns) >= 0 ? +look.columns : 3
  };
  await putSite(ctx.db, 'teacherLook', clean);
  return clean;
}
export async function bgList(ctx) {
  mustAdmin(ctx);
  const rows = await all(ctx.db, "SELECT k, v FROM site WHERE k LIKE 'bgt:%'");
  return rows.map((r) => ({ id: r.k.slice(4), thumb: parse(r.v, {}).t || '' }));
}
export async function bgAdd(ctx, data, thumb) {
  mustAdmin(ctx);
  data = String(data || ''); thumb = String(thumb || '');
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data) || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(thumb)) fail('That picture could not be read. Try a JPG or PNG.');
  if (data.length > 1400000) fail('That picture is too big. Try a smaller one.');
  if (thumb.length > 80000) fail('Preview too big.');
  const count = await one(ctx.db, "SELECT COUNT(*) AS n FROM site WHERE k LIKE 'bgt:%'");
  if (count && count.n >= 12) fail('You can keep 12 pictures. Delete one first.');
  const id = Math.random().toString(36).slice(2, 12);
  await putSite(ctx.db, 'bg:' + id, { d: data });
  await putSite(ctx.db, 'bgt:' + id, { t: thumb });
  return { id, thumb };
}
export async function bgGet(ctx, id) {
  mustAdmin(ctx);
  const v = await getSite(ctx.db, 'bg:' + String(id));
  if (!v) fail('That picture is gone.');
  return v.d;
}
export async function bgDelete(ctx, id) {
  mustAdmin(ctx);
  await run(ctx.db, 'DELETE FROM site WHERE k IN (?, ?)', 'bg:' + String(id), 'bgt:' + String(id));
  return bgList(ctx);
}

/* ================================================================
 * SHORT LINKS  avilasci.org/<word>
 * table shortlinks: word, url, tag, created, expires (NULL = keep forever), hits
 * ================================================================ */
export const RESERVED = new Set(['teacher', 'privacy', 'home', 'api', 'live', 'cards', 'www', 'admin', 'index', 'favicon',
  'robots', 'sitemap', 'manifest', 'static', 'assets', 'go', 'links', 'login', 'logout', 'help', 'about', 'study', 'app', 'icons', 'sw']);
const DAY_MS = 24 * 60 * 60 * 1000;
// Short, friendly words for random links (no look-alike or rude words)
const WORDS = ('kelp otter crab seal clam squid coral reef wave tide sand shell whale shark eel snail fish moss fern leaf seed root stem bud ' +
  'cell gene atom acorn algae ant bee bird bloom cactus cedar cloud comet delta dew dune echo egg elk fawn finch flame frog ' +
  'gecko gill glow grape gull hawk heron hive ivy jay koala lark lemon lilac lime lion llama lotus lynx maple meadow mango ' +
  'mint mole moon newt oak olive orca owl panda peach pear pebble pine plum pond puffin quail rain raven river robin rose sage ' +
  'salmon sky sloth sprout star stone storm sun swan tiger toad tulip tuna turtle vine violet walrus wasp willow wolf wren yak zebra ' +
  'bison beetle canyon cliff crane daisy eagle falcon flint forest garnet geode glacier hazel iris island jade lagoon lava ' +
  'magma marsh mesa nectar oasis opal orchid osprey otter pecan petal pollen prism quartz ridge ripple sequoia shrimp ' +
  'spruce summit thistle thyme topaz trout tundra urchin valley volcano zinnia basil birch cocoa cobalt copper crystal ember ' +
  'fossil harbor kiwi krill lichen mantis mussel nautilus nebula orbit oyster pelican plankton poppy salt sardine scallop ' +
  'seaweed sponge sunflower tadpole vapor whelk').split(/\s+/).filter((w, i, a) => w && a.indexOf(w) === i);
export const okWord = (w) => /^[a-z][a-z0-9-]{1,29}$/.test(w) && !RESERVED.has(w) && !/--|-$/.test(w);

async function sweep(db) { await run(db, 'DELETE FROM shortlinks WHERE expires IS NOT NULL AND expires < ?', nowISO()); }

export async function linkList(ctx) {
  mustAdmin(ctx);
  await sweep(ctx.db);
  const rows = await all(ctx.db, 'SELECT word, url, tag, created, expires, hits FROM shortlinks ORDER BY created DESC');
  const tags = (await getSite(ctx.db, 'linkTags')) || ['Bio', 'Marine Bio'];
  return { links: rows, tags, now: nowISO(), email: ctx.user.email };
}
export async function linkMake(ctx, url, word, tag, forever) {
  mustAdmin(ctx);
  url = clip(url, 2000);
  if (!/^https?:\/\/[^\s"'<>]+$/.test(url)) fail('Paste a link that starts with https://');
  if (/^https?:\/\/(www\.)?avilasci\.org\/[a-z0-9-]+\/?$/i.test(url)) fail('That is already a short link.');
  tag = clip(tag, 30);
  await sweep(ctx.db);
  word = clip(word, 30).toLowerCase().replace(/\s+/g, '-');
  if (word) {
    if (!okWord(word)) fail(RESERVED.has(word) ? '"' + word + '" is used by the site. Pick another word.' : 'Use lowercase letters (and numbers), like kelp or unit4.');
    if (await one(ctx.db, 'SELECT 1 FROM shortlinks WHERE word = ?', word)) fail('"' + word + '" is already taken. Pick another word.');
  } else {
    const taken = new Set((await all(ctx.db, 'SELECT word FROM shortlinks')).map((r) => r.word));
    const free = WORDS.filter((w) => !taken.has(w) && !RESERVED.has(w));
    word = free.length ? free[Math.floor(Math.random() * free.length)]
      : WORDS[Math.floor(Math.random() * WORDS.length)] + WORDS[Math.floor(Math.random() * WORDS.length)];
    if (taken.has(word)) fail('No free words left. Type your own word.');
  }
  const created = nowISO();
  const expires = forever ? null : new Date(Date.now() + DAY_MS).toISOString();
  await run(ctx.db, 'INSERT INTO shortlinks (word, url, tag, created, expires, hits) VALUES (?, ?, ?, ?, ?, 0)', word, url, tag, created, expires);
  if (tag) await addTag(ctx.db, tag);
  return { word, url, tag, created, expires, hits: 0 };
}
export async function linkUpdate(ctx, word, changes) {
  mustAdmin(ctx);
  const r = await one(ctx.db, 'SELECT * FROM shortlinks WHERE word = ?', String(word));
  if (!r) fail('That short link is gone (it may have expired).');
  changes = changes || {};
  let expires = r.expires, tag = r.tag, url = r.url;
  if ('forever' in changes) expires = changes.forever ? null : new Date(Date.now() + DAY_MS).toISOString();
  if ('tag' in changes) { tag = clip(changes.tag, 30); if (tag) await addTag(ctx.db, tag); }
  if ('url' in changes) { url = clip(changes.url, 2000); if (!/^https?:\/\/[^\s"'<>]+$/.test(url)) fail('The link must start with https://'); }
  await run(ctx.db, 'UPDATE shortlinks SET expires = ?, tag = ?, url = ? WHERE word = ?', expires, tag, url, r.word);
  return linkList(ctx);
}
export async function linkDelete(ctx, word) {
  mustAdmin(ctx);
  await run(ctx.db, 'DELETE FROM shortlinks WHERE word = ?', String(word));
  return linkList(ctx);
}
async function addTag(db, tag) {
  const tags = (await getSite(db, 'linkTags')) || ['Bio', 'Marine Bio'];
  if (!tags.some((t) => t.toLowerCase() === tag.toLowerCase())) { tags.push(tag); await putSite(db, 'linkTags', tags.slice(0, 30)); }
}
// For the Worker: the link for avilasci.org/<word>, or null (unknown or expired). Counts the visit.
export async function findShortLink(db, word) {
  if (!okWord(word)) return null;
  const r = await one(db, 'SELECT url, expires FROM shortlinks WHERE word = ?', word);
  if (!r || (r.expires && r.expires < nowISO())) return null;
  await run(db, 'UPDATE shortlinks SET hits = hits + 1 WHERE word = ?', word);
  return r.url;
}

/* ================================================================
 * GRADING PERIOD COUNTDOWN
 * site k = 'gp': { show: true, periods: [{ name, at (ISO time), local ('2027-02-12T23:59') }] }
 * ESUHSD 2026-27 ends (district "Marking Periods" page): Sep 11, Oct 30, Dec 18, Feb 12, Apr 2, Jun 3.
 * Default time 11:59 PM Pacific (PDT = -07:00 before Nov 1 2026 and after Mar 14 2027, else PST -08:00).
 * ================================================================ */
const GP_DEFAULT = {
  show: true,
  periods: [
    ['Grading Period 1', '2026-09-11T23:59', '-07:00'], ['Grading Period 2', '2026-10-30T23:59', '-07:00'],
    ['Grading Period 3', '2026-12-18T23:59', '-08:00'], ['Grading Period 4', '2027-02-12T23:59', '-08:00'],
    ['Grading Period 5', '2027-04-02T23:59', '-07:00'], ['Grading Period 6', '2027-06-03T23:59', '-07:00']
  ].map(([name, local, off]) => ({ name, local, at: new Date(local + ':00' + off).toISOString() }))
};
export async function gpPublic(db) { return (await getSite(db, 'gp')) || GP_DEFAULT; }
export async function gpGet(ctx) { mustAdmin(ctx); return gpPublic(ctx.db); }
export async function gpSave(ctx, gp) {
  mustAdmin(ctx);
  const periods = (Array.isArray(gp && gp.periods) ? gp.periods : []).slice(0, 20).map((p) => {
    const at = new Date(String(p && p.at));
    if (isNaN(at)) fail('Every grading period needs a date and time.');
    return { name: clip(p.name, 60) || 'Grading Period', local: clip(p.local, 20), at: at.toISOString() };
  }).sort((a, b) => (a.at < b.at ? -1 : 1));
  const v = { show: !!(gp && gp.show), periods };
  await putSite(ctx.db, 'gp', v);
  return v;
}
