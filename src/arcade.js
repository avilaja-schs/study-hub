/* =================================================================
 * ARCADE (screens): Kelp Forest Defense, Treasure Dive, Escape the Deep.
 *  Server rules: functions/_lib/arcade.js.  Rules of the defense game: src/kelp-engine.js
 *  Live: teacher's class page -> "Arcade games".  Alone: the buttons on a study set (defense + treasure).
 *  Every game uses the same question box: right = reward; wrong = see the answer, and the card comes back later.
 * ================================================================= */
Object.assign(T, {
  arcReef: ["Kelp Forest Defense", "Defensa del bosque de kelp", "Bảo vệ rừng tảo bẹ"],
  arcTreasure: ["Treasure Dive", "Buceo del tesoro", "Lặn tìm kho báu"],
  arcEscape: ["Escape the Deep", "Escape de las profundidades", "Thoát khỏi biển sâu"],
  arcReefHow: ["Purple urchins are eating the kelp! Answer questions to earn shells. Use shells to add sea otters, sunflower sea stars and divers.", "¡Los erizos morados se comen el kelp! Contesta preguntas para ganar conchas. Usa las conchas para agregar nutrias marinas, estrellas de mar girasol y buzos.", "Nhím biển tím đang ăn tảo bẹ! Trả lời câu hỏi để nhận vỏ sò. Dùng vỏ sò để thêm rái cá biển, sao biển hướng dương và thợ lặn."],
  arcTreasureHow: ["Answer a question, then open a treasure chest. Collect as many pearls as you can!", "Contesta una pregunta y abre un cofre. ¡Junta todas las perlas que puedas!", "Trả lời câu hỏi rồi mở rương. Hãy thu thật nhiều ngọc trai!"],
  arcEscapeHow: ["The submarine lost power! Every right answer gives energy. Work together to reach the surface before time runs out.", "¡El submarino se quedó sin energía! Cada respuesta correcta da energía. Trabajen juntos para llegar a la superficie a tiempo.", "Tàu ngầm mất điện! Mỗi câu đúng tạo năng lượng. Cùng nhau lên mặt nước trước khi hết giờ."],
  arcWait: ["You're in! Waiting for the game to start…", "¡Ya estás dentro! Esperando a que empiece el juego…", "Bạn đã vào! Đang chờ trò chơi bắt đầu…"],
  arcRight: ["Correct!", "¡Correcto!", "Đúng rồi!"], arcWrong: ["Not this one. You will see it again soon.", "Esta no. La verás otra vez pronto.", "Chưa đúng. Bạn sẽ gặp lại câu này."], arcAgain: ["Try this one again", "Inténtala otra vez", "Thử lại câu này"],
  arcNext: ["Next question", "Siguiente pregunta", "Câu tiếp theo"], arcTime: ["Time left", "Tiempo", "Còn lại"],
  arcShells: ["Shells", "Conchas", "Vỏ sò"], arcKelpLeft: ["Kelp", "Kelp", "Tảo bẹ"], arcWaves: ["Waves cleared", "Oleadas superadas", "Số đợt đã qua"],
  arcStart: ["Start wave {n}", "Empezar oleada {n}", "Bắt đầu đợt {n}"], arcRunning: ["Wave {n}…", "Oleada {n}…", "Đợt {n}…"], arcFast: ["Faster", "Más rápido", "Nhanh hơn"],
  arcTapPad: ["Tap a circle on the reef to add a protector.", "Toca un círculo en el arrecife para agregar un protector.", "Chạm vào vòng tròn để thêm người bảo vệ."],
  arcStar: ["Sunflower sea star", "Estrella girasol", "Sao biển hướng dương"], arcDiver: ["Diver", "Buzo", "Thợ lặn"], arcOtter: ["Sea otter", "Nutria marina", "Rái cá biển"],
  arcStarD: ["Low cost", "Bajo costo", "Giá rẻ"], arcDiverD: ["Long reach", "Largo alcance", "Tầm xa"], arcOtterD: ["Very strong", "Muy fuerte", "Rất mạnh"],
  arcUp: ["Upgrade", "Mejorar", "Nâng cấp"], arcMax: ["Top level", "Nivel máximo", "Cấp cao nhất"], arcSell: ["Remove", "Quitar", "Gỡ bỏ"], arcSpot: ["Spot {n}", "Lugar {n}", "Vị trí {n}"], arcEmpty: ["empty", "vacío", "trống"], arcLevel: ["level {n}", "nivel {n}", "cấp {n}"],
  arcClear: ["Wave {n} cleared! +{s} shells", "¡Oleada {n} superada! +{s} conchas", "Đã qua đợt {n}! +{s} vỏ sò"],
  arcDown: ["The urchins ate the kelp. It grew back a little. Add protectors and try wave {n} again!", "Los erizos se comieron el kelp. Creció un poco otra vez. ¡Agrega protectores e intenta la oleada {n} de nuevo!", "Nhím biển đã ăn hết tảo. Tảo đã mọc lại một ít. Thêm người bảo vệ và thử lại đợt {n}!"],
  arcPearls: ["Your pearls", "Tus perlas", "Ngọc trai của bạn"], arcChest: ["Pick a chest!", "¡Elige un cofre!", "Chọn một rương!"], arcChestN: ["Chest {n}", "Cofre {n}", "Rương {n}"], arcAnswerFirst: ["Answer the question to open a chest.", "Contesta la pregunta para abrir un cofre.", "Trả lời câu hỏi để mở rương."],
  arcGot: ["You found {n} pearls!", "¡Encontraste {n} perlas!", "Bạn tìm được {n} viên ngọc!"], arcBig: ["Giant pearl! +{n}", "¡Perla gigante! +{n}", "Ngọc trai khổng lồ! +{n}"], arcNone: ["Empty chest. Better luck next time!", "Cofre vacío. ¡Suerte la próxima vez!", "Rương trống. Chúc may mắn lần sau!"], arcDouble: ["Lucky chest! +{n}", "¡Cofre de la suerte! +{n}", "Rương may mắn! +{n}"], arcSteal: ["You took {n} pearls from a diver who had more!", "¡Tomaste {n} perlas de un buzo que tenía más!", "Bạn lấy {n} viên ngọc từ một thợ lặn có nhiều hơn!"], arcBoost: ["A helpful current gave you extra.", "Una corriente amiga te dio más.", "Dòng nước giúp bạn có thêm."], arcLost: ["Another diver took {n} of your pearls. Keep going!", "Otro buzo tomó {n} de tus perlas. ¡Sigue!", "Thợ lặn khác lấy {n} viên ngọc của bạn. Cố lên!"],
  arcSys0: ["Pumps", "Bombas", "Máy bơm"], arcSys1: ["Motor", "Motor", "Động cơ"], arcSys2: ["Air", "Aire", "Không khí"], arcPower: ["Where should the energy go?", "¿A dónde va la energía?", "Đưa năng lượng vào đâu?"], arcFull: ["full", "lleno", "đầy"], arcSent: ["Energy sent!", "¡Energía enviada!", "Đã gửi năng lượng!"],
  arcDepth: ["Depth", "Profundidad", "Độ sâu"], arcCrew: ["{n} of {t} crew members helped on this level", "{n} de {t} tripulantes ayudaron en este nivel", "{n} trên {t} thành viên đã giúp ở tầng này"], arcCrewB: ["When everyone helps, the crew gets bonus energy!", "¡Si todos ayudan, la tripulación gana energía extra!", "Khi mọi người cùng giúp, cả đội được thêm năng lượng!"], arcCrewY: ["Everyone helped! Bonus energy!", "¡Todos ayudaron! ¡Energía extra!", "Mọi người đều giúp! Thêm năng lượng!"], arcYours: ["Energy you added", "Energía que diste", "Năng lượng bạn đã góp"],
  arcWin: ["The crew escaped! 🎉", "¡La tripulación escapó! 🎉", "Cả đội đã thoát! 🎉"], arcLose: ["Time is up. You were {n} m from the surface. Try again!", "Se acabó el tiempo. Estaban a {n} m de la superficie. ¡Inténtenlo otra vez!", "Hết giờ. Còn {n} m nữa là tới mặt nước. Hãy thử lại!"], arcOver: ["Time is up. Great work!", "Se acabó el tiempo. ¡Buen trabajo!", "Hết giờ. Làm tốt lắm!"],
  arcYouR: ["You answered {r} right.", "Contestaste bien {r}.", "Bạn trả lời đúng {r} câu."], arcBest: ["Your best: {n}", "Tu mejor: {n}", "Kỷ lục của bạn: {n}"], arcPlayAgain: ["Play again", "Jugar otra vez", "Chơi lại"], arcGames: ["Play a game with this set:", "Juega con este set:", "Chơi với bộ thẻ này:"], arcLeft: ["Questions left: {n}", "Preguntas restantes: {n}", "Số câu còn lại: {n}"]
});
var ARC_ICON = { reef: '🦦', treasure: '🦪', escape: '🌊' }, ARC_NAME = { reef: 'arcReef', treasure: 'arcTreasure', escape: 'arcEscape' }, ARC_SCORE = { reef: 'arcWaves', treasure: 'arcPearls', escape: 'arcYours' };
var DEF_ICON = { star: '⭐', diver: '🤿', otter: '🦦' }, ARC_SOLO_Q = 20, ARC_DEEP = 800;   // solo Treasure Dive = 20 questions; the submarine starts at 800 m
var ARC = null;   // the game being played on this screen
function arcClock(v) { var s = Math.ceil(Math.max(0, v.endsAt - bzNow()) / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
function isArc(v) { return !!(v && v.kind === 'arcade'); }
function arcTitle(m) { return ARC_ICON[m] + ' ' + t(ARC_NAME[m]); }

/* ---------- questions ---------- */
function arcNew(o) { return Object.assign({ r: 0, w: 0, miss: {}, deck: null, order: [], again: [], count: 0, q: null, note: '', pearls: 0, st: null, pad: null, speed: 1, synced: '' }, o); }
function arcKeep() { if (ARC && ARC.live && ARC.v.phase === 'play') { var a = ARC; try { sessionStorage.setItem('sh-arc', JSON.stringify({ id: a.gameId, r: a.r, w: a.w, miss: a.miss, st: a.st })); } catch (e) {} } }   // survives a page refresh
function arcAsk() {
  var a = ARC; if (!a || !a.deck) return;
  a.count++;
  var back = a.again.filter(function (x) { return x.at <= a.count; })[0], card;
  if (back) { a.again.splice(a.again.indexOf(back), 1); card = back.card; }
  else { if (!a.order.length) a.order = shuffle(a.deck); card = a.order.pop(); if (a.q && card === a.q.card && a.order.length) { a.order.unshift(card); card = a.order.pop(); } }
  var seen = {}, opts = [card.a], k = function (s) { return plain(s).toLowerCase().trim(); }; seen[k(card.a)] = 1;
  shuffle(a.deck).forEach(function (c) { if (opts.length < 4 && !seen[k(c.a)]) { seen[k(c.a)] = 1; opts.push(c.a); } });
  opts = shuffle(opts);
  a.q = { card: card, opts: opts, right: opts.indexOf(card.a), pick: -1, state: 'ask', again: !!back };
  arcImage(card); arcQ();
}
function arcImage(c) {
  if (!c.img || BZ.img[c.img] || BZ.asked[c.img] || !ARC.live) return;
  BZ.asked[c.img] = 1; callRetry('buzzImage', [ARC.classId, c.img]).then(function (d) { if (d) { BZ.img[c.img] = d; arcQ(); } }).catch(function () { delete BZ.asked[c.img]; });
}
function arcOver() { var a = ARC; return !a || (a.live ? a.v.phase !== 'play' || (a.v.endsAt && bzNow() > a.v.endsAt) : a.done); }
function arcPick(i) {
  var a = ARC, q = a && a.q; if (!q || q.state !== 'ask' || arcOver()) return;
  q.pick = i;
  if (i === q.right) {
    a.r++; if (!a.live) arcSolo(q.card.id, true);
    if (a.mode === 'reef') { a.st.shells += KELP.perRight; q.state = 'right'; arcPaint(); arcLater(q, 1000); }
    else q.state = a.mode === 'treasure' ? 'chest' : 'power';
  } else { a.w++; a.miss[q.card.id] = (a.miss[q.card.id] || 0) + 1; a.again.push({ card: q.card, at: a.count + 4 }); q.state = 'wrong'; if (!a.live) arcSolo(q.card.id, false); }
  a.note = ''; arcKeep(); arcQ(true); arcPaint();
  if (q.state === 'chest' && innerWidth <= 860) $('#chests').scrollIntoView({ block: 'center' });   // phones: show the chests
}
function arcLater(q, ms) { setTimeout(function () { if (ARC && ARC.q === q) arcGoOn(); }, ms); }
function arcGoOn() {
  var a = ARC; if (!a) return;
  if (!a.live && a.mode === 'treasure' && a.r + a.w >= ARC_SOLO_Q) { a.done = true; arcBest(); render(); return; }
  arcAsk();
  if (a.mode === 'treasure' && innerWidth <= 860 && $('#arcQ')) $('#arcQ').scrollIntoView({ block: 'start' });
}
function arcQHTML() {
  var a = ARC, q = a.q; if (!a.deck) return '<p class="muted">' + t('loading') + '</p>';
  if (!q) return '';
  var c = q.card, tr = S.lang === 'es' ? c.es : S.lang === 'vi' ? c.vi : '', ask = q.state === 'ask', pic = c.img && (a.live ? BZ.img[c.img] : S.images[c.img]);
  var h = (q.again ? '<p class="arc-again">🔁 ' + t('arcAgain') + '</p>' : '') + (pic ? '<img class="bz-img arc-img" src="' + esc(pic) + '" alt="' + esc(t('picture')) + '">' : '') +
    (c.p ? '<div class="arc-p"><span class="txt">' + esc(c.p) + '</span> ' + sayBtn(c.p, a.lang) + '</div>' : '') + (tr ? '<div class="trans" lang="' + S.lang + '"><span class="txt">' + esc(tr) + '</span> ' + sayBtn(tr, S.lang) + '</div>' : '');
  h += '<div class="arc-opts">' + q.opts.map(function (o, i) {
    var cls = 'opt' + (!ask && i === q.right ? ' right' : !ask && i === q.pick ? ' wrong' : '');
    return '<button class="' + cls + '" data-act="arcPick" data-i="' + i + '"' + (ask ? '' : ' disabled') + '><span class="num">' + 'ABCD'[i] + '</span><span class="txt">' + esc(o) + '</span>' + (!ask && i === q.right ? ' ✓' : !ask && i === q.pick ? ' ✗' : '') + '</button>'; }).join('') + '</div>';
  if (q.state === 'wrong') h += '<div class="fb bad"><strong>' + t('arcWrong') + '</strong>' + t('rightAnswer') + ' <span class="txt">' + esc(q.opts[q.right]) + '</span></div><button class="btn big" data-act="arcNext" id="arcFocus">' + t('arcNext') + ' →</button>';
  if (q.state === 'right') h += '<div class="fb good"><strong>✓ ' + t('arcRight') + ' +' + KELP.perRight + ' 🐚</strong></div>';
  if (q.state === 'chest') h += '<div class="fb good"><strong>✓ ' + t('arcRight') + ' ' + t('arcChest') + '</strong></div>';
  if (q.state === 'power') h += '<div class="fb good"><strong>✓ ' + t('arcRight') + '</strong>' + t('arcPower') + '</div><div class="arc-sys">' + [0, 1, 2].map(function (i) { var full = a.v.esc.sys[i] >= a.v.esc.need; return '<button class="btn big" data-act="arcPower" data-i="' + i + '"' + (full ? ' disabled' : '') + '>' + ['💧', '⚙️', '🫧'][i] + ' ' + t('arcSys' + i) + (full ? ' (' + t('arcFull') + ')' : '') + '</button>'; }).join('') + '</div>';
  if (q.state === 'sent') h += '<div class="fb good"><strong>⚡ ' + t('arcSent') + '</strong></div>';
  if (q.state === 'got') h += '<button class="btn big" data-act="arcNext" id="arcFocus">' + t('arcNext') + ' →</button>';
  return h;
}
function arcQ(focus) {
  var el = $('#arcQ'); if (!el) return; el.innerHTML = arcQHTML(); if (ARC.mode === 'treasure') arcChests();
  var f = focus && $('#arcFocus'); if (f) f.focus({ preventScroll: true });
}

/* ---------- playing alone (from a study set) ---------- */
function arcSoloCards() {
  var k = {}; var list = (S.cards || []).map(function (c) { return { id: c.cardId, p: /^\s*\(picture\)\s*$/i.test(plain(c.definition)) ? '' : c.definition, a: c.term, es: c.es || '', vi: c.vi || '', img: c.imageId || '' }; })
    .filter(function (c) { return plain(c.a).trim() && (plain(c.p).trim() || (c.img && S.images[c.img])); });
  list.forEach(function (c) { k[plain(c.a).toLowerCase().trim()] = 1; });
  return Object.keys(k).length >= 4 ? list : [];
}
function arcSolo(id, right) { var had = Number(S.prog.miss[id]) || 0; missAdd(id, right ? -1 : 1); if (right && !had) practiced(1); queueSave(); }
function arcSoloStart(mode) {
  var cards = arcSoloCards(); if (!cards.length) { toast(t('needMore')); return; }
  ARC = arcNew({ mode: mode, live: false, deck: cards, lang: S.setData.set.defLang || 'en', st: mode === 'reef' ? kelpNew('normal') : null });
  S.view = 'arcSolo'; arcAsk(); render(); window.scrollTo(0, 0);
}
function arcBest() { var a = ARC, n = a.mode === 'reef' ? a.st.cleared : a.pearls, k = 'sh-best-' + a.mode + '-' + S.setData.set.setId, old = Number(store(k)) || 0; if (n > old) { store(k, n); if (old || n) confetti(); } a.best = Math.max(n, old); }
var _arcViewSet = viewSet;
viewSet = function () {   // game buttons on the study set page
  var h = _arcViewSet(); if (S.prep && S.prep.active || !arcSoloCards().length) return h;
  return h.replace('<div id="modeArea">', '<div class="arc-solo"><span>' + t('arcGames') + '</span><button class="btn ghost small" data-act="arcSolo" data-m="reef">' + arcTitle('reef') + '</button><button class="btn ghost small" data-act="arcSolo" data-m="treasure">' + arcTitle('treasure') + '</button></div><div id="modeArea">');
};
VIEWS.set = viewSet;
VIEWS.arcSolo = function () { return arcPlayHTML(); };

/* ---------- live: news from the server ---------- */
var _arcShowLive = showLive, _arcShowLiveT = showLiveT, _arcViewLive = viewLive, _arcViewLiveT = viewLiveT;
function arcOld(v, cur) { return isArc(cur) && cur.gameId === v.gameId && v.ver < cur.ver; }
showLive = function (v) {
  if (!isArc(v)) { if (ARC && ARC.live) ARC = null; return _arcShowLive(v); }
  if (S.view !== 'live' || arcOld(v, S.lv)) return;
  bzClock(v); var was = S.lv; S.lv = v; liveSocket(v.classId, 'student');
  if (!v.me && v.phase !== 'done' && Date.now() - (BZ.joinAt || 0) > 2500) { BZ.joinAt = Date.now(); call('livePoll', []).then(showLive).catch(function () {}); }
  if (v.phase === 'play' && v.me && (!ARC || ARC.gameId !== v.gameId)) arcBegin(v);
  if (ARC && ARC.live && ARC.gameId === v.gameId) {
    if (v.me && ARC.mode === 'treasure' && !ARC.busy) { if (v.me.score < ARC.pearls) ARC.note = t('arcLost', { n: ARC.pearls - v.me.score }); ARC.pearls = v.me.score; }
    ARC.v = v;
  }
  if (v.phase === 'done' && isArc(was) && was.phase === 'play' && (v.result === 'win' || v.mode !== 'escape')) confetti();
  var key = [v.gameId, v.phase, S.lang, v.phase === 'play' ? !!v.me : JSON.stringify([v.nPlayers, v.top, v.total])].join('|');
  if (key !== S.lvKey) { S.lvKey = key; render(); if (v.phase === 'play' && isArc(was) && was.phase !== 'play') window.scrollTo(0, 0); } else arcPaint();
};
function arcBegin(v) {
  ARC = arcNew({ mode: v.mode, live: true, v: v, gameId: v.gameId, classId: v.classId, pearls: v.me.score, st: v.mode === 'reef' ? kelpNew(v.settings.level) : null });
  try { var s = JSON.parse(sessionStorage.getItem('sh-arc') || 'null'); if (s && s.id === v.gameId) { ARC.r = s.r; ARC.w = s.w; ARC.miss = s.miss || {}; if (s.st) ARC.st = s.st; } else { ARC.r = v.me.r; ARC.w = v.me.w; if (ARC.st) ARC.st.cleared = ARC.st.wave = v.me.score; } } catch (e) {}
  var a = ARC;
  callRetry('arcDeck', [v.classId], 5).then(function (d) { if (ARC !== a || !d) return; a.deck = d.cards; a.lang = d.lang; arcAsk(); }).catch(function (e) { toast(errText(e)); });
}
function arcSync(last) {
  var a = ARC; if (!a || !a.live || a.v.phase !== 'play') return;
  var d = { r: a.r, w: a.w, miss: a.miss, wave: a.st ? a.st.cleared : 0 };
  a.syncAt = Date.now(); call('arcSync', [a.classId, a.gameId, d]).then(showLive).catch(function () {});
}
setInterval(function () {   // clock, reports to the server, end of the game
  var v = S.view === 'live' ? S.lv : S.view === 'liveT' ? S.lt : null; if (!isArc(v) || v.phase !== 'play') return;
  var left = Math.max(0, v.endsAt - bzNow()), el = $('#arcClock'); if (el) { el.textContent = arcClock(v); el.classList.toggle('low', left < 30000); }
  if (S.view === 'live' && ARC && ARC.live) {
    if (left <= 0 && ARC.last !== v.gameId) { ARC.last = v.gameId; arcSync(); }
    else if (left > 0 && Date.now() - (ARC.syncAt || 0) > 4000) arcSync();
  }
  if (bzNow() > v.endsAt + (S.view === 'liveT' ? 1500 : 5000) && BZ.arcEnd !== v.gameId) { BZ.arcEnd = v.gameId; call('arcTime', [v.classId]).then(S.view === 'liveT' ? showLiveT : showLive).catch(function () { BZ.arcEnd = ''; }); }
}, 250);

/* ---------- student screens ---------- */
viewLive = function () {
  var v = S.lv; if (!isArc(v)) return _arcViewLive();
  if (v.phase === 'play' && v.me && ARC) return arcPlayHTML();
  var h = '<main class="wrap live arc"><div class="row"><button class="btn ghost small" data-act="home">← ' + t('back') + '</button><h1 style="flex:1;margin:0">' + arcTitle(v.mode) + '</h1></div>', how = t(ARC_NAME[v.mode] + 'How');
  if (v.phase !== 'done') return h + '<div class="panel live-wait"><p class="live-big">' + ARC_ICON[v.mode] + '</p><h2>' + t('arcWait') + '</h2><p>' + how + ' ' + sayBtn(how, S.lang) + '</p><p class="muted">' + t('liveJoined', { n: v.nPlayers }) + '</p></div></main>';
  return h + '<div class="panel live-wait"><p class="live-big">' + (v.mode === 'escape' && v.result !== 'win' ? '🌊' : '🏆') + '</p><h2>' + arcEndText(v) + '</h2>' + (v.me ? '<p class="arc-end">' + t(ARC_SCORE[v.mode]) + ': <strong>' + v.me.score + '</strong></p><p>' + t('arcYouR', { r: v.me.r }) + '</p>' : '') + (v.mode === 'escape' ? '' : bzScoresOf(v)) + '<p class="muted">' + t('liveOver') + '</p></div></main>';
};
function arcDepth(v) { var e = v.esc, part = e.stage >= e.stages ? 0 : (e.sys[0] + e.sys[1] + e.sys[2]) / (3 * e.need); return Math.max(0, Math.round(ARC_DEEP * (1 - (e.stage + part) / e.stages))); }
function arcEndText(v) { return v.mode !== 'escape' ? t('arcOver') : v.result === 'win' ? t('arcWin') : t('arcLose', { n: arcDepth(v) }); }
function bzScoresOf(v) { return v.top.length ? '<ol class="bz-scores">' + v.top.map(function (x) { return '<li' + (x.me ? ' class="me"' : '') + '><span>' + esc(x.name) + '</span><strong>' + x.score + '</strong></li>'; }).join('') + '</ol>' : ''; }
function arcPlayHTML() {
  var a = ARC, m = a.mode;
  var h = '<main class="wrap arc arc-play"><div class="arc-top"><button class="btn ghost small" data-act="' + (a.live ? 'home' : 'arcLeave') + '">← ' + t('back') + '</button><h1>' + arcTitle(m) + '</h1>' + (a.live ? '<span class="arc-clock" aria-label="' + esc(t('arcTime')) + '">⏱ <strong id="arcClock">' + arcClock(a.v) + '</strong></span>' : '') + '</div>';
  if (a.done) return h + '<div class="panel live-wait"><p class="live-big">🏆</p><h2>' + t('arcGot', { n: a.pearls }) + '</h2><p>' + t('arcYouR', { r: a.r }) + '</p><p>' + t('arcBest', { n: a.best }) + '</p><button class="btn big" data-act="arcSolo" data-m="' + m + '">↺ ' + t('arcPlayAgain') + '</button></div></main>';
  S.afterRender = function () { if (m === 'reef') kelpLoop(); arcPaint(); };
  return h + '<div class="arc-grid ' + m + '"><section class="arc-stage">' + ({ reef: arcReefHTML, treasure: arcTreasureHTML, escape: arcEscapeHTML })[m]() + '</section><section class="panel arc-q" id="arcQ" aria-live="polite">' + arcQHTML() + '</section></div></main>';
}
function arcPaint() { var a = ARC; if (!a || !$('.arc-play')) return; ({ reef: arcReefPaint, treasure: arcTreasurePaint, escape: arcEscapePaint })[a.mode](); }
function arcSet(id, html) { var el = $('#' + id); if (el && el.innerHTML !== html) el.innerHTML = html; }

/* ---------- Kelp Forest Defense ---------- */
function arcReefHTML() {
  return '<div class="arc-stats"><span>🐚 ' + t('arcShells') + ' <strong id="kShells"></strong></span><span>🌿 ' + t('arcKelpLeft') + ' <strong id="kHealth"></strong></span><span>🌊 ' + t('arcWaves') + ' <strong id="kWaves"></strong></span></div>' +
    '<div class="kelp-box"><canvas id="kelpCv" width="' + KELP.W + '" height="' + KELP.H + '" role="img" aria-label="' + esc(t('arcReef')) + '"></canvas><div id="kPads"></div></div><p class="arc-note" id="kNote" role="status"></p><div class="row" id="kCtl"></div><div id="kBuy"></div>';
}
function arcReefPaint() {
  var a = ARC, s = a.st; if (!$('#kelpCv')) return;
  arcSet('kShells', String(s.shells)); arcSet('kHealth', Math.max(0, s.health) + ' / ' + KELP.health); arcSet('kWaves', String(s.cleared));
  var name = function (k) { return t('arc' + k[0].toUpperCase() + k.slice(1)); };
  var key = JSON.stringify([s.towers && Object.keys(s.towers).map(function (p) { return [p, s.towers[p].k, s.towers[p].lv]; }), a.pad, S.lang]);
  if (key !== a.padKey || !$('#kPads').firstChild) {
    a.padKey = key; $('#kPads').innerHTML = KELP.pads.map(function (p, i) {
      var w = s.towers[i]; return '<button class="kpad' + (w ? ' on' : '') + (a.pad === i ? ' sel' : '') + '" data-act="kPad" data-i="' + i + '" style="left:' + p[0] / KELP.W * 100 + '%;top:' + p[1] / KELP.H * 100 + '%" aria-label="' + esc(t('arcSpot', { n: i + 1 }) + ': ' + (w ? name(w.k) + ', ' + t('arcLevel', { n: w.lv }) : t('arcEmpty'))) + '">' + (w ? '<small>' + '●'.repeat(w.lv) + '</small>' : '+') + '</button>'; }).join('');
  }
  arcSet('kCtl', '<button class="btn" data-act="kWave"' + (s.running ? ' disabled' : '') + '>' + (s.running ? '🌊 ' + t('arcRunning', { n: s.wave }) : '▶ ' + t('arcStart', { n: s.cleared + 1 })) + '</button><button class="btn ghost small" data-act="kFast" aria-pressed="' + (a.speed > 1) + '">⏩ ' + t('arcFast') + (a.speed > 1 ? ' ✓' : '') + '</button>');
  var w = a.pad === null ? null : s.towers[a.pad], b = '';
  if (a.pad === null) b = '<p class="muted">' + t('arcTapPad') + '</p>';
  else if (!w) b = '<div class="kbuy">' + ['star', 'diver', 'otter'].map(function (k) { var c = KELP.defs[k].cost; return '<button class="btn ghost" data-act="kBuy" data-k="' + k + '"' + (s.shells < c ? ' disabled' : '') + '><span class="ki">' + DEF_ICON[k] + '</span><span>' + name(k) + '<small>' + t('arc' + k[0].toUpperCase() + k.slice(1) + 'D') + '</small></span><strong>🐚 ' + c + '</strong></button>'; }).join('') + '</div>';
  else b = '<div class="kbuy"><span class="kname">' + DEF_ICON[w.k] + ' ' + name(w.k) + ', ' + t('arcLevel', { n: w.lv }) + '</span>' + (w.lv < 3 ? '<button class="btn" data-act="kUp"' + (s.shells < kelpUpCost(w) ? ' disabled' : '') + '>⬆ ' + t('arcUp') + ' 🐚 ' + kelpUpCost(w) + '</button>' : '<span class="kname">⭐ ' + t('arcMax') + '</span>') + '<button class="btn ghost small" data-act="kSell">' + t('arcSell') + ' (+' + kelpSell(w) + ' 🐚)</button></div>';
  arcSet('kBuy', b); arcSet('kNote', esc(a.note));
}
function kelpLoop() {
  var cv = $('#kelpCv'); if (!cv || cv.dataset.on) return; cv.dataset.on = 1;
  var dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = KELP.W * dpr; cv.height = KELP.H * dpr;
  var g = cv.getContext('2d'), last = performance.now(); g.scale(dpr, dpr);
  (function frame(now) {
    if (!document.body.contains(cv) || !ARC || !ARC.st) return;
    var a = ARC, dt = Math.min(0.25, Math.max(0, (now - last) / 1000)) * a.speed; last = now;
    if (!arcOver()) while (dt > 0) {
      var ev = kelpStep(a.st, Math.min(0.05, dt)); dt -= 0.05;
      if (ev) { a.note = ev === 'clear' ? t('arcClear', { n: a.st.cleared, s: KELP.perWave }) : t('arcDown', { n: a.st.cleared + 1 }); arcKeep(); if (!a.live && ev === 'clear') arcBest(); if (a.live) arcSync(); }
    }
    if (now - (a.paintAt || 0) > 200) { a.paintAt = now; arcReefPaint(); }
    kelpDraw(g, a, reducedMotion() ? 0 : now / 1000); requestAnimationFrame(frame);
  })(last);
}
// Extra movement, drawing only (the rules are in kelp-engine.js): pops, bites, bubbles, fish, "+20" shells
function kelpFx(a, t0) {
  var s = a.st, f = a.fx || (a.fx = { bits: [], words: [], prev: [], hp: s.health, sh: s.shells, at: t0, shake: 0 }), dt = Math.min(0.1, Math.max(0, t0 - f.at)); f.at = t0; f.shake = Math.max(0, f.shake - dt * 2);
  f.prev.forEach(function (b) {
    if (s.bugs.indexOf(b) >= 0) return; var q = kelpPos(Math.min(b.d, KELP.length)), c = { purple: '#a56be0', fast: '#d98af0', red: '#e0606e' }[b.k], n;
    if (b.hp <= 0) { for (n = 0; n < 12; n++) f.bits.push({ x: q[0], y: q[1], vx: Math.cos(n * 0.52) * (60 + n % 3 * 35), vy: Math.sin(n * 0.52) * (60 + n % 3 * 35) - 20, l: 0.6, r: 3 + n % 3, c: n % 4 ? c : '#fff' }); }
    else for (n = 0; n < 8; n++) f.bits.push({ x: 715 + n * 5, y: 325 - n % 3 * 12, vx: n * 8 - 30, vy: -40 - n * 5, l: 0.8, r: 4, c: '#a3bd3c' });
  });
  f.prev = s.bugs.slice(); if (s.health < f.hp) f.shake = 1; f.hp = s.health;
  if (s.shells > f.sh) f.words.push({ s: '+' + (s.shells - f.sh) + ' 🐚', l: 1.3 }); f.sh = s.shells;
  f.bits.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 * dt; b.l -= dt; }); f.bits = f.bits.filter(function (b) { return b.l > 0; }).slice(-200);
  f.words.forEach(function (w) { w.l -= dt; }); f.words = f.words.filter(function (w) { return w.l > 0; }).slice(-3); return f;
}
function kelpSway(t0, i, k, fx) { return Math.sin(t0 * 1.3 + i + k * 0.6) * k * 0.9 + (fx && fx.shake ? Math.sin(t0 * 40 + i) * fx.shake * k * 0.7 : 0); }
function kelpFish(g, x, y, dir, size, c, t0) { g.save(); g.translate(x, y); g.scale(dir * size, size); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 15, 6.5, 0, 0, 7); g.fill(); var w = Math.sin(t0 * 9 + y) * 4; g.beginPath(); g.moveTo(-12, 0); g.lineTo(-23, -7 + w); g.lineTo(-23, 7 + w); g.closePath(); g.fill(); g.restore(); }
function kelpDraw(g, a, t0) {
  var s = a.st, i, k, fx = t0 ? kelpFx(a, t0) : null, sea = g.createLinearGradient(0, 0, 0, KELP.H); sea.addColorStop(0, '#2585a5'); sea.addColorStop(1, '#155a75'); g.fillStyle = sea; g.fillRect(0, 0, KELP.W, KELP.H);
  g.fillStyle = 'rgba(255,255,255,.07)'; for (i = 0; i < 5; i++) { var sway = Math.sin(t0 * 0.5 + i) * 18; g.beginPath(); g.moveTo(60 + i * 170 + sway, 0); g.lineTo(130 + i * 170 + sway, 0); g.lineTo(40 + i * 170, KELP.H); g.lineTo(-60 + i * 170, KELP.H); g.fill(); }
  if (fx) {
    for (i = 0; i < 6; i++) { var dir = i % 2 ? -1 : 1, fxX = ((t0 * (16 + i * 4) + i * 170) % 900) - 50; kelpFish(g, dir > 0 ? fxX : KELP.W - fxX, 34 + i * 74 + Math.sin(t0 + i) * 6, dir, 0.8, 'rgba(190,232,245,.28)', t0); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; for (i = 0; i < 14; i++) { var up = (t0 * (18 + i % 5 * 6) + i * 61) % 480; g.beginPath(); g.arc((i * 137) % KELP.W + Math.sin(t0 * 1.5 + i) * 6, KELP.H - up, 2 + i % 3, 0, 7); g.stroke(); }
  }
  g.lineJoin = g.lineCap = 'round'; [['#a88b57', 48], ['#dcc48d', 40]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.beginPath(); KELP.path.forEach(function (p, j) { if (j) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); });
  // the kelp forest: 10 plants; each stands for 2 kelp points
  for (i = 0; i < 10; i++) {
    var x = 712 + (i % 5) * 19, base = i < 5 ? 262 : 444, tall = s.health >= i * 2 + 1 ? (i < 5 ? 225 : 160) : 14;
    g.strokeStyle = '#5b7a1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, base); for (k = 1; k <= 8; k++) g.lineTo(x + kelpSway(t0, i, k, fx), base - tall * k / 8); g.stroke();
    if (tall > 20) for (k = 2; k <= 8; k++) { var kx = x + kelpSway(t0, i, k, fx), ky = base - tall * k / 8; g.fillStyle = k % 2 ? '#8aa62f' : '#a3bd3c'; g.beginPath(); g.ellipse(kx + (k % 2 ? 8 : -8), ky, 10, 4, k % 2 ? -0.4 : 0.4, 0, 7); g.fill(); }
  }
  if (a.pad !== null) { var sel = KELP.pads[a.pad], tw = s.towers[a.pad]; g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(sel[0], sel[1], tw ? kelpRange(tw) : 100, 0, 7); g.fill(); }
  Object.keys(s.towers).forEach(function (p) { var q = KELP.pads[p], x = q[0], y = q[1], h = t0 && s.hits.filter(function (h) { return h.from === q; })[0];
    if (h) { var far = Math.hypot(h.to[0] - x, h.to[1] - y) || 1, push = Math.sin((s.t - h.t) / 0.25 * Math.PI) * 13; x += (h.to[0] - x) / far * push; y += (h.to[1] - y) / far * push; }   // jump toward the urchin
    kelpSprite(g, s.towers[p].k, x, y + (t0 ? Math.sin(t0 * 1.8 + Number(p)) * 2 : 0), t0, s.towers[p].lv); });
  s.bugs.forEach(function (b) {
    var q = kelpPos(b.d), r = { purple: 12, fast: 9, red: 18 }[b.k], c = { purple: '#6b2fa0', fast: '#b04fd8', red: '#a3202e' }[b.k];
    g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); for (var j = 0; j < 16; j++) { var an = j * Math.PI / 8 + b.d / 30; g.moveTo(q[0], q[1]); g.lineTo(q[0] + Math.cos(an) * r * 1.6, q[1] + Math.sin(an) * r * (1.6 + (t0 ? Math.sin(t0 * 7 + j * 1.9) * 0.14 : 0))); } g.stroke();
    g.fillStyle = c; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(q[0] - r * .35, q[1] - 2, r * .24, 0, 7); g.arc(q[0] + r * .35, q[1] - 2, r * .24, 0, 7); g.fill();
    if (b.hp < b.max) { g.fillStyle = '#00000088'; g.fillRect(q[0] - 16, q[1] - r * 1.6 - 9, 32, 5); g.fillStyle = '#7be08a'; g.fillRect(q[0] - 16, q[1] - r * 1.6 - 9, 32 * Math.max(0, b.hp / b.max), 5); }
  });
  s.hits.forEach(function (h) { g.strokeStyle = { star: '#ffb14a', diver: '#fff27a', otter: '#ffffff' }[h.k]; g.lineWidth = h.k === 'otter' ? 5 : 3; g.globalAlpha = 1 - (s.t - h.t) / 0.25; g.beginPath(); g.moveTo(h.from[0], h.from[1]); g.lineTo(h.to[0], h.to[1]); g.stroke(); g.beginPath(); g.arc(h.to[0], h.to[1], 6 + (s.t - h.t) * 70, 0, 7); g.stroke(); g.globalAlpha = 1; });
  if (!fx) return; fx.bits.forEach(function (b) { g.globalAlpha = Math.min(1, b.l * 2); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); }); g.globalAlpha = 1;
  g.font = '800 30px sans-serif'; g.textAlign = 'center'; fx.words.forEach(function (w) { g.globalAlpha = Math.min(1, w.l * 1.6); g.strokeStyle = '#0d3b4d'; g.lineWidth = 6; g.fillStyle = '#ffe14d'; var y = 60 + w.l * 45; g.strokeText(w.s, 400, y); g.fillText(w.s, 400, y); }); g.globalAlpha = 1;
}
function kelpSprite(g, k, x, y, t0, lv) {
  var i; g.save(); g.translate(x, y); if (lv > 1) { g.strokeStyle = lv > 2 ? '#ffe14d' : 'rgba(255,255,255,.7)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 29 + (t0 ? Math.sin(t0 * 3) * 1.5 : 0), 0, 7); g.stroke(); }
  if (k === 'star') { g.rotate(t0 * 0.3); g.strokeStyle = '#e8762c'; g.lineWidth = 6; g.beginPath(); for (i = 0; i < 16; i++) { var an = i * Math.PI / 8, cv = t0 ? Math.sin(t0 * 2.4 + i) * 0.16 : 0; g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(an) * 13, Math.sin(an) * 13, Math.cos(an + cv) * 24, Math.sin(an + cv) * 24); } g.stroke(); g.fillStyle = '#f7a14f'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); }
  if (k === 'otter') { g.fillStyle = '#6b4426'; g.beginPath(); g.arc(-13, -14, 6, 0, 7); g.arc(13, -14, 6, 0, 7); g.arc(0, 0, 21, 0, 7); g.fill(); g.fillStyle = '#d8b48a'; g.beginPath(); g.ellipse(0, 6, 15, 12, 0, 0, 7); g.fill(); g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(-8, -4, 3, 0, 7); g.arc(8, -4, 3, 0, 7); g.ellipse(0, 3, 5, 3.5, 0, 0, 7); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = 1.2; g.beginPath(); [-1, 1].forEach(function (d) { g.moveTo(d * 8, 7); g.lineTo(d * 22, 4); g.moveTo(d * 8, 9); g.lineTo(d * 22, 10); }); g.stroke(); }
  if (k === 'diver') { g.fillStyle = '#f2c230'; g.fillRect(-19, -8, 9, 28); g.fillStyle = '#20272e'; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill(); g.fillStyle = '#f1c9a5'; g.beginPath(); g.ellipse(2, 2, 13, 12, 0, 0, 7); g.fill(); g.fillStyle = '#7fd4ee'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.rect(-9, -8, 22, 11); g.fill(); g.stroke(); g.fillStyle = '#444'; g.beginPath(); g.arc(2, 9, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; for (i = 0; i < 3; i++) { g.beginPath(); g.arc(14 + i * 3, -14 - ((t0 * 14 + i * 9) % 26), 2.5 + i, 0, 7); g.fill(); } }
  g.restore();
}

