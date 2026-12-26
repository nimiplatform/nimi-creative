import { exerciseSample } from './lab-actions.mjs'
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://localhost:4414'
const { capabilities } = JSON.parse(await fs.readFile('engine/preview-map.json'))
const groups = JSON.parse(await fs.readFile('content/capability-groups.json'))
const folder = 'output/lab'
await fs.mkdir(folder, { recursive: true })
const b = await chromium.launch({ executablePath: process.env.EXE })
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
            verticalOverflow:
              document.documentElement.scrollHeight - document.documentElement.clientHeight,
          }
        })
        if (data.issues.length || data.overflow > 2 || (width >= 600 && data.verticalOverflow > 2))
          console.log(id, width, data)
        records.push({ id, lang, width, ...data })
        await p.screenshot({ path: folder + '/' + width + '-' + id + '.jpg', quality: 82 })
      }
      await p.close()
    }),
  )
  for (const [lang, width] of [
    ['zh', 1360],
    ['en', 390],
  ]) {
    const p = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
    const errors = []
    p.on('pageerror', (error) => errors.push(error.message))
    p.setDefaultTimeout(6000)
    try {
      await p.goto(base + '/' + lang + '/platform/#lab')
      const lab = p.locator('[data-lab]')
      const frame = lab.frameLocator('iframe')
      for (const group of groups) {
        await lab.locator('[data-cap-tab="' + group.id + '"]').click()
        for (const id of group.keys) {
          await lab.locator('[data-sample-key="' + id + '"]').click()
          await frame.locator('[data-sample="' + id + '"]').waitFor()
          assert.equal(new URL(p.url()).searchParams.get('sample'), id)
          await exerciseSample(lab, id)
          await lab.locator('[data-option="' + id + '"]').click()
          const drawer = p.locator('#model-drawer[open]')
          assert.equal(await drawer.locator('code').innerText(), id)
          assert.doesNotMatch(await drawer.innerText(), /(?:本地模型|Local models) 0\b/)
          if (id === 'text.rerank' || id === 'text.decide') {
            assert.match(await drawer.locator('.model-hint').innerText(), /Laya|llama\.cpp/)
            await drawer.locator('[data-list="providers"]').click()
            assert.ok(await drawer.locator('[role="listitem"]').count())
          }
          await drawer.locator('[data-model-close]').click()
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
            false,
            id,
          )
        }
      }
      assert.deepEqual(errors, [])
    } finally {
      await p.close()
    }
  }
  for (const lang of ['zh', 'en']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    try {
      await p.goto(base + '/' + lang + '/platform/?sample=text.annotate#lab', {
        waitUntil: 'domcontentloaded',
      })
      await p.locator('[data-lab]').scrollIntoViewIfNeeded()
      const frame = p.frameLocator('.lab-frame iframe')
      await frame.locator('[data-sample="text.annotate"]').waitFor({ timeout: 6000 })
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(100)
      const frameMetrics = await p.locator('.lab-frame iframe').evaluate(async (el) => {
        const doc = el.contentDocument?.documentElement
        if (!doc) return { height: 0, overflow: 999, verticalOverflow: 999 }
        await el.contentDocument.fonts?.ready
        return {
          height: doc.scrollHeight,
          overflow: doc.scrollWidth - doc.clientWidth,
          verticalOverflow: doc.scrollHeight - doc.clientHeight,
        }
      })
      const record = {
        id: 'text.annotate',
        lang,
        width: 1440,
        frame: true,
        issues: [],
        ...frameMetrics,
      }
      if (record.overflow > 2 || record.verticalOverflow > 2) console.log('frame', lang, record)
      records.push(record)
    } finally {
      await p.close()
    }
  }
} finally {
  await b.close()
  await fs.writeFile(folder + '/report.json', JSON.stringify(records, null, 2))
}
const bad = records.filter(
  (r) => r.issues.length || r.overflow > 2 || (r.width >= 600 && r.verticalOverflow > 2),
)
assert.equal(bad.length, 0, JSON.stringify(bad, null, 2))
console.log(
  records.length,
  'layout checks passed, plus',
  Object.keys(capabilities).length,
  'sample and setup journeys per language',
)
