# Contributing to The Privacy Toolkit

Thank you for helping. Code, design, translations, docs and testing all count. Taking part in Social Winter of Code? Read [docs/swoc.md](docs/swoc.md) too.

## Before you start

1. Run the project on your computer, as described below.
2. Pick an issue. `good first issue` and `Easy` are good places to begin.
3. Comment on it and wait until you are assigned. **At most three open issues at a time, counted across all four SWoC projects.**
4. For a `Hard` issue, post a short plan first, so that nobody builds the wrong thing.

An assigned issue with no news for seven days gets a reminder, then goes back to the pool.

## Run it

```bash
# website
cd frontend
npm ci
npm run dev            # http://localhost:5173

# server, in a second terminal: needed for burn notes and hidden messages
cd backend
python -m venv .venv   # then activate it: .venv\Scripts\activate on Windows, source .venv/bin/activate elsewhere
pip install -r requirements.txt -r requirements-dev.txt
python server.py       # http://localhost:5000
```

Point the website at your own server while you work, so that you do not use the public one: create `frontend/.env.local` with

```
VITE_API_URL=http://localhost:5000/api
```

No secret key is needed. The tools ask you to sign in; an ordinary account on your local copy works.

## Test it

```bash
cd frontend && npm test && npm run lint && npm run build
cd backend && python -m pytest -q
```

## Open the pull request

- Link the issue: `Closes #123`. Say what you changed and how you tested it.
- Change only what the issue asks for. Mention other problems you find; do not fix them in the same pull request.
- Fixing a bug? Add a test that fails without your fix.
- No new dependency without asking first.
- For anything people see: before and after screenshots, on a computer and on a phone.

## Rules of the project

- **Say only what is true.** If a page says a photo stays on the device, it must. If something could not be checked, never call it clean.
- **In the browser first.** Anything that can run on the person's own device should.
- **No tracking**, and no new service that receives people's files, text or addresses.
- **No home-made encryption.** Use what the browser or the existing library provides.
- **Not wanted:** tools that remove AI watermarks or AI labels. The reasons are in [futurefeature.md](futurefeature.md), section 10.13.

## Where things are

| You want to change | Look at |
|---|---|
| Reading and cleaning photos | `frontend/src/lib/exif.js`, `frontend/src/pages/Inspect.jsx`, `frontend/tests/exif.test.mjs` |
| Burn notes | `frontend/src/lib/noteCrypto.js`, `pages/Burn.jsx`, `pages/NoteView.jsx`, `backend/server.py` |
| Hidden messages in pictures | `backend/utils.py`, `frontend/src/pages/Stega.jsx` |
| Public pages and their search titles | `frontend/src/toolsContent.js`, `frontend/src/seo.js`, `frontend/public/sitemap.xml` |
| What to build next, and why | [futurefeature.md](futurefeature.md) |

## Using AI tools

They are allowed. If you use one, say so in your pull request: which tool, and for what. The template has a place for it. You must understand your change, have tested it, and be able to explain it. Pull requests that are clearly generated and unread will be closed.

## Licence

By contributing you agree that your work is published under the [MIT licence](LICENSE). Only add work that is yours or whose licence allows it.
