/* =================================================================
 * QUICK BUZZ (screens). Rules and scoring are on the server: functions/_lib/buzz.js
 *  Teacher: class page -> "Quick Buzz" -> projector screen.  Students: "Join live game" -> big buzzer.
 *  Fairness switches: fair buzz (drawing), everyone answers, hidden scores, class goal.
 *  It uses the live game's lobby, team screens and real-time connection; the playing screens are here.
 * ================================================================= */
Object.assign(T, {
  bzTitle: ["Quick Buzz", "Quick Buzz", "Quick Buzz"],
  bzHow: ["Read the question. Tap the buzzer first to answer it!", "Lee la pregunta. ¡Toca el botón primero para contestar!", "Đọc câu hỏi. Bấm chuông trước để trả lời!"],
  bzWait: ["You're in! Waiting for the game to start…", "¡Ya estás dentro! Esperando a que empiece el juego…", "Bạn đã vào! Đang chờ trò chơi bắt đầu…"],
  bzQ: ["Question {n} of {t}", "Pregunta {n} de {t}", "Câu {n} / {t}"],
  bzPts: ["Your points: {n}", "Tus puntos: {n}", "Điểm của bạn: {n}"],
  bzTeamPts: ["Team points: {n}", "Puntos del equipo: {n}", "Điểm của đội: {n}"],
  bzReady: ["Read first…", "Primero lee…", "Hãy đọc trước…"],
  bzBuzz: ["BUZZ!", "¡YA!", "BẤM!"],
  bzNext: ["Buzz to be next", "Toca para ser el siguiente", "Bấm để là người tiếp theo"],
  bzSent: ["You buzzed! You are number {n} in line.", "¡Listo! Eres el número {n} en la fila.", "Bạn đã bấm! Bạn đứng thứ {n}."],
  bzSending: ["Buzzed! Checking who was first…", "¡Listo! Viendo quién fue primero…", "Đã bấm! Đang xem ai bấm trước…"],
  bzYou: ["Your turn! Pick the answer.", "¡Tu turno! Elige la respuesta.", "Đến lượt bạn! Chọn đáp án."],
  bzYouSay: ["Your turn! Say your answer out loud.", "¡Tu turno! Di tu respuesta en voz alta.", "Đến lượt bạn! Hãy nói to câu trả lời."],
  bzOther: ["{n} is answering…", "{n} está contestando…", "{n} đang trả lời…"],
  bzMissed: ["Not this time. Watch for the next question!", "Esta vez no. ¡Prepárate para la siguiente!", "Lần này chưa đúng. Chờ câu tiếp theo nhé!"],
  bzTeamMissed: ["Your team already tried this one. Get ready for the next question!", "Tu equipo ya lo intentó. ¡Prepárate para la siguiente!", "Đội bạn đã trả lời câu này. Chuẩn bị cho câu tiếp theo!"],
  bzRest: ["You won 2 in a row! Rest for this question.", "¡Ganaste 2 seguidas! Descansa en esta pregunta.", "Bạn thắng 2 câu liên tiếp! Hãy nghỉ câu này."],
  bzWon: ["Correct! +1 point", "¡Correcto! +1 punto", "Đúng rồi! +1 điểm"],
  bzWho: ["{n} got it!", "¡{n} acertó!", "{n} trả lời đúng!"],
  bzNobody: ["Nobody got this one.", "Nadie acertó esta vez.", "Không ai trả lời đúng."],
  bzAloud: ["Listen to your teacher's question.", "Escucha la pregunta de tu maestro/a.", "Hãy nghe câu hỏi của giáo viên."],
  bzLocked: ["Wait… the buzzer opens soon.", "Espera… el botón se abre pronto.", "Chờ chút… chuông sắp mở."],
  bzIWon: ["You won! 🎉", "¡Ganaste! 🎉", "Bạn đã thắng! 🎉"],
  bzHowFair: ["Read the question, then buzz. You do not have to be the fastest!", "Lee la pregunta y toca el botón. ¡No tienes que ser el más rápido!", "Đọc câu hỏi rồi bấm chuông. Bạn không cần phải nhanh nhất!"],
  bzNoRush: ["No rush! Everyone who buzzes is in the drawing.", "¡Sin prisa! Todos los que tocan entran al sorteo.", "Không cần vội! Ai bấm cũng được bốc thăm."],
  bzInDraw: ["You're in the drawing!", "¡Estás en el sorteo!", "Bạn đã vào lượt bốc thăm!"],
  bzPickAll: ["Everyone answers! Pick your answer.", "¡Todos contestan! Elige tu respuesta.", "Tất cả cùng trả lời! Hãy chọn đáp án."],
  bzTurnBonus: ["You have the turn! A right answer is worth 2 points.", "¡Es tu turno! Una respuesta correcta vale 2 puntos.", "Đến lượt bạn! Trả lời đúng được 2 điểm."],
  bzHasTurn: ["{n} has the turn.", "Es el turno de {n}.", "Đến lượt {n}."],
  bzPicked: ["Answer saved. Waiting for the class…", "Respuesta guardada. Esperando a la clase…", "Đã lưu đáp án. Đang chờ cả lớp…"],
  bzGain1: ["Correct! +1 point", "¡Correcto! +1 punto", "Đúng rồi! +1 điểm"],
  bzGain2: ["Correct, and you had the turn! +2 points", "¡Correcto, y era tu turno! +2 puntos", "Đúng rồi, và đó là lượt của bạn! +2 điểm"],
  bzMiss1: ["Not this time. You can get the next one!", "Esta vez no. ¡Puedes lograr la siguiente!", "Lần này chưa đúng. Bạn sẽ làm được câu sau!"],
  bzNoPick: ["No answer this time. Try the next one!", "Sin respuesta esta vez. ¡Intenta la siguiente!", "Lần này chưa có đáp án. Hãy thử câu sau!"],
  bzClassGoal: ["Class goal", "Meta de la clase", "Mục tiêu của lớp"],
  bzGoalMet: ["The class reached the goal!", "¡La clase logró la meta!", "Cả lớp đã đạt mục tiêu!"],
  bzWinner: ["Winner: {n}", "Ganador: {n}", "Người thắng: {n}"]
});
var BZ = { drawn: '', off: null, img: {}, asked: {}, sent: '', timedOut: '', stage: '' };
function isBz(v) { return !!(v && v.kind === 'buzz'); }
function bzNow() { return Date.now() + (BZ.off || 0); }           // the server's clock
function bzGame() { return S.view === 'live' ? S.lv : S.view === 'liveT' ? S.lt : null; }
// 'wait' = buzzers locked, 'open' = buzz now, 'turn' = one student is answering, 'pick' = everyone is answering, 'over' = answer shown
function bzStage(r) { return !r ? '' : r.over ? 'over' : r.picking ? 'pick' : r.turn ? 'turn' : !r.openAt || bzNow() < r.openAt ? 'wait' : 'open'; }

