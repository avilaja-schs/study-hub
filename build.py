#!/usr/bin/env python3
"""Build the public (Cloudflare) page from the Study Cards page.

  python3 build.py [other Index.html]     (normally src/Index.html, the newest source)

Takes Index.html (the Google Apps Script version), swaps the Google parts for
public ones (sign-in screens, server calls, public library) and writes public/index.html.
Each change below must match exactly once, so a change in Index.html that breaks
a patch stops the build instead of silently making a broken page.
"""
import pathlib, sys

HERE = pathlib.Path(__file__).parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'src' / 'Index.html'
s = SRC.read_text()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit('build.py: expected %d match(es), found %d for:\n  %s' % (count, n, old[:120]))
    s = s.replace(old, new)

PUBLIC_VERSION = 1
import re
s, n = re.subn(r'^var VERSION = \d+;', 'var VERSION = %d;' % PUBLIC_VERSION, s, flags=re.M)
assert n == 1, 'VERSION line not found'

# --- page head ---
rep('<title>Study Cards</title>', '<title>Study Cards · free flashcards, games and tests</title>\n'
    '<meta name="description" content="Free study sets, flashcards, learn mode, matching, tests and live class games for teachers and students.">\n'
    # app icon: lets students add Study Cards to a Chromebook shelf or phone home screen
    '<link rel="manifest" href="/manifest.webmanifest">\n<meta name="theme-color" content="#0a7584">\n'
    '<link rel="icon" href="/icons/icon-192.png">\n<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">\n'
    '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Study Cards">')
css = (HERE / 'src' / 'pub.css').read_text()
rep('</style>', css + '\n</style>')

# --- start + who is signed in ---
rep("    S.boot = b;\n    if (!b.email) S.view = 'noEmail';",
    "    S.boot = b;\n    if (/^#set=/.test(location.hash || '') && pubStartHash()) return;\n    if (!b.email) S.view = 'welcome';")
rep('\'<button type="button" class="theme-btn" data-act="theme"', 'pubTopButtons() + \'<button type="button" class="theme-btn" data-act="theme"')
rep("S.boot.student = r.student; S.view = 'home'", "pubAfterJoin(r); S.boot.student = r.student; S.view = 'home'", 2)
rep("  home: function () {\n    if (S.prep && S.prep.active) return;",
    "  home: function () {\n    if (S.prep && S.prep.active) return;\n    if (!S.boot || !S.boot.email) { S.setData = null; S.view = 'welcome'; render(); return; }")
rep("    (st.classes.length ? '<button class=\"btn ghost small\" data-act=\"home\">",
    "    (st.classes.length || !(S.boot && S.boot.email) ? '<button class=\"btn ghost small\" data-act=\"home\">")
rep("    S.view = S.boot.isTeacher ? 'teacher' : 'home'; render();\n  },",
    "    if (S.setData && S.setData.publicView) { S.view = 'library'; if (!PUB.lib.items) libSearch(false); try { history.replaceState(null, '', location.pathname); } catch (e) {} render(); return; }\n"
    "    S.view = S.boot.isTeacher ? 'teacher' : 'home'; render();\n  },")

# --- public sets: nothing saved, report + link buttons ---
rep("  if (S.preview) { S.savePending = false; S.missDelta = {}; return; }",
    "  if (S.preview || (S.setData && S.setData.publicView)) { S.savePending = false; S.missDelta = {}; return; }")
rep("  if (S.preview || !n) return;", "  if (S.preview || !n || (S.setData && S.setData.publicView)) return;")
rep("'>🖨 ' + t('printBtn') + '</button>' +\n    '<button class=\"btn prep-btn\"",
    "'>🖨 ' + t('printBtn') + '</button>' +\n    (d.publicView ? '<button class=\"btn ghost small\" data-act=\"pubCopyLink\">🔗 ' + t('copyLink') + '</button><button class=\"btn ghost small\" data-act=\"pubReport\">🚩 ' + t('report') + '</button>' : '') +\n    '<button class=\"btn prep-btn\"")
