# The Privacy Toolkit — Future Features & Roadmap

A living backlog. Nothing here is committed work — it's the list we pull from when
there's time. Each item says *why* it matters so future-us doesn't have to
re-derive the reasoning, and points at the file to touch where that's known.

**Priority:** `P0` do next · `P1` soon · `P2` when convenient · `P3` someday/maybe
**Effort:** `S` under an hour · `M` half a day · `L` multi-day

---

> **Nov 2026:** the newest plan lives in **§10 (ranked next features)** and
> **§11 (getting found on Google)**. Most of §1–§8 shipped in the redesign — see
> "Shipped" near the end.

## Start here (the short list)

If you only do five things, do these — they're the ones where the gap between
what the site promises and what it does is widest.

1. [x] **Note expiry (TTL)** — §1.1
2. [ ] **Verify where `notes.db` actually lives on Render** — §2.1
3. [x] **Rate limiting on the public endpoints** — §1.2
4. [x] **Public per-tool pages so Google has more than one page to index** — §3.1
5. [x] **Cap the decoder's declared message length** — §1.3

---

## 1. Security & Privacy Hardening

### 1.1 Notes never expire `P0` `M`
**Problem:** `notes` is `(id TEXT PRIMARY KEY, content TEXT)` — no timestamps at
all (`backend/db_setup.py`). An unread note sits there forever, and the table
only grows.

For a tool whose entire pitch is "it disappears", a secret that quietly lives
forever because nobody clicked the link is the wrong default. If the recipient
never opens it, the sender's password is still sitting in our database a year later.

**Do:** add `created_at` and `expires_at` columns (default 24h), filter expired
rows out of `get_note`, and sweep them on write. A `DELETE FROM notes WHERE
expires_at < now` at the top of `create_note` is enough — no cron needed, no
background worker, the cleanup rides along with normal traffic.

**Also:** surface the expiry in the UI ("this link stops working in 24 hours"),
because right now the sender has no idea how long the link stays live.

### 1.2 No rate limiting anywhere `P0` `M`
`/api/create-note` and `/api/get-note` take no auth and no throttle. A trivial
script can fill the database, and the image endpoints are only as protected as
a free Firebase signup.

**Options, cheapest first:**
- Cloudflare / Render edge rate limiting — no app code, no new dependency
- `flask-limiter` with an in-memory store — fine for a single worker, resets on restart
- Per-UID counters in SQLite for the authenticated routes

Start at the edge. Only reach for `flask-limiter` if we need per-user rules the
edge can't express.

### 1.3 Decoder trusts an attacker-controlled length `P0` `S`
`backend/utils.py:98-101` reads a 32-bit length header out of the image's LSBs
and sanity-checks it *only* against total image capacity.

Feed it an ordinary photo (whose low bits are effectively random) and you get a
random length. Any value under the image's capacity — for a 10MP image, anything
under ~3.7MB — is accepted, and the decoder then runs millions of pure-Python
iterations doing `binary_data += str(...)` one bit at a time. One ordinary
request can pin the worker for a long stretch, and we have one worker.

**Do:** clamp the declared length to our own maximum message size (420 chars +
AES overhead, so ~500 bytes) instead of image capacity. Anything larger is by
definition not one of our messages — bail immediately. Two-line fix, removes the
whole class of problem.

### 1.4 Vectorise the LSB loops `P2` `M`
Same file, both directions: the code converts to a NumPy array and then walks it
with a triple-nested Python loop and per-element indexing — the slowest possible
way to touch an array, despite the `FAST NUMPY` comments.

Encoding is bounded by message length so it's survivable today. Decoding is the
one that hurts (see 1.3). Once the length is clamped this stops being urgent,
which is why it's `P2` and not `P0` — fix the clamp first, then vectorise for
tidiness with `np.unpackbits` / `np.packbits`.

### 1.5 Pixel-limit the metadata routes too `P2` `S`
`check_image_resolution` guards the two stega routes; `view-metadata` and
`remove-metadata` are marked "this tool is safe" and skip it. They're safer, not
safe — `meta_remove` calls `img.tobytes()`, which materialises the whole
decompressed image. The 20MB body cap helps, but a 20MB PNG still decompresses
to a lot. Reuse the existing helper on all four routes.

