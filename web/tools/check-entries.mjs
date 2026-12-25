// Exercise Home preview, all 55 app samples inside Home, and all 20 capability samples.
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://localhost:4414'
const serialized = (l) => JSON.parse(fs.readFileSync('dist/' + l + '/previews.json'))
const queue = ['zh', 'en'].flatMap((l) =>
  Object.entries(serialized(l))
    .filter(([, item]) => item.type !== 'cast')
    .map(([id, item]) => ({ l, id, item })),
)
const b = await chromium.launch()
const result = []
try {
  const context = await b.newContext({ reducedMotion: 'reduce' })
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const p = await context.newPage()
      let errors = []
      p.setDefaultTimeout(6000)
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
      })
      p.on('request', (r) => {
        if (!r.url().startsWith(base) && !r.url().startsWith('blob:') && !r.url().startsWith('data:'))
          errors.push('remote ' + r.url())
      })
      p.on('pageerror', (err) => errors.push(err.message.slice(0, 170)))
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 150))
      })
      while (queue.length) {
        const { id, l, item } = queue.shift()
        errors = []
        try {
          await p.setViewportSize(
            l === 'zh' ? { width: 1320, height: 838 } : { width: 390, height: 844 },
          )
          const isCap = item.type === 'cap'
          const hostSel = isCap ? '.preview-dialog' : '[data-home-stage]'
          const win = p.frameLocator(
            isCap ? '.preview-dialog iframe' : '[data-home-stage] iframe.live',
          )
          if (isCap) {
            await p.goto(base + '/' + l + '/capabilities/', { waitUntil: 'domcontentloaded' })
            const trigger = p.locator('[data-try="' + id + '"]').first()
            await trigger.waitFor({ state: 'attached' })
            await trigger.evaluate((el) => {
              for (let cur = el.closest('details'); cur; cur = cur.parentElement?.closest('details')) {
                cur.open = true
              }
            })
            await trigger.click()
            await win.locator('[data-sample="' + id + '"]').waitFor()
          } else if (item.type === 'home') {
            await p.goto(base + '/' + l + '/home/#desktop', { waitUntil: 'domcontentloaded' })
            await p.locator('[data-home-stage]').scrollIntoViewIfNeeded()
            await win.locator('.demo-home-frame').waitFor()
          } else {
            await p.goto(base + '/' + l + '/home/?try=home&app=' + encodeURIComponent(id), {
              waitUntil: 'domcontentloaded',
            })
            await win.locator('[data-demo-app-id="' + id + '"]').waitFor()
          }
          await win.locator('.tour-load-state').waitFor({ state: 'detached' })
          await p.locator(hostSel + ' .warming').waitFor({ state: 'detached' })
          if (!(await win.locator('#root').evaluate((n) => n.innerText.trim().length > 12)))
            errors.push('empty')
          if (
            await win
              .locator('body')
              .evaluate(() => document.documentElement.scrollWidth - innerWidth > 2)
          )
            errors.push('width')
          if (isCap) {
            await p.locator('[data-end]').click()
            await p.waitForURL((u) => !u.searchParams.has('try'))
          }
        } catch (e) {
          errors.push(e.message.slice(0, 140))
        }
        if (errors.length) console.error(l, id, errors.slice(0, 3))
        result.push({ l, id, type: item.type, errors })
        if (result.length % 50 === 0) console.log(result.length, 'checked')
      }
    }),
  )
} finally {
  await b.close()
}
fs.mkdirSync('output/participate', { recursive: true })
fs.writeFileSync('output/participate/entries.json', JSON.stringify(result, null, 2))
console.log(result.length, 'total')
assert.equal(result.filter((r) => r.errors.length).length, 0)
