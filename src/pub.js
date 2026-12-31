/* =================================================================
 * PUBLIC VERSION ADD-ONS (Cloudflare)
 * Sign-in screens, student login codes, public library, reports, admin.
 * build.py puts this file into the page just before start().
 * ================================================================= */
var PUB = { lib: { q: '', items: null, loading: false, offset: 0, more: false } };
function token() { return store('sh-token') || ''; }
function setToken(tk) { try { if (tk) localStorage.setItem('sh-token', tk); else localStorage.removeItem('sh-token'); } catch (e) {} }

Object.assign(T, {
  welcome: ["Free flashcards, games and tests for your class.", "Tarjetas, juegos y exámenes gratis para tu clase.", "Thẻ ghi nhớ, trò chơi và bài kiểm tra miễn phí cho lớp học."],
  imStudent: ["I'm a student", "Soy estudiante", "Tôi là học sinh"],
  imTeacher: ["I'm a teacher", "Soy maestro/a", "Tôi là giáo viên"],
  stuSignIn: ["Sign in with your school Google account. Then type the class code from your teacher.", "Inicia sesión con tu cuenta escolar de Google. Luego escribe el código de clase de tu maestro/a.", "Đăng nhập bằng tài khoản Google của trường. Sau đó nhập mã lớp của giáo viên."],
  needGoogle: ["Please sign in with Google first.", "Primero inicia sesión con Google.", "Vui lòng đăng nhập bằng Google trước."],
  badDomain: ["This class only allows school accounts ending in @{d}. Sign out and sign in with your school account.", "Esta clase solo permite cuentas escolares que terminan en @{d}. Cierra sesión e inicia con tu cuenta escolar.", "Lớp này chỉ cho phép tài khoản trường có đuôi @{d}. Hãy đăng xuất và đăng nhập bằng tài khoản trường."],
  signedInAs: ["Signed in as {e}", "Sesión iniciada como {e}", "Đã đăng nhập: {e}"],
  browse: ["Browse free public sets", "Ver sets públicos gratis", "Xem các bộ thẻ công khai miễn phí"],
  library: ["Public library", "Biblioteca pública", "Thư viện công khai"],
  searchSets: ["Search sets (e.g. kelp, cells, DNA)", "Buscar sets (ej. kelp, células, ADN)", "Tìm bộ thẻ (vd. tảo bẹ, tế bào, ADN)"],
  noResults: ["No public sets found.", "No se encontraron sets públicos.", "Không tìm thấy bộ thẻ công khai."],
  byWho: ["by {n}", "por {n}", "của {n}"],
  report: ["Report this set", "Reportar este set", "Báo cáo bộ thẻ này"],
  reportWhy: ["What is wrong with this set?", "¿Qué tiene de malo este set?", "Bộ thẻ này có vấn đề gì?"],
  reported: ["Thank you. A person will look at it.", "Gracias. Una persona lo revisará.", "Cảm ơn bạn. Sẽ có người xem xét."],
  copyLink: ["Copy link", "Copiar enlace", "Sao chép liên kết"],
  publicNote: ["Public set: your answers are not saved.", "Set público: tus respuestas no se guardan.", "Bộ thẻ công khai: câu trả lời của bạn không được lưu."],
  signOut: ["Sign out", "Cerrar sesión", "Đăng xuất"],
  more: ["Show more", "Mostrar más", "Xem thêm"],
  teacherSignIn: ["Teachers: sign in with Google to make classes and study sets. It's free.", "Maestros: inicien sesión con Google para crear clases y sets. Es gratis.", "Giáo viên: đăng nhập bằng Google để tạo lớp và bộ thẻ. Miễn phí."],
  privacyLink: ["Privacy", "Privacidad", "Quyền riêng tư"],
  addApp: ["Add Study Cards to my device", "Agregar Study Cards a mi dispositivo", "Thêm Study Cards vào thiết bị của em"],
  installTitle: ["Add Study Cards as an app", "Agrega Study Cards como app", "Thêm Study Cards như một ứng dụng"],
  installWhy: ["Then Study Cards opens from your Chromebook shelf or phone home screen, like an app.", "Así Study Cards se abre desde el estante de tu Chromebook o la pantalla de tu teléfono, como una app.", "Khi đó Study Cards mở từ kệ Chromebook hoặc màn hình chính điện thoại, giống như một ứng dụng."],
  stepsChromeT: ["Chromebook or computer (Chrome)", "Chromebook o computadora (Chrome)", "Chromebook hoặc máy tính (Chrome)"],
  stepsChrome: ["1. Look at the right end of the address bar for the install icon (a screen with a down arrow) and click it.|2. Or click ⋮ (top right) → Cast, save, and share → Install page as app.|3. Click Install.",
    "1. Busca al final de la barra de direcciones el ícono de instalar (una pantalla con una flecha hacia abajo) y haz clic.|2. O haz clic en ⋮ (arriba a la derecha) → Transmitir, guardar y compartir → Instalar página como aplicación.|3. Haz clic en Instalar.",
    "1. Tìm biểu tượng cài đặt (màn hình có mũi tên xuống) ở cuối thanh địa chỉ và bấm vào.|2. Hoặc bấm ⋮ (góc trên bên phải) → Truyền, lưu và chia sẻ → Cài đặt trang dưới dạng ứng dụng.|3. Bấm Cài đặt."],
  stepsIphoneT: ["iPhone or iPad (Safari)", "iPhone o iPad (Safari)", "iPhone hoặc iPad (Safari)"],
  stepsIphone: ["1. Tap the Share button (a square with an arrow pointing up).|2. Tap Add to Home Screen.|3. Tap Add.",
    "1. Toca el botón Compartir (un cuadrado con una flecha hacia arriba).|2. Toca Agregar a pantalla de inicio.|3. Toca Agregar.",
    "1. Chạm nút Chia sẻ (hình vuông có mũi tên chỉ lên).|2. Chạm Thêm vào Màn hình chính.|3. Chạm Thêm."],
  stepsAndroidT: ["Android phone (Chrome)", "Teléfono Android (Chrome)", "Điện thoại Android (Chrome)"],
  stepsAndroid: ["1. Tap ⋮ (top right).|2. Tap Add to Home screen (or Install app).|3. Tap Install.",
    "1. Toca ⋮ (arriba a la derecha).|2. Toca Agregar a la pantalla principal (o Instalar app).|3. Toca Instalar.",
    "1. Chạm ⋮ (góc trên bên phải).|2. Chạm Thêm vào màn hình chính (hoặc Cài đặt ứng dụng).|3. Chạm Cài đặt."],
  noInstall: ["Don't see Install? Your school may have turned it off. You can still use cards.avilasci.org in the browser.", "¿No ves Instalar? Puede que tu escuela lo haya desactivado. Puedes seguir usando cards.avilasci.org en el navegador.", "Không thấy Cài đặt? Có thể trường đã tắt tính năng này. Em vẫn dùng cards.avilasci.org trên trình duyệt được."],
  installed: ["Study Cards is added. Open it from your apps.", "Study Cards está agregado. Ábrelo desde tus apps.", "Đã thêm Study Cards. Hãy mở từ danh sách ứng dụng."]
});