### 1.6 Drop `debug=True` `P1` `S`
`backend/server.py` `__main__`. Harmless under gunicorn, but it's a loaded gun
left on the table: anyone who runs `python server.py` on a reachable host is
serving the Werkzeug debugger, which is remote code execution by design. It's
also why the local dev server spawns a reloader child that survives a naive kill.

### 1.7 Pin the Python dependencies `P1` `S`
`requirements.txt` pins nothing. Every Render deploy resolves fresh, so a
breaking or vulnerable release lands silently and the build that worked last
month may not rebuild today. `pip freeze` into a pinned file, then bump
deliberately.

### 1.8 Firebase hardening `P1` `S`
Console-side, no code:
- Tighten **Authorized Domains** to just our domains
- Enable **App Check** so the Firebase project only answers real browsers
- Turn on Identity Platform abuse protection (signup throttling)

The client API key being public is normal and not a leak — this is about
stopping non-browser clients hammering the project directly.

### 1.9 Password reset & email verification `P1` `M`
`LoginPage.jsx` wires up email/password and Google sign-in, but there's no
`sendPasswordResetEmail` and no verification step. Right now a user who forgets
their password is simply locked out forever, and any typo'd email creates a
permanent orphan account. Both are a few lines of Firebase SDK.

### 1.10 Security headers `P2` `S`
Netlify serves the frontend with no CSP. Add a `netlify.toml` with
`Content-Security-Policy`, `X-Frame-Options`, `Referrer-Policy: no-referrer` —
the last one matters for a privacy tool, since note links shouldn't leak via
referrer when someone clicks away from the note page.

---

## 2. Reliability & Infrastructure

### 2.1 Confirm whether `notes.db` survives a deploy `P0` `S`
**This one needs checking before anything else in §1.1 matters.** Render's free
tier doesn't include a persistent disk — the filesystem is rebuilt on every
deploy and every cold start. If that's our setup, `notes.db` is being silently
wiped, and a note created before a deploy is gone before anyone reads it.

Which means: the self-destruct works by accident, not by design, and the sender
has no way to know their link died early.

**Check first, then decide.** If it's confirmed ephemeral, the options are a
paid Render disk, a hosted Postgres (Render/Supabase/Neon free tiers), or
leaning into it — but leaning in means *saying* so in the UI, not letting people
assume otherwise.

### 2.2 Cold starts `P2` `M`
The `keep-alive.yml` Action pings `/api/health` every 10 minutes to stop the free
instance sleeping, and `api.js` shows a "waking up the server" toast after 2.5s.
That's a decent pair of workarounds for a real constraint.

Worth revisiting if the app gets traffic: a paid instance removes both hacks, and
the scikit-learn import now adds to cold-start time (see 5.4).

### 2.3 Error monitoring `P2` `S`
There's no way to know when the backend 500s in production — errors go to Render
logs nobody reads. Sentry's free tier on both ends would surface real failures.

### 2.4 Backups `P3` `S`
Moot while the DB is ephemeral (2.1). If we move to a real database, notes are
by nature short-lived, so this is mostly about not losing the schema.

---

## 3. SEO & Discoverability

### 3.1 Public per-tool pages `P0` `L`
**This is the fix for the original "we don't show up on Google" problem.**

Every tool route is behind `ProtectedRoute` (`App.jsx`), and `/` renders the
landing page only for logged-out visitors. Googlebot isn't logged in, so it sees
exactly one page. The sitemap reporting a single URL isn't a bug — it's an
accurate reflection of what's publicly reachable.

**Do:** public explainer pages per tool — `/tools/metadata-remover`,
`/tools/steganography`, etc. Real content: what the tool does, why it matters,
how it works, FAQ — with a CTA into the app. The tool itself stays behind auth;
only the explanation is public.

Good news: the assistant glossary (`backend/assistant.py`) is already 80% of this
copy, written in plain language. Lift it.

