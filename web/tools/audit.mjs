import { chromium } from 'playwright'
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
import { publicRoute } from './public-routing.mjs'
const base = process.env.BASE_URL || 'http://localhost:4414'
const paths = JSON.parse(fs.readFileSync('dist/routes.json'))
for (const slug of JSON.parse(fs.readFileSync('content/revision.json')).slugs) {
  for (const lang of ['zh', 'en']) paths.push('/' + lang + '/apps/' + slug + '/')
}
const records = {},
  errors = [],
  links = new Set(),
  resources = new Set(),
  external = new Set()
const browser = await chromium.launch()
const folder = 'output/playwright'
fs.mkdirSync(folder, { recursive: true })
const queue = paths.slice()
try {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  await Promise.all(
    Array.from({ length: 5 }, async (_, i) => {
      const p = await ctx.newPage()
      p.setDefaultTimeout(9000)
      p.on('pageerror', (e) => errors.push([p.url(), e.message]))
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push([p.url(), 'HTTP', r.status(), r.url()])
      })
      while (queue.length) {
        const path = queue.shift()
        try {
          await p.setViewportSize({ width: 1366, height: 848 })
          await p.goto(base + path, { waitUntil: 'domcontentloaded' })
          await p.evaluate(() => document.fonts.ready)
          // The lab populates the model chooser on first intersection, after DOMContentLoaded.
          // Check its actual accessible controls on both / and /platform/, then restore y=0 for screenshots.
          if (/^\/(zh|en)\/(platform\/)?$/.test(path)) {
            await p.locator('[data-lab]').scrollIntoViewIfNeeded()
            await p.locator('[data-lab] [data-option]:not([data-option=""])').waitFor({ state: 'attached' })
            await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
          }
          if (/^\/(zh|en)\/home\/$/.test(path)) {
            await p.locator('[data-home-stage]').scrollIntoViewIfNeeded()
            await p.locator('[data-home-stage] iframe.live').waitFor({ state: 'attached' })
            await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
          }
          const result = await p.evaluate(() => {
            const all = (sel) => [...document.querySelectorAll(sel)]
            return {
              title: document.title,
              h1: all('h1').length,
              ids: all('[id]').map((e) => e.id),
              lang: document.documentElement.lang,
              links: all('a[href]').map((e) => e.href),
              media: all('img[src],audio[src],script[src],link[rel="stylesheet"]').map(
                (e) => e.src || e.href,
              ),
              invalid: all(
                'img:not([alt]),iframe:not([title]),iframe[title=""],button:not([aria-label]),a:not([aria-label])',
              )
                .filter(
                  (e) =>
                    e.tagName === 'IMG' ||
                    e.tagName === 'IFRAME' ||
                    (!e.textContent.trim() && !e.querySelector('img[alt]:not([alt=""])')),
                )
                .slice(0, 3)
                .map((e) => e.outerHTML.slice(0, 150)),
              wide: document.documentElement.scrollWidth - innerWidth,
              raw: /\bundefined\b|\[object Object\]/.test(document.body.innerText),
            }
          })
          if (
            result.h1 !== 1 ||
            !result.title ||
            !result.lang.startsWith(path.slice(1, 3)) ||
            result.wide > 1 ||
            result.invalid.length ||
            result.raw
          )
            errors.push([path, 'structure', result.h1, result.wide, result.invalid, result.raw])
          if (new Set(result.ids).size != result.ids.length)
            errors.push([path, 'duplicate ids', result.ids.filter((v, n, a) => a.indexOf(v) !== n)])
          for (const target of result.links) {
            const u = new URL(target)
            // Product returns belong to the account service. Verify the exact
            // destination here instead of looking for a static account page.
            if (u.origin === base && u.pathname.startsWith('/account/apps/')) {
              const [, lang, , slug] = path.split('/')
              assert.equal(path, '/' + lang + '/apps/' + slug + '/')
              assert.equal(u.href, base + '/account/apps/' + slug + '?lang=' + lang)
              assert.equal(publicRoute(u).type, 'service')
              continue
            }
            if (u.origin === base) links.add(u.pathname + u.hash)
            else external.add(target)
          }
          for (const target of result.media) resources.add(target)
          records[path] = result.ids
          const detail = /^\/(zh|en)\/(characters|apps|worlds|examples)\/.+\//.test(path)
          const selected =
            !detail ||
            /heguan|wen-xi|carp-lanterns|whalebone-post|open-notebook|realm-world-studio|deeptutor|readest|utopia|note-gen/.test(
              path,
            )
          if (selected)
            await p.evaluate(() =>
              Promise.all(
                [...document.images]
                  .filter(
                    (im) =>
                      im.getBoundingClientRect().top < innerHeight && im.getBoundingClientRect().width,
                  )
                  .map((im) => im.decode()),
              ),
            )
          if (selected && path.startsWith('/zh/'))
            await p.screenshot({
              path: folder + '/' + (path.slice(4, -1).replaceAll('/', '_') || 'front') + '.jpg',
              quality: 83,
            })
          for (const w of selected ? [320, 390, 768, 1024] : [360]) {
            await p.setViewportSize({ width: w, height: w >= 768 ? 900 : 812 })
            const overflow = await p.evaluate(() => {
              if (document.documentElement.scrollWidth <= innerWidth + 1) return null
              return [
                document.documentElement.scrollWidth,
                [...document.querySelectorAll('main *,header *')]
                  .filter((x) => x.getBoundingClientRect().right > innerWidth + 2)
                  .slice(0, 3)
                  .map((x) => [x.tagName, String(x.className).slice(0, 40)]),
              ]
            })
            if (overflow) errors.push([path, 'overflow', w, overflow])
          }
          if (Object.keys(records).length % 60 === 0)
            console.log('checked', Object.keys(records).length, errors.length)
        } catch (e) {
          errors.push([path, e.message.slice(0, 250)])
        }
      }
    }),
  )
  for (const target of links) {
    const [page, id] = target.split('#')
    if (!records[page] && !fs.existsSync('dist' + page)) errors.push(['missing', target])
    if (id && !records[page]?.includes(id)) errors.push(['fragment', target])
  }
  for (const target of resources) {
    if (!target.startsWith(base) || !fs.existsSync('dist' + new URL(target).pathname))
      errors.push(['media', target])
  }
  const result = {
    pages: Object.keys(records).length,
    links: links.size,
    resources: resources.size,
    external: external.size,
    errors,
  }
  fs.writeFileSync('output/inspect.json', JSON.stringify(result, null, 2))
  fs.writeFileSync('output/external.txt', [...external].sort().join('\n') + '\n')
  console.log(JSON.stringify(result).slice(0, 2500))
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
