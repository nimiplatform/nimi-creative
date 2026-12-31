// Capture a real round trip, using synthetic work only. No live services.
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const web = 'http://localhost:4414',
  docs = 'http://localhost:4417'
const browser = await chromium.launch()
const proof = 'proofs/continue'
const manual = '../docs/proofs'
fs.mkdirSync(proof, { recursive: true })
fs.mkdirSync(manual, { recursive: true })
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 980 },
      reducedMotion: 'reduce',
      hasTouch: mobile,
      isMobile: mobile,
    })
    p.setDefaultTimeout(7200)
    const shot = async (key, dir = proof) => {
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(350)
      await p.mouse.move(0, 0)
      await p.screenshot({ path: dir + '/' + key + (mobile ? '-phone' : '') + '.jpg', quality: 89 })
    }
    await p.goto(web + '/zh/#tomorrow')
    await shot('invitation')
    await p.goto(web + '/zh/works/paper-plane/#yearbook')
    await p.fill('#paper-text', '散学那天，最后一架纸飞机落在了明年的教室里。')
    await p.fill('#paper-note', '明天问问同桌，飞机背面那句话还记得吗？')
    await p.locator('#keep > summary').click()
    await p.locator('[data-toggle]').click()
    await p.evaluate(() => window.scrollTo(0, 0))
    await shot('page-17')
    if (mobile) {
      await p.locator('.pw-machine').evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await shot('outage')
    } else {
      const [download] = await Promise.all([
        p.waitForEvent('download'),
        p.locator('[data-keep]').click(),
      ])
      const filename = proof + '/page-17.html'
      await download.saveAs(filename)
      const q = await browser.newPage({ viewport: { width: 1360, height: 1000 } })
      await q.context().setOffline(true)
      await q.goto(pathToFileURL(path.resolve(filename)).href)
      await q.screenshot({ path: proof + '/offline.jpg', quality: 87 })
      await q.pdf({ path: proof + '/print.pdf', format: 'A4', printBackground: true })
      await q.close()
    }
    await p.goto(web + '/en/works/paper-plane/#yearbook')
    await p.fill(
      '#paper-text',
      'On the last day of school, our paper plane landed in next year’s classroom.',
    )
    await p.fill('#paper-note', 'Ask my deskmate what the note on the back said.')
    await p.locator('#keep > summary').click()
    await p.locator('[data-toggle]').click()
    await p.evaluate(() => window.scrollTo(0, 0))
    await shot('page-en')
    await p.goto(web + '/zh/trust/#change-shutdown')
    await shot('shutdown')
    await p.goto(web + '/zh/apps/open-pencil/')
    await shot('open-pencil')
    await p.goto(docs + '/zh/guide/leave')
    await shot('leaving', manual)
    await p.goto(docs + '/zh/guide/leave#test')
    await p.selectOption('#check-kind', '2')
    for (const [n, value] of ['1', '1', '1', '0', '2'].entries())
      await p.locator('.verify-row select').nth(n).selectOption(value)
    await p.locator('.keeper').evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await p.evaluate(() => scrollBy(0, -116))
    await shot('keep-check', manual)
    await p.emulateMedia({ colorScheme: 'dark' })
    await p.goto(docs + '/guide/continue#design')
    await shot('design-file', manual)
    await p.goto(docs + '/zh/build/independence')
    await shot('independence', manual)
    await p.close()
  }
} finally {
  await browser.close()
}