/* ---------- new information from the server ---------- */
// Messages can arrive out of order when everyone buzzes at once: skip one that is older than what is shown
function bzOld(v, cur) { return isBz(cur) && cur.gameId === v.gameId && (v.ver < cur.ver || v.ver === cur.ver && v.nb < cur.nb); }
function bzKey(v) { return JSON.stringify([v, S.lang, bzStage(v.r), BZ.sent, Object.keys(BZ.img).length], function (k, x) { return k === 'now' || k === 'ver' || k === 'nb' || (k === 'here' && S.view === 'live') ? undefined : x; }); }
function bzClock(v) { var o = v.now - Date.now(); BZ.off = BZ.off === null ? o : Math.max(BZ.off, o); }
var _bzShowLive = showLive, _bzShowLiveT = showLiveT, _bzViewLive = viewLive, _bzViewLiveT = viewLiveT;
showLive = function (v) {
  if (!isBz(v)) return _bzShowLive(v);
  if (S.view !== 'live' || bzOld(v, S.lv)) return;
  bzClock(v);
  if (isBz(S.lv) && (v.phase === 'done' && v.iWon && S.lv.phase === 'buzz' || bzGoalNow(v, S.lv))) confetti();
  if (BZ.sent && (!v.r || BZ.sent !== v.gameId + v.r.n || v.r.mine && (v.r.picking || v.r.mine.pos || v.r.mine.missed))) BZ.sent = '';
  S.lv = v; bzImages(v, v.classId); bzDraw('lvKey', v); liveSocket(v.classId, 'student');
  // a new game just opened and I am not in it yet: check in now instead of at the next slow check
  if (v.myPts === undefined && v.phase !== 'done' && Date.now() - (BZ.joinAt || 0) > 2500) { BZ.joinAt = Date.now(); call('livePoll', []).then(showLive).catch(function () {}); }
};
showLiveT = function (v) {
  if (!isBz(v)) return _bzShowLiveT(v);
  if (S.view !== 'liveT' || bzOld(v, S.lt)) return;
  bzClock(v);
  bzVoice(v, S.lt);
  if (isBz(S.lt) && (v.phase === 'done' && v.winners.length && S.lt.phase === 'buzz' || bzGoalNow(v, S.lt))) confetti();
  S.lt = v; bzImages(v, S.classId); bzDraw('ltKey', v); liveSocket(S.classId, 'teacher');
};
// Projector read-aloud: the question (and the choices, once they show). Pressing a button or the "auto" setting starts it.
function bzSpeak(r, lang) { speak(lang === 'es' && r.es || lang === 'vi' && r.vi || r.prompt, lang || r.lang); }
function bzVoice(v, old) {
  var r = v.r, o = isBz(old) && old.gameId === v.gameId ? old.r : null;
  if (!('speechSynthesis' in window) || (o && r && o.n === r.n && o.over === r.over) || (!r && !o)) return;
  speechSynthesis.cancel();                       // new question or answer shown: stop the old voice
  if (v.settings.speak && v.phase === 'buzz' && r && !r.over && !r.aloud && r.prompt && (!o || o.n !== r.n)) bzSpeak(r);
}
function bzVoiceBtns(r) {
  if (r.aloud || !r.prompt || r.over) return '';
  var b = function (lang, label) { return '<button class="btn ghost small" data-act="bzSay" data-l="' + lang + '">🔊 ' + label + '</button>'; };
  return '<div class="row bz-ctl">' + b('', 'Read aloud') + (r.es ? b('es', 'Español') : '') + (r.vi ? b('vi', 'Tiếng Việt') : '') + '</div>';
}
function bzGoalNow(v, old) { return v.goal && old.gameId === v.gameId && v.classPts >= v.goal && old.classPts < v.goal; }   // the class goal was just reached
function bzDraw(slot, v) { var k = bzKey(v); if (k === S[slot]) return; S[slot] = k; render(); bzTick(); bzScroll(v); }
// Phones: go to the top for a new question, and down to the choices when it is time to answer
function bzScroll(v) {
  if (S.view !== 'live' || !v.r) return;
  var tap = !!$('.bz-opts button'), spot = v.gameId + v.r.n + tap; if (BZ.spot === spot) return;
  var newQ = (BZ.spot || '').indexOf(v.gameId + v.r.n) !== 0; BZ.spot = spot;
  if (tap) $('.bz-opts').scrollIntoView({ block: 'nearest' }); else if (newQ) window.scrollTo(0, 0);
}
// Card pictures are loaded once per screen
function bzImages(v, classId) {
  if (!v.r) return;
  [v.r.img, v.r.imgAfter].forEach(function (id) {
    if (!id || BZ.asked[id]) return;
    BZ.asked[id] = 1;
    callRetry('buzzImage', [classId, id]).then(function (d) { if (d) { BZ.img[id] = d; bzRefresh(); } }).catch(function () { delete BZ.asked[id]; });
  });
}
function bzRefresh() { var v = bzGame(); if (isBz(v)) bzDraw(S.view === 'live' ? 'lvKey' : 'ltKey', v); }