// ---- 📲 Add Study Cards as an app (Chromebook shelf / phone home screen) ----
// Chrome tells us when it can install (beforeinstallprompt); then the button installs in one click.
// Otherwise (iPhone, or a school that turned installing off) the button shows the steps.
PUB.install = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PUB.install = e; });
window.addEventListener('appinstalled', function () { PUB.install = null; toast(t('installed')); });
function pubIsApp() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(function () {});
function installSteps() {
  var ua = navigator.userAgent || '';
  var order = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? ['Iphone', 'Chrome', 'Android'] : /Android/.test(ua) ? ['Android', 'Chrome', 'Iphone'] : ['Chrome', 'Iphone', 'Android'];
  return order.map(function (k, i) {
    var steps = t('steps' + k).split('|');
    return '<section class="install-box' + (i ? '' : ' first') + '"><h3>' + esc(t('steps' + k + 'T')) + ' ' + sayBtn(t('steps' + k + 'T') + '. ' + steps.join(' '), S.lang) + '</h3><ol>' +
      steps.map(function (x) { return '<li>' + esc(x.replace(/^\d+\.\s*/, '')) + '</li>'; }).join('') + '</ol></section>';
  }).join('');
}

// Talk to the server: POST /api/<name> {args}. The token says who you are.
call = function (fn, args) {
  return fetch('/api/' + fn, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() },
    body: JSON.stringify({ args: args || [] })
  }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Network problem. Please try again.' }; }); })
    .then(function (j) { if (!j.ok) throw new Error(j.error || 'Something went wrong.'); return j.v; });
};

