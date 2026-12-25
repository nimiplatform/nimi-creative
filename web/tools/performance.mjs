import { chromium } from 'playwright'
import fs from 'node:fs'
const base = process.env.BASE_URL || 'http://localhost:4414'
fs.mkdirSync('output', { recursive: true })
const b = await chromium.launch()
const records = []
try {
  await Promise.all(
    [false, true].map(async (mobile) => {
      for (const path of [
        'zh/',
        'en/',
        'zh/worlds/',
        'zh/apps/',
        'zh/home/#desktop',
        'zh/collections/fieldnotes/?west=30#field',
        'zh/platform/#lab',
        'zh/platform/#permission',
        'en/developers/#readers',
        'zh/home/?habitat=polar-station&sky=changed#everyday',
        'zh/create/?tab=story#draft',
        'zh/?try=home',
        'zh/characters/wen-xi/',
        'zh/apps/open-notebook/',
        'en/philosophy/',
        'zh/download/',
      ]) {
        const page = await b.newPage({
          viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
          isMobile: mobile,
          hasTouch: mobile,
          deviceScaleFactor: mobile ? 2 : 1,
        })
        await page.addInitScript(() => {
          window.score = { lcp: null, cls: 0 }
          new PerformanceObserver((l) => {
            for (const e of l.getEntries()) window.score.lcp = Math.round(e.startTime)
          }).observe({ type: 'largest-contentful-paint', buffered: true })
          new PerformanceObserver((l) => {
            for (const e of l.getEntries()) if (!e.hadRecentInput) window.score.cls += e.value
          }).observe({ type: 'layout-shift', buffered: true })
        })
        const transfers = []
        page.on('requestfinished', (req) =>
          transfers.push(
            req
              .sizes()
              .then((size) => ({ url: req.url(), bytes: size.responseBodySize }))
              .catch(() => null),
          ),
        )
        await page.goto(base + '/' + path)
        let previewMs
        if (path.includes('try=home') || path.endsWith('#lab') || path.endsWith('#desktop')) {
          // Check each frame instead of including the driver's exponential retry delays.
          await page.waitForFunction(
            (selector) => {
              const win = document.querySelector('iframe.live')?.contentDocument
              return (
                win?.querySelector(selector)?.getBoundingClientRect().width > 0 &&
                !document.querySelector('.warming')
              )
            },
            path.includes('try=home') || path.endsWith('#desktop')
              ? '.demo-home-frame'
              : '[data-sample]',
            { timeout: 9000 },
          )
          previewMs = await page.evaluate(() => Math.round(performance.now()))
        }
        await page.waitForTimeout(1200)
        const score = await page.evaluate(() => ({
          ...window.score,
          kb: Math.round(
            performance.getEntriesByType('resource').reduce((s, r) => s + r.transferSize, 0) / 1024,
          ),
        }))
        const requests = (await Promise.all(transfers)).filter(Boolean)
        score.bodyKiB = Math.round(requests.reduce((total, i) => total + i.bytes, 0) / 1024)
        score.engineRequests = requests.filter((x) => x.url.includes('/experience-assets/')).length
        score.exhibitRequests = requests.filter((x) => x.url.includes('/exhibits/')).length
        if (previewMs) score.previewMs = previewMs
        console.log(path, mobile, score)
        records.push({ path, mobile, ...score })
        await page.close()
      }
    }),
  )
} finally {
  await b.close()
  fs.writeFileSync('output/performance.json', JSON.stringify(records, null, 2))
}