/* ---------- countdowns (5 times a second; only changes small parts of the page) ---------- */
function bzTick() {
  var v = bzGame(); if (!isBz(v) || !v.r || v.phase !== 'buzz') return;
  var r = v.r, el, now = bzNow();
  if (bzStage(r) === 'wait' && r.openAt) { el = $('#bzCount'); if (el) el.textContent = Math.max(1, Math.ceil((r.openAt - now) / 1000)); }
  if (r.drawAt && bzStage(r) === 'open') {
    el = $('#bzDrawIn'); if (el) el.textContent = Math.max(0, Math.ceil((r.drawAt - now) / 1000));
    // the drawing is over: the projector tells the server; students' screens are the backup
    var did = v.gameId + r.n + r.drawAt;
    if (BZ.drawn !== did && now > r.drawAt + (S.view === 'liveT' ? 150 : 1500)) {
      BZ.drawn = did; call('buzzDraw', [v.classId, r.n]).then(S.view === 'liveT' ? showLiveT : showLive).catch(function () { BZ.drawn = ''; });
    }
  }
  if (r.turn && r.turn.deadline && !r.over) {
    var left = Math.max(0, r.turn.deadline - now);
    el = $('#bzBar'); if (el) el.style.width = Math.min(100, left / (v.settings.answerSec * 10)) + '%';
    el = $('#bzLeft'); if (el) el.textContent = Math.ceil(left / 1000);
    // time is up: the projector tells the server; the student's own screen is the backup
    var id = v.gameId + r.n + r.turn.deadline;
    if (BZ.timedOut !== id && (S.view === 'liveT' ? now > r.turn.deadline + 400 : (r.turn.me || r.picking) && now > r.turn.deadline + 1500)) {
      BZ.timedOut = id;
      call('buzzTimeout', [v.classId, r.n]).then(S.view === 'liveT' ? showLiveT : showLive).catch(function () { BZ.timedOut = ''; });
    }
  }
}
setInterval(function () { bzTick(); bzRefresh(); }, 200);

/* ---------- pieces both screens use ---------- */
function bzPic(id) { return id && BZ.img[id] ? '<img class="bz-img" src="' + esc(BZ.img[id]) + '" alt="' + esc(t('picture')) + '">' : ''; }
function bzTimer(v) { return v.r.turn && v.r.turn.deadline ? '<div class="bz-time"><div class="bz-track"><i id="bzBar"></i></div><strong><span id="bzLeft"></span> s</strong></div>' : ''; }
function bzQNo(v) { return v.r.aloud ? '🗣' : t('bzQ', { n: v.shown, t: v.total }); }
function bzOpts(v, tap, act) {
  var r = v.r, mine = r.mine && r.picking || r.over && r.res ? (r.mine || {}).pick : -1; if (!r.opts) return '';
  var gone = r.out.map(function (x) { return x.picked; });
  return '<div class="opts bz-opts">' + r.opts.map(function (o, i) {
    var out = gone.indexOf(i) >= 0, right = r.over && i === r.right, cls = 'opt live-opt' + (right ? ' right' : out || r.over && mine === i ? ' wrong' : mine === i ? ' sel' : '');
    var body = '<span class="num">' + 'ABCD'[i] + '</span><span class="txt">' + esc(o) + '</span>' + (right ? ' ✓' : out || r.over && mine === i ? ' ✗' : '') + (S.view === 'liveT' && r.over && r.res ? '<strong class="bz-n">' + r.res.counts[i] + '</strong>' : '');
    return tap && !out ? '<button class="' + cls + '" data-act="' + (act || 'bzAns') + '" data-n="' + r.n + '" data-i="' + i + '">' + body + '</button>' : '<div class="' + cls + '">' + body + '</div>';
  }).join('') + '</div>';
}
// Class goal: one bar for the whole class
function bzGoal(v) {
  if (!v.goal) return '';
  var met = v.classPts >= v.goal;
  return '<div class="bz-goal' + (met ? ' met' : '') + '"><span>🎯 ' + t('bzClassGoal') + '</span><div class="bz-track"><i style="width:' + Math.min(100, v.classPts / v.goal * 100) + '%"></i></div><strong>' + v.classPts + ' / ' + v.goal + '</strong>' + (met ? '<em>🎉 ' + t('bzGoalMet') + '</em>' : '') + '</div>';
}
function bzHidden(v) { return v.settings.hide && v.phase !== 'done'; }
function bzScores(v) {
  if (bzHidden(v)) return '';
  if (v.settings.who === 'teams') {
    return '<ol class="bz-scores">' + v.teams.slice().sort(function (a, b) { return b.score - a.score; }).map(function (x) {
      return '<li' + (x.id === v.myTeam ? ' class="me"' : '') + '><span>' + x.emoji + ' ' + esc(x.name) + '</span><strong>' + x.score + '</strong></li>'; }).join('') + '</ol>';
  }
  return v.top.length ? '<ol class="bz-scores">' + v.top.map(function (x) { return '<li' + (x.me && S.view === 'live' ? ' class="me"' : '') + '><span>' + esc(x.name) + '</span><strong>' + x.pts + '</strong></li>'; }).join('') + '</ol>' : '';
}

