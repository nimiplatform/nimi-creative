// An English title may be longer than the card, even when the page itself fits the window.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const base = process.env.BASE_URL || 'http://localhost:4414'
const b = await chromium.launch()
const results = { reel: 0, withoutScript: 0, issues: [] }
try {
  const page = await b.newPage({ reducedMotion: 'reduce' })
  for (const lang of ['en', 'zh']) {
    await page.goto(base + '/' + lang + '/worlds/')
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 835 })
      const report = await page.evaluate(async () => {
        await document.fonts.ready
        const slider = document.querySelector('#atlas-seek')
        const data = JSON.parse(document.getElementById('atlas-data').textContent)
        const warnings = []
        for (const [i, w] of data.entries()) {
          slider.value = String(i + 1)
          slider.dispatchEvent(new Event('input'))
          const area = document.querySelector('.reel-cover').getBoundingClientRect()
          const frame = document.querySelector('.world-reel .feature').getBoundingClientRect()
          const link = document.querySelector('.world-reel .feature a').getAttribute('href')
          if (
            area.top < frame.top - 1 ||
            area.bottom > frame.bottom + 1 ||
            document.documentElement.scrollWidth > innerWidth + 1 ||
            link !== w.url ||
            document.querySelectorAll('.reel-cast a').length !== w.cast.length
          )
            warnings.push([w.id, Math.round(area.top - frame.top)])
        }
        return { count: data.length, warnings }
      })
      results.reel += report.count
      if (report.warnings.length) results.issues.push([lang, width, report.warnings])
    }
  }
  const plain = await b.newPage({ javaScriptEnabled: false, viewport: { width: 360, height: 820 } })
  for (const lang of ['zh', 'en'])
    for (const path of [
      'apps/open-notebook',
      'download',
      'home',
      'developers',
      'worlds',
      'platform',
      'vision',
      'privacy',
    ]) {
      const response = await plain.goto(base + '/' + lang + '/' + path + '/')
      assert.ok(response.ok())
      assert.ok(await plain.locator('.script-note').isVisible())
      assert.ok((await plain.locator('main').innerText()).length > 100)
      assert.ok(await plain.locator('main a:visible').count())
      assert.equal(await plain.locator('.mounting:visible').count(), 0)
      results.withoutScript++
    }
} finally {
  await b.close()
  fs.mkdirSync('output', { recursive: true })
  fs.writeFileSync('output/viewport.json', JSON.stringify(results, null, 2))
}
console.log(JSON.stringify(results))
assert.equal(results.issues.length, 0)