/* ---------- Treasure Dive ---------- */
function seaBubbles() { for (var i = 0, h = ''; i < 12; i++) h += '<i style="left:' + (i * 37 + 5) % 97 + '%;width:' + (6 + i % 4 * 4) + 'px;animation-delay:-' + i * 0.9 + 's;animation-duration:' + (7 + i % 5) + 's"></i>'; return '<div class="seabub" aria-hidden="true">' + h + '</div>'; }
function arcTreasureHTML() { return '<div class="arc-stats"><span>🦪 ' + t('arcPearls') + ' <strong id="pN"></strong></span><span id="pLeft"></span></div><div class="dive">' + seaBubbles() + '<div id="chests"></div><p class="arc-note big" id="pNote" role="status"></p></div>'; }
function chestSVG(open, kind) {
  return '<svg viewBox="0 0 120 100" aria-hidden="true">' + (open ? '<path class="lid" d="M14 40L22 8H98L106 40Z" fill="#8a5426" stroke="#3b2210" stroke-width="4"/><path d="M18 44H102V52H18z" fill="#3b2210"/>' + (kind === 'empty' ? '<g fill="#d9f3ff" stroke="#fff">' + [40, 60, 80].map(function (x, i) { return '<circle class="puff" style="animation-delay:' + i * 0.15 + 's" cx="' + x + '" cy="40" r="' + (5 + i) + '"/>'; }).join('') + '</g>' : '<circle class="glow" cx="60" cy="40" r="44" fill="#ffe98a"/>') + (kind === 'empty' ? '' : [[36, 40], [52, 34], [68, 38], [84, 42], [60, 46], [44, 48], [76, 48]].map(function (p, i) { return '<circle class="pearl" style="--x:' + (p[0] - 60) * 0.5 + 'px;animation-delay:' + i * 0.05 + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (kind === 'big' ? 12 : 8) + '" fill="#fdf6ff" stroke="#b9a3c9" stroke-width="2"/>'; }).join('')) : '<path d="M12 46C12 20 28 12 60 12S108 20 108 46Z" fill="#a4672f" stroke="#3b2210" stroke-width="4"/>') +
    '<rect x="12" y="46" width="96" height="44" rx="4" fill="#a4672f" stroke="#3b2210" stroke-width="4"/><path d="M30 48V88M90 48V88" stroke="#e2b23c" stroke-width="7"/><rect x="50" y="40" width="20" height="22" rx="4" fill="#e2b23c" stroke="#3b2210" stroke-width="3"/></svg>';
}
function arcChests() {
  var q = ARC.q, on = q && q.state === 'chest'; arcSet('chests', [0, 1, 2].map(function (i) { var mine = q && q.chest === i; return '<button class="chest' + (mine ? ' mine' : '') + '" data-act="arcChest" data-i="' + i + '"' + (on ? '' : ' disabled') + ' aria-label="' + esc(t('arcChestN', { n: i + 1 })) + '">' + chestSVG(mine && q.got, q && q.got && q.got.kind) + '</button>'; }).join(''));
}
// the pearl number counts up or down to its new value
function arcCount(id, to) {
  var el = $('#' + id); if (!el) return; var first = !el.textContent, from = Number(el.getAttribute('data-n')); if (!first && from === to) return; el.setAttribute('data-n', to);
  if (first || reducedMotion()) { el.textContent = to; return; }
  var t1 = performance.now(); (function f(now) { if (!document.body.contains(el) || el.getAttribute('data-n') !== String(to)) return; var p = Math.min(1, Math.max(0, (now - t1) / 700)); el.textContent = Math.round(from + (to - from) * p); if (p < 1) requestAnimationFrame(f); })(t1);
}
function arcTreasurePaint() { var a = ARC, q = a.q; arcChests(); arcCount('pN', a.pearls); arcSet('pLeft', a.live ? '' : t('arcLeft', { n: Math.max(0, ARC_SOLO_Q - a.r - a.w) })); arcSet('pNote', esc(a.note || (q && q.state === 'chest' ? t('arcChest') : t('arcAnswerFirst')))); }
function arcOpen(i) {
  var a = ARC, q = a.q; if (!q || q.state !== 'chest' || a.busy || arcOver()) return; q.chest = i; a.busy = true;
  var show = function (got) {
    a.busy = false; if (ARC !== a) return; q.got = got; q.state = 'got';
    a.note = { pearls: t('arcGot', { n: got.n }), big: t('arcBig', { n: got.n }), empty: t('arcNone'), double: t('arcDouble', { n: got.n }), steal: t('arcSteal', { n: got.n }) }[got.kind] + (got.boost ? ' ' + t('arcBoost') : '');
    arcQ(true); arcPaint();
  };
  if (!a.live) {   // alone: the same chests, opened here
    var list = [['pearls', 10, 20], ['pearls', 20, 26], ['pearls', 30, 22], ['pearls', 50, 12], ['big', 100, 4], ['empty', 0, 8], ['double', 0, 8]], x = Math.random() * 100, c = list[0];
    for (var j = 0; j < list.length; j++) { c = list[j]; x -= c[2]; if (x < 0) break; }
    var n = c[0] === 'double' ? Math.max(10, Math.min(100, a.pearls)) : c[1]; a.pearls += n; show({ kind: c[0], n: n }); return;
  }
  arcPaint();
  var go = function (tries) {
    call('arcChest', [a.classId, a.gameId]).then(function (x) {
      if (x.slow && tries) { setTimeout(function () { go(tries - 1); }, 900); return; }
      if (!x.got) { a.busy = false; q.chest = undefined; showLive(x.v); return; }
      if (x.v.me) a.pearls = x.v.me.score; show(x.got); a.busy = true; showLive(x.v); a.busy = false;
    }).catch(function () { a.busy = false; q.chest = undefined; arcPaint(); toast(t('saveFail')); });
  }; go(3);
}

