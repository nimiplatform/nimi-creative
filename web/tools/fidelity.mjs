import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
await fs.mkdir('output', { recursive: true })
const b = await chromium.launch()
const base = process.env.BASE_URL || 'http://localhost:4414'
const clean = (s) => s.replace(/\s+/gu, '').trim()
const old = 'https://nimi.ai'
const checks = []
try {
  await Promise.all(
    ['zh', 'en'].map(async (lang) => {
      const p = await b.newPage()
      for (const id of ['terms', 'privacy', 'code-signing']) {
        await p.goto(old + '/' + id + '?lang=' + lang)
        await p.locator('h1').first().waitFor()
        const raw = await p.locator('main').evaluate((el) => {
          for (const d of el.querySelectorAll('details')) d.open = true
          el.querySelector('h1').remove()
          return el.innerText
        })
        await p.goto(base + '/' + lang + '/' + id + '/')
        const body = await p.locator('[data-doc]').evaluate((el) => {
          for (const d of el.querySelectorAll('details')) d.open = true
          return el.innerText
        })
        const first = [...clean(raw)].findIndex((v, i) => v !== clean(body)[i])
        if (clean(raw) !== clean(body))
          console.log(
            id,
            lang,
            clean(raw).length,
            clean(body).length,
            first,
            clean(raw).slice(Math.max(first - 24, 0), first + 90),
            clean(body).slice(Math.max(first - 24, 0), first + 90),
          )
        checks.push({ lang, id, characters: clean(raw).length, match: clean(raw) === clean(body) })
      }
      for (const id of ['philosophy', 'vision']) {
        const res = await p.request.get(base + '/texts/' + lang + '/' + id + '.md')
        const source = await fs.readFile('content/' + lang + '/' + id + '.md')
        checks.push({ lang, id, bytes: source.length, match: source.equals(await res.body()) })
      }
    }),
  )
  console.log(checks)
  await fs.writeFile('output/fidelity.json', JSON.stringify(checks, null, 2))
  assert.ok(checks.every((c) => c.match))
} finally {
  await b.close()
}