// After joining a class (students are already signed in with Google, so nothing to keep here)
function pubAfterJoin(r) {}
// Join errors: wrong code, no Google sign-in, or not the class's school email
function pubJoinError(r) {
  if (r.error === 'NEED_GOOGLE') return t('needGoogle');
  if (r.error === 'BAD_DOMAIN') return t('badDomain', { d: r.domain });
  return t(r.error === 'NO_NAME' ? 'noName' : 'badCode');
}

/* ---------- welcome screen (nobody signed in) ---------- */
VIEWS.welcome = function () {
  var b = S.boot || {};
  var h = '<main class="wrap"><div class="hero"><h1>🌊 Study Cards</h1><p class="lead">' + t('welcome') + ' ' + sayBtn(t('welcome'), S.lang) + '</p></div>' +
    '<div class="welcome-grid"><section class="panel"><h2>🎒 ' + t('imStudent') + '</h2>' +
    '<p>' + t('stuSignIn') + ' ' + sayBtn(t('stuSignIn'), S.lang) + '</p><div id="gsiStu"></div>' +
    (b.devLogin ? '<form data-form="devLogin" data-role="student" style="margin-top:12px"><label class="field"><span>Test student sign-in (test computer only)</span><input name="email" type="email" required placeholder="student@example.org"></label><button class="btn ghost" type="submit">Sign in as test student</button></form>' : '') +
    '</section>' +
    '<section class="panel"><h2>🍎 ' + t('imTeacher') + '</h2><p>' + t('teacherSignIn') + '</p><div id="gsiBtn"></div>' +
    (b.devLogin ? '<form data-form="devLogin" style="margin-top:12px"><label class="field"><span>Test sign-in (only on a test computer)</span><input name="email" type="email" required placeholder="teacher@example.org"></label><button class="btn ghost" type="submit">Sign in for testing</button></form>' : '') +
    (!b.googleClientId && !b.devLogin ? '<p class="muted">Google sign-in is not set up yet (GOOGLE_CLIENT_ID).</p>' : '') + '</section>' +
    (b.library ? '<section class="panel"><h2>🌍 ' + t('library') + '</h2><p>' + t('browse') + '</p><button class="btn ghost" data-act="libOpen">🔎 ' + t('browse') + '</button></section>' : '') + '</div>' +
    (pubIsApp() ? '' : '<p style="text-align:center"><button class="btn ghost" data-act="installApp">📲 ' + t('addApp') + '</button></p>') +
    '<p class="muted small" style="text-align:center"><a href="/privacy.html">' + t('privacyLink') + '</a></p></main>';
  setTimeout(gsiRender, 0);
  return h;
};
// Google sign-in buttons: #gsiBtn = teacher, #gsiStu = student (the button you click decides which)
function gsiRender() {
  var b = S.boot || {}, tb = $('#gsiBtn'), sb = $('#gsiStu');
  if ((!tb && !sb) || !b.googleClientId) return;
  var go = function () {
    google.accounts.id.initialize({ client_id: b.googleClientId, callback: function (resp) {
      callRetry('login', [resp.credential, Intl.DateTimeFormat().resolvedOptions().timeZone, PUB.role || 'student']).then(function (r) { setToken(r.token); start(); }).catch(function (e) { toast(errText(e)); });
    } });
    var opt = function (role) { return { theme: role === 'teacher' ? 'filled_blue' : 'outline', size: 'large', text: 'signin_with', shape: 'pill', click_listener: function () { PUB.role = role; } }; };
    if (tb) google.accounts.id.renderButton(tb, opt('teacher'));
    if (sb) google.accounts.id.renderButton(sb, opt('student'));
  };
  if (window.google && google.accounts && google.accounts.id) return go();
  if (!document.getElementById('gsiScript')) {
    var sc = document.createElement('script'); sc.id = 'gsiScript'; sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    sc.onload = function () { if ($('#gsiBtn') || $('#gsiStu')) go(); }; document.head.appendChild(sc);
  } else setTimeout(gsiRender, 300);
}

