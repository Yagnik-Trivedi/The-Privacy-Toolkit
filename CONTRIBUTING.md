# Contributing to The Privacy Toolkit

Thank you for helping. Code, design, translations, docs and testing all count. Taking part in Social Winter of Code? Read [docs/swoc.md](docs/swoc.md) too.

## Before you start

1. Run the project on your computer, as described below.
2. Pick an issue. `good first issue` and `Easy` are good places to begin.
3. For an `Easy` issue, comment `/assign` and it is yours if it is free. For the others, comment and wait until you are assigned. **At most three open issues at a time, counted across all four SWoC projects.**
4. For a `Hard` issue, post a short plan first, so that nobody builds the wrong thing.

An assigned issue with no news for seven days gets a reminder, then goes back to the pool.

## Run it

Start each terminal in the repository root. Use the commands for your shell.

- Install Git and Node.js 22.12 or newer with npm.
- Install Python 3.12 with `venv` and `pip`. On Debian- or Ubuntu-based Linux, install `python3-venv` if `python3 -m venv` reports that `ensurepip` is unavailable.

Start the frontend on Linux or macOS:

```bash
cd frontend
printf 'VITE_API_URL=http://localhost:5000/api\n' > .env.local
npm ci
npm run dev -- --strictPort
```

On Windows (PowerShell):

```powershell
cd frontend
'VITE_API_URL=http://localhost:5000/api' | Set-Content -Encoding ascii .env.local
npm ci
npm run dev -- --strictPort
```

Open `http://localhost:5173`. If port 5173 is in use, stop the process using it before retrying so the local backend accepts requests from the frontend.

Start the server for burn notes in a second terminal on Linux or macOS:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt -r requirements-dev.txt
python server.py
```

On Windows (PowerShell), use the virtual environment directly:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-dev.txt
.\.venv\Scripts\python.exe server.py
```

Open `http://localhost:5000/api/health` to check the backend. If pip reports that a `--user` install is unavailable in the virtual environment, retry from `backend` with the command for your shell.

Linux or macOS (with the virtual environment active):

```bash
PIP_USER=false python -m pip install -r requirements.txt -r requirements-dev.txt
```

Windows (PowerShell):

```powershell
$env:PIP_USER = 'false'
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-dev.txt
```

The backend starts without a Firebase admin key and uses a local SQLite database. Sign-in still uses the project's Firebase service and requires internet access. The local API URL sends burn-note requests to your own server.

## Test it

```bash
# Run each line from the repository root.
(cd frontend && npm test && npm run lint && npm run build)
(cd backend && .venv/bin/python -m pytest -q)
```

On Windows (PowerShell), start at the repository root:

```powershell
cd frontend
npm test
npm run lint
npm run build
cd ..\backend
.\.venv\Scripts\python.exe -m pytest -q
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
| Hidden messages in pictures | `frontend/src/lib/stega.js`, `frontend/src/pages/Stega.jsx`, `frontend/tests/stega.test.mjs`. `backend/utils.py` is the old version, which must still read new pictures |
| Public pages and their search titles | `frontend/src/toolsContent.js`, `frontend/src/seo.js`, `frontend/public/sitemap.xml` |
| What to build next, and why | [futurefeature.md](futurefeature.md) |

## Using AI tools

They are allowed. If you use one, say so in your pull request: which tool, and for what. The template has a place for it. You must understand your change, have tested it, and be able to explain it. Pull requests that are clearly generated and unread will be closed.

## Licence

By contributing you agree that your work is published under the [MIT licence](LICENSE). Only add work that is yours or whose licence allows it.