/* ---------- Escape the Deep ---------- */
function arcSubHTML() {   // the ocean from 800 m up to the surface; #subY moves up as the crew adds energy
  return '<div class="sub-box"><svg viewBox="0 0 420 430" role="img" aria-label="' + esc(t('arcEscape')) + '"><rect x="-900" width="2220" height="430" fill="#bfe6f5"/>' +
    [['#3fa3c7', 50], ['#1f7ea6', 140], ['#125a80', 230], ['#0a3856', 320]].map(function (b) { return '<rect x="-900" y="' + b[1] + '" width="2220" height="' + (430 - b[1]) + '" fill="' + b[0] + '"/>'; }).join('') + '<path d="M-884 50' + 'q26-14 52 0t52 0'.repeat(21) + '" fill="none" stroke="#fff" stroke-width="5"/>' +
    [0, 200, 400, 600, 800].map(function (d) { return '<text x="10" y="' + (62 + d / 800 * 340) + '" font-size="17" font-weight="700" fill="#fff">' + (d ? d + ' m' : '') + '</text>'; }).join('') + '<path d="M-900 430V416H0q60-20 120-6t130 2 170-10H1320v30z" fill="#071f30"/>' +
    [[60, 120, 0], [330, 205, 3], [90, 300, 6]].map(function (f) { return '<g class="subfish" style="animation-delay:-' + f[2] * 3 + 's;animation-duration:' + (24 + f[2] * 2) + 's"><g transform="translate(' + f[0] + ' ' + f[1] + ')" fill="#ffffff" opacity=".28"><ellipse rx="13" ry="6"/><path d="M-10 0l-11-7v14z"/><ellipse cx="-46" cy="16" rx="10" ry="5"/><path d="M-54 16l-9-6v12z"/></g></g>'; }).join('') +
    '<g id="subY" style="transform:translateY(352px)"><g class="subbob"><path class="beam" d="M130 0L-20 -46V56z" fill="#fff6b8"/><g fill="none" stroke="#dff5ff" stroke-width="2.5">' + [0, 1, 2, 3, 4].map(function (i) { return '<circle class="subbub" style="animation-delay:-' + i * 0.5 + 's" cx="' + (352 + i * 7) + '" cy="' + (i % 2 * 8 - 4) + '" r="' + (4 + i % 3 * 2) + '"/>'; }).join('') + '</g><path class="prop" d="M322 -14l36-20v52l-36-20z" fill="#d99a14"/><rect x="205" y="-46" width="42" height="26" rx="6" fill="#f5c02e" stroke="#5a4205" stroke-width="4"/><path d="M226 -46v-18h18" fill="none" stroke="#5a4205" stroke-width="6"/><ellipse cx="230" cy="0" rx="102" ry="32" fill="#f5c02e" stroke="#5a4205" stroke-width="5"/><circle cx="178" r="12" fill="#c9f0ff" stroke="#5a4205" stroke-width="5"/><circle cx="222" r="12" fill="#c9f0ff" stroke="#5a4205" stroke-width="5"/><circle cx="266" r="12" fill="#c9f0ff" stroke="#5a4205" stroke-width="5"/></g></g></svg></div>';
}
function arcBars(v) {
  var e = v.esc; return '<div class="arc-bars">' + [0, 1, 2].map(function (i) { return '<div class="arc-bar' + (e.sys[i] >= e.need ? ' full' : '') + '"><span>' + ['💧', '⚙️', '🫧'][i] + ' ' + t('arcSys' + i) + '</span><div class="bz-track"><i style="width:' + Math.min(100, e.sys[i] / e.need * 100) + '%"></i></div><strong>' + e.sys[i] + ' / ' + e.need + '</strong></div>'; }).join('') + '</div><p class="arc-crew">👥 ' + (e.bonus ? '🎉 ' + t('arcCrewY') : t('arcCrew', { n: e.helped, t: v.nHere }) + '<br><small>' + t('arcCrewB') + '</small>') + '</p>';
}
function arcEscapeHTML() { return '<div class="arc-stats"><span>' + t('arcDepth') + ' <strong id="eDepth"></strong></span><span>⚡ ' + t('arcYours') + ' <strong id="eMine"></strong></span></div><div class="esc-row">' + arcSubHTML() + '<div id="eBars"></div></div>'; }
// the energy bars slide to their new length
function arcFill(id, html) {
  var el = $('#' + id); if (!el || el._h === html) return; var old = [].map.call(el.querySelectorAll('.bz-track i'), function (x) { return x.style.width; }); el._h = html; el.innerHTML = html;
  if (!old.length || reducedMotion()) return;
  [].forEach.call(el.querySelectorAll('.bz-track i'), function (x, i) { var w = x.style.width; if (w === old[i]) return; x.style.width = old[i]; x.offsetWidth; x.style.transition = 'width .7s ease-out'; x.style.width = w; if (parseFloat(w) > parseFloat(old[i])) x.parentNode.parentNode.classList.add('zap'); });
}
function arcSubMove(v) { var d = arcDepth(v), g = $('#subY'); if (g) g.style.transform = 'translateY(' + (58 + d / ARC_DEEP * 294) + 'px)'; arcSet('eDepth', d + ' m'); arcFill('eBars', arcBars(v)); }
function arcEscapePaint() { var a = ARC; if (!a.v.esc) return; arcSubMove(a.v); arcSet('eMine', String(a.v.me ? a.v.me.score : 0)); }
function arcSend(i) {
  var a = ARC, q = a.q; if (!q || q.state !== 'power' || arcOver()) return; q.state = 'sent'; arcQ();
  var before = a.v.me ? a.v.me.score : 0, go = function (tries) {
    call('arcPower', [a.classId, a.gameId, i]).then(function (v) { if (isArc(v) && v.gameId === a.gameId && v.phase === 'play' && v.me && v.me.score <= before && tries) { setTimeout(function () { go(tries - 1); }, 900); return; } showLive(v); }).catch(function () { if (tries) setTimeout(function () { go(tries - 1); }, 1500); });
  }; go(3); arcLater(q, 1000);
}

