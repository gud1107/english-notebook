import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const FILE = '영어 연습장.html'

/** Puts scripts, styles, fonts, the icon and the grammar checker into the page itself. */
const singleFile = (): Plugin => ({
  name: 'single-file',
  enforce: 'post',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html
        .replace(/^.*(apple-touch-icon|manifest\.webmanifest).*\n/gm, '')
        .replace('/icon.svg', `data:image/svg+xml;base64,${readFileSync(path('public/icon.svg'), 'base64')}`),
  },
  generateBundle(_, bundle) {
    const page = bundle['index.html']
    if (page?.type !== 'asset') throw new Error('index.html is missing')
    let html = String(page.source)
    const swap = (tag: RegExp, text: string) => {
      if (!tag.test(html)) throw new Error(`${tag} not found in index.html`)
      // A function, because "$&" and the like in the code must stay as they are.
      html = html.replace(tag, () => text)
    }
    let scripts = ''
    for (const [name, file] of Object.entries(bundle)) {
      if (file === page) continue
      if (file.type === 'chunk') {
        // These two would end or confuse the script tag. Both only occur inside strings.
        const code = file.code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
        swap(/\s*<script type="module"[^>]*src=[^>]*><\/script>/, '')
        scripts += `<script type="module">${code}</script>\n`
      } else if (name.endsWith('.css')) swap(/<link rel="stylesheet"[^>]*>/, `<style>${file.source}</style>`)
      else throw new Error(`${name} was not put into the page`)
      delete bundle[name]
    }
    const checker = gzipSync(readFileSync(path('node_modules/harper.js/dist/harper_wasm_bg.wasm')), { level: 9 })
    swap(/<\/body>/, `<script type="text/plain" id="grammar-checker">${checker.toString('base64')}</script>\n${scripts}</body>`)
    page.source = html
    page.fileName = FILE
  },
})

export default defineConfig({
  mode: 'offline',
  plugins: [react(), singleFile()],
  resolve: { alias: [{ find: /^\.\/startGrammar$/, replacement: path('src/offline/startGrammar.ts') }] },
  publicDir: false,
  build: {
    outDir: 'dist-html',
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    modulePreload: false,
    chunkSizeWarningLimit: Infinity,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
