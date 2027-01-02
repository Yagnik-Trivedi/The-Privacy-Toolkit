import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { PAGES, HOME_H1, HOME_TOOLS, canonicalFor } from './src/seo.js'
import { TOOLS } from './src/toolsContent.js'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const list = (tag, items) => `<${tag}>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</${tag}>`

// Readable body for crawlers. React's createRoot replaces it on load.
function body(path, { title, description }) {
  const t = TOOLS[path.replace('/tools/', '')]
  const nav = '<p><a href="/">Home</a> · <a href="/tools/metadata">Remove photo metadata</a> · <a href="/tools/steganography">Hide a message in an image</a> · <a href="/tools/burn-notes">Self-destructing notes</a> · <a href="/how-it-works">How it works</a> · <a href="/privacy">Privacy</a></p>'
  if (path === '/') return `<main><h1>${esc(HOME_H1)}</h1><p>${esc(description)}</p>${HOME_TOOLS.map((h) => `<h2><a href="${h.to}">${esc(h.h2)}</a></h2><p>${esc(h.body)}</p>`).join('')}${nav}</main>`
  if (!t) return `<main><h1>${esc(title)}</h1><p>${esc(description)}</p>${nav}</main>`
  return `<main><h1>${esc(t.h1)}</h1><p>${esc(t.intro)}</p><h2>What's at risk</h2>${list('ul', t.risk)}<h2>How to use it</h2>${list('ol', t.steps)}<h2>How it works</h2><p>${esc(t.how)}</p><h2>Limits you should know</h2>${list('ul', t.limits)}${nav}</main>`
}

// After the build, write dist/<route>.html for each public page with its
// own title, description and canonical. Netlify serves these static files
// before the SPA fallback, so crawlers get correct tags without running JS.
function seoPages() {
  return {
    name: 'seo-pages',
    apply: 'build',
    closeBundle() {
      const dist = join(import.meta.dirname, 'dist')
      const shell = readFileSync(join(dist, 'index.html'), 'utf8')
      for (const [path, page] of Object.entries(PAGES)) {
        const { title, description } = page
        const url = canonicalFor(path)
        const html = shell
          .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
          .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(description)}`)
          .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
          .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
          .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(description)}`)
          .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
          .replace('<div id="root"></div>', `<div id="root">${body(path, page)}</div>`)
        // privacy.html, not privacy/index.html: Netlify would 301 /privacy -> /privacy/,
        // and the canonical (no slash) would then point at a redirect.
        const file = path === '/' ? join(dist, 'index.html') : join(dist, `${path}.html`)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, html)
      }
    },
  }
}

// Write dist/sw.js with the list of files to keep for offline use. Runs after
// seoPages, so a change to the home page also changes the cache version.
function serviceWorker() {
  return {
    name: 'service-worker',
    apply: 'build',
    closeBundle() {
      const dist = join(import.meta.dirname, 'dist')
      const files = [
        '/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png',
        // woff2 only: every browser with service workers reads it.
        ...readdirSync(join(dist, 'assets')).filter((f) => /\.(js|css|woff2)$/.test(f)).map((f) => `/assets/${f}`),
      ]
      const source = readFileSync(join(import.meta.dirname, 'src/sw.js'), 'utf8')
      const hash = createHash('sha256').update(source)
      for (const f of files) hash.update(f).update(readFileSync(join(dist, f === '/' ? 'index.html' : f)))
      writeFileSync(join(dist, 'sw.js'), source
        .replace('self.__FILES__', JSON.stringify(files))
        .replace('__VERSION__', hash.digest('hex').slice(0, 12)))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), seoPages(), serviceWorker()],
})
