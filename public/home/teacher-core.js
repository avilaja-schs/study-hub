// Shared code for Mr. Avila's private teacher pages (/teacher and /teacher/links):
// talking to the server, Google sign-in, sign out, light/dark switch, small helpers.
// Each page calls TC.start(loadPage): loadPage() must return a promise that fails with
// 'NOT_ADMIN' for anyone who isn't Mr. Avila (the server decides that, not this file).
var KEY = 'avs-teacher-token';
var SITE = 'avilasci.org';
var token = '';
try { token = localStorage.getItem(KEY) || ''; } catch (e) {}
var $ = function (id) { return document.getElementById(id); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var fold = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

// POST /api/<name> {args} → {ok, v} or {ok:false, error}
function call(fn, args) {
  return fetch('/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify({ args: args || [] }) })
    .then(function (r) { return r.json(); })
    .then(function (j) { if (!j.ok) throw new Error(j.error || 'Something went wrong.'); return j.v; });
}
function toast(t) { var el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.add('hidden'); }, 2200); }
function msg(id, text, bad) { $(id).textContent = text || ''; $(id).className = 'msg' + (bad ? ' bad' : ''); }
function copy(text) {
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast('Copied ' + text); }, function () {
    var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); toast('Copied ' + text); } catch (e) { toast('Could not copy. Select it and press Ctrl+C.'); }
    t.remove();
  });
}
// Two taps to delete: first tap turns the button red ("Sure?"), second tap within 4 s does it.
function sure(btn, go) {
  if (btn.dataset.sure) { go(); return; }
  btn.dataset.sure = '1'; var old = btn.textContent; btn.textContent = 'Sure?'; btn.classList.add('sure');
  setTimeout(function () { delete btn.dataset.sure; btn.textContent = old; btn.classList.remove('sure'); }, 4000);
}
// Dark or light words, whichever is easier to read on that color
function textOn(c) {
  if (!/^#[0-9a-f]{6}$/i.test(c || '')) return '#10303b';
  var v = [1, 3, 5].map(function (i) { var x = parseInt(c.substr(i, 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
  var L = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  return (1.05 / (L + 0.05)) >= ((L + 0.05) / 0.0587) ? '#ffffff' : '#10303b';
}

/* ---- light / dark: starts like the device, then remembers the choice (shared with the home page) ---- */
function themeNow() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
function paintThemeBtn() {
  var b = $('themeBtn'); if (!b) return;
  var dark = themeNow() === 'dark';
  b.textContent = dark ? '☀️' : '🌙';
  b.setAttribute('aria-label', dark ? 'Light mode' : 'Dark mode'); b.title = b.getAttribute('aria-label');
}
function toggleTheme() {
  var t = themeNow() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('avs-theme', t); } catch (e) {}
  paintThemeBtn();
  if (window.onThemeChange) window.onThemeChange();
}

/* ---- sign in / out ---- */
var TC = { me: null };
TC.start = function (loadPage) {
  TC.load = loadPage;
  if ($('themeBtn')) { $('themeBtn').onclick = toggleTheme; paintThemeBtn(); }
  $('devForm').onsubmit = function (e) {
    e.preventDefault();
    call('devLogin', [this.email.value, 'America/Los_Angeles', 'teacher']).then(TC.signedIn)
      .catch(function (x) { msg('signinMsg', x.message, true); });
  };
  TC.run();
};
TC.run = function () {
  if (!token) return TC.signInScreen();
  TC.load().then(function (me) {
    TC.me = me;
    $('who').innerHTML = esc(me && me.email || '') + ' <button class="btn ghost small" id="outBtn" type="button">Sign out</button>';
    $('outBtn').onclick = TC.signOut;
    $('signin').classList.add('hidden'); $('home').classList.remove('hidden');
  }).catch(function (e) {
    var notMe = e.message === 'NOT_ADMIN';
    if (notMe) call('logout').catch(function () {});
    token = ''; try { localStorage.removeItem(KEY); } catch (x) {}
    TC.signInScreen(notMe ? 'Sorry, this page is only for Mr. Avila.' : '');
  });
};
TC.signedIn = function (v) { token = v.token; try { localStorage.setItem(KEY, token); } catch (e) {} TC.run(); };
TC.signOut = function () {
  call('logout').catch(function () {}).then(function () {
    token = ''; TC.me = null; try { localStorage.removeItem(KEY); } catch (e) {}
    try { google.accounts.id.disableAutoSelect(); } catch (e) {}
    $('who').innerHTML = ''; TC.signInScreen();
  });
};
TC.signInScreen = function (text) {
  $('home').classList.add('hidden'); $('signin').classList.remove('hidden');
  msg('signinMsg', text, !!text);
  call('boot').then(function (b) {
    if (b.devLogin) $('devForm').classList.remove('hidden');   // only on a test computer
    if (!b.googleClientId) return;
    var go = function () {
      google.accounts.id.initialize({ client_id: b.googleClientId, callback: function (resp) {
        call('login', [resp.credential, Intl.DateTimeFormat().resolvedOptions().timeZone, 'teacher']).then(TC.signedIn)
          .catch(function (e) { msg('signinMsg', e.message, true); });
      } });
      google.accounts.id.renderButton($('gsiBtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill' });
    };
    if (window.google && google.accounts) return go();
    var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = go;
    document.head.appendChild(sc);
  }).catch(function (e) { msg('signinMsg', e.message, true); });
};
