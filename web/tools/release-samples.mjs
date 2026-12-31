// Curated local proof images. Run with both preview sites running.
import fs from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
const web = 'http://localhost:4414/',
  docs = 'http://localhost:4417/'
const scenes = [
  [web, 'zh/', 'coast'],
  [web, 'en/', 'coast-en'],
  [web, 'zh/#in-browser', 'guests'],
  [web, 'en/apps/?platform=guest#browse', 'catalog'],
  [web, 'zh/apps/note-gen/', 'note-gen'],
  [web, 'zh/apps/open-notebook/', 'notebook'],
  [web, 'zh/download/?app=open-notebook', 'install'],
  [web, 'zh/download/?app=open-notebook#next', 'checklist'],
  [web, 'zh/platform/#switch', 'switch'],
  [web, 'zh/developers/#readers', 'readers'],
  [web, 'zh/developers/#adapt', 'agent'],
  [docs, 'zh/', 'handbook'],
  [docs, '', 'handbook-en'],
  [docs, 'zh/guide/notebook', 'notebook'],
  [docs, 'zh/guide/connection', 'connection'],
  [docs, 'zh/start/develop-with-ai#audit', 'audit'],
  [docs, 'zh/', 'lookup'],
  [docs, 'guide/notebook#read', 'night-reading'],
  [docs, 'zh/', 'night'],
  [docs, 'zh/start/create-an-app', 'scaffold'],
  [docs, 'guide/versions', 'versions'],
]
try {
  for (const mobile of [true, false]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 926 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(8000)
    for (const [site, path, key] of scenes) {
      const dir = site === docs ? '../docs/proofs' : 'proofs/release'
      fs.mkdirSync(dir, { recursive: true })
      await p.emulateMedia({ colorScheme: key.startsWith('night') ? 'dark' : 'light' })
      await p.goto(site + path)
      await p.evaluate(() => document.fonts.ready)
      if (key === 'lookup') {
        await p.locator('.book-search').click()
        await p.locator('input:visible').first().fill('独立显卡')
        await p.locator('.VPLocalSearchBox a').first().waitFor()
      }
      if (key === 'switch') {
        await p.locator('.computer-row [data-compute=local]').click()
        await p.locator('.decision-sheet header [data-compute=cloud]').click()
        await p.locator('#switch').evaluate((el) => el.scrollIntoView())
      }
      if (key === 'readers') await p.locator('#readers .rw-ai button').first().waitFor()
      await p.waitForTimeout(400)
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), key)
      await p.screenshot({ path: dir + '/' + key + (mobile ? '-phone' : '') + '.jpg', quality: 88 })
    }
  }
} finally {
  await browser.close()
}
console.log(scenes.length * 2, 'release images')
