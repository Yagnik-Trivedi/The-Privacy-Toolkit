# The Privacy Toolkit

**Share the photo. Not the fine print.**

[![Tests](https://github.com/Yagnik-Trivedi/The-Privacy-Toolkit/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/Yagnik-Trivedi/The-Privacy-Toolkit/actions/workflows/ci.yml) [![MIT licence](https://img.shields.io/badge/licence-MIT-blue)](LICENSE) [![Good first issues](https://img.shields.io/github/issues/Yagnik-Trivedi/The-Privacy-Toolkit/good%20first%20issue?label=good%20first%20issues&color=0e8a16)](https://github.com/Yagnik-Trivedi/The-Privacy-Toolkit/labels/good%20first%20issue)

### [Open the toolkit](https://theprivacytoolkit.netlify.app/)

![A photo beside a report of its hidden details: location, camera and time](docs/images/inspect.png)

## What it does

| Tool | What it does | Where it runs | Account |
|---|---|---|---|
| **Inspect & Scrub** | Shows the location, device and time hidden in a photo, and saves a clean copy. Up to 20 photos at once | Your device | No |
| **Link cleaner** | Removes known tracking from a link before you share it | Your device | No |
| **Burn note** | A link that shows a message once, then deletes it. Expires after 1 hour, 24 hours or 7 days | Encrypted on your device; the server never gets the key | Yes, to write one |
| **Hide and reveal a message** | Puts a password-protected message inside an ordinary picture | Our server, in memory only | Yes |

There are no trackers. What each tool can and cannot protect is explained on [How it works](https://theprivacytoolkit.netlify.app/how-it-works).

## Built with

React and Vite, Flask and SQLite, Web Crypto (AES-GCM), Firebase for sign-in. The website runs on Netlify and the server on Render.

```
frontend/   the website, with its tests
backend/    the server for burn notes and hidden messages, with its tests
```

## Run it yourself

The steps are in [CONTRIBUTING.md](CONTRIBUTING.md). You do not need a secret key.

## Contributing

Everyone is welcome, including first-time contributors. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and an issue labelled `good first issue`. See also the [roadmap](ROADMAP.md) and the notes for [Social Winter of Code](docs/swoc.md). Please report security problems [privately](SECURITY.md).

## Licence

[MIT](LICENSE). Made by [Yagnik Trivedi](https://github.com/Yagnik-Trivedi).