/* ---------- teacher (projector) ---------- */
showLiveT = function (v) {
  if (!isArc(v)) return _arcShowLiveT(v);
  if (S.view !== 'liveT' || arcOld(v, S.lt)) return;
  bzClock(v); var was = S.lt; S.lt = v; liveSocket(S.classId, 'teacher');
  if (v.phase === 'done' && isArc(was) && was.phase === 'play' && (v.result === 'win' || v.mode !== 'escape')) confetti();
  var key = JSON.stringify([v, S.lang], function (k, x) { return k === 'now' || k === 'ver' || (v.phase === 'play' && v.mode === 'escape' && (k === 'esc' || k === 'total' || k === 'stats' || k === 'score')) ? undefined : x; });
  if (key !== S.ltKey) { S.ltKey = key; var open = !!$('.arc-people[open]'); S.afterRender = function () { var p = $('.arc-people'); if (p && open) p.open = true; if (S.lt.esc && S.lt.phase === 'play') arcSubMove(S.lt); }; render(); } else if (v.esc) arcSubMove(v);
};
viewLiveT = function () {
  var v = S.lt;
  if (!v) return _arcViewLiveT().replace('🔔 Quick Buzz</button>', '🔔 Quick Buzz</button> <button class="btn" data-act="arcSetup">🕹 Arcade games</button>');
  if (!isArc(v)) return _arcViewLiveT();
  var c = tData().classes.filter(function (x) { return x.classId === S.classId; })[0] || { name: '' }, m = v.mode, here = v.players.filter(function (p) { return p.here; });
  var h = '<main class="wrap live-t bz arc"><div class="row"><button class="btn ghost small" data-act="liveBackToClass">← ' + esc(c.name) + '</button><span style="flex:1"></span>' + (v.phase === 'play' ? '<button class="btn ghost small" data-act="arcEnd">■ End game</button>' : '') + '<button class="btn danger small" data-act="liveClose">✕ Close game</button></div>';
  if (v.phase === 'lobby') return h + '<h1 class="live-title">' + arcTitle(m) + '</h1><p class="live-sub">' + esc(v.setTitle) + ' · ' + esc(c.name) + (v.periods.length ? ' · Period ' + esc(v.periods.join(', ')) : '') + ' · ' + v.settings.minutes + ' minutes</p><div class="panel live-join"><p class="arc-how">' + t(ARC_NAME[m] + 'How') + '</p><p class="live-step">Students: open <strong>Study Cards</strong> and tap <strong>🎮 Join live game</strong></p><p class="live-count">' + here.length + '</p><p>students joined</p>' + lobbyNames(v.players) + '<div class="row" style="justify-content:center"><button class="btn big" data-act="liveGo"' + (here.length ? '' : ' disabled') + '>▶ Start</button></div></div></main>';
  var totals = '<div class="arc-totals"><div><strong>' + v.total.r + '</strong>right answers</div>' + (m === 'escape' ? '' : '<div><strong>' + v.total.score + '</strong>' + (m === 'reef' ? 'waves cleared by the class' : 'pearls found by the class') + '</div>') + '<div><strong>' + v.nHere + '</strong>students playing</div></div>';
  if (v.phase === 'done') return h + '<div class="panel" style="text-align:center"><p class="live-emoji">' + (v.mode === 'escape' && v.result !== 'win' ? '🌊' : '🏆') + '</p><h2 class="live-win">' + (m === 'escape' ? arcEndText(v) : 'Time is up!') + '</h2>' + totals + '</div>' + (m !== 'escape' && v.top.length ? '<div class="panel"><h2 style="margin-top:0">' + (m === 'reef' ? 'Most waves cleared' : 'Most pearls') + '</h2>' + bzScoresOf(v) + '</div>' : '') +
    '<div class="row" style="justify-content:center"><button class="btn big" data-act="liveGo">↺ Play again</button><button class="btn ghost big" data-act="arcSetup">⚙ Change game or settings</button></div>' + participationHTML(v).replace(/<p class="muted small">0 right.*?<\/p>/, '') + '<p class="muted" style="text-align:center">Results and the most missed questions are saved as a report on the class page.</p></main>';
  return h + '<div class="arc-top big"><h1>' + arcTitle(m) + '</h1><span class="arc-clock">⏱ <strong id="arcClock">' + arcClock(v) + '</strong></span></div>' +
    (m === 'escape' ? '<div class="esc-row big">' + arcSubHTML() + '<div><p class="esc-depth">' + t('arcDepth') + ' <strong id="eDepth"></strong></p><div id="eBars"></div></div></div>' : '<div class="panel"><p class="arc-how">' + t(ARC_NAME[m] + 'How') + '</p>' + totals + '</div>' + (v.settings.hide ? '<p class="muted" style="text-align:center">🙈 Scores are hidden until the end.</p>' : '<div class="panel">' + (bzScoresOf(v) || '<p class="muted">No points yet</p>') + '</div>')) +
    '<details class="panel arc-people"><summary>Students (' + v.players.length + ') · take out someone who left</summary>' + v.players.map(function (p) { return '<span class="' + (p.here ? '' : 'away') + '">' + esc(p.name) + '</span> <button class="btn ghost small" data-act="liveKick" data-email="' + esc(p.email) + '" aria-label="Take ' + esc(p.name) + ' out">✕</button>'; }).join(' · ') + '</details></main>';
};
VIEWS.live = viewLive; VIEWS.liveT = viewLiveT;