rep("    (d.set.description ? '<p class=\"muted\">' + esc(d.set.description) + '</p>' : '') +\n    '<div class=\"tabs\"",
    "    (d.set.description ? '<p class=\"muted\">' + esc(d.set.description) + '</p>' : '') +\n    (d.publicView ? '<p class=\"muted small\">🌍 ' + t('publicNote') + '</p>' : '') +\n    '<div class=\"tabs\"")

# --- teacher: public switch, library + admin buttons ---
rep("data-act=\"edNewTag\">+ New tag</button></div></div>' +",
    "data-act=\"edNewTag\">+ New tag</button></div></div>' + pubEditorToggle(e) +")
rep("tags: splitList(tRow && tRow.tags),", "tags: splitList(tRow && tRow.tags), public: !!(tRow && tRow.public),")
rep("tags: e.tags || [], classIds: e.classIds,", "tags: e.tags || [], public: !!e.public, classIds: e.classIds,")
rep("splitList(s.tags).map(function (x) { return ' <span class=\"chip tagc\">🏷 ' + esc(x) + '</span>'; }).join('')",
    "splitList(s.tags).map(function (x) { return ' <span class=\"chip tagc\">🏷 ' + esc(x) + '</span>'; }).join('') + (s.public ? ' <span class=\"chip pubc\">🌍 Public' + (s.blocked ? ' (hidden by admin)' : '') + '</span>' : '')")
rep('data-act="bulkOpen">📥 Bulk import</button>',
    'data-act="bulkOpen">📥 Bulk import</button>\' + (S.boot.library ? \'<button class="side-add" data-act="libOpen">🌍 Public library</button>\' : \'\') + (S.boot.isAdmin ? \'<button class="side-add" data-act="adminOpen">🛡 Reports</button>\' : \'\') + \'')

# --- students sign in with Google; class setting for one school's emails ---
rep("if (!r.ok) { err.textContent = t(r.error === 'NO_NAME' ? 'noName' : 'badCode'); return; }", "if (!r.ok) { err.textContent = pubJoinError(r); return; }")
rep("if (!r.ok) { S.joinStep = null; render(); var e = $('#joinErr'); if (e) e.textContent = t('badCode'); return; }",
    "if (!r.ok) { S.joinStep = null; render(); var e = $('#joinErr'); if (e) e.textContent = pubJoinError(r); return; }")
rep("autocomplete=\"name\" value=\"' + esc(st.name) + '\"", "autocomplete=\"name\" value=\"' + esc(st.name || (S.boot && S.boot.googleName) || '') + '\"")
rep("Save periods</button></form></div>';", "Save periods</button></form>' + pubDomainForm(c) + '</div>';")
rep("</strong><br><small class=\"muted\">' + esc(st.email) + '</small></td>'", "</strong><br><small class=\"muted\">' + esc(st.gmail || '') + '</small></td>'")

# --- Google-Sheet words -> public words ---
rep("Mr. Avila\\'s Science' + (pr.layout === 'test'", "Study Cards' + (pr.layout === 'test'")
rep("fitFont(g, 'Study Cards · Mr. Avila\\'s Science', 900, 24, '400'); g.fillText('Study Cards · Mr. Avila\\'s Science', W / 2, 705);",
    "fitFont(g, 'Study Cards', 900, 24, '400'); g.fillText('Study Cards', W / 2, 705);")
rep("saves a copy of the class\\'s progress as a new tab in your Sheet late that day (after 11 PM). ",
    "saves a copy of the class\\'s progress late that day (after 11 PM); download it from the class page. ")
rep("(td.autoReports ? 'It checks every hour.' : 'Turn this on so it happens even if you don\\'t open Study Cards that night. (Otherwise it happens the next time you open the dashboard.)') + '</p>' +\n"
    "      '<button class=\"btn ' + (td.autoReports ? 'ghost' : '') + ' small\" data-act=\"autoReports\" data-v=\"' + (td.autoReports ? '0' : '1') + '\">' + (td.autoReports ? 'Turn off' : 'Turn on') + '</button></div>';",
    "'It is saved the next time you open Study Cards after that.</p></div>';")
