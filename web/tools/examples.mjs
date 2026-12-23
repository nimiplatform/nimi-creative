import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const b = await chromium.launch()
const root = 'http://localhost:3000'
const ids = await Promise.all(
  (await fs.readdir('content/apps')).map(
    async (f) => JSON.parse(await fs.readFile('content/apps/' + f)).app_id,
  ),
)
try {
  await Promise.all(
    ['zh', 'en'].map(async (l) => {
      const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      await p.route('**/*', (r) => (r.request().resourceType() === 'media' ? r.abort() : r.continue()))
      p.setDefaultTimeout(2800)
      await p.goto(root + '/?lang=' + l)
      await p.getByRole('button', { name: /55/ }).first().click()
      const first = p.locator('[role=dialog]').first()
      await first
        .locator('[data-view-key^="catalog:"]')
        .first()
        .waitFor({ state: 'attached', timeout: 7000 })
      const items = await first.locator('[data-view-key^="catalog:"]').evaluateAll((els) =>
        els.map((b) => {
          const a = b.parentElement,
            e = a.querySelector('img')
          return {
            id: b.dataset.viewKey.slice(8),
            title: a.querySelector('strong').innerText,
            short: a.querySelector('.sf-discovery-summary').innerText,
            art: e.getAttribute('src') || e.dataset.src,
          }
        }),
      )
      const out = []
      console.log(
        l,
        items.length,
        items
          .filter((e) => !ids.includes(e.id))
          .map((e) => e.id)
          .join(' '),
      )
      for (const it of items.filter((e) => !ids.includes(e.id))) {
        await first.locator('[data-view-key="catalog:' + it.id + '"]').evaluate((el) => el.click())
        const d = p.locator('[role=dialog]').nth(1)
        await d.waitFor()
        await p.waitForTimeout(380)
        if (it.id === 'nimi.zhiyu') {
          const more = await d.evaluate((el) =>
            [...el.querySelectorAll('button:has(img)')]
              .filter(
                (b) =>
                  b.querySelector('img').src.includes('/demo/explore/') &&
                  !b.querySelector('img').src.includes('/discovery/'),
              )
              .map((b) => ({
                name: b.querySelector('strong')?.innerText,
                world: b.querySelector('small')?.innerText.split(' · ')[0],
                story: b.querySelector('span')?.lastChild.textContent,
                image: b.querySelector('img').getAttribute('src'),
              })),
          )
          await fs.writeFile(
            'content/' + l + '/portraits.json',
            JSON.stringify(
              more.filter((c) => c.name),
              null,
              2,
            ),
          )
        }
        try {
          await d.locator('.demo-preview-details').evaluate((el) => el.click())
          await d.locator('.sf-gallery').first().waitFor()
          it.lead = await d.evaluate(
            (el) =>
              [...el.querySelectorAll('p')].filter((n) => n.offsetHeight && n.innerText.length > 8)[0]
                ?.innerText,
          )
          const shots = []
          for (const btn of await d.locator('.sf-gallery button:has(img)').all()) {
            await btn.evaluate((el) => el.click())
            await p.waitForTimeout(110)
            shots.push(
              await d.evaluate((el) => ({
                title: el.querySelector('.sf-caption h3')?.innerText,
                caption: el.querySelector('.sf-caption p')?.innerText,
                image: el.querySelector('.sf-gallery img')?.getAttribute('src'),
                alt: el.querySelector('.sf-gallery img')?.alt,
              })),
            )
          }
          it.shots = shots
        } catch (e) {
          console.log(l, it.id, e.message.slice(0, 120))
        }
        console.log(l, it.id, it.shots?.length, it.lead?.slice(0, 40))
        out.push(it)
        await d
          .locator('.demo-window-explicit-close')
          .first()
          .evaluate((el) => el.click())
        await d.waitFor({ state: 'detached' })
      }
      await fs.writeFile('content/' + l + '/examples.json', JSON.stringify(out, null, 2) + '\n')
    }),
  )
} finally {
  await b.close()
}
