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