Then add all six to `sitemap.xml`, which currently lists only the homepage.

### 3.2 Per-page meta tags `P1` `M`
`index.html` has one static title and description for the entire SPA. Every route
shares them. React 19 supports `<title>` and `<meta>` natively in components — no
Helmet dependency needed. Pairs with 3.1; individually indexed pages need
individual titles.

### 3.3 Open Graph & Twitter cards `P1` `S`
No OG tags at all, so every share — of the site or a note link — renders as a
bare grey box. A title, description and one image is a 15-minute job with an
outsized effect on how the project reads when linked.

**Careful:** note links (`/get-note/:id`) must be `noindex` and must *not* get a
preview image — link unfurlers open URLs, and an unfurler opening a one-time note
burns it before the human sees it. Worth testing what Slack/WhatsApp currently do
to our note links; if they pre-fetch, that's a live bug, not a future feature.

### 3.4 Canonical tags `P2` `S`
No `<link rel="canonical">` anywhere. Cheap insurance against duplicate-URL
dilution once there are real pages.

### 3.5 Custom domain `P2` `M`
`theprivacytoolkit.netlify.app` is a subdomain of a shared domain. A real domain
is better for trust, for search, and for not being at the mercy of a platform
subdomain's reputation.

---

## 4. The Guide Assistant — REMOVED (Nov 2026)

Removed from the site: `Guide.jsx`, the ⌘K shortcut, `/api/assistant`,
`backend/assistant.py` and the scikit-learn dependency (which also shortens
Render cold starts). The public tool pages and the How it works page now do the
explaining. Items 4.1–4.6 and 5.4 are retired; kept below only as a record in
case a guide ever comes back.

Was: TF-IDF + logistic regression over ~230 hand-written examples, 10
intents, an 8-term glossary with exact term matching, and an `out_of_scope`
firewall. No LLM, no external calls, trained in-memory at import.

### 4.1 Log the misses `P0` `S`
Every `unclear` / `unknown_term` / `out_of_scope` hit is a real person asking
something the training data doesn't cover. Log just the message text and the
predicted intent — no user ID, nothing identifying, which keeps it consistent
with the rest of the site's posture.

Then the next training pass writes itself from actual usage instead of guesses.
This is the single highest-leverage assistant item: it turns the model from a
fixed artifact into something that improves.

### 4.2 Grow the glossary `P1` `S`
Eight terms today. Obvious additions: VPN, end-to-end encryption, zero-knowledge,
hashing, salt, brute force, phishing, data broker, anonymisation, HTTPS/TLS.
Cheap — each is one dict entry, and the model needs no retraining because term
matching is exact.

### 4.3 "Did you mean?" on close calls `P2` `M`
When the top two intents are within a few points, offer both instead of guessing.
Better UX than a confident wrong answer, and it's a natural source of labelled
data for 4.1 (whichever one they click is the correct label).

### 4.4 Feedback on answers `P2` `S`
A thumbs up/down under each response. Combined with 4.1, gives a real measure of
whether the model is actually helping rather than a vibe.

### 4.5 Multi-turn context `P3` `L`
Today every message is classified independently, so "what about the other one?"
means nothing. Genuinely useful, genuinely more complex — needs conversation
state and a notion of what "it" refers to. Only worth it if the logs from 4.1
show people actually trying to have follow-up conversations.

### 4.6 Revisit the model if intents grow `P3` `M`
With 10 classes, confidences sit around 0.3–0.6 and the threshold is tuned to
0.24. Adding many more intents will squeeze those margins. If the intent count
roughly doubles, move to per-intent binary classifiers or a small sentence-embedding
model — but not before, since the current one is fast, free, explainable, and
fits comfortably on the free tier.

---

## 5. New Tools & Features

### 5.1 Client-side processing `P2` `L`
The most meaningful privacy upgrade available to us. Right now photos are
uploaded to our server, processed in memory, and returned. We say we don't store
them — and we don't — but the user has to *take our word for it*.

