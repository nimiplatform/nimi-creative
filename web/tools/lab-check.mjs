import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://localhost:4414'
const { capabilities } = JSON.parse(await fs.readFile('engine/preview-map.json'))
const folder = 'output/lab'
await fs.mkdir(folder, { recursive: true })
const b = await chromium.launch()
const records = []
try {
  await Promise.all(
    [
      ['zh', 778, 470],
      ['en', 352, 475],
      ['zh', 322, 475],
      ['en', 676, 445],
    ].map(async ([lang, width, height]) => {
      const p = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
      for (const id of Object.keys(capabilities)) {
        await p.goto(base + '/window.html?lang=' + lang + '&cap=' + id)
        await p.locator('[data-sample="' + id + '"]').waitFor({ timeout: 6000 })
        await p.evaluate(() => document.fonts.ready)
        await p.waitForTimeout(100)
        const data = await p.evaluate(() => {
          const issues = []
          for (const grid of document.querySelectorAll(
            '.platform-rich-stage,.platform-vision-output-card,.platform-faceswap-inputs,.platform-speaker-grid',
          )) {
            if (getComputedStyle(grid).display !== 'grid') continue
            const children = [...grid.children].filter(
              (e) => getComputedStyle(e).position !== 'absolute',
            )
            for (const [i, node] of children.entries()) {
              const a = node.getBoundingClientRect()
              for (const sibling of children.slice(i + 1)) {
                const b = sibling.getBoundingClientRect()
                if (
                  Math.min(a.right, b.right) > Math.max(a.left, b.left) + 3 &&
                  Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 3
                )
                  issues.push([node.className, sibling.className])
              }
            }
          }
          return {
            issues,
            height: document.body.scrollHeight,
            overflow: document.documentElement.scrollWidth - innerWidth,
          }
        })
        if (data.issues.length || data.overflow > 2) console.log(id, width, data)
        records.push({ id, lang, width, ...data })
        await p.screenshot({ path: folder + '/' + width + '-' + id + '.jpg', quality: 82 })
      }
      await p.close()
    }),
  )
} finally {
  await b.close()
  await fs.writeFile(folder + '/report.json', JSON.stringify(records, null, 2))
}
assert.equal(records.filter((r) => r.issues.length || r.overflow > 2).length, 0)
console.log(records.length, 'passed')
