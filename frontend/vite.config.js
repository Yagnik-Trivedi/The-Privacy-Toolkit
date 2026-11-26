import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PAGES, canonicalFor } from './src/seo.js'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// After the build, write dist/<route>/index.html for each public page with its
// own title, description and canonical. Netlify serves these static files
// before the SPA fallback, so crawlers get correct tags without running JS.
function seoPages() {
  return {
    name: 'seo-pages',
    apply: 'build',
    closeBundle() {
      const dist = join(import.meta.dirname, 'dist')
      const shell = readFileSync(join(dist, 'index.html'), 'utf8')
      for (const [path, { title, description }] of Object.entries(PAGES)) {
        const url = canonicalFor(path)
        const html = shell
          .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
          .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(description)}`)
          .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
          .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
          .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(description)}`)
          .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
        const dir = join(dist, path)
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, 'index.html'), html)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), seoPages()],
})
