/* KELP FOREST DEFENSE - the rules of the game (no drawing here, so the tests can play it too).
 * To change how hard it is, edit the numbers in KELP below, then run: node test-kelp.js */
var KELP = {
  W: 800, H: 450,
  path: [[-30, 80], [230, 80], [230, 210], [90, 210], [90, 350], [400, 350], [400, 120], [580, 120], [580, 330], [735, 330]],
  pads: [[150, 145], [310, 145], [32, 280], [165, 280], [300, 270], [470, 55], [490, 200], [490, 300], [655, 250], [660, 120]],
  // who protects the kelp: cost in shells, range, damage per hit, seconds between hits
  defs: { star: { cost: 50, range: 95, dmg: 9, every: 1 }, diver: { cost: 90, range: 150, dmg: 18, every: 0.95 }, otter: { cost: 140, range: 115, dmg: 46, every: 1 } },
  // urchins: hits needed (hp), speed, how much kelp they eat
  bugs: { purple: { hp: 30, speed: 46, eats: 1 }, fast: { hp: 20, speed: 78, eats: 1 }, red: { hp: 130, speed: 34, eats: 3 } },
  start: 50, perRight: 20, perWave: 5, health: 20,
  level: { easy: 0.8, normal: 1, hard: 1.25 }
};
KELP.legs = KELP.path.slice(1).map(function (p, i) { var a = KELP.path[i], dx = p[0] - a[0], dy = p[1] - a[1]; return { a: a, len: Math.abs(dx) + Math.abs(dy), dx: Math.sign(dx), dy: Math.sign(dy) }; });
KELP.length = KELP.legs.reduce(function (s, l) { return s + l.len; }, 0);
function kelpPos(d) { for (var i = 0; i < KELP.legs.length; i++) { var l = KELP.legs[i]; if (d <= l.len || i === KELP.legs.length - 1) return [l.a[0] + l.dx * d, l.a[1] + l.dy * d]; d -= l.len; } }
function kelpNew(level) { return { level: KELP.level[level] ? level : 'normal', shells: KELP.start, health: KELP.health, wave: 0, cleared: 0, running: false, bugs: [], queue: [], t: 0, next: 0, towers: {}, hits: [], tries: 0 }; }
// Urchins in wave n: a few more each time, slowly tougher; fast ones from wave 3, big red ones from wave 5
function kelpWave(st, n) {
  var list = [], i, tough = Math.pow(1.24, n - 1) * KELP.level[st.level];
  for (i = 0; i < 5 + n; i++) list.push(n >= 3 && i % 4 === 3 ? 'fast' : 'purple');
  for (i = 0; i < Math.floor((n - 3) / 2); i++) list.splice(3 + i * 3, 0, 'red');
  return list.map(function (k) { return { k: k, hp: Math.round(KELP.bugs[k].hp * tough), max: Math.round(KELP.bugs[k].hp * tough), d: 0 }; });
}
function kelpStart(st) { if (st.running) return false; st.wave = st.cleared + 1; st.queue = kelpWave(st, st.wave); st.running = true; st.next = 0; return true; }
function kelpUpCost(t) { return Math.round(KELP.defs[t.k].cost * (t.lv === 1 ? 0.7 : 1.1) / 5) * 5; }
function kelpSell(t) { var c = KELP.defs[t.k].cost; if (t.lv > 1) c += kelpUpCost({ k: t.k, lv: 1 }); if (t.lv > 2) c += kelpUpCost({ k: t.k, lv: 2 }); return Math.round(c * 0.6); }
function kelpBuy(st, pad, k) { var d = KELP.defs[k]; if (!d || st.towers[pad] || !KELP.pads[pad] || st.shells < d.cost) return false; st.shells -= d.cost; st.towers[pad] = { k: k, lv: 1, wait: 0 }; return true; }
function kelpUp(st, pad) { var t = st.towers[pad]; if (!t || t.lv >= 3 || st.shells < kelpUpCost(t)) return false; st.shells -= kelpUpCost(t); t.lv++; return true; }
function kelpRemove(st, pad) { var t = st.towers[pad]; if (!t) return false; st.shells += kelpSell(t); delete st.towers[pad]; return true; }
function kelpRange(t) { return KELP.defs[t.k].range + 12 * (t.lv - 1); }
// Move time forward by dt seconds. Returns 'clear' (wave done), 'down' (kelp eaten: try the wave again) or ''.
function kelpStep(st, dt) {
  st.t += dt; st.hits = st.hits.filter(function (h) { return st.t - h.t < 0.25; });
  if (!st.running) return '';
  st.next -= dt; if (st.queue.length && st.next <= 0) { st.bugs.push(st.queue.shift()); st.next = 1; }
  st.bugs.forEach(function (b) { b.d += KELP.bugs[b.k].speed * dt; });
  Object.keys(st.towers).forEach(function (pad) {
    var t = st.towers[pad], p = KELP.pads[pad], d = KELP.defs[t.k], range = kelpRange(t), best = null; t.wait -= dt; if (t.wait > 0) return;
    st.bugs.forEach(function (b) { var q = kelpPos(b.d), far = Math.hypot(q[0] - p[0], q[1] - p[1]); if (b.hp > 0 && b.d > 5 && far <= range && (!best || b.d > best.d)) best = b; });
    if (!best) return;
    best.hp -= d.dmg * Math.pow(1.75, t.lv - 1); t.wait = d.every; st.hits.push({ t: st.t, from: p, to: kelpPos(best.d), k: t.k });
  });
  st.bugs = st.bugs.filter(function (b) { if (b.hp <= 0) return false; if (b.d >= KELP.length) { st.health -= KELP.bugs[b.k].eats; return false; } return true; });
  if (st.health <= 0) { st.running = false; st.bugs = []; st.queue = []; st.health = 12; st.wave = st.cleared; st.tries++; return 'down'; }   // nobody is out: same wave again
  if (!st.queue.length && !st.bugs.length) { st.running = false; st.cleared = st.wave; st.shells += KELP.perWave; st.health = Math.min(KELP.health, st.health + 2); return 'clear'; }
  return '';
}
if (typeof module !== 'undefined') module.exports = { KELP: KELP, kelpNew: kelpNew, kelpStart: kelpStart, kelpStep: kelpStep, kelpBuy: kelpBuy, kelpUp: kelpUp, kelpUpCost: kelpUpCost, kelpPos: kelpPos, kelpSell: kelpSell };
