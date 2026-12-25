// Local visual samples. Every image comes from an isolated browser with no account.
import { chromium } from 'playwright'
import fs from 'node:fs'
const browser = await chromium.launch()
try {
  for (const phone of [false, true]) {
    const p = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 950 },
      reducedMotion: 'reduce',
      isMobile: phone,
      hasTouch: phone,
    })
    p.setDefaultTimeout(8500)
    const go = (path) =>
      p.goto('http://localhost:' + (path.startsWith('d/') ? '4417' + path.slice(1) : '4414' + path))
    const snap = async (name) => {
      const dir = p.url().includes(':4417') ? '../docs/proofs/value/' : 'proofs/value/'
      fs.mkdirSync(dir, { recursive: true })
      await p.mouse.move(0, 0)
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(360)
      await p.screenshot({ path: dir + name + (phone ? '-phone' : '') + '.jpg', quality: 88 })
    }
    await go('/zh/')
    await snap('coast')
    await go('/zh/#reuse')
    await p.locator('[data-pick=meetily]').click()
    if (phone) await p.locator('.duet-pad').evaluate((n) => n.scrollIntoView({ block: 'center' }))
    await snap('read-to-meet')
    await go('/en/home/?first=open-notebook&next=note-gen#reuse')
    await p.locator('.duet-toggle input').check()
    await snap('second-app')
    await go('/zh/download/?app=open-notebook&next=note-gen#next')
    await snap('install')
    await go('/zh/apps/?platform=guest#browse')
    await snap('guest')
    await go('/en/developers/')
    await snap('authors')
    await go('/zh/characters/wen-xi/')
    await p.locator('.bio [data-try]').click()
    const f = p.frameLocator('.preview-dialog iframe')
    await f.getByText('读开场白，写一句回信', { exact: true }).click()
    await f.locator('textarea:visible').first().fill('今天海边的风怎么样？')
    await snap('reply')
    await go('/zh/play/?try=home')
    await p.frameLocator('[data-home-stage] iframe.live').locator('.demo-home-frame').waitFor()
    await snap('prototype')
    await go('d/zh/')
    await snap('handbook')
    await p.locator('.book-search').click()
    await p.locator('#localsearch-input').fill('离线')
    await p.locator('#doc-hits a').first().waitFor()
    await snap('offline')
    await go('d/zh/guide/leave#inventory')
    await snap('inventory')
    await go('d/zh/guide/second-app')
    await snap('two-tools')
    await go('d/zh/guide/models#reply')
    await snap('first-reply')
    await p.emulateMedia({ colorScheme: 'dark' })
    await go('d/guide/second-app#next')
    await snap('notes-night')
    await p.close()
  }
} finally {
  await browser.close()
}
