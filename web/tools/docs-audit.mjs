import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const origin = process.env.DOCS_URL || 'http://localhost:4417'
const dist = process.env.DOCS_DIST || '../docs/docs/.vitepress/dist/'
const paths = [...fs.readFileSync(dist + 'sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)/g)].map(
  (m) => new URL(m[1]).pathname,
)
const b = await chromium.launch(process.env.EXE ? { executablePath: process.env.EXE } : {}),
  errors = [],
  links = new Set(),
  anc = new Map(),
  publicPaths = new Set(JSON.parse(fs.readFileSync('dist/routes.json')))
const qa = paths.slice()
const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const axeIssues = []
const cases = [
  '/zh/guide/second-app',
  '/guide/second-app',
  '/zh/guide/leave',
  '/guide/leave',
  '/guide/continue',
  '/zh/guide/continue',
  '/build/independence',
  '/zh/build/independence',
  '/zh/',
  '/',
  '/zh/guide/models',
  '/guide/notebook',
  '/zh/guide/first-app',
  '/zh/agent',
  '/start/develop-with-ai',
  '/zh/start/create-an-app',
  '/zh/reference/capabilities',
  '/sdk/',
  '/zh/desktop/',
  '/guide/connection',
]
const locales = new Set()
const cross = new Set()
try {
  const numeric = await b.newPage()
  // An unknown numeric fragment must not interrupt language link setup on mount.
  for (const [path, translated] of [
    ['/zh/reference/capabilities#123', '/reference/capabilities#123'],
    ['/reference/capabilities#-1', '/zh/reference/capabilities#-1'],
  ]) {
    await numeric.goto(origin + path)
    await numeric.locator(`.inline-language[href="${translated}"]`).waitFor({ timeout: 5000 })
  }
  await numeric.close()
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      const p = await b.newPage({ reducedMotion: 'reduce' })
      let current = ''
      p.on('pageerror', (e) => errors.push([current, e.message.slice(0, 125)]))
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push([current, r.status(), r.url().slice(0, 110)])
      })
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url())
        if (/^https?:/.test(u.protocol) && u.origin !== origin) {
          errors.push([current, 'remote', u.host])
          return r.abort()
        }
        return r.continue()
      })
      while (qa.length) {
        current = qa.shift()
        await p.setViewportSize({ width: 1390, height: 842 })
        await p.goto(origin + current, { waitUntil: 'load' })
        await p.evaluate(() => document.fonts.ready)
        const check = await p.evaluate(() => ({
          wide: document.documentElement.scrollWidth - innerWidth,
          headings: document.querySelectorAll('h1').length,
          ids: [...document.querySelectorAll('[id]')].map((a) => a.id),
          links: [...document.querySelectorAll('a[href]')].map((x) => x.href),
          language: document.documentElement.lang,
          title: document.title,
          main: document.body.innerText.length,
        }))
        if (
          check.wide > 1 ||
          check.headings !== 1 ||
          check.main < 40 ||
          !check.title ||
          !check.language.startsWith(current.startsWith('/zh/') ? 'zh' : 'en')
        )
          errors.push([current, 'page', check.headings, check.language, check.wide])
        anc.set(current, new Set(check.ids))
        for (const href of check.links) {
          const url = new URL(href)
          if ([origin, 'https://docs.nimi.ai'].includes(url.origin)) links.add(url.pathname + url.hash)
          if (url.origin === 'https://nimi.ai') {
            if (/^\/(en|zh)\//.test(url.pathname)) {
              cross.add(url.pathname + url.hash)
              if (current.startsWith('/zh/') !== url.pathname.startsWith('/zh/'))
                errors.push([current, 'wrong web language', url.pathname + url.hash])
            } else if (
              !/^\/(account(\/|$)|login(\/|$)|register(\/|$)|api(\/|$)|\.well-known(\/|$))/.test(
                url.pathname,
              )
            ) {
              errors.push([current, 'unprefixed web link', url.pathname + url.hash])
            }
          }
        }
        await p.setViewportSize({ width: 340, height: 800 })
        await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        const extra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (extra > 1) errors.push([current, 'mobile', extra])
        if (cases.includes(current)) {
          await p.addScriptTag({ content: axe })
          for (const mode of ['dark', 'light']) {
            await p.evaluate(
              (mode) => document.documentElement.classList.toggle('dark', mode === 'dark'),
              mode,
            )
            const issues = await p.evaluate(async () => {
              const v = await window.axe.run(document, {
                runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
              })
              return v.violations.map((r) => [
                r.id,
                r.nodes.length,
                r.nodes[0].target,
                r.nodes[0].failureSummary.slice(0, 180),
              ])
            })
            if (issues.length) axeIssues.push([current, mode, issues])
          }
        }
      }
    }),
  )
} finally {
  await b.close()
}
for (const lang of ['zh', 'en']) {
  for (const item of JSON.parse(fs.readFileSync('dist/' + lang + '/search.json')).filter(
    (s) => s.group === 'docs',
  )) {
    const target = (lang === 'zh' ? '/zh/' : '/') + item.path.slice('@docs/'.length)
    if (!anc.has(target.split('#')[0])) errors.push([target, 'missing guide'])
    locales.add(target)
  }
}
for (const page of publicPaths) {
  const html = fs.readFileSync('dist' + page + 'index.html', 'utf8')
  for (const [, url] of html.matchAll(/href="(https:\/\/docs\.nimi\.ai(?:[/?#][^"]*)?)"/g)) {
    const u = new URL(url)
    locales.add(u.pathname + u.hash)
    if (page.startsWith('/zh/') !== u.pathname.startsWith('/zh/'))
      errors.push([page, 'wrong docs language', u.pathname])
  }
}
for (const dest of new Set([...links, ...locales])) {
  const [path, id] = dest.split('#')
  if (!anc.has(path)) {
    if (!fs.existsSync(dist + path)) errors.push([dest, 'unresolved'])
  } else if (id && !anc.get(path).has(decodeURIComponent(id))) errors.push([dest, 'fragment'])
}
for (const dest of cross) {
  const [page, id] = dest.split('#')
  if (/^\/(zh|en)\/apps\/[a-z0-9-]+\/$/.test(page)) {
    const response = await fetch(new URL(page, process.env.BASE_URL || 'http://localhost:4414'), { redirect: 'error' })
    const html = await response.text()
    if (!response.ok || !html.includes('data-store="name">')) errors.push(['web product missing', dest])
    else if (id && !html.includes('id="' + decodeURIComponent(id) + '"')) errors.push(['web fragment', dest])
  } else if (!publicPaths.has(page)) errors.push(['web missing', dest])
  else if (
    id &&
    !fs
      .readFileSync('dist' + page + 'index.html', 'utf8')
      .includes('id="' + decodeURIComponent(id) + '"')
  )
    errors.push(['web fragment', dest])
}
const result = {
  pages: paths.length,
  internal: links.size,
  webToDocs: locales.size,
  docsToWeb: cross.size,
  axeCases: cases.length * 2,
  errors,
  axeIssues,
}
fs.mkdirSync('output', { recursive: true })
fs.writeFileSync('output/docs-audit.json', JSON.stringify(result, null, 2))
console.log({ ...result, errors: errors.slice(0, 4), axeIssues: axeIssues.length })
assert.equal(errors.length + axeIssues.length, 0)