/* ---------- student ---------- */
viewLive = function () {
  var v = S.lv;
  if (!isBz(v) || v.phase === 'pick' || v.phase === 'teams' && v.myTeam) return _bzViewLive();
  var h = '<main class="wrap live bz"><div class="row"><button class="btn ghost small" data-act="home">← ' + t('back') + '</button><h1 style="flex:1;margin:0">🔔 ' + t('bzTitle') + '</h1></div>';
  if (v.phase === 'done') {
    return h + '<div class="panel live-wait"><p class="live-big">🏆</p><h2>' + (v.iWon ? t('bzIWon') : v.winners.length ? esc(t('bzWinner', { n: v.winners.join(', ') })) : t('liveOver')) + '</h2><p><strong>' + t('bzPts', { n: v.myPts || 0 }) + '</strong></p>' + bzGoal(v) + (v.settings.hide ? '' : bzScores(v)) + '<p class="muted">' + t('liveOver') + '</p></div></main>';
  }
  if (v.phase !== 'buzz' || !v.r || v.myPts === undefined) return h + '<div class="panel live-wait"><p class="live-big">✅</p><h2>' + t('bzWait') + '</h2><p>' + t(v.settings.fair ? 'bzHowFair' : 'bzHow') + ' ' + sayBtn(t(v.settings.fair ? 'bzHowFair' : 'bzHow'), S.lang) + '</p><p class="muted">' + t('liveJoined', { n: v.nPlayers }) + '</p></div></main>';
  var r = v.r, m = r.mine || {}, st = bzStage(r), tm = v.teams.filter(function (x) { return x.id === v.myTeam; })[0];
  h += '<div class="bz-top"><span>' + bzQNo(v) + '</span><strong>' + (tm ? tm.emoji + ' ' + t('bzTeamPts', { n: tm.score }) : t('bzPts', { n: v.myPts })) + '</strong></div>' + bzGoal(v) + '<div class="panel">';
  if (r.aloud) h += '<p class="bz-q">🗣 ' + t('bzAloud') + '</p>';
  else {
    var tr = S.lang === 'es' ? r.es : S.lang === 'vi' ? r.vi : '';
    h += bzPic(r.img) + (r.prompt ? '<div class="bz-q"><span class="txt">' + esc(r.prompt) + '</span> ' + sayBtn(r.prompt, r.lang) + '</div>' : '') +
      (tr ? '<div class="trans" lang="' + S.lang + '"><span class="txt">' + esc(tr) + '</span> ' + sayBtn(tr, S.lang) + '</div>' : '');
  }
  h += '</div><div class="bz-area">';
  var sent = BZ.sent === v.gameId + r.n;
  if (st === 'over' && r.res) {
    var g = m.gain;
    h += '<div class="fb ' + (g ? 'good' : '') + '" role="alert"><strong>' + (g ? '✓ ' + t(g > 1 ? 'bzGain2' : 'bzGain1') : t(m.pick >= 0 ? 'bzMiss1' : 'bzNoPick')) + '</strong>' + t('rightAnswer') + ' <span class="txt">' + esc(r.opts[r.right]) + '</span></div>' + bzPic(r.imgAfter) + bzOpts(v, false);
  } else if (st === 'pick') {
    var me = r.turn && r.turn.me, pickMsg = m.pick >= 0 ? t('bzPicked') : t(me ? 'bzTurnBonus' : 'bzPickAll');
    h += '<p class="bz-say good">' + (m.pick >= 0 ? '✓ ' : me ? '🔔 ' : '✋ ') + pickMsg + '</p>' + (!me && r.turn && r.turn.name ? '<p>🔔 ' + esc(t('bzHasTurn', { n: r.turn.name })) + '</p>' : '') + bzTimer(v) + bzOpts(v, m.pick < 0, 'bzPick');
  } else if (st === 'over') {
    h += '<div class="fb ' + (m.won ? 'good' : r.winner ? '' : 'bad') + '" role="alert"><strong>' + (m.won ? '✓ ' + t('bzWon') : r.winner ? esc(t('bzWho', { n: r.winner })) : t('bzNobody')) + '</strong>' +
      (r.aloud ? '' : t('rightAnswer') + ' <span class="txt">' + esc(r.opts[r.right]) + '</span>') + '</div>' + bzPic(r.imgAfter);
  } else if (r.turn && r.turn.me) h += '<p class="bz-say good">🔔 ' + t(r.aloud ? 'bzYouSay' : 'bzYou') + '</p>' + bzTimer(v) + bzOpts(v, true);
  else if (m.rest) h += '<p class="bz-say">🌟 ' + t('bzRest') + '</p>';
  else if (m.missed) h += '<p class="bz-say">' + t('bzMissed') + '</p>';
  else if (m.teamMissed) h += '<p class="bz-say">' + t('bzTeamMissed') + '</p>';
  else if (st === 'wait') h += '<button class="bz-btn" disabled>' + (r.openAt ? '<span id="bzCount"></span><small>' + t('bzReady') + '</small>' : '<small>' + t('bzLocked') + '</small>') + '</button>';
  else {
    if (r.turn) h += '<p class="bz-say">🔔 ' + esc(t('bzOther', { n: r.turn.name })) + '</p>';
    if (r.drawAt && (m.pos || sent)) h += '<p class="bz-say good">✓ ' + t('bzInDraw') + ' <span id="bzDrawIn"></span></p>';
    else if (m.pos) h += '<p class="bz-say good">✓ ' + t('bzSent', { n: m.pos }) + '</p>';
    else if (sent) h += '<p class="bz-say good">✓ ' + t('bzSending') + '</p>';
    else h += '<button class="bz-btn on" data-buzz="' + r.n + '">' + (r.turn ? '<small>' + t('bzNext') + '</small>' : t('bzBuzz') + (r.drawAt ? '<small id="bzDrawIn"></small>' : '')) + '</button>' + (r.drawAt ? '<p class="bz-say">' + t('bzNoRush') + '</p>' : '');
  }
  return h + '</div></main>';
};
function bzBuzz(n) {
  var v = S.lv; if (S.view !== 'live' || !isBz(v) || !v.r || v.r.n !== n || BZ.sent === v.gameId + n) return;
  BZ.sent = v.gameId + n; bzRefresh();
  callRetry('buzz', [v.classId, n]).then(function (x) {
    showLive(x);
    // refused (for example, a tap just before the buzzer opened): let the student try again
    if (isBz(x) && x.r && x.r.n === n && x.r.mine && !x.r.mine.pos && !x.r.picking) { BZ.sent = ''; bzRefresh(); }
  }).catch(function () { BZ.sent = ''; bzRefresh(); toast(t('saveFail')); });
}
// The buzzer reacts when the finger goes down (faster than a normal click). Space bar and Enter work too.
document.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('[data-buzz]'); if (b && (e.button === 0 || e.button === undefined)) { e.preventDefault(); bzBuzz(Number(b.getAttribute('data-buzz'))); } });
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-buzz]'); if (b) bzBuzz(Number(b.getAttribute('data-buzz'))); });
document.addEventListener('keydown', function (e) {
  if (e.key !== ' ' || e.repeat || S.view !== 'live' || /^(BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(e.target.tagName)) return;
  var b = $('[data-buzz]'); if (b) { e.preventDefault(); bzBuzz(Number(b.getAttribute('data-buzz'))); }
});

/* ---------- teacher (projector) ---------- */
viewLiveT = function () {
  var v = S.lt;
  if (!v) return _bzViewLiveT().replace('🎮 Start a live game</button>', '🎮 Start a live game</button> <button class="btn" data-act="buzzSetup">🔔 Quick Buzz</button>');
  if (!isBz(v)) return _bzViewLiveT();
  // picking teams / showing teams: same screens as the live game, with a different subtitle
  if (v.phase === 'pick' || v.phase === 'teams') return _bzViewLiveT().replace(/ · First team to <strong>[^<]*<\/strong> wins/, ' · 🔔 Quick Buzz');
  var c = tData().classes.filter(function (x) { return x.classId === S.classId; })[0] || { name: '' }, teams = v.settings.who === 'teams';
  var h = '<main class="wrap live-t bz"><div class="row"><button class="btn ghost small" data-act="liveBackToClass">← ' + esc(c.name) + '</button><span class="spacer" style="flex:1"></span>' +
    (v.phase === 'buzz' ? '<button class="btn ghost small" data-act="bzEnd">■ End game</button>' : '') + '<button class="btn danger small" data-act="liveClose">✕ Close game</button></div>';
  if (v.phase === 'lobby') {
    var here = v.players.filter(function (p) { return p.here; });
    return h + '<h1 class="live-title">🔔 Quick Buzz' + (v.hasSet ? ': ' + esc(v.setTitle) : '') + '</h1><p class="live-sub">' + esc(c.name) + (v.periods.length ? ' · Period ' + esc(v.periods.join(', ')) : '') + (v.hasSet ? ' · ' + v.total + ' questions' : ' · questions asked out loud') + '</p>' +
      '<div class="panel live-join"><p class="live-step">Students: open <strong>Study Cards</strong> and tap <strong>🎮 Join live game</strong></p><p class="live-count">' + here.length + '</p><p>students joined</p>' + lobbyNames(v.players) +
      '<div class="row" style="justify-content:center">' + (teams
        ? '<button class="btn big" data-act="liveTeams"' + (here.length ? '' : ' disabled') + '>👥 Make random teams</button><button class="btn big ghost" data-act="liveOpenPick"' + (here.length ? '' : ' disabled') + '>🙋 Students pick teams</button>'
        : '<button class="btn big" data-act="liveGo"' + (here.length ? '' : ' disabled') + '>▶ Start</button>') + '</div></div></main>';
  }
  if (v.phase === 'done') {
    return h + '<div class="panel" style="text-align:center"><p class="live-emoji">🏆</p><h2 class="live-win">' + (v.winners.length ? esc(v.winners.join(', ')) + (v.winners.length > 1 ? ' tie!' : teams ? ' win!' : ' wins!') : 'Game over') + '</h2></div>' + bzGoal(v) +
      '<div class="panel">' + (bzScores(v) || '<p class="muted">No points this time.</p>') + '</div><div class="row" style="justify-content:center">' + (v.nHard ? '<button class="btn big" data-act="bzReplay">🔁 Replay missed questions (' + v.nHard + ')</button>' : '') + '<button class="btn big' + (v.nHard ? ' ghost' : '') + '" data-act="liveGo">↺ Play again</button>' +
      (teams ? '<button class="btn ghost big" data-act="liveTeams">🔀 New teams</button>' : '') + '<button class="btn ghost big" data-act="buzzSetup">⚙ Change settings</button></div>' +
      participationHTML(v).replace(/<p class="muted small">0 right.*?<\/p>/, '<p class="muted small">Not everyone gets a turn in a buzzer game. The report also shows how many times each student buzzed.</p>') +
      '<p class="muted" style="text-align:center">Results are saved as a report on the class page.</p></main>';
  }
  var all = v.settings.all && !v.r.aloud, r = v.r, st = bzStage(r), last = !r.aloud && v.shown >= v.total;
  h += '<div class="bz-top"><span>🔔 ' + (r.aloud ? 'Asked out loud' : bzQNo(v)) + (v.replay ? ' · 🔁 Replay' : '') + '</span><span>' + (r.rest.length ? '🌟 ' + (all ? 'No buzzer this time: ' : 'Resting this one: ') + esc(r.rest.join(', ')) : '') + '</span></div>' + bzGoal(v) +
    '<div class="bz-grid' + (bzHidden(v) ? ' one' : '') + '"><section><div class="panel bz-main">' + (r.aloud ? '<p class="bz-q">🗣 Ask your question out loud</p>' : bzPic(r.img) + (r.prompt ? '<div class="bz-q txt">' + esc(r.prompt) + '</div>' : '') + bzVoiceBtns(r));
  if (st === 'wait') h += r.openAt ? '<p class="bz-big">📖 Read… <span id="bzCount"></span></p>' : '<p class="bz-big">🔒 Buzzers are locked</p>';
  if (st === 'open') h += '<p class="bz-big on">🔔 Buzz now! <small>¡Toca ya! · Bấm chuông!</small></p>' + (r.drawAt ? '<p class="bz-line">🎲 Drawing in <strong id="bzDrawIn"></strong> · in the drawing: <strong>' + r.nBuzz + '</strong> · you do not have to be fast</p>' : '');
  if (st === 'pick') h += '<p class="bz-big turn">✋ Everyone answers! <small>' + r.nPicked + ' of ' + r.nHere + ' answered</small></p>' + (r.turn && r.turn.name ? '<p class="bz-line">🔔 <strong>' + esc(r.turn.name) + '</strong> has the turn (2 points)</p>' : '') + bzTimer(v);
  if (st === 'over' && r.res) h += '<p class="bz-big on">✓ ' + r.res.right + ' of ' + r.res.total + ' got it right</p>' + (r.winner ? '<p class="bz-line">🔔 Turn point: ' + r.winnerTeam + ' <strong>' + esc(r.winner) + '</strong></p>' : '') + bzPic(r.imgAfter);
  if (st === 'turn') h += '<p class="bz-big turn">🔔 ' + esc(r.turn.name) + '</p>' + bzTimer(v) + (r.next.length ? '<p class="bz-line">Next in line: ' + r.next.map(esc).join(', ') + '</p>' : '');
  if (st === 'over' && !r.res) h += '<p class="bz-big ' + (r.winner ? 'on' : '') + '">' + (r.winner ? '✓ ' + r.winnerTeam + ' ' + esc(r.winner) + ' +1' : 'Nobody got this one') + '</p>' + bzPic(r.imgAfter);
  h += bzOpts(v, false) + (r.out.length ? '<p class="muted bz-line">Already tried: ' + r.out.map(function (x) { return esc(x.name) + (x.why === 'time' ? ' (time)' : x.why === 'skip' ? ' (passed)' : ''); }).join(', ') + '</p>' : '') + '</div><div class="row bz-ctl">';
  var b = function (act, label, cls) { return '<button class="btn ' + (cls || '') + '" data-act="' + act + '" data-n="' + r.n + '"' + (r.turn ? ' data-sid="' + esc(r.turn.sid) + '"' : '') + '>' + label + '</button>'; };
  if (st === 'wait') h += b('bzOpen', '🔔 Open buzzers' + (r.openAt ? ' now' : ''), r.openAt ? 'ghost' : 'big');
  if (st === 'turn' && r.aloud) h += b('bzRight', '✓ Right', 'big') + b('bzWrong', '✗ Wrong', 'big danger');
  if (st === 'turn') h += b('bzSkip', 'Skip this student', 'ghost');
  if (st === 'open' && all) h += b('bzAll', '✋ Everyone answer now', 'ghost');
  if (st !== 'over' && !r.aloud) h += b('bzReveal', '👁 Show the answer', 'ghost');
  if (st === 'over' || r.aloud) h += b('bzNext', v.settings.show === 'aloud' ? '▶ Next question' : last && !r.aloud || r.aloud && v.shown >= v.total ? '🏁 Finish' : '▶ Next question', st === 'over' ? 'big' : 'ghost');
  if (st === 'over' && v.settings.show !== 'aloud') h += b('bzNextAloud', '🗣 Ask one out loud', 'ghost');
  return h + '</div></section><aside class="panel">' + (bzHidden(v) ? '<p class="muted" style="margin-top:0">🙈 Scores are hidden until the end.</p>' : '<h2 style="margin-top:0">Points</h2>' + (bzScores(v) || '<p class="muted">No points yet</p>')) + '<details><summary>Students (' + v.players.length + ')</summary>' + v.players.map(function (p) {
    return '<div class="row" style="gap:6px;justify-content:space-between"><span class="' + (p.here ? '' : 'away') + '">' + esc(p.name) + '</span><button class="btn ghost small" data-act="liveKick" data-email="' + esc(p.email) + '" aria-label="Take ' + esc(p.name) + ' out">✕</button></div>'; }).join('') + '</details></aside></div></main>';
};
// Settings before a game; your last choices are remembered on this computer
function bzSetupModal() {
  var c = tData().classes.filter(function (x) { return x.classId === S.classId; })[0], o = {}; try { o = JSON.parse(store('sh-buzz') || '{}') || {}; } catch (e) {}
  var assigned = tData().assign.filter(function (a) { return a.classId === c.classId; }).map(function (a) { return a.setId; });
  var sets = tData().sets.filter(function (s) { return !s.archived && s.count >= 4; }).sort(function (a, b) { return (assigned.indexOf(b.setId) >= 0) - (assigned.indexOf(a.setId) >= 0) || a.title.localeCompare(b.title); });
  var pers = (c.periods || '').split(/[,;]+/).map(function (x) { return x.trim(); }).filter(String);
  var radio = function (n, val, label, dflt) { return '<label class="choice" style="flex:1;min-width:200px"><input type="radio" name="' + n + '" value="' + val + '"' + ((o[n] || dflt) === val ? ' checked' : '') + '> ' + label + '</label>'; };
  var sel = function (n, label, list, dflt) { var cur = String(o[n] === undefined ? dflt : o[n]); return '<label class="field" style="flex:1;min-width:150px"><span>' + label + '</span><select name="' + n + '">' + list.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === cur ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; };
  var tick = function (n, label) { return '<label class="choice"><input type="checkbox" name="' + n + '"' + (o[n] === false ? '' : ' checked') + '> ' + label + '</label>'; };
  var secs = function (a) { return a.map(function (n) { return [n, n ? n + ' seconds' : 'No limit']; }); };
  var fs = '<fieldset style="border:0;padding:0;margin:0 0 8px"><legend style="font-weight:500">';
  modal('<h2>🔔 Quick Buzz: ' + esc(c.name) + '</h2><form data-form="buzzSetup">' +
    fs + 'Questions</legend><div class="row">' + radio('show', 'screen', '📺 On the screen, from a study set', 'screen') + radio('show', 'aloud', '🗣 I ask out loud', 'screen') + '</div></fieldset>' +
    '<div id="bzScreen"><label class="field"><span>Study set</span><select name="setId">' + sets.map(function (s) { return '<option value="' + esc(s.setId) + '"' + (o.setId === s.setId ? ' selected' : '') + '>' + esc(s.title) + ' (' + s.count + ' cards)' + (assigned.indexOf(s.setId) >= 0 ? '' : ' · not assigned') + '</option>'; }).join('') + '</select></label>' +
    '<div class="row">' + sel('pool', 'Cards', [['quiz', 'Quiz cards (if 4+ are ticked)'], ['all', 'All cards']], 'quiz') + sel('answerWith', 'Students answer with', [['term', 'Term'], ['def', 'Definition']], 'term') + sel('count', 'Number of questions', [[5, 5], [10, 10], [15, 15], [20, 20], [30, 30], [0, 'All cards']], 10) + '</div>' +
    '<div class="row">' + sel('read', 'Reading time before buzzers open', [[0, 'None']].concat(secs([3, 5, 8, 10, 15, 20, 30])), 5) + sel('answerSec', 'Time to answer after buzzing', secs([10, 15, 20, 30, 0]), 15) + '</div></div>' +
    fs + 'Who plays</legend><div class="row">' + radio('who', 'solo', '🙋 Each student alone', 'solo') + radio('who', 'teams', '👥 Teams', 'solo') + '</div></fieldset>' +
    '<div id="bzTeams">' + sel('teamSize', 'Team size', [2, 3, 4, 5, 6, 8].map(function (n) { return [n, n]; }), 4) + '<p class="muted small" style="margin:0 0 8px">Anyone on the team can buzz. Each team gets one try per question. With "Everyone answers", a team earns 1 point when at least half of the team is right.</p></div>' +
    (pers.length ? fs + 'Which period is playing? (none ticked = everyone in the class)</legend><div class="row">' + pers.map(function (p) { return '<label class="choice" style="flex:1;min-width:110px"><input type="checkbox" name="period" value="' + esc(p) + '"> Period ' + esc(p) + '</label>'; }).join('') + '</div></fieldset>' : '') +
    fs + 'Keep everyone playing</legend>' + tick('fair', '🎲 Fair buzz: everyone who buzzes in the first 5 seconds is in a drawing. Fewer turns so far = better chance') +
    '<div id="bzAllBox">' + tick('all', '✋ Everyone answers: the whole class picks in secret. Right = 1 point, or 2 for the student with the turn') + '</div>' +
    tick('hide', '🙈 Hidden scores: students see only their own points until the end') +
    sel('classGoal', '🎯 Class goal (points the whole class earns together)', [['auto', 'Automatic (about 6 of 10 answers right)'], [20, 20], [40, 40], [60, 60], [80, 80], [100, 100], [150, 150], [200, 200], [300, 300], [0, 'Off']], 'auto') + '</fieldset>' +
    tick('rest', '🌟 Spread turns around: after 2 wins in a row, that student skips the next buzzer') + tick('pics', '🖼 Show card pictures') + '<label class="choice"><input type="checkbox" name="speak"' + (o.speak ? ' checked' : '') + '> 🔊 Read each question aloud by itself on this computer (you can always press Read aloud)</label>' +
    '<div class="row" style="margin-top:12px"><button class="btn big" type="submit">▶ Open the game</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div></form>', { tone: 'wide' });
  bzFormShow();
}
function bzFormShow() {
  var f = $('[data-form=buzzSetup]'); if (!f) return;
  $('#bzScreen').hidden = f.querySelector('[name=show]:checked').value === 'aloud';
  $('#bzAllBox').hidden = $('#bzScreen').hidden;   // everyone answering needs choices on the screen
  $('#bzTeams').hidden = f.querySelector('[name=who]:checked').value !== 'teams';
}
document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('[data-form=buzzSetup]')) bzFormShow(); });
document.addEventListener('submit', function (e) {
  var f = e.target; if (f.getAttribute('data-form') !== 'buzzSetup') return;
  e.preventDefault(); e.stopImmediatePropagation();
  var o = {}, sb = f.querySelector('button[type=submit]');
  ['setId', 'pool', 'answerWith', 'count', 'read', 'answerSec', 'teamSize', 'classGoal'].forEach(function (n) { o[n] = f.querySelector('[name=' + n + ']').value; });
  ['show', 'who'].forEach(function (n) { o[n] = f.querySelector('[name=' + n + ']:checked').value; });
  ['rest', 'pics', 'fair', 'all', 'hide', 'speak'].forEach(function (n) { o[n] = f.querySelector('[name=' + n + ']').checked; });
  store('sh-buzz', JSON.stringify(o));
  o.periods = [].map.call(f.querySelectorAll('[name=period]:checked'), function (x) { return x.value; });
  sb.disabled = true;
  callRetry('buzzStart', [S.classId, o]).then(function (v) { closeModal(); S.liveOn = true; S.lt = null; goLiveTeacher(); showLiveT(v); }).catch(function (x) { sb.disabled = false; toast(errText(x)); });
}, true);
function bzT(fn) {   // a teacher button that sends (class, question number, ...) to the server
  return function (el) {
    var a = [S.classId, Number(el.getAttribute('data-n'))].concat([].slice.call(arguments, 1).map(function (x) { return x === 'SID' ? el.getAttribute('data-sid') : x; }));
    el.disabled = true; callRetry(fn, a).then(showLiveT).catch(function (e) { el.disabled = false; toast(errText(e)); });
  };
}
Object.assign(ACT, {
  buzzSetup: function () { bzSetupModal(); },
  bzPick: function (el) {   // Everyone answers: one secret pick
    var n = Number(el.getAttribute('data-n')), i = Number(el.getAttribute('data-i'));
    document.querySelectorAll('.bz-opts button').forEach(function (b) { b.disabled = true; }); el.classList.add('sel');
    callRetry('buzzPick', [S.lv.classId, n, i]).then(showLive).catch(function () { S.lvKey = ''; bzRefresh(); toast(t('saveFail')); });
  },
  bzSay: function (el) { var v = S.lt; if (isBz(v) && v.r) bzSpeak(v.r, el.getAttribute('data-l')); },
  bzReplay: function (el) { el.disabled = true; callRetry('buzzReplay', [S.classId]).then(showLiveT).catch(function (e) { el.disabled = false; toast(errText(e)); }); },
  bzAll: function (el) { bzT('buzzAll')(el); },
  bzAns: function (el) {
    var n = Number(el.getAttribute('data-n')), i = Number(el.getAttribute('data-i'));
    document.querySelectorAll('.bz-opts button').forEach(function (b) { b.disabled = true; }); el.classList.add('sel');
    call('buzzAnswer', [S.lv.classId, n, i]).then(showLive).catch(function () { S.lvKey = ''; bzRefresh(); toast(t('saveFail')); });
  },
  // (the click handler also passes the click itself, so each button says exactly what to send)
  bzOpen: function (el) { bzT('buzzOpen')(el); }, bzReveal: function (el) { bzT('buzzReveal')(el); }, bzNext: function (el) { bzT('buzzNext')(el); },
  bzNextAloud: function (el) { bzT('buzzNext')(el, true); },
  bzRight: function (el) { bzT('buzzMark')(el, 'SID', 'right'); }, bzWrong: function (el) { bzT('buzzMark')(el, 'SID', 'wrong'); }, bzSkip: function (el) { bzT('buzzMark')(el, 'SID', 'skip'); },
  bzEnd: function () { askConfirm('End the game now? Points so far are saved.', 'End game', 'Keep playing', function () { closeModal(); callRetry('liveEnd', [S.classId, false]).then(showLiveT).catch(function (e) { toast(errText(e)); }); }); }
});
VIEWS.live = viewLive; VIEWS.liveT = viewLiveT;   // use the screens above (they hand other games to the original ones)
