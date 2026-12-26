// Small helpers shared by the server code.

export const VERSION = 1;
export const DAILY_GOAL = 20;         // cards a day for a streak
export const REVIEW_MAX = 20;         // cards in one "Review today" list
export const REVIEW_GAPS = [1, 2, 4, 7, 14, 30];
export const MAX_CARDS = 500;         // per set
export const MAX_TEXT = 2000;         // characters per term / definition
export const MAX_IMAGE_CHARS = 60000; // one picture, as a data: URL
export const MAX_SETS = 3000;         // per teacher (keeps the free plan safe from abuse)

// An error the page should show to the person (anything else becomes "Something went wrong").
export class UserError extends Error {}
export const fail = (msg) => { throw new UserError(msg); };

export function newId() {
  const b = new Uint8Array(9); crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 14);
}
export function secret(n = 24) {
  const b = new Uint8Array(n); crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}
// Codes people type: no I, L, O, 0, 1 (easy to mix up)
export function code(len) {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = new Uint8Array(len); crypto.getRandomValues(b);
  return Array.from(b, (x) => abc[x % abc.length]).join('');
}
export const nowISO = () => new Date().toISOString();
export const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);

// "Now" as wall-clock text in a time zone, e.g. "2027-01-12T08:00" (dates are stored the same way)
export function localNow(tz) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
  } catch (e) { return new Date().toISOString().slice(0, 16); }
}
export function addDays(day, n) { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export function parse(s, dflt) { try { const v = JSON.parse(s || ''); return v == null ? (dflt || {}) : v; } catch (e) { return dflt || {}; } }

// "Marine Biology, QL" <-> ['Marine Biology', 'QL'] (no repeats, at most 10)
export function folderList(x) {
  const seen = {}, out = [];
  [].concat(x || []).join(',').split(',').forEach((f) => {
    f = String(f).trim().slice(0, 60);
    if (f && !seen[f.toLowerCase()]) { seen[f.toLowerCase()] = 1; out.push(f); }
  });
  return out.slice(0, 10);
}
export function periodsOf(p) {
  return String(p || '').split(/[,;]+/).map((x) => x.trim().slice(0, 10)).filter(String).slice(0, 12);
}
export function assignState(a, now) {
  if (a.opens && now < a.opens) return 'soon';
  if (a.closes && now >= a.closes) return 'closed';
  return 'open';
}
export const byName = (a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : a.name.toLowerCase() > b.name.toLowerCase() ? 1 : 0;

// Missed cards: add changes ({cardId: +1 or -1}) to the saved counts (0..99), drop deleted cards.
export function addMiss(old, delta, cardIds) {
  const out = {};
  cardIds.forEach((id) => {
    const v = Math.max(0, Math.min(99, (Number((old || {})[id]) || 0) + (Number((delta || {})[id]) || 0)));
    if (v) out[id] = v;
  });
  return out;
}
export function keepCards(obj, cardIds) { const out = {}; (cardIds || []).forEach((id) => { if (obj && obj[id]) out[id] = obj[id]; }); return out; }
export function streakInfo(days, today, best) {
  let n = 0, d = (days[today] || 0) >= DAILY_GOAL ? today : addDays(today, -1);
  while ((days[d] || 0) >= DAILY_GOAL && n < 400) { n++; d = addDays(d, -1); }
  return { today: days[today] || 0, goal: DAILY_GOAL, streak: n, best: Math.max(n, Number(best) || 0) };
}
export function dueCount(pd, count, today) {
  const sr = pd.sr || {}; let later = 0;
  Object.keys(sr).forEach((id) => { if (sr[id].due > today) later++; });
  return Math.max(0, Math.min(REVIEW_MAX, count - later));
}
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
