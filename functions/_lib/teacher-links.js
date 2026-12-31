// Starting links for Mr. Avila's private teacher page (avilasci.org/teacher).
// Copied as-is from her Google Site "Everyday Tools" page (tiny.cc/scwork), Dec 30 2026,
// plus a top group with the teacher versions of her own tools.
// She edits them on the page afterwards (saved in the database), so this file is only the start.
const CP = 'https://script.google.com/a/macros/esuhsd.org/s/AKfycbzfd_p4k-8s78ZaQltxn5GTnrAHx01C73_9iBYHDMXjqH8CzwrKpq7kFUaKzlpxPin3/exec';
const g = (title, list, look) => Object.assign({ title, links: list.map(([name, url]) => ({ name, url })) }, look || {});

export const TEACHER_LINKS = {
  groups: [
    g('My classroom tools', [
      ['Group maker', CP],
      ['Classroom Screen', CP + '?page=screen'],
      ['Study Cards', 'https://cards.avilasci.org/']
    ], { btn: '#fde68a', size: 'l' }),
    g('Everyday Tools', [
      ['Classroom Screen', CP + '?page=screen'],   // the Google Site linked the GitHub practice copy
      ['Flippity Groups', CP],
      ['Yellkey', 'http://yellkey.com'],
      ['Quiz Screen', 'https://classroomscreen.com/app/screen/w/47e0ffa3-7dd4-4841-b933-181edf25757e/g/44f55458-d854-472b-b9c9-9da964cde294/s/323ec340-9217-4ef0-976e-af8cd0dc435c'],
      ['Github Sheet', 'https://docs.google.com/spreadsheets/d/18y81EUwzqpx6bBVPt5AfldWw9uIkVM2MF46fqTIQSMQ/edit?gid=0#gid=0'],
      ['Drive', 'https://drive.google.com/drive/u/0/home'],
      ['Seating Chart', 'https://docs.google.com/spreadsheets/d/140Tcec1e65GPyh_mKPW359t72OZEJ0Rjy3hJI6cGH5Y/edit?gid=763364180#gid=763364180'],
      ['Grade Sheet', 'https://docs.google.com/spreadsheets/d/1oNwJKNZaIw4rsONqPi9TzLzdSWTbZ-emhQyhOanZ-ic/edit?gid=794924098#gid=794924098'],
      ['Biology Organism of the week', 'https://avilaja-schs.github.io/bio-organims-of-the-week/'],
      ['Marine Organism of the week', 'https://avilaja-schs.github.io/marine-organism-of-the-week/'],
      ['Wayground', 'https://quizizz.com/admin'],
      ['Quizlet', 'https://quizlet.com/user/javila79/classes'],
      ['9 letter word puzzle', 'https://avilaja-schs.github.io/nine-letter-word-wheel/'],
      ['Double Puzzle', 'https://avilaja-schs.github.io/word-scramble-creator/'],
      ['Github Homepage', 'https://avilaja-schs.github.io/'],
      ['Video Grading Portal', 'https://script.google.com/a/macros/esuhsd.org/s/AKfycbzAkzBgVFuNgCoa8bM6iuk7pkijf6xCBwqCbG1dy8SANJG7qGNxBwrEyoAoPVCx6bWB9g/exec'],
      ['Student Video Submission', 'https://avilaja-schs.github.io/video-response/'],
      ['Video Assignment Editor', 'https://docs.google.com/spreadsheets/d/1S6KCdUa7EgeCktuRIA_-T6S1cmqZWstsX5NwU5-DiJU/edit?gid=1006326252#gid=1006326252'],
      ['G.Class Codes', 'https://docs.google.com/document/d/e/2PACX-1vSKdSq2jCcTf4uK-l_YFwo1ui_78ypJ3JB9oY4LPU5-oQ0CtMa0hupMxLtht-Ff0SyJ_A13Fi2gg9fu/pub'],
      ['Emoji Symbols', 'https://getemoji.com/#symbols'],
      ['Parent Square', 'https://www.parentsquare.com/schools/41627/'],
      ['M.Bio Book', 'https://www.perfectionnext.com/'],
      ['SC website', 'https://silvercreekhigh.esuhsd.org/'],
      ['ECARMS', 'https://esuhsd.us001-rapididentity.com/'],
      ['Gizmos', 'https://apps.explorelearning.com/gizmos'],
      ['Mentorship', 'https://sites.google.com/esuhsd.org/avilateach/home/mentorship'],
      ['Canvas Gradebook (92675)', 'https://esuhsd.instructure.com/courses/92675/gradebook'],
      ['Canvas Assignments (92675)', 'https://esuhsd.instructure.com/courses/92675/assignments'],
      ['Canvas Agenda View', 'https://esuhsd.instructure.com/calendar#view_name=agenda&view_start=2025-08-12'],
      ['Canvas Modules (92675)', 'https://esuhsd.instructure.com/courses/92675/modules'],
      ['Drive Assignments', 'https://drive.google.com/drive/folders/1Po14-zrEQRF3xr2gsk6uDlDfdF9ThqOZ2OyWqNOWqBOemtnb7rO4qjq07CaMY1k7hKQmgaU6?usp=drive_link'],
      ['Canvas Gradebook (92717)', 'https://esuhsd.instructure.com/courses/92717/gradebook'],
      ['Canvas Assignments (92717)', 'https://esuhsd.instructure.com/courses/92717/assignments'],
      ['Canvas Agenda View', 'https://esuhsd.instructure.com/calendar#view_name=agenda&view_start=2025-08-12'],
      ['Canvas Modules (92717)', 'https://esuhsd.instructure.com/courses/92717/modules'],
      ['Drive Assignments', 'https://drive.google.com/drive/folders/1oeO5HSlNNf7kyuyEDmNoIdk0wkw_5lfdLb3N8sfqjzC5En3l2BPwP4bgtfITUQV0fXvcZfuD?usp=sharing']
    ]),
    g('Sites 3', [
      ['Padlet', 'https://padlet.com/dashboard'],
      ['Zoom Meetings', 'https://esuhsd.zoom.us/meeting'],
      ['Appointments', 'https://calendly.com/event_types/user/me'],
      ['Socrative', 'https://b.socrative.com/teacher']
    ]),
    g('Sites 2', [
      ['SCHS Home Page', 'https://silvercreekhigh.esuhsd.org/'],
      ['Youtube video list', 'https://www.youtube.com/my_videos?o=U'],
      ['Double Puzzle Creator', 'https://twolimeprints.com/double-puzzle-maker'],
      ['CG Prompts', 'https://chatgpt.com/']   // the Google Site had a one-time sign-in link here
    ]),
    g('Sites 1', [
      ['Seating Chart', 'https://docs.google.com/spreadsheets/d/140Tcec1e65GPyh_mKPW359t72OZEJ0Rjy3hJI6cGH5Y/edit'],
      ['Flip Grid', 'https://admin.flipgrid.com/']
    ]),
    g('Random Selectors', [
      ['Randomizer', 'https://www.random.org/lists/'],
      ['Winners-Everyone else', 'https://wheelofnames.com/'],
      ['Buzzer', 'https://www.multibuzz.app/TCVKSS'],
      ['Countdown Timer', 'https://www.online-stopwatch.com/countdown/']
    ]),
    g('Video and Image Tools', [
      ['Pixlr Photo Editor', 'https://pixlr.com/editor/'],
      ['Thinglink', 'https://www.thinglink.com/user/636354757249728513'],
      ['Poster Maker', 'https://rasterbator.net/']
    ]),
    g('TA List and AVID Tutoring', [
      ['TA task list', 'https://docs.google.com/spreadsheets/d/1eFyDis0_YTvvB7-YAFcj31TSUlm2GSqwyrC7mVkpe4Q/edit#gid=0'],
      ['AVID Tutoring Attendance', 'https://fmp.esuhsd.org/fmi/webd/Goodwillassets?homeurl=http%3A%2F%2Fgoodwillsv.org']
    ]),
    g('AVID Sites and Calendars', [
      ['AVID student site', 'https://sites.google.com/esuhsd.org/silvercreek-avid/home'],
      ['AVID teacher site', 'https://sites.google.com/esuhsd.org/silvercreekavid/avid-site-team-calendar'],
      ['AVID Calendar', 'https://calendar.google.com/calendar/embed?src=esuhsd.org_cs2grfpj41cejlcq6gvrcd5id4%40group.calendar.google.com&ctz=America%2FLos_Angeles']
    ]),
    g('New student log in help', [
      ['NEW student help (log in)', 'https://drive.google.com/drive/folders/1JUbTWT0Y9eM6O8X82uGErVnaWcZlQ8d0']
    ]),
    g('Student Outreach', [
      ['Attendance Issues', 'https://docs.google.com/forms/d/13z1SSPx1jlq4CtxmAAzqaIDCleCDc2OcZvB2w_7K3yU/viewform'],
      ['IST (Academic, non-attendance) Issue', 'https://forms.doc-tracking.com/48252/48252/1483'],
      ['Social-Emotional (Non-attendance issue)', 'http://forms.doc-tracking.com/48252/226274/1009']
    ]),
    g('AVID', [
      ['Code Creator', 'https://codepen.io/avilaja/full/emZpzvj']
    ])
  ]
};