rep("var r = S.report, url = S.boot.appUrl || '';", "var r = S.report, url = location.origin + '/';")
rep("' (new tab in your Sheet).'", "' (see Reports below).'")
rep("'📸 Progress snapshot will be saved as a new Sheet tab late on '", "'📸 Progress snapshot will be saved late on '")
rep("'</tbody></table></div><p class=\"muted\">All of this is also in the Sheet (\"Progress\" tab).</p>'", "'</tbody></table></div>' + snapListHTML(r)")
rep('Results are saved in the "Live" and "Live players" tabs of your Sheet.', 'Results are saved as a report on the class page.', 2)
rep("Their saved progress stays in the Sheet.", "Their saved progress is kept.")
rep("toast('📸 Saved as a new tab in your Sheet: ' + name); })", "toast('📸 Saved: ' + name); openClass(S.classId); })")
rep("if (window.__demoDB) window.__S = S;", "if (/^(localhost|127\\.)/.test(location.hostname)) window.__S = S;   // tests on a test computer only")

# --- live game: real-time hub; while connected, the backup checks slow down to every 10 s ---
rep("}, function () { var p = S.lv && S.lv.phase; return p === 'play' ? 2500",
    "}, function () { var p = S.lv && S.lv.phase; if (liveFast()) return 10000; if (p === 'buzz') return 1500; return p === 'play' ? 2500")
rep("startPoll(function () { return call('liveTeacher', [S.classId]).then(showLiveT); }, function () { return 2000; });",
    "startPoll(function () { return call('liveTeacher', [S.classId]).then(showLiveT); }, function () { return liveFast() && !isArc(S.lt) ? 10000 : 2000; });")
# --- backup button (sidebar) + monthly reminder (dashboard) ---
rep('data-act="bulkOpen">📥 Bulk import</button>', 'data-act="bulkOpen">📥 Bulk import</button><button class="side-add" data-act="backup">⬇ Download backup</button>')
rep("<h1 style=\"flex:1\">Teacher dashboard</h1></div>' + pauseBarHTML() +", "<h1 style=\"flex:1\">Teacher dashboard</h1></div>' + pauseBarHTML() + backupNudge() +")
# bulk import (and backup files) keep quiz ticks and tags
rep("img: c.img || '' }; }) };\n    });", "img: c.img || '', q: !!(c.q || c.quiz) }; }), tags: [].concat(s.tags || []).join(', ') };\n    });")
rep("return { t: c.t, d: c.d, es: c.es || '', vi: c.vi || '', img: img, src: c.src || '' };", "return { t: c.t, d: c.d, es: c.es || '', vi: c.vi || '', img: img, src: c.src || '', q: c.q ? 1 : 0 };")
rep("return { title: r.title, folders: r.folders.split(',')", "return { title: r.title, tags: r.tags || '', folders: r.folders.split(',')")

# --- Quick Buzz button on the class page ---
rep("(S.liveOn ? 'Live game is open: show it' : 'Start live game') + '</button>", "(S.liveOn ? 'Live game is open: show it' : 'Start live game') + '</button>' + (S.liveOn ? '' : '<button class=\"btn small\" data-act=\"buzzSetup\">🔔 Quick Buzz</button><button class=\"btn small\" data-act=\"arcSetup\">🕹 Arcade games</button>') + '")

# --- add-ons go just before start() ---
pub = (HERE / 'src' / 'pub.js').read_text()
helpers = (HERE / 'src' / 'pub-helpers.js').read_text() + '\n' + ''.join((HERE / 'src' / f).read_text() + '\n' for f in ['quickbuzz.js', 'kelp-engine.js', 'arcade.js'])
rep('\nstart();\n', '\n' + pub + '\n' + helpers + '\nstart();\n')

out = HERE / 'public' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(s)
print('wrote', out, len(s), 'chars')