/* ---------- setup ---------- */
function arcSetupModal() {
  var c = tData().classes.filter(function (x) { return x.classId === S.classId; })[0], o = {}; try { o = JSON.parse(store('sh-arcade') || '{}') || {}; } catch (e) {}
  var given = tData().assign.filter(function (a) { return a.classId === c.classId; }).map(function (a) { return a.setId; });
  var sets = tData().sets.filter(function (s) { return !s.archived && s.count >= 4; }).sort(function (a, b) { return (given.indexOf(b.setId) >= 0) - (given.indexOf(a.setId) >= 0) || a.title.localeCompare(b.title); });
  if (!sets.length) { toast('Make a study set with at least 4 cards first.'); return; }
  var pers = (c.periods || '').split(/[,;]+/).map(function (x) { return x.trim(); }).filter(String);
  var sel = function (n, label, list, d) { var cur = String(o[n] === undefined ? d : o[n]); return '<label class="field" style="flex:1;min-width:150px"><span>' + label + '</span><select name="' + n + '">' + list.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === cur ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; };
  var game = function (m, d) { return '<label class="choice" style="flex:1;min-width:210px;align-items:flex-start"><input type="radio" name="mode" value="' + m + '"' + ((o.mode || 'reef') === m ? ' checked' : '') + '><span><strong>' + ARC_ICON[m] + ' ' + T[ARC_NAME[m]][0] + '</strong><br><small>' + d + '</small></span></label>'; };
  modal('<h2>🕹 Arcade games: ' + esc(c.name) + '</h2><form data-form="arcSetup"><fieldset style="border:0;padding:0;margin:0 0 8px"><legend style="font-weight:500">Game</legend><div class="row" style="align-items:stretch">' +
    game('reef', 'Each student defends their own kelp forest. Right answers buy protectors.') + game('treasure', 'Right answers open treasure chests. Mostly luck, so anyone can win.') + game('escape', 'The whole class powers one submarine. Everyone wins or loses together.') + '</div></fieldset>' +
    sel('setId', 'Study set', sets.map(function (s) { return [esc(s.setId), esc(s.title) + ' (' + s.count + ' cards)' + (given.indexOf(s.setId) >= 0 ? '' : ' · not assigned')]; }), '') +
    '<div class="row">' + sel('pool', 'Cards', [['quiz', 'Quiz cards (if 4+ are ticked)'], ['all', 'All cards']], 'quiz') + sel('answerWith', 'Students answer with', [['term', 'Term'], ['def', 'Definition']], 'term') + sel('minutes', 'Time', [[5, '5 minutes'], [8, '8 minutes'], [10, '10 minutes'], [15, '15 minutes'], [20, '20 minutes']], 10) + '</div>' +
    '<div id="arcLevel">' + sel('level', 'How hard', [['easy', 'Easier'], ['normal', 'Normal'], ['hard', 'Harder']], 'normal') + '</div>' +
    '<div id="arcSteal"><label class="choice"><input type="checkbox" name="steal"' + (o.steal ? ' checked' : '') + '> 🏴‍☠️ Stealing: some chests take pearls from another student. Only from someone who has more, and never by name</label></div>' +
    '<div id="arcHide"><label class="choice"><input type="checkbox" name="hide"' + (o.hide === false ? '' : ' checked') + '> 🙈 Hidden scores: students see only their own score until the end</label></div>' +
    (pers.length ? '<fieldset style="border:0;padding:0;margin:8px 0"><legend style="font-weight:500">Which period is playing? (none ticked = everyone in the class)</legend><div class="row">' + pers.map(function (p) { return '<label class="choice" style="flex:1;min-width:110px"><input type="checkbox" name="period" value="' + esc(p) + '"> Period ' + esc(p) + '</label>'; }).join('') + '</div></fieldset>' : '') +
    '<div class="row" style="margin-top:12px"><button class="btn big" type="submit">▶ Open the game</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>', { tone: 'wide' });
  arcForm();
}
function arcForm() { var f = $('[data-form=arcSetup]'); if (!f) return; var m = f.querySelector('[name=mode]:checked').value; $('#arcLevel').hidden = m === 'treasure'; $('#arcSteal').hidden = m !== 'treasure'; $('#arcHide').hidden = m === 'escape'; }
document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('[data-form=arcSetup]')) arcForm(); });
document.addEventListener('submit', function (e) {
  var f = e.target; if (f.getAttribute('data-form') !== 'arcSetup') return; e.preventDefault(); e.stopImmediatePropagation();
  var o = { mode: f.querySelector('[name=mode]:checked').value }, sb = f.querySelector('button[type=submit]');
  ['setId', 'pool', 'answerWith', 'minutes', 'level'].forEach(function (n) { o[n] = f.querySelector('[name=' + n + ']').value; }); ['steal', 'hide'].forEach(function (n) { o[n] = f.querySelector('[name=' + n + ']').checked; });
  store('sh-arcade', JSON.stringify(o)); o.periods = [].map.call(f.querySelectorAll('[name=period]:checked'), function (x) { return x.value; }); sb.disabled = true;
  callRetry('arcStart', [S.classId, o]).then(function (v) { closeModal(); S.liveOn = true; S.lt = null; goLiveTeacher(); showLiveT(v); }).catch(function (x) { sb.disabled = false; toast(errText(x)); });
}, true);
function arcI(el) { return Number(el.getAttribute('data-i')); }
Object.assign(ACT, {
  arcSetup: function () { arcSetupModal(); },
  arcEnd: function () { askConfirm('End the game now? Scores so far are saved.', 'End game', 'Keep playing', function () { closeModal(); callRetry('liveEnd', [S.classId, false]).then(showLiveT).catch(function (e) { toast(errText(e)); }); }); },
  arcPick: function (el) { arcPick(arcI(el)); }, arcNext: function () { arcGoOn(); }, arcChest: function (el) { arcOpen(arcI(el)); }, arcPower: function (el) { arcSend(arcI(el)); },
  arcSolo: function (el) { arcSoloStart(el.getAttribute('data-m')); }, arcLeave: function () { if (ARC && ARC.mode === 'reef') arcBest(); ARC = null; S.view = 'set'; render(); },
  kPad: function (el) { var i = arcI(el); ARC.pad = ARC.pad === i ? null : i; arcReefPaint(); var p = document.querySelector('.kpad[data-i="' + i + '"]'); if (p) p.focus({ preventScroll: true }); },
  kBuy: function (el) { if (kelpBuy(ARC.st, ARC.pad, el.getAttribute('data-k'))) { arcKeep(); arcReefPaint(); } }, kUp: function () { if (kelpUp(ARC.st, ARC.pad)) { arcKeep(); arcReefPaint(); } }, kSell: function () { if (kelpRemove(ARC.st, ARC.pad)) { arcKeep(); arcReefPaint(); } },
  kWave: function () { if (arcOver()) return; ARC.note = ''; kelpStart(ARC.st); arcReefPaint(); }, kFast: function () { ARC.speed = ARC.speed > 1 ? 1 : 2; arcReefPaint(); }
});
// number keys 1-4 answer the question
document.addEventListener('keydown', function (e) { var n = Number(e.key); if (ARC && $('.arc-play') && $('#modal').hidden && ARC.q && n >= 1 && n <= ARC.q.opts.length && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); arcPick(n - 1); } });
if (/^(localhost|127\.)/.test(location.hostname)) Object.defineProperties(window, { ARC_: { get: function () { return ARC; } }, BZ_: { get: function () { return BZ; } } });   // tests on a test computer only
