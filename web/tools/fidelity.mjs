import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
await fs.mkdir('output', { recursive: true })
const b = await chromium.launch()
const base = process.env.BASE_URL || 'http://localhost:4414'
const clean = (s) => s.replace(/\s+/gu, '').trim()
const old = 'https://nimi.ai'
const checks = []
async function policyBody(page, url) {
  const response = await page.goto(url)
  assert.ok(response.ok(), url + ' returned ' + response.status())
  const body = page.locator('main [data-doc]')
  await body.locator('h2').first().waitFor()
  return body.evaluate((el) => {
    for (const d of el.querySelectorAll('details')) d.open = true
    return el.innerText
  })
}
try {
  await Promise.all(
    ['zh', 'en'].map(async (lang) => {
      const p = await b.newPage()
      for (const id of ['terms', 'privacy', 'code-signing']) {
        const raw = await policyBody(p, old + '/' + id + '?lang=' + lang)
        const body = await policyBody(p, base + '/' + lang + '/' + id + '/')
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