Metadata viewing and stripping can both run entirely in the browser via Canvas.
The file then never leaves the device, and the privacy claim becomes structural
rather than a promise. It also removes the upload round-trip, the cold start, and
most of §1's attack surface for those routes.

Strong candidate for the most valuable thing on this list.

### 5.2 Batch processing `P2` `M`
One photo at a time is tedious for the common case ("clean this holiday album
before posting"). Multi-file upload, zip the results.

### 5.3 More file types `P2` `L`
Metadata isn't only in photos. PDFs carry author, software and revision history;
Office docs carry author and tracked changes. Both leak identity in exactly the
way this site exists to prevent, and neither is currently covered.

### 5.4 Move the assistant off the request path `P3` `S`
The model trains at import, so it's on the cold-start path. Milliseconds today,
but if the training set grows a lot, either persist a fitted model with `joblib`
or train lazily on first `/api/assistant` call so the image tools aren't waiting
on it.

### 5.5 Password strength feedback `P2` `S`
The stega tools' security rests entirely on the user's password (PBKDF2 + AES-GCM
is only as good as what it's derived from), but nothing tells them that a
four-letter password undoes the cryptography. A strength meter and a plain
warning at the point of entry.

### 5.6 Note options `P3` `M`
Optional password on a note, a "notify me when it's read" webhook, or a
configurable view count. All reasonable; all only worth building once the
storage question in 2.1 is settled.

### 5.7 QR codes for note links `P3` `S`
Small, genuinely useful for handing a secret to someone in the room, and a
self-contained afternoon.

---

## 6. UX & Product Polish

### 6.1 Show expiry in the share UI `P1` `S`
Ships with 1.1. The sender currently has no idea how long their link lives.

### 6.2 Accessibility pass `P1` `M`
Never audited. Keyboard navigation through the chat widget, focus traps in the
modal, contrast ratios in both themes, `aria-live` on toasts and on assistant
responses so screen readers announce them. Basics, and they don't get retrofitted
cheaply later.

### 6.3 Mobile testing `P1` `S`
The chat widget is fixed bottom-right at 360px wide. Never verified against a
real phone keyboard, which is exactly the situation where a fixed-position panel
tends to get covered.

### 6.4 Empty & error states `P2` `S`
"No metadata found" is a *success* — the photo is clean — but it currently reads
like a failure. Small copy change, meaningfully different feeling.

### 6.5 Onboarding for first-time users `P2` `M`
A new user lands on the dashboard facing five tools with no indication of which
one they need. The assistant answers this if they think to ask; a first-run
prompt would answer it before they have to.

### 6.6 Bundle size `P2` `M`
694KB raw / 228KB gzipped in a single chunk, with three animation libraries
(GSAP, OGL, Framer Motion) all genuinely in use. Route-level code splitting via
`React.lazy` would get first paint down without giving up the visuals.

### 6.7 Delete `TextType.jsx` `P2` `S`
`frontend/src/components/animations/TextType.jsx` is imported by nothing —
verified across the codebase. Dead code that still reads as live. Delete it.

---

## 7. Code Quality & Testing

### 7.1 There are no tests `P1` `L`
Not one, anywhere in the project. The highest-value targets, in order:
- **Stega round-trip**: encode → decode returns the original message; wrong
  password fails cleanly; a non-encoded image doesn't hang (this is 1.3's
  regression test)
- **Crypto**: `encrypt_bytes` / `decrypt_bytes` round-trip, tampered ciphertext
  is rejected by the GCM tag
- **Notes**: create → read → second read 404s; expired notes 404 (1.1)
- **Assistant**: the intent matrix we've been testing by hand — pin it so a
  training-data edit can't silently break routing

That last one matters more than it looks: training data is easy to change and
its effects are non-local, so a regression test is the only thing that catches a
new example quietly breaking an old intent.

### 7.2 CI `P2` `M`
The repo has GitHub Actions already (`keep-alive.yml`). Add a workflow that runs
the tests and the frontend build on push — the build in particular, since a
broken build currently only shows up as a failed Netlify deploy after the fact.

### 7.3 Structured logging `P2` `S`
`print()` throughout the backend. Swap for the `logging` module with levels, so
production noise can be filtered and 2.3 has something to attach to.

### 7.4 Split `server.py` `P3` `M`
One file holds config, auth, five routes and the assistant endpoint. Not urgent
at this size — but if the route count grows, Flask blueprints per tool. Don't do
this preemptively; it's on the list so the option is remembered, not so it gets
done next week.

---

## 8. Trust & Compliance

### 8.1 Privacy policy `P1` `M`
A site called The Privacy Toolkit that collects emails via Firebase and has no
privacy policy is a bad look, and depending on where users are, a legal problem.
It should state plainly: what's stored (email, and notes until read), what isn't
(photos, messages, passwords), and for how long.

### 8.2 Document the threat model `P2` `M`
Be explicit about what this does and doesn't protect against. Steganography hides
the *existence* of a message from a casual observer — it does not survive
re-encoding, and every major platform re-encodes uploads, which silently destroys
hidden data. Users should know that before trusting it with something that matters.

Honest limits build more trust than broad claims, and for a security tool
overclaiming is the actual risk.

### 8.3 Open-source the crypto choices `P2` `S`
AES-GCM + PBKDF2 at 100k rounds is a genuinely sound choice. Say so publicly —
it's a differentiator against tools that don't, and it invites the scrutiny that
makes the claim worth something.

---

## 9. Someday / Moonshots

- **`P3`** Browser extension — strip metadata on upload, everywhere, automatically
- **`P3`** Public API with keys, for programmatic metadata scrubbing
- **`P3`** Self-hostable Docker image, for people who won't trust a hosted tool with photos
- **`P3`** Audio/video metadata stripping (much heavier processing)
- **`P3`** "Privacy score" — upload a photo, get a graded report of what it reveals
- **`P3`** Educational content — the glossary is the seed of a genuinely useful explainer site

---

## Shipped in the REDACTED redesign (Oct 2026)

- Full UI rebuild (Paper/Carbon themes, self-hosted fonts, no WebGL/GSAP, route-level code splitting).
- 1.1 note expiry (1h/24h/7d) · 1.2 rate limiting (flask-limiter, in-memory) · 1.3 decoder length clamp · 1.4 vectorised LSB · 1.5 pixel limit on all image routes · 1.6 debug off by default · 1.7 pinned deps · 1.9 password reset + email verification · 1.10 security headers (netlify.toml).
- 3.1 public tool pages · 3.2 per-page titles · 3.3 OG tags · 3.4 canonical · note pages noindex.
- 4.3 "did you mean" alternatives · 4.4 feedback buttons (UI only, not logged).
- 5.2 batch scrub (zip in browser) · 5.5 password strength + passphrase generator · 5.7 QR codes.
- New: zero-knowledge burn notes (AES-GCM in the browser, key in the URL fragment).
- 6.2–6.7 accessibility, mobile, clean-state copy, onboarding intent picker, bundle size, dead code.
- 7.1 first tests (pytest) · 7.2 CI workflow · 8.1 privacy policy · 8.2 threat model page.

Still open: 2.1 (is notes.db persistent on Render?), 2.3 Sentry, 4.1 miss logging, 5.1 on-device metadata, 5.3 PDF/Office, 5.6 note passphrase + read receipts, 1.8 Firebase console hardening.

## 10. Next features — ranked build order (Nov 2026)

Do them in this order. The ranking favours: things that run **in the browser**
(stronger privacy claim, no load on the free-tier server), things people search
for (each one is also a new public page for SEO), and small before large.

Already shipped from the earlier wish-list, so not repeated here: encrypted
burn notes (zero-knowledge), passphrase generator, batch scrubbing, QR codes.

### 10.1 On-device photo processing `P0` `L`  *(= 5.1, promoted)*
**✅ Shipped (Nov 2026):** Inspect & Scrub reads EXIF with `exifr` and scrubs via canvas re-encode (`frontend/src/lib/exif.js`); no upload. Hide/Reveal still server-side. Lossless JPEG segment stripping left as an upgrade.

Read and strip EXIF in the browser instead of uploading. Do this **first**: every
photo/video feature below then inherits "your file never leaves your device",
which is the single most persuasive sentence this site can say. Libraries:
`exifr` (read) + re-encode via Canvas or byte-level segment removal for JPEG
(keeps quality; Canvas re-encode loses some). Keep the server path as fallback
for HEIC until the browser one handles it.

### 10.2 Link cleaner `P0` `S`  *(new)*
Paste a URL, get it back without tracking parameters (`utm_*`, `fbclid`, `gclid`,
`igshid`, `si`, `mc_eid`, …) and without redirect wrappers. 100% client-side,
an afternoon of work, and people search for exactly this ("remove tracking from
link"). Cheapest new public page with real search demand.

### 10.3 Redact: blur faces, plates & black out text `P1` `M`  *(merges "face/plate blur" + new "screenshot redactor")*
One tool: draw boxes, or auto-detect faces, and apply a **solid fill** (not blur
for text — blurred text can sometimes be reconstructed; say so in the UI). Then
strip metadata on export. Face detection can run in the browser
(MediaPipe/face-api). Very practical for screenshots of chats, bank pages, kids
and protest photos.

### 10.4 AI content checker `P1` `M`  *(your #11)*
Upload an image/video → report whether it carries **C2PA Content Credentials**,
generator tags in EXIF/XMP (e.g. "Made with …", `DigitalSourceType:
trainedAlgorithmicMedia`), or known AI-tool metadata. Natural fit inside
Inspect, since it's the same metadata parsing. Be honest in the copy: *absence
of a marker does not prove a file is real* — metadata is easy to strip, and
invisible watermarks like SynthID can't be read without the vendor's detector.
(We deliberately do **not** build watermark *removal* — see 10.13.)

### 10.5 Video metadata viewer & scrubber `P1` `M–L`  *(from wish-list)*
Phone videos carry GPS, device and timestamps too. Server option: `ffmpeg
-map_metadata -1 -c copy` (no re-encode, fast, lossless) — needs a size cap and
the ffmpeg binary on Render. Browser option: `ffmpeg.wasm` (~30 MB download,
slow on phones). Start server-side with a 100 MB cap; revisit once 10.1's
on-device approach is proven.

### 10.6 File vault: encrypt any file + hash checker `P1` `S–M`  *(merges two wish-list items)*
Encrypt/decrypt any file in the browser with a password (Web Crypto, AES-GCM,
same PBKDF2 settings as stega), output a `.ptk` file. Same page: SHA-256 of a
file to verify downloads weren't tampered with. Zero server involvement.

### 10.7 Photo exposure report `P2` `M`  *(merges "privacy score" + "reverse-image tips")*
After Inspect: a plain report card — location on a small map, device, time,
faces detected, AI markers (10.4) — with a score and "fix it" buttons that jump
to Scrub/Redact. Add a short section on how to check if the photo is already
public (reverse image search links). Shareable, good for word of mouth.

### 10.8 Sensitive-text scanner `P2` `S`  *(new)*
Paste text before sending it anywhere; it highlights emails, phone numbers,
card numbers, IBANs, API keys/tokens, addresses — all regex, all in the browser,
with a one-click "mask these" button. Practical for devs pasting logs and for
anyone pasting into AI chatbots.

### 10.9 Password breach check `P2` `S`  *(new)*
Check whether a password appears in known breaches using the Have I Been Pwned
range API with k-anonymity (only the first 5 chars of the SHA-1 hash leave the
browser — never the password). Pairs with the existing passphrase generator.

### 10.10 Install as an app + "Share to Privacy Toolkit" `P2` `M`  *(new)*
Make it a PWA with a Web Share Target so on Android you can pick a photo in the
gallery → Share → Privacy Toolkit → it opens already scrubbed. Removes every
step between "I want to send this" and "clean copy". Biggest mobile UX win.

### 10.11 Secure file drop `P2` `L`  *(new; extends burn notes)*
Burn notes, but for files: encrypted in the browser, downloadable once, then
deleted. **Blocked on 2.1** — needs real persistent storage (object storage,
e.g. Cloudflare R2 / Supabase Storage free tiers), not Render's disk.

### 10.12 PDF & Office metadata `P2` `M`  *(= 5.3)*
Author, company, revision history, tracked changes, comments. `pdf-lib` can do
PDFs in the browser; `.docx` is a zip of XML, also doable client-side.

### 10.13 Video steganography & AI-watermark removal — **not doing** `P3`
- *Video stega:* every platform re-encodes video, which destroys hidden data, so
  it only works for files sent directly. Low value for the effort; revisit only
  on demand.
- *AI watermark remover:* rejected on purpose. Those marks exist to disclose
  AI-generated media; removing them breaks most generators' terms and, in some
  jurisdictions, AI-labelling/deepfake rules, and it would undercut the trust a
  privacy tool depends on. 10.4 (the checker) is the on-brand version.

---

## 11. Getting found on Google

**Why it wasn't showing up (diagnosed Nov 2026):**
1. **Every page declared the homepage as its canonical.** `index.html`
   hardcoded `<link rel="canonical" href="/">`, and as a single-page app every
   URL was served that same HTML — so Google was told `/tools/metadata` etc.
   were duplicates of `/` and folded them away. **Fixed:** `src/seo.js` holds
   per-page titles/descriptions; a small Vite step writes a real
   `dist/<route>/index.html` per public page with its own title, description,
   canonical and OG tags; `useTitle` keeps them right on in-app navigation.
2. **Titles didn't contain what people search for.** "Share the photo, not the
   fine print" is good branding, but nobody types it. **Fixed:** titles now lead
   with the search phrase ("Remove EXIF & GPS Location Data from Photos …").
3. Added `WebApplication` structured data so Google understands what the site is.

**Realistic expectations.** Searching the exact name "The Privacy Toolkit"
should reach page 1 within days to a few weeks once re-crawled. Generic terms
("remove metadata from photo") are competitive — established sites hold those
spots, so page 1 there takes months, content and links, not just keywords. The
`<meta name="keywords">` tag is ignored by Google, so it's not worth adding.

### 11.1 After this deploy — do once `P0` `S`
- Search Console → **Sitemaps**: resubmit `sitemap.xml`.
- Search Console → **URL Inspection** each of the 6 public URLs → "Request indexing".
- Add the site to **Bing Webmaster Tools** (import from Search Console; also feeds DuckDuckGo).

### 11.2 Backlinks `P0` `S`
A brand-new site with zero links ranks for almost nothing. Free and quick:
GitHub repo "website" field + README link, Product Hunt, AlternativeTo (list it
as an alternative to known EXIF removers), a post in r/privacy /
r/privacytoolsIO-style communities, Hacker News "Show HN". Each one is also real
traffic.

### 11.3 Custom domain `P1` `S`  *(= 3.5)*
A real domain (e.g. `privacytoolkit.app`) ranks and earns links better than a
`*.netlify.app` subdomain. Set it as primary in Netlify, then update `SITE` in
`src/seo.js`, `sitemap.xml`, `robots.txt` and Search Console.

### 11.4 Answer-style guide pages `P1` `M`
Short pages that target real questions and link into the tools: "How to remove
location from a photo on iPhone", "…on Android", "Does WhatsApp remove photo
metadata?", "How to send a password securely". These are what people actually
search; each new tool in §10 gets one too. Add each to `PAGES` in `src/seo.js`
and to `sitemap.xml`.

### 11.5 Full prerender of page content `P2` `M`
The per-route HTML now has the right `<head>`, but the body is still empty until
JavaScript runs. Google renders JS (with delay); Bing and link previews mostly
don't. Prerendering the public pages' content (e.g. `vite-react-ssg`, or a
Puppeteer step at build) removes that gap.

---

## Notes

- Items are roughly independent unless a dependency is called out (2.1 gates 1.1;
  1.3 should land before 1.4).
- Priorities are a starting opinion, not a verdict — reorder freely.
- When something ships, tick it and leave it in place. The list of what we
  decided *not* to do is as useful as the list of what we did.
