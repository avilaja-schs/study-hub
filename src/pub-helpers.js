// Editor: "Public" switch (anyone can find and study a public set in the library)
function pubEditorToggle(e) {
  if (!S.boot.library) return '';   // public library is turned off for now
  return '<div class="field"><span class="lbl-b">🌍 Public library</span><div class="chip-row">' +
    '<button type="button" class="tog" data-act="edPublic" aria-pressed="' + !!e.public + '">' + (e.public ? '✓ 🌍 Public: anyone can find and study it' : '🔒 Private: only your classes') + '</button>' +
    '<span class="muted small">Public sets show your first name and last initial. Students\' names and progress are never public.</span></div></div>';
}
// Class page: saved report snapshots and live-game results (download as a spreadsheet file)
function snapListHTML(r) {
  var list = (r && r.snapshots) || [];
  return '<h2 style="margin-top:24px">📄 Reports</h2>' + (list.length
    ? '<div class="list">' + list.map(function (x) {
        return '<div class="list-row"><div class="grow">' + esc(x.title) + ' <span class="muted small">' + esc(fmtDate(x.created)) + '</span></div><button class="btn ghost small" data-act="snapDownload" data-id="' + esc(x.id) + '">⬇ Download (.csv)</button></div>';
      }).join('') + '</div>'
    : '<p class="muted">No reports yet. Use 📸 on a set, set a report day, or play a live game.</p>');
}

// Class page: allow only one school's Google accounts (e.g. esuhsd.org), or any Google account
function pubDomainForm(c) {
  var d = c.domain || '';
  return '<form class="row" data-form="pubDomain" style="margin-top:12px"><label class="field" style="flex:1;margin:0"><span>Only school Google accounts ending in (leave empty to allow any Google account)</span>' +
    '<div class="row" style="gap:4px"><span style="align-self:center">@</span><input name="domain" value="' + esc(d) + '" placeholder="esuhsd.org" maxlength="80" style="flex:1"></div></label>' +
    '<button class="btn ghost small" type="submit" style="align-self:flex-end">Save</button></form>' +
    '<p class="muted small" style="margin:6px 0 0">' + (d ? '🔒 Only @' + esc(d) + ' accounts can join.' : 'Any student with a Google account can join with the code.') + ' Students always sign in with Google, so nobody can join with a made-up name.</p>';
}
if (/^(localhost|127\.)/.test(location.hostname)) window.call = function (fn, args) { return call(fn, args); };   // tests on a test computer only

/* ---------- Live game in real time ----------
 * While a live game page is open, keep one connection to the class's hub. Every change arrives
 * at once (no waiting). The old "check every few seconds" keeps running slowly as a backup. */
function liveSocket(classId, role) {
  if (!classId || !window.WebSocket) return;
  if (PUB.ws && PUB.wsClass === classId && PUB.ws.readyState <= 1) return;
  liveSocketClose();
  var ws;
  try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/live/ws?class=' + encodeURIComponent(classId), ['sh', token()]); }
  catch (e) { return; }
  PUB.ws = ws; PUB.wsClass = classId; PUB.wsRole = role;
  ws.onmessage = function (e) {
    if (e.data === 'pong') return;
    var m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (role === 'teacher' && S.view === 'liveT') { if (m.v) showLiveT(m.v); }
    else if (role === 'student' && S.view === 'live' && m.v) { S.lvOnline = true; showLive(m.v); }
  };
  ws.onclose = function () {
    if (PUB.ws !== ws) return;
    PUB.ws = null;
    setTimeout(function () { if ((S.view === 'live' && role === 'student') || (S.view === 'liveT' && role === 'teacher')) liveSocket(classId, role); }, 3000);
  };
  clearInterval(PUB.wsPing); PUB.wsPing = setInterval(function () { if (PUB.ws && PUB.ws.readyState === 1) PUB.ws.send('ping'); }, 30000);
}
function liveSocketClose() { if (PUB.ws) { var w = PUB.ws; PUB.ws = null; try { w.close(); } catch (e) {} } clearInterval(PUB.wsPing); }
function liveFast() { return !!(PUB.ws && PUB.ws.readyState === 1); }   // connected: backup checks every 10 s
var _showLive = showLive, _showLiveT = showLiveT, _stopPoll = stopPoll;
showLive = function (v) { _showLive(v); if (S.view === 'live' && v && v.classId && !v.none) liveSocket(v.classId, 'student'); };
showLiveT = function (v) { _showLiveT(v); if (S.view === 'liveT' && S.classId) liveSocket(S.classId, 'teacher'); };
stopPoll = function () { _stopPoll(); if (S.view !== 'live' && S.view !== 'liveT') liveSocketClose(); };

/* ---------- Backup: download everything to one file ----------
 * Sets (with pictures) are in the same form as Bulk import, so the file can be imported again.
 * Classes, students and progress are included as a record. */
function pubBackup() {
  var out = { app: 'Study Cards', backup: new Date().toISOString(), sets: [], classes: [], students: [], assign: [], progress: [] }, imgs = {}, n = 0;
  var bar = function (txt) { toast('⬇ ' + txt); };
  var get = function (part, offset) { return callRetry('exportPart', [part, offset]); };
  bar('Starting backup…');
  get('meta', 0).then(function (m) {
    out.teacher = m.teacher; out.classes = m.classes; out.students = m.students; out.assign = m.assign; out.folders = m.folders; out.tags = m.tags;
    var sets = function (off) {
      return get('sets', off).then(function (r) { out.sets = out.sets.concat(r.items); bar('Sets: ' + out.sets.length); return r.more ? sets(off + r.items.length) : null; });
    };
    var pics = function (off) {
      return get('images', off).then(function (r) { r.items.forEach(function (x) { imgs[x.id] = x.data; }); n += r.items.length; bar('Pictures: ' + n); return r.more ? pics(off + r.items.length) : null; });
    };
    var prog = function (off) {
      return get('progress', off).then(function (r) { out.progress = out.progress.concat(r.items); return r.more ? prog(off + r.items.length) : null; });
    };
    return sets(0).then(function () { return pics(0); }).then(function () { return prog(0); });
  }).then(function () {
    out.sets.forEach(function (s) { s.cards.forEach(function (c) { if (c.img && imgs[c.img]) c.img = imgs[c.img]; else delete c.img; }); });
    var blob = new Blob([JSON.stringify(out)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Study Cards backup ' + out.backup.slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    return callRetry('markBackup', []);
  }).then(function (td) { if (td) S.boot.teacher = td; render(); toast('✅ Backup saved: ' + out.sets.length + ' sets, ' + n + ' pictures, ' + out.students.length + ' students. Keep the file somewhere safe (like Google Drive).'); })
    .catch(function (e) { toast('Backup did not finish: ' + errText(e)); });
}
// Dashboard reminder: no backup yet, or the last one is over 30 days old
function backupNudge() {
  var td = tData(), last = td.lastBackup;
  if (!td.sets.length) return '';
  var days = last ? Math.floor((Date.now() - Date.parse(last)) / 86400000) : null;
  if (days !== null && days < 30) return '';
  return '<div class="pause-bar" style="background:var(--hl);color:var(--hl-ink);border-color:var(--hl-line)"><span>💾 ' + (days === null ? 'You have not made a backup yet.' : 'Your last backup was ' + days + ' days ago.') +
    ' A backup file keeps your sets and pictures safe.</span><button class="btn small" data-act="backup">⬇ Download backup</button></div>';
}
Object.assign(ACT, { backup: function () { pubBackup(); } });
