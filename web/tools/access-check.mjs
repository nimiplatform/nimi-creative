// Optional, read-only check of public landing screens with isolated, empty contexts.
// Never follows sign-in actions or supplies credentials. Records classifications, not personal state.
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const data = JSON.parse(await fs.readFile('content/revision.json'))
const queue = data.slugs.slice()
await fs.mkdir('output/participate', { recursive: true })
const b = await chromium.launch()
const out = {}
try {
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (queue.length) {
        const id = queue.shift()
        const a = JSON.parse(await fs.readFile('content/apps/' + id + '.json'))
        if (!a.web?.url) continue
        const url = new URL(a.web.url)
        if (url.protocol !== 'https:' || !url.host.endsWith('.nimi.xyz'))
          throw Error('Review new origin')
        const p = await b.newPage({ locale: 'en-US', serviceWorkers: 'block' })
        try {
          await p.route('**/*', (r) => {
            const req = r.request()
            if (
              !['GET', 'HEAD', 'OPTIONS'].includes(req.method()) ||
              req.resourceType() === 'media' ||
              !/^https:\/\/(?:[A-Za-z0-9.-]+\.)?nimi\.(xyz|ai)\//.test(req.url())
            )
              return r.abort()
            return r.continue()
          })
          const req = await p.goto(a.web.url, { waitUntil: 'domcontentloaded', timeout: 16000 })
          await p
            .waitForFunction(() => document.body?.innerText.trim().length > 40, null, { timeout: 14500 })
            .catch(() => {})
          await p.waitForTimeout(750)
          const text = (await p.locator('body').innerText({ timeout: 2000 }))
            .replace(/\s+/g, ' ')
            .slice(0, 250)
          out[id] = {
            status: req.status(),
            path: new URL(p.url()).pathname,
            origin: new URL(p.url()).origin,
            text,
            declared: a.technical?.access_mode || 'unspecified',
          }
          console.log(id, req.status(), out[id].path, text.slice(0, 99))
        } catch (e) {
          console.log('unconfirmed', id, e.message.slice(0, 70))
          out[id] = { status: 'unconfirmed' }
        } finally {
          await p.close()
        }
      }
    }),
  )
} finally {
  await b.close()
  await fs.writeFile('output/participate/access.json', JSON.stringify(out, null, 2))
}
