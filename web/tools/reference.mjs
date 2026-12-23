import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const b = await chromium.launch()
try {
  await Promise.all(
    ['en', 'zh'].map(async (l) => {
      const page = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(6500)
      for (const route of [
        'terms',
        'privacy',
        'code-signing',
        'download',
        'platform',
        'developers',
        'home',
        '',
      ]) {
        await page.goto('http://localhost:3000/' + route + '?lang=' + l)
        await page.locator('main h1').first().waitFor()
        await page.waitForTimeout(450)
        const body = page.locator('main')
        const snapshot = await body.innerText()
        await fs.writeFile('output/' + (route || 'index') + '-' + l + '.txt', snapshot)
        await page.screenshot({
          path: 'output/playwright/ref-' + (route || 'index') + '-' + l + '.jpg',
          quality: 74,
        })
        if (['terms', 'privacy', 'code-signing'].includes(route)) {
          const doc = await body.evaluate((root) => {
            const h = root.querySelector('h1')
            const title = h.innerText
            h.remove()
            function flatten(el) {
              if (el.nodeType === 3) return el.textContent
              if (!el.getClientRects().length && getComputedStyle(el).display === 'none') return null
              let tag = el.tagName.toLowerCase()
              if (
                ![
                  'main',
                  'div',
                  'section',
                  'p',
                  'aside',
                  'span',
                  'strong',
                  'article',
                  'h2',
                  'ul',
                  'li',
                  'a',
                  'h3',
                  'pre',
                  'code',
                  'details',
                  'summary',
                  'ol',
                  'br',
                  'em',
                ].includes(tag)
              )
                throw Error('Unsupported tag ' + tag)
              const attrs = {}
              if (el.id && el.tagName === 'SECTION') attrs.id = el.id
              if (el.tagName === 'A') attrs.href = el.getAttribute('href')
              return [tag, attrs, [...el.childNodes].map(flatten).filter((x) => x != null)]
            }
            return { title, tree: flatten(root)[2] }
          })
          await fs.writeFile('content/' + l + '/' + route + '.json', JSON.stringify(doc, null, 1))
        }
        if (route === 'download' || route === 'developers') {
          const links = await body
            .locator('a')
            .evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.innerText.trim()]))
          await fs.writeFile('output/' + route + '-' + l + '.json', JSON.stringify(links, null, 1))
        }
        if (route === 'platform') {
          const list = {}
          for (const btn of await body.locator('[data-capability]').all()) {
            const id = await btn.getAttribute('data-capability')
            await btn.evaluate((el) => el.click())
            await page.waitForTimeout(90)
            list[id] = await page.locator('#platform-capability-sample').evaluate((el) => ({
              name: el.querySelector('h3').innerText,
              body: el.querySelector('.platform-sensory-stage-tagline')?.innerText,
              examples: [...el.querySelectorAll('h4+p')].map((e) => e.innerText),
            }))
          }
          await fs.writeFile('content/' + l + '/capabilities.json', JSON.stringify(list, null, 2))
        }
      }
    }),
  )
} finally {
  await b.close()
}
