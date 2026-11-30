// Depois do vite build: cria um HTML para cada página pública (dist/tool/merge.html,
// dist/faq.html…) com título, descrição e tag canônica próprios.
// Sem isso o Google lê o index.html, cuja canônica aponta para a página inicial,
// e trata as ferramentas como "página alternativa" da inicial (não indexa).
// A Cloudflare serve /tool/merge a partir de tool/merge.html.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const tmp = join(root, 'node_modules/.cache/prerender')

// Lê as listas reais (tools.ts e appMeta.ts) compilando-as para Node.
mkdirSync(tmp, { recursive: true })
const entry = join(tmp, 'entry.ts')
writeFileSync(entry, `export { tools } from '${join(root, 'src/lib/tools.ts').replace(/\\/g, '/')}'
export { APP_META, APP_NAME, APP_SITE_URL } from '${join(root, 'src/lib/appMeta.ts').replace(/\\/g, '/')}'
`)
const out = join(tmp, 'meta.mjs')
await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', jsx: 'automatic' })
const { tools, APP_META, APP_NAME, APP_SITE_URL } = await import(`${pathToFileURL(out).href}?t=${Date.now()}`)
rmSync(tmp, { recursive: true, force: true })

const pages = [
  ['/faq', APP_META.faq],
  ['/privacy', APP_META.privacy],
  ['/terms', APP_META.terms],
  ['/licenses', APP_META.licenses],
  ['/contact', APP_META.contact],
  ['/planos', APP_META.plans],
  ...tools.map(tool => [`/tool/${tool.id}`, { title: `${tool.title} — ${APP_NAME}`, description: tool.desc }]),
]

const template = readFileSync(join(dist, 'index.html'), 'utf8')
const escape = text => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function setAttr(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`Não achei ${pattern} no index.html`)
  return html.replace(pattern, (_m, before, _old, after) => `${before}${escape(value)}${after}`)
}

let count = 0
for (const [path, meta] of pages) {
  if (!meta?.title || !meta?.description) throw new Error(`Sem título/descrição para ${path}`)
  const url = `${APP_SITE_URL}${path}`
  let html = template
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escape(meta.title)}</title>`)
  html = setAttr(html, /(<meta name="description" content=")([^"]*)("\s*\/?>)/, meta.description)
  html = setAttr(html, /(<link rel="canonical" href=")([^"]*)("\s*\/?>)/, url)
  html = setAttr(html, /(<meta property="og:url" content=")([^"]*)("\s*\/?>)/, url)
  html = setAttr(html, /(<meta property="og:title" content=")([^"]*)("\s*\/?>)/, meta.title)
  html = setAttr(html, /(<meta property="og:description" content=")([^"]*)("\s*\/?>)/, meta.description)
  html = setAttr(html, /(<meta name="twitter:title" content=")([^"]*)("\s*\/?>)/, meta.title)
  html = setAttr(html, /(<meta name="twitter:description" content=")([^"]*)("\s*\/?>)/, meta.description)
  const file = join(dist, `${path.slice(1)}.html`)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  count++
}
console.log(`prerender: ${count} páginas com canônica própria`)