/* ---------- public library ---------- */
VIEWS.library = function () {
  var L = PUB.lib, signedIn = S.boot && S.boot.email;
  var h = '<main class="wrap"><button class="btn ghost small" data-act="libBack">← ' + t('back') + '</button><h1>🌍 ' + t('library') + '</h1>' +
    '<form data-form="libSearch" class="search-row" role="search"><label class="sr" for="libQ">' + t('searchSets') + '</label>' +
    '<div class="row"><input id="libQ" name="q" type="search" value="' + esc(L.q) + '" placeholder="🔎 ' + esc(t('searchSets')) + '" style="flex:1;max-width:520px"><button class="btn" type="submit">🔎</button></div></form>';
  if (L.loading && !L.items) h += '<p class="muted">…</p>';
  else if (L.items && !L.items.length) h += '<p class="muted">' + t('noResults') + '</p>';
  else if (L.items) {
    h += '<div class="lib-grid">' + L.items.map(function (s) {
      return '<button class="lib-card" data-act="libSet" data-id="' + esc(s.setId) + '"><strong>' + esc(s.title) + '</strong><span class="muted small">' + s.count + ' ' + t('cards') + ' · ' + t('byWho', { n: esc(s.author) }) + '</span>' +
        (s.description ? '<span class="small">' + esc(s.description).slice(0, 140) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (L.more) h += '<p><button class="btn ghost" data-act="libMore">' + t('more') + '</button></p>';
  }
  return h + (signedIn ? '' : '') + '</main>';
};
function libSearch(append) {
  var L = PUB.lib; L.loading = true; if (!append) { L.items = null; L.offset = 0; } render();
  callRetry('searchPublic', [L.q, L.offset]).then(function (list) {
    L.loading = false; L.items = (append ? L.items || [] : []).concat(list); L.more = list.length === 30; render();
  }).catch(function (e) { L.loading = false; L.items = []; render(); toast(errText(e)); });
}
function openPublicSet(id) {
  S.libReturn = true;
  try { history.replaceState(null, '', '#set=' + id); } catch (e) {}
  openSet(id);
}

/* ---------- admin: reported sets ---------- */
VIEWS.admin = function () {
  var a = S.adminData;
  var h = '<main class="wrap"><button class="btn ghost small" data-act="toTeacher">← Dashboard</button><h1>🛡 Reports (admin)</h1>';
  if (!a) return h + '<p class="muted">Loading…</p></main>';
  h += '<p class="muted">' + a.counts.teachers + ' teachers · ' + a.counts.students + ' students · ' + a.counts.sets + ' sets (' + a.counts.public + ' public)</p>';
  if (!a.reports.length) h += '<p>✅ No open reports.</p>';
  a.reports.forEach(function (r) {
    h += '<div class="panel"><strong>' + esc(r.title) + '</strong> <span class="muted small">' + esc(r.owner) + ' · ' + esc(fmtDate(r.created)) + '</span>' +
      '<p>' + esc(r.reason || '(no reason given)') + '</p><div class="row">' +
      '<button class="btn small" data-act="libSet" data-id="' + esc(r.set_id) + '">Open set</button>' +
      (r.blocked ? '<button class="btn ghost small" data-act="adminBlock" data-id="' + esc(r.set_id) + '" data-v="0">Unhide</button>'
        : '<button class="btn danger small" data-act="adminBlock" data-id="' + esc(r.set_id) + '" data-v="1">Hide from library</button>') +
      '<button class="btn ghost small" data-act="adminDone" data-id="' + esc(r.id) + '">Report is fine (close)</button></div></div>';
  });
  return h + '</main>';
};

Object.assign(ACT, {
  libOpen: function () { S.view = 'library'; if (!PUB.lib.items) libSearch(false); else render(); },
  libBack: function () { S.view = S.boot && S.boot.isTeacher ? 'teacher' : (S.boot && S.boot.email ? (S.boot.student.classes.length ? 'home' : 'join') : 'welcome'); render(); },
  libSet: function (el) { openPublicSet(el.getAttribute('data-id')); },
  libMore: function () { PUB.lib.offset += 30; libSearch(true); },
  installApp: function () {
    if (PUB.install) {
      var ev = PUB.install;
      ev.prompt();
      (ev.userChoice || Promise.resolve()).then(function () { PUB.install = null; render(); });
      return;
    }
    modal('<h2>📲 ' + esc(t('installTitle')) + '</h2><p>' + esc(t('installWhy')) + '</p>' + installSteps() +
      '<p class="muted small">' + esc(t('noInstall')) + '</p><div class="row"><button class="btn" data-act="closeModal">' + esc(t('close')) + '</button></div>', { tone: 'install' });
  },
  signOut: function () {
    askConfirm(t('signOut') + '?', t('signOut'), t('close'), function () {
      closeModal(); var tk = token(); call('logout', []).catch(function () {}); setToken(''); S.boot = null; S.view = 'loading';
      try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) {}
      start();
    });
  },
  pubReport: function () {
    modal('<h2>🚩 ' + t('report') + '</h2><form data-form="pubReport"><label class="field"><span>' + t('reportWhy') + '</span><textarea name="why" rows="3" maxlength="500" required></textarea></label>' +
      '<div class="row"><button class="btn danger" type="submit">' + t('report') + '</button><button class="btn ghost" type="button" data-act="closeModal">' + t('close') + '</button></div></form>');
  },
  pubCopyLink: function () {
    var url = location.origin + '/#set=' + S.setData.set.setId;
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('🔗 ' + url); }, function () { prompt(t('copyLink'), url); });
  },
  adminOpen: function () { S.view = 'admin'; S.adminData = null; render(); callRetry('adminData', []).then(function (a) { S.adminData = a; render(); }).catch(function (e) { toast(errText(e)); }); },
  adminBlock: function (el) { callRetry('adminSetBlocked', [el.getAttribute('data-id'), el.getAttribute('data-v') === '1']).then(function (a) { S.adminData = a; render(); toast('Saved ✓'); }).catch(function (e) { toast(errText(e)); }); },
  adminDone: function (el) { callRetry('adminReportDone', [el.getAttribute('data-id')]).then(function (a) { S.adminData = a; render(); }).catch(function (e) { toast(errText(e)); }); },
  edPublic: function () { S.ed.public = !S.ed.public; edDirty(); render(); },
  snapDownload: function (el) {
    callRetry('getSnapshot', [el.getAttribute('data-id')]).then(function (r) {
      var blob = new Blob(['\ufeff' + r.csv], { type: 'text/csv' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = r.title.replace(/[^\w\- ]+/g, ' ').trim() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
    }).catch(function (e) { toast(errText(e)); });
  }
});

// forms for the add-ons (run before the page's own form handler)
document.addEventListener('submit', function (e) {
  var form = e.target, kind = form.getAttribute && form.getAttribute('data-form');
  var get = function (n) { var x = form.querySelector('[name="' + n + '"]'); return x ? x.value : ''; };
  if (kind === 'devLogin') {
    e.preventDefault(); e.stopImmediatePropagation();
    callRetry('devLogin', [get('email'), Intl.DateTimeFormat().resolvedOptions().timeZone, form.getAttribute('data-role') || 'teacher']).then(function (r) { setToken(r.token); start(); }).catch(function (x) { toast(errText(x)); });
  } else if (kind === 'pubDomain') {
    e.preventDefault(); e.stopImmediatePropagation();
    var c5 = tData().classes.filter(function (x) { return x.classId === S.classId; })[0];
    tCall('saveClass', [{ classId: S.classId, name: c5.name, domain: get('domain') }], function () { openClass(S.classId); toast('Saved ✓'); });
  } else if (kind === 'libSearch') {
    e.preventDefault(); e.stopImmediatePropagation();
    PUB.lib.q = get('q'); libSearch(false);
  } else if (kind === 'pubReport') {
    e.preventDefault(); e.stopImmediatePropagation();
    callRetry('reportSet', [S.setData.set.setId, get('why')]).then(function () { closeModal(); toast('🚩 ' + t('reported')); }).catch(function (x) { toast(errText(x)); });
  }
}, true);

// Top bar: login code (students) and sign out
function pubTopButtons() {
  var b = S.boot; if (!b || !b.email) return '';
  return (!b.isTeacher && b.studentEmail ? '<span class="tag" title="' + esc(t('signedInAs', { e: b.studentEmail })) + '">' + esc(b.studentEmail.split('@')[0]) + '</span>' : '') +
    (pubIsApp() ? '' : '<button type="button" class="theme-btn" data-act="installApp" title="' + esc(t('addApp')) + '" aria-label="' + esc(t('addApp')) + '">📲</button>') +
    '<button type="button" class="theme-btn" data-act="signOut" title="' + esc(t('signOut')) + '" aria-label="' + esc(t('signOut')) + '">⎋</button>';
}
// A link like https://.../#set=abc opens that public set
function pubStartHash() {
  var m = S.boot && S.boot.library && /^#set=([\w-]+)/.exec(location.hash || '');
  if (m) { openPublicSet(m[1]); return true; }
  return false;
}

// Phone Back button (Dec 31, 2026): iPhones have no easy back, and the Home Screen app has no browser arrow at all.
// A big button at the bottom presses the page's own "← Back" button. The phone's back gesture does the same thing.
var pubHist = false;
function pubBackButtons() { var m = document.querySelector('#app main'); return m ? [].filter.call(m.querySelectorAll('button[data-act]'), function (b) { return /^\s*←/.test(b.textContent); }) : []; }
function pubPhoneBack() {
  var pb = document.getElementById('phone-back');
  if (!pb) {
    pb = document.createElement('button'); pb.type = 'button'; pb.id = 'phone-back'; pb.innerHTML = '<span aria-hidden="true">←</span> <span class="pb-t"></span>';
    pb.addEventListener('click', function () { var b = pubBackButtons().filter(function (x) { return !x.disabled; })[0]; if (b) b.click(); });
    document.body.appendChild(pb);
  }
  var all = pubBackButtons(), ok = all.filter(function (x) { return !x.disabled; })[0];
  pb.querySelector('.pb-t').textContent = t('back'); pb.setAttribute('aria-label', t('back'));
  pb.hidden = !ok; document.body.classList.toggle('has-phone-back', !!ok);
  if (all.length && !pubHist) { try { history.pushState({ pb: 1 }, '', location.href); pubHist = true; } catch (e) {} }
}
addEventListener('popstate', function () {
  if (!pubHist) return; pubHist = false;
  var all = pubBackButtons(), ok = all.filter(function (x) { return !x.disabled; })[0];
  if (ok) ok.click(); else if (all.length) pubPhoneBack(); // back is locked (TEST PREP): stay on the page
});
(function () { var draw = render; render = function () { draw.apply(this, arguments); try { pubPhoneBack(); } catch (e) {} }; })();
