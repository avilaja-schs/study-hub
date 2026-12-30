# Study Cards (public version)

Free flashcards, Learn, Match, tests, TEST PREP, live class games, Review today and printing, for any teacher.
Runs on **Cloudflare Workers** (free; also works as Cloudflare Pages) with a **D1** database (free). Teachers and students sign in with Google.

## How it fits together
- `public/index.html` – the whole page (built by `build.py` from the Google Apps Script version's `Index.html` + `src/`). Don't edit it by hand.
- `functions/api/[fn].js` – every page request (`POST /api/<name>`) lands here.
- `functions/_lib/api.js` – the server functions (classes, sets, students, progress, library, reports).
- `functions/_lib/live.js` – the live team game.
- `functions/_lib/schema.js` – database tables (created automatically on first use).
- `public/privacy.html` – privacy page.

## Settings (Cloudflare → your Pages project → Settings)
| Name | What |
|---|---|
| D1 binding `DB` | the database (Bindings → D1 database → variable name **DB**) |
| `GOOGLE_CLIENT_ID` | from Google Cloud → APIs & Services → Credentials → OAuth client ID (Web) |
| `ADMIN_EMAILS` | your email; you get the 🛡 Reports page for reported public sets |

Never set `DEV_LOGIN` online (it is only for testing on a test computer, in `.dev.vars`).

## Testing on a computer
```
npm install
./run-test.sh        # builds, starts a local server with an empty database, runs test-e2e.js
```

## Free plan limits (Cloudflare, Dec 2026)
About 100,000 page requests a day and 5 million database rows read a day. Plenty for many classes.
Paid plan ($5/month) if it ever grows past that.

## Source files
- `src/Index.html` = the page (newest source; the copy in avilaja-schs.github.io/study-hub is the older Apps Script version)
- `src/quickbuzz.js` + `functions/_lib/buzz.js` = Quick Buzz (screens + rules)
- `src/arcade.js`, `src/kelp-engine.js` + `functions/_lib/arcade.js` = the three arcade games (test-kelp.js checks the balance)
- `python3 build.py` makes `public/index.html`. `sh run-test.sh` builds and runs all tests (needs `.dev.vars` with DEV_LOGIN=1, LIBRARY_ON=1, ADMIN_EMAILS=admin@example.org).
